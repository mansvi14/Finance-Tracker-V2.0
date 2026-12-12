from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models.delivery_note import DeliveryNote
from backend.models.delivery_note_item import DeliveryNoteItem
from backend.services.dn_generator import create_dn_from_po
from pydantic import BaseModel
from typing import List, Optional
from decimal import Decimal
from datetime import date

router = APIRouter(tags=["Delivery Notes"])

# Pydantic schemas
class DNItemSchema(BaseModel):
    id: Optional[int] = None
    description: Optional[str] = None
    hsn_sac: Optional[str] = None
    gst_rate: Optional[Decimal] = None
    quantity: Optional[Decimal] = None
    rate: Optional[Decimal] = None
    amount: Optional[Decimal] = None

    class Config:
        from_attributes = True

class DNSchema(BaseModel):
    id: int
    dn_number: str
    dn_date: Optional[date] = None
    po_id: int
    po_number: str
    po_date: Optional[date] = None
    buyer_name: Optional[str] = None
    buyer_address: Optional[str] = None
    buyer_gstin: Optional[str] = None
    supplier_name: Optional[str] = None
    supplier_address: Optional[str] = None
    supplier_gstin: Optional[str] = None
    supplier_state: Optional[str] = None
    supplier_state_code: Optional[str] = None
    dispatch_doc_no: Optional[str] = None
    dispatch_through: Optional[str] = None
    destination: Optional[str] = None
    terms_of_delivery: Optional[str] = None
    subtotal: Optional[Decimal] = None
    cgst: Optional[Decimal] = None
    sgst: Optional[Decimal] = None
    igst: Optional[Decimal] = None
    total_amount: Optional[Decimal] = None
    total_quantity: Optional[Decimal] = None
    status: str
    items: List[DNItemSchema] = []

    class Config:
        from_attributes = True

class DNUpdateSchema(BaseModel):
    dn_date: Optional[date] = None
    buyer_name: Optional[str] = None
    buyer_address: Optional[str] = None
    buyer_gstin: Optional[str] = None
    supplier_name: Optional[str] = None
    supplier_address: Optional[str] = None
    supplier_gstin: Optional[str] = None
    dispatch_doc_no: Optional[str] = None
    dispatch_through: Optional[str] = None
    destination: Optional[str] = None
    terms_of_delivery: Optional[str] = None
    subtotal: Optional[Decimal] = None
    cgst: Optional[Decimal] = None
    sgst: Optional[Decimal] = None
    igst: Optional[Decimal] = None
    total_amount: Optional[Decimal] = None
    total_quantity: Optional[Decimal] = None
    status: Optional[str] = None
    items: Optional[List[DNItemSchema]] = None


@router.get("/", response_model=List[DNSchema])
def list_delivery_notes(db: Session = Depends(get_db)):
    """Get all delivery notes"""
    dns = db.query(DeliveryNote).order_by(DeliveryNote.created_at.desc()).all()
    return dns


@router.get("/{dn_id}", response_model=DNSchema)
def get_delivery_note(dn_id: int, db: Session = Depends(get_db)):
    """Get single delivery note by ID"""
    dn = db.query(DeliveryNote).filter(DeliveryNote.id == dn_id).first()
    if not dn:
        raise HTTPException(status_code=404, detail="Delivery Note not found")
    return dn


@router.post("/from-po/{po_id}")
def generate_dn_from_po(po_id: int, db: Session = Depends(get_db)):
    """Generate delivery note from purchase order"""
    try:
        dn_id = create_dn_from_po(db, po_id)
        return {"dn_id": dn_id, "message": "Delivery Note generated successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/{dn_id}", response_model=DNSchema)
def update_delivery_note(dn_id: int, dn_update: DNUpdateSchema, db: Session = Depends(get_db)):
    """Update delivery note (from preview page edits)"""
    dn = db.query(DeliveryNote).filter(DeliveryNote.id == dn_id).first()
    if not dn:
        raise HTTPException(status_code=404, detail="Delivery Note not found")

    # Update DN fields
    update_data = dn_update.dict(exclude_unset=True, exclude={"items"})
    for field, value in update_data.items():
        setattr(dn, field, value)

    # Update items if provided
    if dn_update.items is not None:
        # Delete existing items
        db.query(DeliveryNoteItem).filter(DeliveryNoteItem.dn_id == dn_id).delete()
        
        # Add new items
        for item_data in dn_update.items:
            item = DeliveryNoteItem(
                dn_id=dn_id,
                description=item_data.description,
                hsn_sac=item_data.hsn_sac,
                gst_rate=item_data.gst_rate,
                quantity=item_data.quantity,
                rate=item_data.rate,
                amount=item_data.amount
            )
            db.add(item)

    db.commit()
    db.refresh(dn)
    return dn


@router.delete("/{dn_id}")
def delete_delivery_note(dn_id: int, db: Session = Depends(get_db)):
    """Delete delivery note and all related items permanently"""
    dn = db.query(DeliveryNote).filter(DeliveryNote.id == dn_id).first()
    if not dn:
        raise HTTPException(status_code=404, detail="Delivery Note not found")
    
    # Delete all related items first (cascade delete)
    db.query(DeliveryNoteItem).filter(DeliveryNoteItem.dn_id == dn_id).delete()
    
    # Delete the delivery note
    db.delete(dn)
    db.commit()
    return {"message": "Delivery Note deleted successfully"}
