from django.db.models import OuterRef, Subquery
from django.http import FileResponse
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.exceptions import NotFound
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from apps.foundation.views import PublicView
from apps.accounts.services import rate_limit
from apps.organizations.views import OrganizationView
from apps.organizations.access import visible_profiles
from apps.organizations.eligibility import require_seller_approval
from apps.foundation.storage import FileLocation
from apps.foundation.observability import log_failure
from . import access, contracts as c, queries, services, taxonomy
from .models import ProductImage, ProductVideo, SourceRevision
from .media import upload, StorageUnavailable
from .validation import fail
from .video import VideoProcessingUnavailable, upload_video, video_response


class CatalogueView(OrganizationView):
    def actor(self, context):
        return access.actor_for(self.request, context)


class Products(CatalogueView):
    @extend_schema(operation_id="catalogue_list", responses=c.CatalogueList)
    def get(self, request, context):
        actor = self.actor(context)
        base = access.visible(actor).select_related("seller")
        try:
            page = int(request.query_params.get("page", "1"))
            if not 1 <= page <= 10000:
                raise ValueError
        except ValueError:
            fail("page", "invalid")
        sellers = []
        if context == "seller":
            for profile in visible_profiles(actor):
                try:
                    require_seller_approval(actor, profile.pk, bundle="catalogue")
                except Exception:
                    continue
                sellers.append({"id": profile.pk, "name": profile.display_name})
            base = base.filter(seller_id__in=[s["id"] for s in sellers])
        state = request.query_params.get("state", "")
        if state == "live":
            base = base.filter(published__isnull=False)
        elif state in {"draft", "submitted", "rejected", "withdrawn"}:
            base = base.annotate(
                latest_state=Subquery(
                    SourceRevision.objects.filter(product=OuterRef("pk")).order_by("-number").values("state")[:1]
                )
            ).filter(latest_state=state)
        elif state:
            fail("state", "choice")
        rows = []
        for item in base.order_by("-created_at")[(page - 1) * 8 : page * 8]:
            latest = item.revisions.order_by("-number").first()
            rows.append(
                {
                    "id": item.pk,
                    "seller": item.seller.display_name,
                    "title": latest.body["title"] if latest else "",
                    "description": latest.body.get("description", "")[:240] if latest else "",
                    "approved": item.revisions.filter(state="published").exists(),
                    "state": latest.state if latest else "draft",
                    "version": item.version,
                    "published": item.published_id,
                    "image": queries.image_url(latest.body["images"][0]["id"], context)
                    if context == "seller" and latest and latest.body.get("images")
                    else None,
                }
            )
        return Response(
            {
                "results": rows,
                "sellers": sellers,
                "permissions": access.permissions(actor),
                "count": base.count(),
                "page": page,
            }
        )

    @extend_schema(operation_id="catalogue_create", request=c.CatalogueCreate, responses=c.CatalogueOperation)
    def post(self, request, context):
        actor = self.actor(context)
        rate_limit(request, "catalogue_create", identity=str(actor.account.pk), limit=60)
        return Response(services.create(actor, self.data(c.CatalogueCreate)), status=201)


class Detail(CatalogueView):
    @extend_schema(operation_id="catalogue_detail", responses=c.CatalogueDetail)
    def get(self, request, context, pk):
        return Response(queries.detail(self.actor(context), pk))

    @extend_schema(operation_id="catalogue_save", request=c.CatalogueSave, responses=c.CatalogueOperation)
    def post(self, request, context, pk):
        actor = self.actor(context)
        rate_limit(request, "catalogue_save", identity=str(actor.account.pk), limit=60)
        return Response(services.save(actor, pk, self.data(c.CatalogueSave)))

    @extend_schema(operation_id="catalogue_delete", request=c.CatalogueDelete, responses=c.CatalogueDeleted)
    def delete(self, request, context, pk):
        actor = self.actor(context)
        rate_limit(request, "catalogue_delete", identity=str(actor.account.pk), limit=60)
        services.delete_product(actor, pk, self.data(c.CatalogueDelete)["version"])
        return Response({"deleted": True})


class Action(CatalogueView):
    @extend_schema(operation_id="catalogue_action", request=c.CatalogueAction, responses=c.CatalogueOperation)
    def post(self, request, context, pk):
        actor = self.actor(context)
        rate_limit(request, "catalogue_action", identity=str(actor.account.pk), limit=60)
        return Response(services.transition(actor, pk, self.data(c.CatalogueAction)))


