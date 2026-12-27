from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("orders", "0008_disputerequest_alter_aftercare_options_review_and_more")]

    operations = [
        migrations.AddField(
            model_name="review", name="product_quality",
            field=models.PositiveSmallIntegerField(null=True, blank=True, verbose_name="Product quality"),
        ),
        migrations.AddField(
            model_name="review", name="on_time_delivery",
            field=models.PositiveSmallIntegerField(null=True, blank=True, verbose_name="On time delivery"),
        ),
        migrations.AddField(
            model_name="review", name="seller_communication",
            field=models.PositiveSmallIntegerField(null=True, blank=True, verbose_name="Seller communication"),
        ),
        migrations.AddField(
            model_name="review", name="price_fairness",
            field=models.PositiveSmallIntegerField(null=True, blank=True, verbose_name="Price fairness"),
        ),
        migrations.AddConstraint(
            model_name="review",
            constraint=models.CheckConstraint(
                condition=models.Q(product_quality__isnull=True, on_time_delivery__isnull=True, seller_communication__isnull=True, price_fairness__isnull=True) | models.Q(product_quality__isnull=False, product_quality__gte=1, product_quality__lte=5, on_time_delivery__isnull=False, on_time_delivery__gte=1, on_time_delivery__lte=5, seller_communication__isnull=False, seller_communication__gte=1, seller_communication__lte=5, price_fairness__isnull=False, price_fairness__gte=1, price_fairness__lte=5),
                name="orders_review_criteria",
            ),
        ),
    ]
