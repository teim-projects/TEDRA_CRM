import os
import re
import base64
import logging
from datetime import timedelta
from decimal import Decimal
from django.conf import settings
from django.template.loader import render_to_string
from django.utils.html import escape
from invoice_billing.models import number_to_indian_words

try:
    from weasyprint import HTML
except Exception:
    HTML = None

logger = logging.getLogger(__name__)


def _encode_first_existing(paths, default_fmt='png'):
    for p in paths:
        if os.path.exists(p):
            try:
                with open(p, 'rb') as f:
                    ext = os.path.splitext(p)[1].lower().lstrip('.')
                    fmt = 'jpeg' if ext in ('jpg', 'jpeg') else (ext or default_fmt)
                    return f"data:image/{fmt};base64," + base64.b64encode(f.read()).decode('utf-8')
            except Exception as err:
                logger.error(f"Error encoding asset {p}: {err}")
    return ""


def build_amc_pdf_context(amc, cycle_id=None):
    """Build context for rendering pdf/amc_contract.html"""
    logo_base64 = _encode_first_existing([
        os.path.join(settings.BASE_DIR, 'static', 'images', 'TEDRA_LOGO.jpeg'),
        os.path.join(settings.BASE_DIR, 'static', 'images', 'tedra_logo.png'),
        os.path.join(settings.BASE_DIR, 'static', 'images', 'ds_aqua_logo.png'),
    ], default_fmt='jpeg')

    signature_base64 = _encode_first_existing([
        os.path.join(settings.BASE_DIR, 'static', 'images', 'tedra_sign.png'),
        os.path.join(settings.BASE_DIR, 'static', 'images', 'aksn-sign.png'),
    ])

    stamp_base64 = _encode_first_existing([
        os.path.join(settings.BASE_DIR, 'static', 'images', 'tedra_stamp.png'),
    ])

    cycles = list(amc.cycles.all().order_by('cycle_number'))
    selected_cycle = None
    if cycle_id:
        selected_cycle = amc.cycles.filter(id=cycle_id).first()

    source = selected_cycle or amc
    visits_qs = amc.visits.filter(cycle=selected_cycle) if selected_cycle else amc.visits.all()
    visits = list(visits_qs.order_by('visit_date', 'visit_index', 'id'))

    site_address = (
        getattr(source, 'site_address', None)
        or amc.site_address
        or getattr(amc.site, 'address', None)
        or getattr(amc.customer, 'billing_address', None)
        or getattr(amc.customer, 'shipping_address', None)
        or '-'
    )

    start_dt = getattr(source, 'start_date', None) or amc.start_date
    end_dt = getattr(source, 'end_date', None) or amc.end_date
    if start_dt and end_dt and end_dt >= start_dt:
        adj_end = end_dt + timedelta(days=1)
        months = (adj_end.year - start_dt.year) * 12 + (adj_end.month - start_dt.month)
        if adj_end.day < start_dt.day and months > 1:
            months -= 1
        duration_months = max(1, months)
    else:
        duration_months = 12

    try:
        import num2words
        duration_months_words = num2words.num2words(duration_months).replace('-', ' ').replace(',', '').title()
    except Exception:
        duration_months_words = str(duration_months)

    if start_dt and end_dt:
        contract_year_range = f"{start_dt.year}-{end_dt.year}"
    elif start_dt:
        contract_year_range = f"{start_dt.year}-{start_dt.year + 1}"
    else:
        contract_year_range = "2026-2027"

    amc_no_display = f"{contract_year_range}/{amc.contract_id or amc.id}"

    raw_val = getattr(source, 'annual_value', None)
    if raw_val is None:
        raw_val = amc.annual_value or Decimal('0.00')
    basic_amount = Decimal(str(raw_val or '0.00')).quantize(Decimal('0.01'))
    gst_amount = (basic_amount * Decimal('0.18')).quantize(Decimal('0.01'))
    total_amount = (basic_amount + gst_amount).quantize(Decimal('0.01'))
    total_amount_words = number_to_indian_words(total_amount) or "Zero Rupees only"

    pay_freq_disp = source.get_payment_frequency_display() if hasattr(source, 'get_payment_frequency_display') else amc.get_payment_frequency_display()
    pay_freq_code = getattr(source, 'payment_frequency', None) or amc.payment_frequency
    payment_freq_text = "yearly" if pay_freq_code == "annual" else (pay_freq_disp or "yearly").lower()

    cust = amc.customer
    customer_name = getattr(cust, 'name', None) or getattr(cust, 'company_name', None) or '-'
    customer_address = (
        getattr(cust, 'billing_address', None)
        or getattr(cust, 'shipping_address', None)
        or site_address
    )

    raw_product = (amc.product or '').strip()
    product_items = getattr(amc, 'product_items', None)
    product_list = []
    if isinstance(product_items, list) and len(product_items) > 0:
        for pi in product_items:
            if isinstance(pi, dict):
                name = (pi.get('product_name') or pi.get('name') or '').strip()
                if name:
                    product_list.append(name)
            elif str(pi).strip():
                product_list.append(str(pi).strip())
    if not product_list and raw_product:
        product_list = [p.strip() for p in raw_product.split(',') if p.strip()]

    def _fmt_inline(v):
        s = str(escape(str(v or '')))
        s = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', s)
        s = re.sub(r'\[br\]', '<br />', s, flags=re.IGNORECASE)
        s = re.sub(r'\[(tick|check)\]', '&#10003;', s, flags=re.IGNORECASE)
        return s

    def _fmt_term_desc(desc_text):
        if not desc_text:
            return ''
        html_parts = []
        in_ul = False
        for raw_line in desc_text.splitlines():
            stripped = raw_line.strip()
            if not stripped:
                if in_ul:
                    html_parts.append('</ul>')
                    in_ul = False
                continue
            if stripped.lower() == '[pagebreak]':
                if in_ul:
                    html_parts.append('</ul>')
                    in_ul = False
                html_parts.append('<div style="page-break-before: always; break-before: page;"></div>')
                continue
            if stripped.lower() == '[signatories]':
                if in_ul:
                    html_parts.append('</ul>')
                    in_ul = False
                html_parts.append(
                    f'<table style="width: 100%; border-collapse: collapse; margin-top: 24px; font-size: 13px; page-break-inside: avoid;">'
                    f'<tr>'
                    f'<td style="width: 50%; vertical-align: top; padding-right: 16px;">'
                    f'<div style="font-weight: 600;">{escape(customer_name)}</div>'
                    f'<div style="height: 60px;"></div>'
                    f'<div style="font-weight: 700;">AUTHORIZED SIGNATORY</div>'
                    f'</td>'
                    f'<td style="width: 50%; vertical-align: top; padding-left: 24px;">'
                    f'<div style="font-weight: 700;">TEDRA AUTOMOTIVE SOLUTIONS PVT LTD</div>'
                    f'<div style="height: 60px;"></div>'
                    f'<div style="font-weight: 700;">AUTHORIZED SIGNATORY</div>'
                    f'</td>'
                    f'</tr></table>'
                )
                continue
            title_match = re.match(r'^\[title\]\s*(.+)$', stripped, flags=re.IGNORECASE)
            center_match = re.match(r'^\[center\]\s*(.+)$', stripped, flags=re.IGNORECASE)
            heading_match = re.match(r'^(?:\[h\]|#\s+)\s*(.+)$', stripped, flags=re.IGNORECASE)
            alpha_match = re.match(r'^(?:--)?\s*([a-zA-Z0-9]{1,4}\)|[a-zA-Z]\.)\s+(.+)$', stripped)
            subnum_match = re.match(r'^([0-9]{1,3}\.)\s+(.+)$', stripped)
            bullet_match = re.match(r'^(?:--|\[bullet\]|\[b\]|[-*•]\s+)\s*(.+)$', stripped, flags=re.IGNORECASE)
            if title_match:
                if in_ul:
                    html_parts.append('</ul>')
                    in_ul = False
                html_parts.append(f'<div style="text-align: center; font-size: 18px; font-weight: 700; text-decoration: underline; margin: 6px 0 12px 0;">{_fmt_inline(title_match.group(1))}</div>')
            elif center_match:
                if in_ul:
                    html_parts.append('</ul>')
                    in_ul = False
                html_parts.append(f'<div style="text-align: center; font-weight: 700; margin: 0 0 12px 0;">{_fmt_inline(center_match.group(1))}</div>')
            elif heading_match:
                if in_ul:
                    html_parts.append('</ul>')
                    in_ul = False
                html_parts.append(f'<div style="font-weight: 700; margin: 10px 0 4px 0;">{_fmt_inline(heading_match.group(1))}</div>')
            elif alpha_match:
                if in_ul:
                    html_parts.append('</ul>')
                    in_ul = False
                html_parts.append(
                    f'<div style="display: flex; align-items: flex-start; margin-left: 34px; margin-bottom: 11px;">'
                    f'<div style="width: 26px; flex-shrink: 0;">{escape(alpha_match.group(1))}</div>'
                    f'<div style="flex: 1; text-align: justify;">{_fmt_inline(alpha_match.group(2))}</div>'
                    f'</div>'
                )
            elif subnum_match:
                if in_ul:
                    html_parts.append('</ul>')
                    in_ul = False
                html_parts.append(
                    f'<div style="display: flex; align-items: flex-start; margin-left: 60px; margin-bottom: 8px;">'
                    f'<div style="width: 22px; flex-shrink: 0;">{escape(subnum_match.group(1))}</div>'
                    f'<div style="flex: 1; text-align: justify;">{_fmt_inline(subnum_match.group(2))}</div>'
                    f'</div>'
                )
            elif bullet_match:
                if not in_ul:
                    html_parts.append('<ul style="margin: 4px 0 10px 0; padding-left: 56px; list-style-type: disc;">')
                    in_ul = True
                html_parts.append(f'<li style="margin-bottom: 6px; text-align: justify;">{_fmt_inline(bullet_match.group(1))}</li>')
            else:
                if in_ul:
                    html_parts.append('</ul>')
                    in_ul = False
                html_parts.append(f'<p style="margin: 0 0 8px 0; text-align: justify;">{_fmt_inline(stripped)}</p>')
        if in_ul:
            html_parts.append('</ul>')
        return ''.join(html_parts)

    from quotation.models import TermsConditions
    amc_default_terms = []
    contract_terms = getattr(amc, 'terms_and_conditions', None)
    if isinstance(contract_terms, list) and len(contract_terms) > 0:
        for t in contract_terms:
            if not isinstance(t, dict):
                continue
            raw_name = (t.get('name') or '').strip()
            desc = t.get('description') or ''
            num_match = re.match(r'^([IVXLCDMivxlcdm]+\)|[0-9]+\))\s+(.+)$', raw_name)
            amc_default_terms.append({
                'id': t.get('id'),
                'name': raw_name,
                'hide_name': desc.lstrip().lower().startswith(('[pagebreak]', '[title]')),
                'heading_num': num_match.group(1) if num_match else '',
                'heading_title': num_match.group(2) if num_match else raw_name,
                'description': desc,
                'description_html': _fmt_term_desc(desc),
                'table_data': t.get('table_data'),
                'category_name': t.get('category_name') or '',
            })
    else:
        raw_amc_terms = (
            TermsConditions.objects.filter(is_active=True, is_default_amc=True)
            .select_related('category')
            .order_by('category__sort_order', 'sort_order', 'id')
        )
        for t in raw_amc_terms:
            raw_name = (t.name or '').strip()
            num_match = re.match(r'^([IVXLCDMivxlcdm]+\)|[0-9]+\))\s+(.+)$', raw_name)
            amc_default_terms.append({
                'id': t.id,
                'name': raw_name,
                'hide_name': (t.description or '').lstrip().lower().startswith(('[pagebreak]', '[title]')),
                'heading_num': num_match.group(1) if num_match else '',
                'heading_title': num_match.group(2) if num_match else raw_name,
                'description': t.description or '',
                'description_html': _fmt_term_desc(t.description or ''),
                'table_data': getattr(t, 'table_data', None),
                'category_name': t.category.name if t.category else '',
            })

    amc_custom_sections = []
    page1_notes_html = ''
    page1_extra_sections = []
    schedule_title = 'Schedule'
    schedule_subtitle = 'Operating & Safety Instructions for Car Parking Systems'
    raw_sections = getattr(amc, 'custom_sections', None)
    if isinstance(raw_sections, list) and len(raw_sections) > 0:
        for sec in raw_sections:
            if not isinstance(sec, dict):
                continue
            sec_key = (sec.get('section_key') or '').strip()
            placement = (sec.get('placement') or '').strip().lower()
            title = (sec.get('title') or '').strip()
            content = sec.get('content') or ''
            if isinstance(content, list):
                content_str = '\n'.join(f'-- {item}' for item in content if str(item).strip())
            else:
                content_str = str(content)
            if sec_key == 'schedule_header' or placement == 'schedule_meta':
                if title:
                    schedule_title = title
                if content_str.strip():
                    schedule_subtitle = content_str.strip()
                continue
            if sec_key == 'page1_notes':
                page1_notes_html = _fmt_term_desc(content_str)
                continue
            if placement == 'page1' or title.lower().startswith('page 1'):
                page1_extra_sections.append({
                    'title': title,
                    'content_html': _fmt_term_desc(content_str),
                })
                continue
            amc_custom_sections.append({
                'title': title,
                'type': sec.get('type') or 'text',
                'content_html': _fmt_term_desc(content_str),
                'table_data': sec.get('table_data'),
            })

    return {
        'amc': amc,
        'amc_default_terms': amc_default_terms,
        'amc_custom_sections': amc_custom_sections,
        'page1_notes_html': page1_notes_html,
        'page1_extra_sections': page1_extra_sections,
        'schedule_title': schedule_title,
        'schedule_subtitle': schedule_subtitle,
        'product_list': product_list,
        'selected_cycle': selected_cycle,
        'customer': cust,
        'customer_name': customer_name,
        'customer_address': customer_address,
        'project': amc.project,
        'site': amc.site,
        'site_address': site_address,
        'amc_no_display': amc_no_display,
        'contract_year_range': contract_year_range,
        'start_date': start_dt,
        'end_date': end_dt,
        'duration_months': duration_months,
        'duration_months_words': duration_months_words,
        'basic_amount': basic_amount,
        'gst_amount': gst_amount,
        'total_amount': total_amount,
        'total_amount_words': total_amount_words,
        'annual_value': basic_amount,
        'payment_frequency_display': pay_freq_disp,
        'payment_freq_text': payment_freq_text,
        'service_frequency_display': source.get_service_frequency_display() if hasattr(source, 'get_service_frequency_display') else amc.get_service_frequency_display(),
        'no_of_visits': getattr(source, 'no_of_visits', None) if getattr(source, 'no_of_visits', None) is not None else amc.no_of_visits,
        'status_display': source.get_status_display() if hasattr(source, 'get_status_display') else amc.get_status_display(),
        'cycles': cycles,
        'visits': visits,
        'logo_base64': logo_base64,
        'signature_base64': signature_base64,
        'stamp_base64': stamp_base64,
        'is_html_preview': False,
    }


def render_amc_html(amc, cycle_id=None):
    """Render standalone HTML preview for an AMC contract"""
    context = build_amc_pdf_context(amc, cycle_id=cycle_id)
    context['is_html_preview'] = True
    return render_to_string('pdf/amc_contract.html', context)


def generate_amc_pdf(amc, cycle_id=None):
    """Generate AMC contract PDF bytes using WeasyPrint"""
    if HTML is None:
        raise RuntimeError("WeasyPrint is not installed or unavailable on this system.")

    context = build_amc_pdf_context(amc, cycle_id=cycle_id)
    html_string = render_to_string('pdf/amc_contract.html', context)

    from weasyprint import default_url_fetcher

    def safe_url_fetcher(url, *args, **kwargs):
        if url.startswith('data:'):
            return default_url_fetcher(url, *args, **kwargs)
        return {'string': b'', 'mime_type': 'text/plain'}

    return HTML(string=html_string, url_fetcher=safe_url_fetcher).write_pdf()
