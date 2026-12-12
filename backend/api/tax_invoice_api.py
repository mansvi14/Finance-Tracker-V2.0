from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models.tax_invoice import TaxInvoice
from backend.models.tax_invoice_item import TaxInvoiceItem
from backend.models.delivery_note import DeliveryNote
from backend.services.tax_invoice_service import TaxInvoiceService
from pydantic import BaseModel
from typing import List, Optional
from decimal import Decimal
from datetime import date

router = APIRouter(tags=["Tax Invoice"])

# Pydantic schemas
class InvoiceItemSchema(BaseModel):
    id: Optional[int] = None
    description: Optional[str] = None
    hsn_sac: Optional[str] = None
    gst_rate: Optional[Decimal] = None
    quantity: Optional[Decimal] = None
    rate: Optional[Decimal] = None
    per: Optional[str] = None
    amount: Optional[Decimal] = None

    class Config:
        from_attributes = True

class TaxInvoiceSchema(BaseModel):
    id: int
    invoice_number: str
    invoice_date: Optional[date] = None
    linked_dn_id: int
    dn_number: str
    dn_date: Optional[date] = None
    po_number: Optional[str] = None
    po_date: Optional[date] = None
    buyer_name: Optional[str] = None
    buyer_address: Optional[str] = None
    buyer_gstin: Optional[str] = None
    consignee_name: Optional[str] = None
    consignee_address: Optional[str] = None
    consignee_gstin: Optional[str] = None
    supplier_name: Optional[str] = None
    supplier_address: Optional[str] = None
    supplier_gstin: Optional[str] = None
    dispatch_doc_no: Optional[str] = None
    dispatch_through: Optional[str] = None
    destination: Optional[str] = None
    terms_of_delivery: Optional[str] = None
    terms_of_payment: Optional[str] = None
    subtotal: Optional[Decimal] = None
    cgst: Optional[Decimal] = None
    sgst: Optional[Decimal] = None
    igst: Optional[Decimal] = None
    round_off: Optional[Decimal] = None
    total_amount: Optional[Decimal] = None
    total_quantity: Optional[Decimal] = None
    amount_in_words: Optional[str] = None
    declaration: Optional[str] = None
    status: str
    items: List[InvoiceItemSchema] = []

    class Config:
        from_attributes = True

class InvoiceCreateRequest(BaseModel):
    dn_id: int
    invoice_number: Optional[str] = None
    invoice_date: Optional[date] = None
    declaration: Optional[str] = None

class InvoiceUpdateSchema(BaseModel):
    invoice_date: Optional[date] = None
    buyer_name: Optional[str] = None
    buyer_address: Optional[str] = None
    buyer_gstin: Optional[str] = None
    consignee_name: Optional[str] = None
    consignee_address: Optional[str] = None
    supplier_name: Optional[str] = None
    supplier_address: Optional[str] = None
    dispatch_doc_no: Optional[str] = None
    dispatch_through: Optional[str] = None
    destination: Optional[str] = None
    terms_of_delivery: Optional[str] = None
    terms_of_payment: Optional[str] = None
    declaration: Optional[str] = None
    subtotal: Optional[Decimal] = None
    cgst: Optional[Decimal] = None
    sgst: Optional[Decimal] = None
    igst: Optional[Decimal] = None
    total_amount: Optional[Decimal] = None
    status: Optional[str] = None
    items: Optional[List[InvoiceItemSchema]] = None


# Get all tax invoices (for list page)
@router.get("/", response_model=List[TaxInvoiceSchema])
def list_tax_invoices(db: Session = Depends(get_db)):
    """Get all tax invoices"""
    invoices = db.query(TaxInvoice).order_by(TaxInvoice.created_at.desc()).all()
    return invoices


