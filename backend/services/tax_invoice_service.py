"""
Tax Invoice Business Logic Service
Handles invoice generation, validation, and number generation
"""
from decimal import Decimal
from datetime import datetime, date
from typing import Dict, Any, Optional
from sqlalchemy.orm import Session

from backend.models.tax_invoice import TaxInvoice
from backend.models.tax_invoice_item import TaxInvoiceItem
from backend.models.delivery_note import DeliveryNote


class TaxInvoiceService:
    
    @staticmethod
    def generate_invoice_number(db: Session, prefix: str = "RDS-26") -> str:
        """
        Generate unique invoice number
        Format: RDS-26/XXXX (auto-increment)
        """
        # Get the latest invoice number with this prefix
        latest = db.query(TaxInvoice).filter(
            TaxInvoice.invoice_number.like(f"{prefix}/%")
        ).order_by(TaxInvoice.invoice_number.desc()).first()
        
        if latest:
            # Extract the number part and increment
            try:
                last_num = int(latest.invoice_number.split('/')[-1])
                new_num = last_num + 1
            except (ValueError, IndexError):
                new_num = 1
        else:
            new_num = 1
        
        return f"{prefix}/{new_num:04d}"
    
    @staticmethod
    def validate_duplicate_invoice(
        db: Session,
        invoice_number: Optional[str] = None,
        dn_id: Optional[int] = None
    ) -> Dict[str, Any]:
        """
        Check for duplicate invoices
        Returns: {is_duplicate: bool, reason: str}
        """
        # Check invoice number uniqueness
        if invoice_number:
            existing = db.query(TaxInvoice).filter(
                TaxInvoice.invoice_number == invoice_number
            ).first()
            if existing:
                return {
                    "is_duplicate": True,
                    "reason": f"Invoice number {invoice_number} already exists"
                }
        
        # Check if DN already has an invoice
        if dn_id:
            existing = db.query(TaxInvoice).filter(
                TaxInvoice.linked_dn_id == dn_id
            ).first()
            if existing:
                return {
                    "is_duplicate": True,
                    "reason": f"Delivery Note already has an invoice: {existing.invoice_number}",
                    "existing_invoice_id": existing.id
                }
        
        return {"is_duplicate": False}
    
    @staticmethod
    def calculate_totals(items: list) -> Dict[str, Decimal]:
        """
        Calculate subtotal, taxes, and total amount
        """
        subtotal = Decimal('0.00')
        cgst_total = Decimal('0.00')
        sgst_total = Decimal('0.00')
        igst_total = Decimal('0.00')
        
        for item in items:
            amount = Decimal(str(item.get('amount', 0)))
            subtotal += amount
            
            gst_rate = Decimal(str(item.get('gst_rate', 0)))
            
            # Assuming intra-state (CGST + SGST)
            # For inter-state, use IGST
            if gst_rate > 0:
                tax_amount = (amount * gst_rate) / Decimal('100')
                cgst_total += tax_amount / Decimal('2')
                sgst_total += tax_amount / Decimal('2')
        
        total = subtotal + cgst_total + sgst_total + igst_total
        
        return {
            "subtotal": subtotal,
            "cgst": cgst_total,
            "sgst": sgst_total,
            "igst": igst_total,
            "total_amount": total
        }
    
    @staticmethod
    def convert_amount_to_words(amount: Decimal) -> str:
        """
        Convert numeric amount to words (Indian numbering system)
        """
        # Simplified version - you can enhance this
        ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"]
        tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"]
        teens = ["Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", 
                 "Sixteen", "Seventeen", "Eighteen", "Nineteen"]
        
        def convert_below_thousand(n):
            if n == 0:
                return ""
            elif n < 10:
                return ones[n]
            elif n < 20:
                return teens[n - 10]
            elif n < 100:
                return tens[n // 10] + (" " + ones[n % 10] if n % 10 != 0 else "")
            else:
                return ones[n // 100] + " Hundred" + (" " + convert_below_thousand(n % 100) if n % 100 != 0 else "")
        
        amount_int = int(amount)
        paise = int((amount - amount_int) * 100)
        
        if amount_int == 0:
            return "Zero Rupees Only"
        
        # Indian numbering: crores, lakhs, thousands, hundreds
        crores = amount_int // 10000000
        lakhs = (amount_int % 10000000) // 100000
        thousands = (amount_int % 100000) // 1000
        hundreds = amount_int % 1000
        
        result = []
        
        if crores > 0:
            result.append(convert_below_thousand(crores) + " Crore")
        if lakhs > 0:
            result.append(convert_below_thousand(lakhs) + " Lakh")
        if thousands > 0:
            result.append(convert_below_thousand(thousands) + " Thousand")
        if hundreds > 0:
            result.append(convert_below_thousand(hundreds))
        
        words = " ".join(result) + " Rupees"
        
        if paise > 0:
            words += " and " + convert_below_thousand(paise) + " Paise"
        
        return words + " Only"
    
    @staticmethod
    def create_tax_invoice_from_dn(
        db: Session,
        dn_id: int,
        invoice_number: Optional[str] = None,
        invoice_date: Optional[date] = None,
        declaration: Optional[str] = None
    ) -> TaxInvoice:
        """
        Create Tax Invoice from Delivery Note
        Copies all data from DN, only changes invoice number and declaration
        """
        # Get DN
        dn = db.query(DeliveryNote).filter(DeliveryNote.id == dn_id).first()
        if not dn:
            raise ValueError(f"Delivery Note {dn_id} not found")
        
        # Generate invoice number if not provided
        if not invoice_number:
            invoice_number = TaxInvoiceService.generate_invoice_number(db)
        
        # Validate duplicates
        validation = TaxInvoiceService.validate_duplicate_invoice(
            db, invoice_number=invoice_number, dn_id=dn_id
        )
        if validation["is_duplicate"]:
            raise ValueError(validation["reason"])
        
        # Set default declaration
        if not declaration:
            declaration = "We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct."
        
        # Create Tax Invoice (exact copy from DN)
        tax_invoice = TaxInvoice(
            invoice_number=invoice_number,
            invoice_date=invoice_date or date.today(),
            linked_dn_id=dn.id,
            dn_number=dn.dn_number,
            dn_date=dn.dn_date,
            po_number=dn.po_number,
            po_date=dn.po_date,
            
            # Buyer details
            buyer_name=dn.buyer_name,
            buyer_address=dn.buyer_address,
            buyer_gstin=dn.buyer_gstin,
            
            # Supplier details
            supplier_name=dn.supplier_name,
            supplier_address=dn.supplier_address,
            supplier_gstin=dn.supplier_gstin,
            supplier_state=dn.supplier_state,
            supplier_state_code=dn.supplier_state_code,
            
            # Transport details
            dispatch_doc_no=dn.dispatch_doc_no,
            dispatch_through=dn.dispatch_through,
            destination=dn.destination,
            terms_of_delivery=dn.terms_of_delivery,
            transport_mode=dn.transport_mode,
            vehicle_number=dn.vehicle_number,
            
            # Financial details
            subtotal=dn.subtotal,
            cgst=dn.cgst,
            sgst=dn.sgst,
            igst=dn.igst,
            total_amount=dn.total_amount,
            total_quantity=dn.total_quantity,
            
            # Invoice specific
            declaration=declaration,
            status="draft"
        )
        
        # Convert amount to words
        if tax_invoice.total_amount:
            tax_invoice.amount_in_words = TaxInvoiceService.convert_amount_to_words(
                tax_invoice.total_amount
            )
        
        db.add(tax_invoice)
        db.flush()  # Get the ID
        
        # Copy all items from DN (exact copy, no transformation)
        for dn_item in dn.items:
            invoice_item = TaxInvoiceItem(
                invoice_id=tax_invoice.id,
                description=dn_item.description,
                hsn_sac=dn_item.hsn_sac,
                gst_rate=dn_item.gst_rate,
                quantity=dn_item.quantity,
                rate=dn_item.rate,
                amount=dn_item.amount
            )
            db.add(invoice_item)
        
        db.commit()
        db.refresh(tax_invoice)
        
        return tax_invoice
