from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("verification", "0001_mariadb_schema")]

    operations = [
        migrations.AddField(
            model_name="reviewcase", name="checklist_version", field=models.PositiveSmallIntegerField(default=1),
        ),
        migrations.AlterField(
            model_name="evidence", name="category",
            field=models.CharField(max_length=24, choices=[
                ("identity", "identity"), ("business", "business"),
                ("representative_identity", "representative_identity"),
                ("representative_authority", "representative_authority"),
                ("seller_photo", "seller_photo"), ("workplace_photo", "workplace_photo"),
                ("business_license", "business_license"),
            ]),
        ),
    ]
