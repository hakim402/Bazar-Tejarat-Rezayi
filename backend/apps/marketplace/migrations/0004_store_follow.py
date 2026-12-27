import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("marketplace", "0003_store_features")]

    operations = [
        migrations.CreateModel(
            name="StoreFollow",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("buyer", models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE, related_name="store_follows", to="accounts.account"
                )),
                ("profile", models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE, related_name="followers", to="organizations.businessprofile"
                )),
            ],
            options={"constraints": [models.UniqueConstraint(
                fields=("buyer", "profile"), name="marketplace_one_store_follow"
            )]},
        ),
    ]