# Get single tax invoice by ID
@router.get("/{invoice_id}", response_model=TaxInvoiceSchema)
def get_tax_invoice(invoice_id: int, db: Session = Depends(get_db)):
    """Get single tax invoice by ID"""
    invoice = db.query(TaxInvoice).filter(TaxInvoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Tax Invoice not found")
    return invoice


# Check if DN has an invoice
@router.get("/by-dn/{dn_id}")
def get_invoice_by_dn(dn_id: int, db: Session = Depends(get_db)):
    """Check if Delivery Note has a Tax Invoice"""
    invoice = db.query(TaxInvoice).filter(TaxInvoice.linked_dn_id == dn_id).first()
    if not invoice:
        return {"exists": False, "message": "No Tax Invoice found for this DN"}
    
    return {
        "exists": True,
        "invoice_id": invoice.id,
        "invoice_number": invoice.invoice_number,
        "invoice_date": invoice.invoice_date.isoformat() if invoice.invoice_date else None
    }


# Generate invoice from DN (main creation endpoint)
@router.post("/from-dn", response_model=TaxInvoiceSchema)
def create_invoice_from_dn(request: InvoiceCreateRequest, db: Session = Depends(get_db)):
    """
    Create Tax Invoice from Delivery Note
    Copies all data from DN, only changes invoice number and declaration
    """
    try:
        # ✅ Check for duplicate - invoice already exists for this DN
        existing_invoice = db.query(TaxInvoice).filter(
            TaxInvoice.linked_dn_id == request.dn_id
        ).first()
        
        if existing_invoice:
            raise HTTPException(
                status_code=409,
                detail={
                    "error": "duplicate_invoice",
                    "message": "Tax Invoice Already Generated",
                    "invoice_id": existing_invoice.id,
                    "invoice_number": existing_invoice.invoice_number,
                    "dn_id": request.dn_id
                }
            )
        
        # Create new invoice
        invoice = TaxInvoiceService.create_tax_invoice_from_dn(
            db=db,
            dn_id=request.dn_id,
            invoice_number=request.invoice_number,
            invoice_date=request.invoice_date,
            declaration=request.declaration
        )
        return invoice
    except HTTPException:
        # Re-raise HTTP exceptions (including our 409)
        raise
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Update tax invoice
@router.put("/{invoice_id}", response_model=TaxInvoiceSchema)
def update_tax_invoice(invoice_id: int, invoice_update: InvoiceUpdateSchema, db: Session = Depends(get_db)):
    """Update tax invoice (from preview page edits)"""
    invoice = db.query(TaxInvoice).filter(TaxInvoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Tax Invoice not found")

    # Update invoice fields
    update_data = invoice_update.dict(exclude_unset=True, exclude={"items"})
    for field, value in update_data.items():
        setattr(invoice, field, value)

    # Update items if provided
    if invoice_update.items is not None:
        # Delete existing items
        db.query(TaxInvoiceItem).filter(TaxInvoiceItem.invoice_id == invoice_id).delete()
        
        # Add new items
        for item_data in invoice_update.items:
            item = TaxInvoiceItem(
                invoice_id=invoice_id,
                description=item_data.description,
                hsn_sac=item_data.hsn_sac,
                gst_rate=item_data.gst_rate,
                quantity=item_data.quantity,
                rate=item_data.rate,
                per=item_data.per,
                amount=item_data.amount
            )
            db.add(item)
    
    # Recalculate amount in words if total changed
    if invoice.total_amount:
        invoice.amount_in_words = TaxInvoiceService.convert_amount_to_words(invoice.total_amount)

    db.commit()
    db.refresh(invoice)
    return invoice


# Delete tax invoice
@router.delete("/{invoice_id}")
def delete_tax_invoice(invoice_id: int, db: Session = Depends(get_db)):
    """Delete tax invoice and all related items"""
    invoice = db.query(TaxInvoice).filter(TaxInvoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Tax Invoice not found")
    
    # Delete all related items (cascade delete)
    db.query(TaxInvoiceItem).filter(TaxInvoiceItem.invoice_id == invoice_id).delete()
    
    # Delete the invoice
    db.delete(invoice)
    db.commit()
    return {"message": "Tax Invoice deleted successfully"}


# Generate next invoice number
@router.get("/utils/next-number")
def get_next_invoice_number(prefix: str = "RDS-26", db: Session = Depends(get_db)):
    """Get the next available invoice number"""
    next_number = TaxInvoiceService.generate_invoice_number(db, prefix)
    return {"next_invoice_number": next_number}


# Validate invoice (check duplicates)
@router.post("/validate")
def validate_invoice(invoice_number: Optional[str] = None, dn_id: Optional[int] = None, db: Session = Depends(get_db)):
    """Validate invoice for duplicates"""
    result = TaxInvoiceService.validate_duplicate_invoice(db, invoice_number, dn_id)
    return result


# Download invoice as PDF
@router.get("/{invoice_id}/pdf")
def download_invoice_pdf(invoice_id: int, db: Session = Depends(get_db)):
    """Download tax invoice as PDF"""
    from fastapi.responses import StreamingResponse
    from backend.services.invoice_pdf_service import generate_invoice_pdf
    
    # Get invoice data
    invoice = db.query(TaxInvoice).filter(TaxInvoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Tax Invoice not found")
    
    # Convert to dict for PDF generation
    invoice_dict = {
        'invoice_number': invoice.invoice_number,
        'invoice_date': invoice.invoice_date,
        'dn_number': invoice.dn_number,
        'dn_date': invoice.dn_date,
        'po_number': invoice.po_number,
        'po_date': invoice.po_date,
        'buyer_name': invoice.buyer_name,
        'buyer_address': invoice.buyer_address,
        'buyer_gstin': invoice.buyer_gstin,
        'consignee_name': invoice.consignee_name,
        'consignee_address': invoice.consignee_address,
        'supplier_name': invoice.supplier_name,
        'supplier_address': invoice.supplier_address,
        'supplier_gstin': invoice.supplier_gstin,
        'dispatch_doc_no': invoice.dispatch_doc_no,
        'dispatch_through': invoice.dispatch_through,
        'destination': invoice.destination,
        'terms_of_delivery': invoice.terms_of_delivery,
        'terms_of_payment': invoice.terms_of_payment,
        'subtotal': invoice.subtotal,
        'cgst': invoice.cgst,
        'sgst': invoice.sgst,
        'igst': invoice.igst,
        'round_off': invoice.round_off,
        'total_amount': invoice.total_amount,
        'amount_in_words': invoice.amount_in_words,
        'declaration': invoice.declaration,
        'items': [
            {
                'description': item.description,
                'hsn_sac': item.hsn_sac,
                'gst_rate': item.gst_rate,
                'quantity': item.quantity,
                'rate': item.rate,
                'per': item.per,
                'amount': item.amount
            }
            for item in invoice.items
        ]
    }
    
    # Generate PDF
    pdf_buffer = generate_invoice_pdf(invoice_dict)
    
    # Return as downloadable file
    return StreamingResponse(
        pdf_buffer,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename=Invoice_{invoice.invoice_number.replace('/', '_')}.pdf"
        }
    )
