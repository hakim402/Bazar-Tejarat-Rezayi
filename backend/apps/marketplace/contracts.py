from rest_framework import serializers as s
from apps.catalogue.contracts import CatalogueVideo
from apps.orders.contracts import ReviewCriteria
from apps.accounts.api.contracts import StrictSerializer
from apps.foundation.contracts import LOCALES


class MarketplaceAsset(s.Serializer):
    id = s.UUIDField()
    url = s.CharField()
    width = s.IntegerField()
    height = s.IntegerField()
    alt = s.CharField()
    variant = s.UUIDField(allow_null=True, required=False)


class MarketplaceContact(s.Serializer):
    channel = s.ChoiceField(choices=["whatsapp", "instagram", "facebook", "tiktok", "website"])
    url = s.URLField()


class MarketplaceReviewSummary(s.Serializer):
    count = s.IntegerField()
    average = s.CharField(allow_null=True)


class StoreFollowState(StrictSerializer):
    following = s.BooleanField()


class ShopPin(s.Serializer):
    latitude = s.CharField()
    longitude = s.CharField()


class MarketplaceStore(s.Serializer):
    id = s.UUIDField()
    name = s.CharField()
    kind = s.ChoiceField(choices=["individual", "company"])
    country = s.CharField()
    city = s.CharField()
    description = s.CharField()
    requested_locale = s.CharField()
    resolved_locale = s.CharField()
    source_fallback = s.BooleanField()
    product_count = s.IntegerField()
    featured = s.BooleanField()
    verified_business = s.BooleanField()
    contacts = MarketplaceContact(many=True, required=False)
    approved_at = s.DateTimeField(required=False, allow_null=True)
    shop_pin = ShopPin(required=False)
    trade_history = s.CharField(required=False, allow_blank=True)
    review_summary = MarketplaceReviewSummary(required=False)
    logo = MarketplaceAsset(allow_null=True)
    banner = MarketplaceAsset(allow_null=True)


class MarketplaceVariant(s.Serializer):
    id = s.UUIDField()
    sku = s.CharField()
    active = s.BooleanField()
    attributes = s.JSONField()
    unit = s.CharField()
    increment = s.CharField()
    minimum = s.CharField()
    contents = s.CharField()
    unit_labels = s.DictField(child=s.CharField())
    attribute_labels = s.JSONField()
    retail = s.CharField(allow_null=True)
    wholesale = s.CharField(allow_null=True)
    availability = s.ChoiceField(choices=["available", "unavailable", "unknown"])


class MarketplaceBody(s.Serializer):
    title = s.CharField()
    description = s.CharField()
    brand = s.CharField()
    category = s.CharField()
    category_labels = s.DictField(child=s.CharField())
    attributes = s.JSONField()
    attribute_labels = s.JSONField()


class MarketplaceProduct(s.Serializer):
    id = s.UUIDField()
    revision = s.UUIDField()
    currency = s.ChoiceField(choices=["AFN", "USD"])
    pricing_mode = s.ChoiceField(choices=["fixed", "negotiable"])
    requested_locale = s.CharField()
    resolved_locale = s.CharField()
    source_fallback = s.BooleanField()
    body = MarketplaceBody()
    variants = MarketplaceVariant(many=True)
    images = MarketplaceAsset(many=True)
    video = CatalogueVideo(required=False)
    store = MarketplaceStore()


class MarketplaceCategoryUnit(s.Serializer):
    code = s.CharField()
    name = s.CharField()
    fractional = s.BooleanField()


class MarketplaceCategory(s.Serializer):
    code = s.CharField()
    name = s.CharField()
    labels = s.DictField(child=s.CharField())
    count = s.IntegerField()
    icon = s.CharField(required=False, allow_blank=True)
    image = s.CharField(required=False, allow_null=True)
    units = MarketplaceCategoryUnit(many=True, required=False)


class MarketplacePage(s.Serializer):
    count = s.IntegerField()
    page = s.IntegerField()
    page_size = s.IntegerField()
    facets = s.JSONField()


class MarketplaceProducts(MarketplacePage):
    results = MarketplaceProduct(many=True)
    category = MarketplaceCategory(required=False)


class MarketplaceStores(MarketplacePage):
    results = MarketplaceStore(many=True)


class MarketplaceCategories(MarketplacePage):
    results = MarketplaceCategory(many=True)


class MarketplaceHome(s.Serializer):
    categories = MarketplaceCategory(many=True)
    products = MarketplaceProduct(many=True)
    stores = MarketplaceStore(many=True)
    featured_store = MarketplaceStore(allow_null=True)
    sponsored_stores = MarketplaceStore(many=True)


class MarketplaceSitemap(s.Serializer):
    categories = s.ListField(child=s.CharField())
    products = s.ListField(child=s.UUIDField())
    stores = s.ListField(child=s.UUIDField())
    page = s.IntegerField()
    pages = s.IntegerField()
    page_size = s.IntegerField()


class MarketplaceReview(s.Serializer):
    # Public names come only from an approved snapshot and a buyer has none, so the row
    # discloses the participant role only. The review PK is its order UUID: never expose it.
    reviewer = s.ChoiceField(choices=["buyer"])
    rating = s.FloatField(min_value=1, max_value=5)
    criteria = ReviewCriteria(allow_null=True)
    text = s.CharField()
    language = s.ChoiceField(choices=LOCALES)
    created_at = s.DateTimeField()


class MarketplaceReviews(MarketplacePage):
    results = MarketplaceReview(many=True)


class StoreSave(StrictSerializer):
    version = s.IntegerField(min_value=0)
    body = s.JSONField()


class StoreAction(StrictSerializer):
    version = s.IntegerField(min_value=0)
    revision = s.UUIDField()
    action = s.ChoiceField(choices=["submit", "publish", "withdraw"])


class StoreUpload(StrictSerializer):
    version = s.IntegerField(min_value=0)
    file = s.FileField()


class StorePrivateRevision(s.Serializer):
    id = s.UUIDField()
    number = s.IntegerField()
    body = s.JSONField()
    state = s.CharField()
    reason = s.CharField()
    current_business = s.BooleanField()


class StorePrivateMedia(s.Serializer):
    id = s.UUIDField()
    url = s.CharField()
    width = s.IntegerField()
    height = s.IntegerField()


class StorePrivate(s.Serializer):
    id = s.UUIDField()
    name = s.CharField()
    version = s.IntegerField()
    can_edit = s.BooleanField()
    can_publish = s.BooleanField()
    business_verified = s.BooleanField()
    contacts_enabled = s.BooleanField()
    premium_active = s.BooleanField()
    published = s.UUIDField(allow_null=True)
    revisions = StorePrivateRevision(many=True)
    media = StorePrivateMedia(many=True)


class StoreProfile(s.Serializer):
    id = s.UUIDField()
    name = s.CharField()
    kind = s.CharField()
    can_edit = s.BooleanField()


class StoreProfiles(s.Serializer):
    results = StoreProfile(many=True)


class StoreUploadResult(StorePrivateMedia):
    version = s.IntegerField()
