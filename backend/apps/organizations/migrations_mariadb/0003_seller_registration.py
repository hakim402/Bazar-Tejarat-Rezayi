from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("organizations", "0002_effective_business_approval")]

    operations = [
        migrations.AddField(
            model_name="businessprofile", name="registration", field=models.JSONField(default=dict, blank=True),
        ),
    ]
