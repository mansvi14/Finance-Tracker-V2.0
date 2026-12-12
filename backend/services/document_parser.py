from backend.services.parser_utils import safe_regex, safe_block
import re

def detect_type(text):
    t = text.lower()
    if "delivery note" in t or "delivery challan" in t:
        return "DELIVERY_NOTE"
    if "purchase order" in t or re.search(r'\bpo[a-z0-9/]+\b', t):
        return "PURCHASE_ORDER"
    if "invoice" in t:
        return "INVOICE"
    return "UNKNOWN"

def parse_party(block):
    if not block:
        return None

    return {
        "raw": block,
        "name": safe_regex(r'\n([A-Za-z].+)', block),
        "gstin": safe_regex(r'GSTIN\/UIN\s*:\s*([A-Z0-9]+)', block),
        "state": safe_regex(r'State Name\s*:\s*(.*?),', block),
        "state_code": safe_regex(r'Code\s*:\s*(\d+)', block),
        "email": safe_regex(r'(E-Mail|e-mail)\s*:\s*(.*)', block, 2),
        "address": safe_regex(r'\n(.+?)GSTIN', block)
    }

def parse_items(text):
    items = []
    pattern = re.compile(
        r'(?P<desc>[A-Za-z][A-Za-z\s\-]+?)\s+(?P<qty>\d+)\sNos\s+(?P<rate>\d+\.\d{2})\sNos\s+(?P<amount>[\d,]+\.\d{2})'
    )

    for m in pattern.finditer(text):
        items.append({
            "description": m.group("desc"),
            "quantity": int(m.group("qty")),
            "rate": float(m.group("rate")),
            "amount": float(m.group("amount").replace(",", ""))
        })
    return items

def parse_totals(text):
    return {
        "cgst": safe_regex(r'Input CGST\s*([\d,]+\.\d{2})', text),
        "sgst": safe_regex(r'Input SGST\s*([\d,]+\.\d{2})', text),
        "grand_total": safe_regex(r'₹\s*([\d,]+\.\d{2})', text)
    }

def parse_document(text):
    return {
        "document_type": detect_type(text),
        "invoice_to": parse_party(safe_block(text, "Invoice To", ["Consignee", "Supplier"])),
        "consignee": parse_party(safe_block(text, "Consignee", ["Supplier"])),
        "supplier": parse_party(safe_block(text, "Supplier", ["Voucher", "Description"])),
        "items": parse_items(text),
        "totals": parse_totals(text),
        "raw_text": text
    }
