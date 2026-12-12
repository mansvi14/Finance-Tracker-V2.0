from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_RIGHT, TA_LEFT
from io import BytesIO
from decimal import Decimal

def generate_invoice_pdf(invoice_data: dict) -> BytesIO:
    """
    Generate a professional Tax Invoice PDF matching the template
    """
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, 
                           rightMargin=10*mm, leftMargin=10*mm,
                           topMargin=10*mm, bottomMargin=10*mm)
    
    elements = []
    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=18,
        textColor=colors.black,
        spaceAfter=10,
        alignment=TA_CENTER,
        fontName='Helvetica-Bold'
    )
    
    header_style = ParagraphStyle(
        'HeaderStyle',
        parent=styles['Normal'],
        fontSize=9,
        fontName='Helvetica-Bold'
    )
    
    normal_style = ParagraphStyle(
        'NormalStyle',
        parent=styles['Normal'],
        fontSize=9,
        fontName='Helvetica'
    )
    
    # Title
    elements.append(Paragraph("Tax Invoice", title_style))
    elements.append(Spacer(1, 5*mm))
    
    # Invoice Details Grid
    invoice_details = [
        ['Invoice No.', invoice_data.get('invoice_number', ''), 'Dated', format_date(invoice_data.get('invoice_date'))],
        ['Delivery Note No.', invoice_data.get('dn_number', ''), 'Mode/Terms of Payment', invoice_data.get('terms_of_payment', 'N/A')],
        ['Reference No. & Date', f"{invoice_data.get('po_number', '')} dt. {format_date(invoice_data.get('po_date'))}", 'Other References', ''],
        ['Buyer\'s Order No.', invoice_data.get('po_number', ''), 'Dated', format_date(invoice_data.get('po_date'))],
        ['Dispatch Doc No.', invoice_data.get('dispatch_doc_no', invoice_data.get('dn_number', '')), 'Delivery Note Date', format_date(invoice_data.get('dn_date'))],
        ['Dispatched through', invoice_data.get('dispatch_through', 'By Road'), 'Destination', invoice_data.get('destination', '')],
    ]
    
    details_table = Table(invoice_details, colWidths=[45*mm, 45*mm, 45*mm, 45*mm])
    details_table.setStyle(TableStyle([
        ('GRID', (0, 0), (-1, -1), 0.5, colors.black),
        ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -1), 8),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LEFTPADDING', (0, 0), (-1, -1), 3),
        ('RIGHTPADDING', (0, 0), (-1, -1), 3),
        ('TOPPADDING', (0, 0), (-1, -1), 3),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
    ]))
    elements.append(details_table)
    elements.append(Spacer(1, 3*mm))
    
    # Supplier and Buyer
    party_data = [
        [
            Paragraph(f"<b>{invoice_data.get('supplier_name', '')}</b><br/>{invoice_data.get('supplier_address', '')}<br/>GSTIN: {invoice_data.get('supplier_gstin', '')}", normal_style),
            Paragraph(f"<b>Buyer (Bill to)</b><br/>{invoice_data.get('buyer_name', '')}<br/>{invoice_data.get('buyer_address', '')}<br/>GSTIN: {invoice_data.get('buyer_gstin', '')}", normal_style)
        ]
    ]
    
    party_table = Table(party_data, colWidths=[90*mm, 90*mm])
    party_table.setStyle(TableStyle([
        ('GRID', (0, 0), (-1, -1), 0.5, colors.black),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LEFTPADDING', (0, 0), (-1, -1), 5),
        ('RIGHTPADDING', (0, 0), (-1, -1), 5),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
    ]))
    elements.append(party_table)
    elements.append(Spacer(1, 3*mm))
    
    # Items Table
    items_header = ['Sl\nNo.', 'Description of Goods', 'HSN/SAC', 'GST\nRate', 'Quantity', 'Rate', 'per', 'Amount']
    items_data = [items_header]
    
    for idx, item in enumerate(invoice_data.get('items', []), 1):
        items_data.append([
            str(idx),
            item.get('description', ''),
            item.get('hsn_sac', ''),
            f"{item.get('gst_rate', 0)}%",
            format_amount(item.get('quantity', 0)),
            format_amount(item.get('rate', 0)),
            item.get('per', 'nos'),
            format_amount(item.get('amount', 0))
        ])
    
    # Total row
    items_data.append(['', '', '', '', '', '', 'Total', f"₹ {format_amount(invoice_data.get('subtotal', 0))}"])
    
    items_table = Table(items_data, colWidths=[10*mm, 60*mm, 20*mm, 15*mm, 20*mm, 20*mm, 15*mm, 20*mm])
    items_table.setStyle(TableStyle([
        ('GRID', (0, 0), (-1, -1), 0.5, colors.black),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 8),
        ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),
        ('ALIGN', (0, 0), (0, -1), 'CENTER'),
        ('ALIGN', (2, 0), (-1, -1), 'CENTER'),
        ('ALIGN', (-1, 1), (-1, -1), 'RIGHT'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('FONTNAME', (0, -1), (-1, -1), 'Helvetica-Bold'),
    ]))
    elements.append(items_table)
    elements.append(Spacer(1, 3*mm))
    
    # Tax Summary
    tax_data = [
        [
            Paragraph(f"<b>Amount Chargeable (in words)</b><br/>{invoice_data.get('amount_in_words', 'INR Zero Only')}", normal_style),
            ''
        ]
    ]
    
    # Add tax rows
    tax_breakdown = []
    cgst = invoice_data.get('cgst') or 0
    sgst = invoice_data.get('sgst') or 0
    igst = invoice_data.get('igst') or 0
    round_off = invoice_data.get('round_off') or 0
    
    if cgst > 0:
        tax_breakdown.append(['C GST', f"₹ {format_amount(cgst)}"])
    if sgst > 0:
        tax_breakdown.append(['S GST', f"₹ {format_amount(sgst)}"])
    if igst > 0:
        tax_breakdown.append(['I GST', f"₹ {format_amount(igst)}"])
    if round_off != 0:
        tax_breakdown.append(['Round Off', format_amount(round_off)])
    tax_breakdown.append(['Total', f"₹ {format_amount(invoice_data.get('total_amount', 0))}"])
    
    # Create nested table for tax breakdown
    tax_table_inner = Table(tax_breakdown, colWidths=[45*mm, 45*mm])
    tax_table_inner.setStyle(TableStyle([
        ('GRID', (0, 0), (-1, -1), 0.5, colors.black),
        ('FONTSIZE', (0, 0), (-1, -1), 8),
        ('ALIGN', (1, 0), (1, -1), 'RIGHT'),
        ('FONTNAME', (0, -1), (-1, -1), 'Helvetica-Bold'),
    ]))
    
    tax_data[0][1] = tax_table_inner
    
    tax_summary_table = Table(tax_data, colWidths=[90*mm, 90*mm])
    tax_summary_table.setStyle(TableStyle([
        ('GRID', (0, 0), (-1, -1), 0.5, colors.black),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LEFTPADDING', (0, 0), (0, 0), 5),
    ]))
    elements.append(tax_summary_table)
    elements.append(Spacer(1, 3*mm))
    
    # Declaration
    declaration_text = invoice_data.get('declaration', 'We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.')
    elements.append(Paragraph(f"<b>Declaration</b><br/>{declaration_text}", normal_style))
    elements.append(Spacer(1, 10*mm))
    
    # Signature
    sig_data = [
        ['Receiver\'s Signature', f"for {invoice_data.get('supplier_name', '')}<br/><br/><br/>Authorised Signatory"]
    ]
    sig_table = Table(sig_data, colWidths=[90*mm, 90*mm])
    sig_table.setStyle(TableStyle([
        ('GRID', (0, 0), (-1, -1), 0.5, colors.black),
        ('FONTSIZE', (0, 0), (-1, -1), 8),
        ('ALIGN', (1, 0), (1, 0), 'RIGHT'),
        ('VALIGN', (0, 0), (-1, -1), 'BOTTOM'),
        ('LEFTPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
    ]))
    elements.append(sig_table)
    elements.append(Spacer(1, 3*mm))
    
    # Computer Generated
    elements.append(Paragraph("<i>This is a Computer Generated Invoice</i>", 
                             ParagraphStyle('center', parent=normal_style, alignment=TA_CENTER, fontSize=8)))
    
    # Build PDF
    doc.build(elements)
    buffer.seek(0)
    return buffer

def format_date(date_val):
    """Format date for display"""
    if not date_val:
        return ''
    if isinstance(date_val, str):
        return date_val
    return date_val.strftime('%d-%m-%Y')

def format_amount(amount):
    """Format amount for display"""
    if not amount:
        return '0.00'
    if isinstance(amount, (int, float, Decimal)):
        return f"{float(amount):.2f}"
    return str(amount)
