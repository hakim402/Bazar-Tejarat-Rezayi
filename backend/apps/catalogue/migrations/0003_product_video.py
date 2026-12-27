import uuid

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("catalogue", "0002_product_catalogue_public_newest_and_more")]

    operations = [
        migrations.CreateModel(
            name="ProductVideo",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("storage_alias", models.CharField(max_length=32)),
                ("key", models.CharField(max_length=200)),
                ("duration_ms", models.PositiveIntegerField()),
                ("size", models.PositiveIntegerField()),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("product", models.ForeignKey(
                    on_delete=django.db.models.deletion.PROTECT, related_name="videos", to="catalogue.product"
                )),
            ],
            options={"constraints": [models.CheckConstraint(
                condition=models.Q(duration_ms__gte=1, duration_ms__lte=60000),
                name="catalogue_video_duration",
            )]},
        ),
    ]
