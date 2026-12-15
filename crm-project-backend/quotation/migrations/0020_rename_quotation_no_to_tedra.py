import re
from django.db import migrations


def rename_ds_aqua_quotations(apps, schema_editor):
    Quotation = apps.get_model("quotation", "Quotation")
    QuotationVersion = apps.get_model("quotation", "QuotationVersion")

    pattern = re.compile(r"ds[_\-\s]*aqua[-_]?", re.IGNORECASE)

    for q in Quotation.objects.all().order_by("id"):
        if q.quotation_no and pattern.search(q.quotation_no):
            new_no = pattern.sub("Tedra", q.quotation_no)
            if (
                new_no != q.quotation_no
                and not Quotation.objects.filter(quotation_no=new_no).exclude(pk=q.pk).exists()
            ):
                q.quotation_no = new_no
                q.save(update_fields=["quotation_no"])

    for v in QuotationVersion.objects.all().order_by("id"):
        if v.version_no and pattern.search(v.version_no):
            new_vno = pattern.sub("Tedra", v.version_no)
            if (
                new_vno != v.version_no
                and not QuotationVersion.objects.filter(
                    quotation_id=v.quotation_id, version_no=new_vno
                ).exclude(pk=v.pk).exists()
            ):
                v.version_no = new_vno
                v.save(update_fields=["version_no"])


class Migration(migrations.Migration):

    dependencies = [
        ("quotation", "0019_termsconditions_table_data_and_more"),
    ]

    operations = [
        migrations.RunPython(rename_ds_aqua_quotations, migrations.RunPython.noop),
    ]
