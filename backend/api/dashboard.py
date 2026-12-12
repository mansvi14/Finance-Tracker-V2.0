from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from backend.database import get_db
from backend.models.purchase_order import PurchaseOrder
from backend.models.delivery_note import DeliveryNote
from pydantic import BaseModel
from typing import List
from datetime import datetime, timedelta

router = APIRouter(tags=["Dashboard"])

class DashboardStats(BaseModel):
    total_pos: int
    total_dns: int
    pending_pos: int
    processed_pos: int
    draft_dns: int
    finalized_dns: int
    recent_activity: List[dict]

@router.get("/stats", response_model=DashboardStats)
def get_dashboard_stats(db: Session = Depends(get_db)):
    """Get dashboard statistics"""
    
    # Total counts
    total_pos = db.query(PurchaseOrder).count()
    total_dns = db.query(DeliveryNote).count()
    
    # Status breakdowns
    pending_pos = db.query(PurchaseOrder).filter(PurchaseOrder.status == "pending").count()
    processed_pos = db.query(PurchaseOrder).filter(PurchaseOrder.status == "processed").count()
    
    draft_dns = db.query(DeliveryNote).filter(DeliveryNote.status == "draft").count()
    finalized_dns = db.query(DeliveryNote).filter(DeliveryNote.status == "finalized").count()
    
    # Recent activity (last 10 items)
    recent_pos = db.query(PurchaseOrder).order_by(PurchaseOrder.created_at.desc()).limit(5).all()
    recent_dns = db.query(DeliveryNote).order_by(DeliveryNote.created_at.desc()).limit(5).all()
    
    recent_activity = []
    
    for po in recent_pos:
        recent_activity.append({
            "type": "PO",
            "id": po.id,
            "number": po.po_number,
            "supplier": po.supplier_name,
            "amount": float(po.total_amount) if po.total_amount else 0,
            "status": po.status,
            "date": po.created_at.isoformat() if po.created_at else None
        })
    
    for dn in recent_dns:
        recent_activity.append({
            "type": "DN",
            "id": dn.id,
            "number": dn.dn_number,
            "buyer": dn.buyer_name,
            "amount": float(dn.total_amount) if dn.total_amount else 0,
            "status": dn.status,
            "date": dn.created_at.isoformat() if dn.created_at else None
        })
    
    # Sort by date
    recent_activity.sort(key=lambda x: x["date"] or "", reverse=True)
    recent_activity = recent_activity[:10]
    
    return DashboardStats(
        total_pos=total_pos,
        total_dns=total_dns,
        pending_pos=pending_pos,
        processed_pos=processed_pos,
        draft_dns=draft_dns,
        finalized_dns=finalized_dns,
        recent_activity=recent_activity
    )

@router.get("/recent-pos")
def get_recent_pos(db: Session = Depends(get_db)):
    """Get recent purchase orders"""
    recent_pos = db.query(PurchaseOrder).order_by(PurchaseOrder.created_at.desc()).limit(5).all()
    # Serialize to match frontend expectation if needed, or return full objects
    # Frontend expects: id, po_number, supplier_name, total_amount, status, created_at
    return recent_pos

@router.get("/recent-dns")
def get_recent_dns(db: Session = Depends(get_db)):
    """Get recent delivery notes"""
    recent_dns = db.query(DeliveryNote).order_by(DeliveryNote.created_at.desc()).limit(5).all()
    return recent_dns
