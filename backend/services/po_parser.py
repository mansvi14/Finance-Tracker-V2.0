import re
from datetime import datetime
from decimal import Decimal
import logging

logger = logging.getLogger(__name__)


def clean_number(value):
    """Convert string number to Decimal/float"""
    if not value: return None
    try:
        clean_val = str(value).replace(",", "").strip()
        return float(clean_val)
    except: return None

def extract_date(text):
    """Extract date from text"""
    patterns = [
        r'(\d{1,2}-[A-Za-z]{3}-\d{2,4})',
        r'(\d{1,2}/\d{1,2}/\d{2,4})',
        r'(\d{1,2}\s+[A-Za-z]{3}\s+\d{4})'
    ]
    for pattern in patterns:
        match = re.search(pattern, text)
        if match:
            date_str = match.group(1)
            # Try multiple common date formats to be layout-agnostic
            for fmt in ["%d-%b-%y", "%d-%b-%Y", "%d/%m/%y", "%d/%m/%Y", "%d %b %Y"]:
                try:
                    return datetime.strptime(date_str, fmt).date()
                except:
                    continue
    return None

def parse_po(text: str) -> dict:
    """Parse Purchase Order text using strict Section Splitting"""
    
    # Normalize text to fix OCR spacing issues
    # But keep newlines for list processing
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    full_text_lower = text.lower() # For anchor searching

    po = {
        "po_number": None, "po_date": None,
        "buyer_name": None, "buyer_address": None, "buyer_gstin": None,
        "supplier_name": None, "supplier_address": None, "supplier_gstin": None,
        "subtotal": None, "cgst": None, "sgst": None, "igst": None, "total_amount": None,
        "items": []
    }

    # 1️⃣ PO Number & Date
    for line in lines:
        if "POAM" in line or ("Voucher" in line and "/" in line):
            match = re.search(r'(POAM\S+|POAM\d+/\d+)', line)
            if match: po["po_number"] = match.group(1); break
    
    if not po["po_number"]: po["po_number"] = f"PO{datetime.now().strftime('%Y%m%d%H%M%S')}"

    for line in lines:
        if "dated" in line.lower() or "date" in line.lower():
            d = extract_date(line)
            if d: po["po_date"] = d; break

    # 2️⃣ SEPARATION LOGIC: Split entire text by "Supplier (Bill from)"
    # This is the fail-safe to ensure Buyer (Top) never leaks into Supplier (Bottom)
    
    # Locate anchor points
    supplier_anchor = "supplier (bill from)"
    if supplier_anchor not in full_text_lower:
        supplier_anchor = "supplier" # Fallback
        
    consignee_anchor = "consignee (ship to)"
    if consignee_anchor not in full_text_lower:
        consignee_anchor = "consignee"

    # Split lines into 'Buyer Region' and 'Supplier Region'
    buyer_lines = []
    supplier_lines = []
    
    current_section = "header"
    
    for line in lines:
        line_lower = line.lower()
        
        # Detect Transition to Supplier
        # Using strict startswith or specific phrase to avoid mid-line triggers
        if (
            "supplier (bill from)" in line_lower
            or (line_lower.startswith("supplier") and "name" not in line_lower)
            # Fallback for layouts that use "Sender" instead of "Supplier"
            or (line_lower.startswith("sender") and "name" not in line_lower)
        ):
            current_section = "supplier"
            continue
            
        # Detect Transition to Items
        if any(header in line_lower for header in ("description of goods", "quantity", "product code")) or re.search(
            r"\bs[il]\.?\s*no\b", line_lower
        ):
            current_section = "items"
            continue
            
        # Capture Logic
        if current_section == "header":
            # Looking for Buyer
            if "consignee" in line_lower or line_lower.startswith("invoice to") or line_lower.startswith("purchaser"):
                current_section = "buyer"  # found start of buyer
                continue
        elif current_section == "buyer":
            # We are in Buyer block (above Supplier)
            if "gstin" in line_lower:
                m = re.search(r'([0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1})', line)
                if m: po["buyer_gstin"] = m.group(1)
            elif "state name" not in line_lower:
                buyer_lines.append(line)
                
        elif current_section == "supplier":
            # We are in Supplier block
            if "gstin" in line_lower:
                m = re.search(r'([0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1})', line)
                if m: po["supplier_gstin"] = m.group(1)
            elif "state name" not in line_lower:
                supplier_lines.append(line)

    # 3️⃣ Assign Extracted Lines
    if buyer_lines:
        po["buyer_name"] = buyer_lines[0]
        # cleanup duplicate name in address
        addr = [l for l in buyer_lines[1:] if l.lower() != po["buyer_name"].lower()]
        po["buyer_address"] = ", ".join(addr[:3])

    if supplier_lines:
        po["supplier_name"] = supplier_lines[0]
        addr = [l for l in supplier_lines[1:] if l.lower() != po["supplier_name"].lower()]
        po["supplier_address"] = ", ".join(addr[:3]) # Limit lines

    # Fallback buyer/supplier detection for layouts without Consignee/Supplier blocks
    if not po["buyer_name"]:
        purchaser_block = []
        capture = False
        for line in lines:
            l = line.lower()
            if l.startswith("purchaser"):
                capture = True
                continue
            if capture and ("purchase order no" in l or "poam" in l):
                break
            if capture:
                purchaser_block.append(line)
        if purchaser_block:
            po["buyer_name"] = purchaser_block[0]
            po["buyer_address"] = ", ".join(purchaser_block[1:4])

    if not po["supplier_name"]:
        sender_block = []
        capture = False
        for line in lines:
            l = line.lower()
            if l.startswith("sender"):
                if capture and sender_block:
                    # stop at second Sender header
                    break
                capture = True
                continue
            if capture and ("si" in l and "no" in l):
                break
            if capture:
                sender_block.append(line)
        if sender_block:
            po["supplier_name"] = sender_block[0]
            po["supplier_address"] = ", ".join(sender_block[1:4])

    # Fallback GSTIN extraction if still missing
    gstins = re.findall(r'([0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z])', text)
    if gstins:
        if not po["buyer_gstin"]:
            po["buyer_gstin"] = gstins[0]
            logger.info(f"📝 Fallback: Assigned buyer GSTIN: {gstins[0]}")
        if len(gstins) > 1 and not po["supplier_gstin"]:
            po["supplier_gstin"] = gstins[1]
            logger.info(f"📝 Fallback: Assigned supplier GSTIN: {gstins[1]}")
    
    # Log final GSTIN assignments for debugging
    logger.info(f"🔍 PO Parser - Extracted GSTINs:")
    logger.info(f"   Buyer: {po['buyer_gstin']}")
    logger.info(f"   Supplier: {po['supplier_gstin']}")
    if po["buyer_gstin"] == po["supplier_gstin"] and po["buyer_gstin"]:
        logger.warning(f"⚠️ Parser extracted SAME GSTIN for both parties: {po['buyer_gstin']}")


    # 4️⃣ Financials & Items (Enhanced Pattern Matching)
    for idx, line in enumerate(lines):
        # Items - pattern 1: lines with "Nos" (original style)
        if re.search(r'\d+\.?\d*\s*nos', line, re.IGNORECASE):
            try:
                # Extract all numbers from the line
                numbers_in_line = re.findall(r'(\d+[,\d]*\.?\d*)', line)
                if len(numbers_in_line) < 2:
                    continue
                
                # Find quantity (the number before "Nos")
                qty_m = re.search(r'(\d+\.?\d*)\s*nos', line, re.IGNORECASE)
                if not qty_m: continue
                qty = clean_number(qty_m.group(1))
                
                # Extract description
                desc = line.split(qty_m.group(0))[0].strip()
                
                # Skip "Total" rows - these are summary rows, not line items
                if 'total' in desc.lower():
                    print(f"⚠️ Skipping Total row: {desc}")
                    continue
                
                # After "Nos", expect: Rate | per unit indicator | Amount
                # Pattern examples:
                # "60 Nos 145.00 Nos 8,700.00" -> rate=145, amount=8700
                # "60.00 Nos 8,700" -> only amount, calculate rate
                after_qty = line.split(qty_m.group(0), 1)[1] if qty_m.group(0) in line else ""
                remaining_nums = re.findall(r'(\d+[,\d]*\.?\d*)', after_qty)
                
                rate = None
                amount = None
                
                if len(remaining_nums) >= 2:
                    # Both rate and amount present
                    rate = clean_number(remaining_nums[0])
                    amount = clean_number(remaining_nums[-1])
                elif len(remaining_nums) == 1:
                    # Only one number - determine if it's rate or amount
                    num = clean_number(remaining_nums[0])
                    # If much larger than qty, it's amount
                    if num > qty * 50:  # Heuristic: amount is usually >> qty
                        amount = num
                        rate = amount / qty if qty else 0
                    else:
                        # Smaller number, likely rate
                        rate = num
                        amount = rate * qty
                else:
                    continue
                
                # Validation: Flag suspicious data
                if rate and abs(rate - qty) < 0.01:
                    print(f"⚠️ Warning: Rate={rate} equals Qty={qty} for '{desc}' - possible OCR error")
                
                po["items"].append({
                    "description": desc,
                    "hsn_sac": "94042190",
                    "quantity": qty,
                    "rate": rate,
                    "amount": amount,
                    "gst_rate": 18
                })
            except Exception as e:
                print(f"⚠️ Item parse error: {str(e)[:50]}")
                pass

        # Items - pattern 2: numeric-rich table line without "Nos" (e.g. Purchase Order2)
        elif not re.search(r'\bnos\b', line, re.IGNORECASE):
            try:
                line_clean = line.strip()
                lower = line_clean.lower()
                # Skip obvious non-item summary rows
                if any(x in lower for x in ["total", "logistic charges", "amount chargeable"]):
                    continue

                # Expect pattern like:
                # "1 FR-CP-BP1 ... Description ... 43 7191.0 309213.00 27829.17 27829.17 364871.34"
                m = re.match(
                    r'^\d+\s+\S+\s+(?P<desc>.+?)\s+(?P<qty>\d+)\s+(?P<rate>\d[0-9.,]*)\s+(?P<rest>.+)$',
                    line_clean
                )
                if not m:
                    continue

                desc = m.group("desc").strip()
                qty = clean_number(m.group("qty"))
                rate = clean_number(m.group("rate"))

                # In the remaining tail we typically have:
                # Taxable Value | SGST | CGST | Line Total
                # For DN, we want the Taxable Value as the line amount
                rest = m.group("rest")
                nums = re.findall(r'(\d+[,\d]*\.?\d*)', rest)
                amount = clean_number(nums[0]) if nums else None

                if amount is None and qty is not None and rate is not None:
                    amount = qty * rate

                po["items"].append({
                    "description": desc,
                    "hsn_sac": "94042190",
                    "quantity": qty,
                    "rate": rate,
                    "amount": amount,
                    "gst_rate": 18
                })
            except Exception as e:
                print(f"⚠️ Alt item parse error: {str(e)[:50]}")
                pass

        # Financials
        line_lower = line.lower()
        if "input cgst" in line_lower: 
            m = re.search(r'(\d+[,\d]*\.?\d+)', line)
            if m: po["cgst"] = clean_number(m.group(1))
        if "input sgst" in line_lower: 
            m = re.search(r'(\d+[,\d]*\.?\d+)', line)
            if m: po["sgst"] = clean_number(m.group(1))
        if "total" in line_lower:
            numbers = re.findall(r'(\d+[,\d]*\.?\d+)', line)
            # Layout 1: "Total ... Nos <amount>"
            if "nos" in line_lower:
                if numbers:
                    po["total_amount"] = clean_number(numbers[-1])
            # Layout 2: "Total 503 1447669.00 130290.21 130290.21 1708249.42"
            # Assume: [total_qty, subtotal, sgst, cgst, grand_total]
            elif len(numbers) >= 4:
                po["subtotal"] = clean_number(numbers[1])
                po["sgst"] = po["sgst"] or clean_number(numbers[2])
                po["cgst"] = po["cgst"] or clean_number(numbers[3])
                po["total_amount"] = po["total_amount"] or clean_number(numbers[-1])
            elif numbers and po["total_amount"] is None:
                po["total_amount"] = clean_number(numbers[-1])

    # Validation
    if po["items"]:
        items_subtotal = sum(x["amount"] for x in po["items"] if x.get("amount") is not None)
        # Prefer subtotal from Total line if available; otherwise derive from items
        if not po["subtotal"]:
            po["subtotal"] = items_subtotal
        # If total_amount missing, approximate as subtotal * 1.18
        if not po["total_amount"]:
            po["total_amount"] = po["subtotal"] * 1.18
        # If CGST/SGST missing, derive from subtotal assuming 18% GST split equally
        if po["subtotal"] is not None:
            if po["cgst"] is None:
                po["cgst"] = round(po["subtotal"] * 0.09, 2)
            if po["sgst"] is None:
                po["sgst"] = round(po["subtotal"] * 0.09, 2)
    
    return po
