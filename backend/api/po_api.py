from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models.purchase_order import PurchaseOrder
from backend.models.purchase_order_item import PurchaseOrderItem
from pydantic import BaseModel
from typing import List, Optional
from decimal import Decimal
from datetime import date

router = APIRouter(tags=["Purchase Orders"])

# Pydantic schemas
class POItemSchema(BaseModel):
    id: Optional[int] = None
    description: Optional[str] = None
    hsn_sac: Optional[str] = None
    gst_rate: Optional[Decimal] = None
    quantity: Optional[Decimal] = None
    rate: Optional[Decimal] = None
    amount: Optional[Decimal] = None

    class Config:
        from_attributes = True

class POSchema(BaseModel):
    id: int
    po_number: str
    po_date: Optional[date] = None
    buyer_name: Optional[str] = None
    buyer_address: Optional[str] = None
    buyer_gstin: Optional[str] = None
    supplier_name: Optional[str] = None
    supplier_address: Optional[str] = None
    supplier_gstin: Optional[str] = None
    subtotal: Optional[Decimal] = None
    cgst: Optional[Decimal] = None
    sgst: Optional[Decimal] = None
    igst: Optional[Decimal] = None
    total_amount: Optional[Decimal] = None
    status: str
    items: List[POItemSchema] = []
    dn_id: Optional[int] = None  # DN ID if exists

    class Config:
        from_attributes = True

class POUpdateSchema(BaseModel):
    po_date: Optional[date] = None
    buyer_name: Optional[str] = None
    buyer_address: Optional[str] = None
    buyer_gstin: Optional[str] = None
    supplier_name: Optional[str] = None
    supplier_address: Optional[str] = None
    supplier_gstin: Optional[str] = None
    subtotal: Optional[Decimal] = None
    cgst: Optional[Decimal] = None
    sgst: Optional[Decimal] = None
    igst: Optional[Decimal] = None
    total_amount: Optional[Decimal] = None
    status: Optional[str] = None
    items: Optional[List[POItemSchema]] = None


@router.get("/", response_model=List[POSchema])
def list_purchase_orders(db: Session = Depends(get_db)):
    """Get all purchase orders"""
    pos = db.query(PurchaseOrder).order_by(PurchaseOrder.created_at.desc()).all()
    return pos


@router.get("/{po_id}", response_model=POSchema)
def get_purchase_order(po_id: int, db: Session = Depends(get_db)):
    """Get single purchase order by ID"""
    from backend.models import DeliveryNote
    
    po = db.query(PurchaseOrder).filter(PurchaseOrder.id == po_id).first()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase Order not found")
    
    # Get DN ID if exists
    dn = db.query(DeliveryNote).filter(DeliveryNote.po_id == po_id).first()
    
    # Convert to dict and add dn_id
    po_dict = {
        "id": po.id,
        "po_number": po.po_number,
        "po_date": po.po_date,
        "buyer_name": po.buyer_name,
        "buyer_address": po.buyer_address,
        "buyer_gstin": po.buyer_gstin,
        "supplier_name": po.supplier_name,
        "supplier_address": po.supplier_address,
        "supplier_gstin": po.supplier_gstin,
        "subtotal": po.subtotal,
        "cgst": po.cgst,
        "sgst": po.sgst,
        "igst": po.igst,
        "total_amount": po.total_amount,
        "status": po.status,
        "items": po.items,
        "dn_id": dn.id if dn else None
    }
    
    return po_dict


@router.put("/{po_id}", response_model=POSchema)
def update_purchase_order(po_id: int, po_update: POUpdateSchema, db: Session = Depends(get_db)):
    """Update purchase order (from review page edits)"""
    po = db.query(PurchaseOrder).filter(PurchaseOrder.id == po_id).first()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase Order not found")

    # Update PO fields
    update_data = po_update.dict(exclude_unset=True, exclude={"items"})
    for field, value in update_data.items():
        setattr(po, field, value)

    # Update items if provided
    if po_update.items is not None:
        # Delete existing items
        db.query(PurchaseOrderItem).filter(PurchaseOrderItem.purchase_order_id == po_id).delete()
        
        # Add new items
        for item_data in po_update.items:
            item = PurchaseOrderItem(
                purchase_order_id=po_id,
                description=item_data.description,
                hsn_sac=item_data.hsn_sac,
                gst_rate=item_data.gst_rate,
                quantity=item_data.quantity,
                rate=item_data.rate,
                amount=item_data.amount
            )
            db.add(item)

    db.commit()
    db.refresh(po)
    return po


@router.delete("/{po_id}")
def delete_purchase_order(po_id: int, db: Session = Depends(get_db)):
    """Delete purchase order and all related items permanently"""
    po = db.query(PurchaseOrder).filter(PurchaseOrder.id == po_id).first()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase Order not found")
    
    # Delete all related items first (cascade delete)
    db.query(PurchaseOrderItem).filter(PurchaseOrderItem.purchase_order_id == po_id).delete()
    
    # Also delete any related delivery notes (optional - uncomment if you want cascade delete)
    # db.query(DeliveryNote).filter(DeliveryNote.po_id == po_id).delete()
    
    # Delete the purchase order
    db.delete(po)
    db.commit()
    return {"message": "Purchase Order deleted successfully"}