class Prices(CatalogueView):
    @extend_schema(operation_id="catalogue_prices", request=c.CataloguePrices, responses=c.CatalogueOperation)
    def post(self, request, context, pk):
        actor = self.actor(context)
        rate_limit(request, "catalogue_prices", identity=str(actor.account.pk), limit=60)
        return Response(services.change_prices(actor, pk, self.data(c.CataloguePrices)))


class Images(CatalogueView):
    parser_classes = [MultiPartParser, FormParser]

    @extend_schema(
        operation_id="catalogue_upload",
        responses=c.CatalogueImage,
        request={
            "multipart/form-data": {
                "type": "object",
                "properties": {"file": {"type": "string", "format": "binary"}, "version": {"type": "integer"}},
            }
        },
    )
    def post(self, request, context, pk):
        actor = self.actor(context)
        rate_limit(request, "catalogue_upload", identity=str(actor.account.pk), limit=120)
        try:
            version = int(request.data.get("version", ""))
        except ValueError:
            fail("version", "invalid")
        if len(request.FILES) != 1:
            fail("file", "image_count")
        return Response(upload(actor, pk, version, request.FILES.get("file")), status=201)


class ImageBytes(CatalogueView):
    @extend_schema(operation_id="catalogue_private_image", responses={(200, "image/jpeg"): bytes})
    def get(self, request, context, pk):
        actor = self.actor(context)
        image = get_object_or_404(ProductImage.objects.filter(product__in=access.visible(actor)), pk=pk)
        access.resource(actor, image.product_id)
        return image_response(image, request)


def image_response(image, request=None):
    try:
        response = FileResponse(
            FileLocation(image.storage_alias, image.key).open(),
            content_type=image.content_type,
            filename=f"product-{image.pk}.jpg",
        )
    except Exception as exc:
        log_failure(request, exc, operation="catalogue_image", dependency="storage")
        raise StorageUnavailable() from None
    response["Cache-Control"] = "private, no-store"
    response["X-Content-Type-Options"] = "nosniff"
    response["Content-Security-Policy"] = "default-src 'none'"
    return response


class PublicImage(PublicView):
    @extend_schema(operation_id="catalogue_public_image", responses={(200, "image/jpeg"): bytes})
    def get(self, request, pk):
        return image_response(queries.public_image(pk), request)


class PublicProduct(PublicView):
    @extend_schema(operation_id="catalogue_published", responses=c.CataloguePublic)
    def get(self, request, locale, pk):
        return Response(queries.public(pk, locale))


class Videos(CatalogueView):
    parser_classes = [MultiPartParser, FormParser]

    def handle_exception(self, exc):
        response = super().handle_exception(exc)
        if isinstance(exc, VideoProcessingUnavailable):
            response.data["error"]["code"] = exc.default_code
        return response

    @extend_schema(
        operation_id="catalogue_video_upload",
        responses={201: c.CatalogueVideoUpload},
        request={"multipart/form-data": {
            "type": "object", "required": ["version", "file"],
            "properties": {"version": {"type": "integer"}, "file": {"type": "string", "format": "binary"}},
        }},
    )
    def post(self, request, context, pk):
        actor = self.actor(context)
        rate_limit(request, "catalogue_video_upload", identity=str(actor.account.pk), limit=12)
        try:
            version = int(request.data.get("version", ""))
        except (ValueError, TypeError):
            fail("version", "invalid")
        uploads = request.FILES.getlist("file")
        if len(request.FILES) != 1 or len(uploads) != 1:
            fail("body.video", "video_count")
        return Response(upload_video(actor, pk, version, uploads[0]), status=201)


class VideoBytes(CatalogueView):
    @extend_schema(operation_id="catalogue_private_video", responses={(200, "video/mp4"): bytes})
    def get(self, request, context, pk):
        actor = self.actor(context)
        video = get_object_or_404(ProductVideo.objects.filter(product__in=access.visible(actor)), pk=pk)
        access.resource(actor, video.product_id)
        return video_response(request, video)


class PublicVideo(PublicView):
    @extend_schema(operation_id="catalogue_public_video", responses={(200, "video/mp4"): bytes})
    def get(self, request, pk):
        video = get_object_or_404(
            ProductVideo.objects.select_related("product__published", "product__seller__account__user"), pk=pk
        )
        product = video.product
        if not access.public_eligible(product) or product.published.body.get("video") != str(pk):
            raise NotFound()
        return video_response(request, video)


class Taxonomy(CatalogueView):
    @extend_schema(operation_id="catalogue_taxonomy", responses=c.CatalogueTaxonomy)
    def get(self, request, context):
        actor = self.actor(context)
        if context != "seller":
            access.staff(actor)
        return Response(taxonomy.taxonomy())
