from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from datetime import datetime, timedelta
from collections import defaultdict
from typing import Dict, List
from ..database import get_db
from ..models import PurchaseOrder, DeliveryNote, TaxInvoice, EwayBill

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("/kpis")
async def get_kpis(db: Session = Depends(get_db)):
    """
    Get KPI summary with month-over-month changes
    """
    try:
        # Current month
        now = datetime.now()
        current_month_start = datetime(now.year, now.month, 1)
        
        # Last month
        if now.month == 1:
            last_month_start = datetime(now.year - 1, 12, 1)
            last_month_end = datetime(now.year, 1, 1)
        else:
            last_month_start = datetime(now.year, now.month - 1, 1)
            last_month_end = current_month_start
        
        # Current counts
        total_pos = db.query(PurchaseOrder).count()
        total_dns = db.query(DeliveryNote).count()
        total_invoices = db.query(TaxInvoice).count()
        total_eway_bills = db.query(EwayBill).count()
        
        # Pending and processed (based on status field)
        pending_documents = (
            db.query(PurchaseOrder).filter(PurchaseOrder.status == 'pending').count() +
            db.query(DeliveryNote).filter(DeliveryNote.status == 'pending').count()
        )
        
        processed_documents = (
            db.query(PurchaseOrder).filter(PurchaseOrder.status == 'processed').count() +
            db.query(DeliveryNote).filter(DeliveryNote.status == 'processed').count()
        )
        
        # Last month counts
        last_month_pos = db.query(PurchaseOrder).filter(
            PurchaseOrder.created_at >= last_month_start,
            PurchaseOrder.created_at < last_month_end
        ).count()
        
        last_month_dns = db.query(DeliveryNote).filter(
            DeliveryNote.created_at >= last_month_start,
            DeliveryNote.created_at < last_month_end
        ).count()
        
        last_month_invoices = db.query(TaxInvoice).filter(
            TaxInvoice.created_at >= last_month_start,
            TaxInvoice.created_at < last_month_end
        ).count()
        
        last_month_eway = db.query(EwayBill).filter(
            EwayBill.created_at >= last_month_start,
            EwayBill.created_at < last_month_end
        ).count()
        
        # Calculate % changes
        def calc_change(current, last):
            if last == 0:
                return 100.0 if current > 0 else 0.0
            return round(((current - last) / last) * 100, 1)
        
        current_month_pos = db.query(PurchaseOrder).filter(
            PurchaseOrder.created_at >= current_month_start
        ).count()
        
        current_month_dns = db.query(DeliveryNote).filter(
            DeliveryNote.created_at >= current_month_start
        ).count()
        
        current_month_invoices = db.query(TaxInvoice).filter(
            TaxInvoice.created_at >= current_month_start
        ).count()
        
        current_month_eway = db.query(EwayBill).filter(
            EwayBill.created_at >= current_month_start
        ).count()
        
        return {
            "total_pos": total_pos,
            "total_dns": total_dns,
            "total_invoices": total_invoices,
            "total_eway_bills": total_eway_bills,
            "pending_documents": pending_documents,
            "processed_documents": processed_documents,
            "changes": {
                "pos_change": calc_change(current_month_pos, last_month_pos),
                "dns_change": calc_change(current_month_dns, last_month_dns),
                "invoices_change": calc_change(current_month_invoices, last_month_invoices),
                "eway_change": calc_change(current_month_eway, last_month_eway)
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/monthly-revenue")
async def get_monthly_revenue(months: int = 12, db: Session = Depends(get_db)):
    """
    Calculate monthly revenue based on PO values distributed across active months
    """
    try:
        # Get POs from the last N months
        cutoff_date = datetime.now() - timedelta(days=months * 30)
        pos = db.query(PurchaseOrder).filter(
            PurchaseOrder.created_at >= cutoff_date
        ).all()
        
        monthly_data = defaultdict(float)
        
        for po in pos:
            if not po.po_date or not po.expiry_date or not po.total_amount:
                continue
            
            start_date = po.po_date
            end_date = po.expiry_date
            total_value = float(po.total_amount)
            
            # Generate list of months between start and end
            current = start_date
            months_active = []
            while current <= end_date:
                month_key = current.strftime("%Y-%m")
                months_active.append(month_key)
                # Move to next month
                if current.month == 12:
                    current = datetime(current.year + 1, 1, 1)
                else:
                    current = datetime(current.year, current.month + 1, 1)
            
            # Distribute value across months
            if months_active:
                value_per_month = total_value / len(months_active)
                for month in months_active:
                    monthly_data[month] += value_per_month
        
        # Sort by month and format
        sorted_months = sorted(monthly_data.keys())
        
        return {
            "months": [datetime.strptime(m, "%Y-%m").strftime("%b %Y") for m in sorted_months],
            "revenue": [round(monthly_data[m], 2) for m in sorted_months]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/product-distribution")
async def get_product_distribution(db: Session = Depends(get_db)):
    """
    Get product category distribution from invoices/DNs
    """
    try:
        # Aggregate by product category from items
        category_data = defaultdict(float)
        
        # Get all invoices with items
        invoices = db.query(TaxInvoice).all()
        
        for invoice in invoices:
            if invoice.items:
                for item in invoice.items:
                    # Extract category from description or use a default
                    category = extract_category(item.description or '')
                    value = float(item.amount or 0)
                    category_data[category] += value
        
        # Format for frontend
        categories = [
            {"name": cat, "value": round(val, 2)}
            for cat, val in category_data.items()
        ]
        
        return {"categories": categories}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))



def extract_category(description: str) -> str:
    """
    Extract product category from description
    """
    description_lower = description.lower()
    
    if 'cushion' in description_lower or 'cover' in description_lower:
        return "Cushion Covers"
    elif 'pillow' in description_lower or 'pouch' in description_lower:
        return "Pillow Pouches"
    elif 'mobility' in description_lower or 'wheelchair' in description_lower:
        return "Mobility Accessories"
    elif 'healthcare' in description_lower or 'medical' in description_lower:
        return "Healthcare Products"
    else:
        return "Others"


@router.get("/document-flow")
async def get_document_flow(months: int = 6, db: Session = Depends(get_db)):
    """
    Get document flow comparison (PO -> DN -> Invoice -> E-Way)
    """
    try:
        cutoff_date = datetime.now() - timedelta(days=months * 30)
        
        # Query counts by month for each document type
        monthly_flow = defaultdict(lambda: {"pos": 0, "dns": 0, "invoices": 0, "eway_bills": 0})
        
        # POs
        pos = db.query(
            extract('year', PurchaseOrder.created_at).label('year'),
            extract('month', PurchaseOrder.created_at).label('month'),
            func.count(PurchaseOrder.id).label('count')
        ).filter(
            PurchaseOrder.created_at >= cutoff_date
        ).group_by('year', 'month').all()
        
        for year, month, count in pos:
            month_key = f"{int(year)}-{int(month):02d}"
            monthly_flow[month_key]["pos"] = count
        
        # DNs
        dns = db.query(
            extract('year', DeliveryNote.created_at).label('year'),
            extract('month', DeliveryNote.created_at).label('month'),
            func.count(DeliveryNote.id).label('count')
        ).filter(
            DeliveryNote.created_at >= cutoff_date
        ).group_by('year', 'month').all()
        
        for year, month, count in dns:
            month_key = f"{int(year)}-{int(month):02d}"
            monthly_flow[month_key]["dns"] = count
        
        # Invoices
        invoices = db.query(
            extract('year', TaxInvoice.created_at).label('year'),
            extract('month', TaxInvoice.created_at).label('month'),
            func.count(TaxInvoice.id).label('count')
        ).filter(
            TaxInvoice.created_at >= cutoff_date
        ).group_by('year', 'month').all()
        
        for year, month, count in invoices:
            month_key = f"{int(year)}-{int(month):02d}"
            monthly_flow[month_key]["invoices"] = count
        
        # E-Way Bills
        eway_bills = db.query(
            extract('year', EwayBill.created_at).label('year'),
            extract('month', EwayBill.created_at).label('month'),
            func.count(EwayBill.id).label('count')
        ).filter(
            EwayBill.created_at >= cutoff_date
        ).group_by('year', 'month').all()
        
        for year, month, count in eway_bills:
            month_key = f"{int(year)}-{int(month):02d}"
            monthly_flow[month_key]["eway_bills"] = count
        
        # Sort and format
        sorted_months = sorted(monthly_flow.keys())
        
        return {
            "months": [datetime.strptime(m, "%Y-%m").strftime("%b") for m in sorted_months],
            "pos": [monthly_flow[m]["pos"] for m in sorted_months],
            "dns": [monthly_flow[m]["dns"] for m in sorted_months],
            "invoices": [monthly_flow[m]["invoices"] for m in sorted_months],
            "eway_bills": [monthly_flow[m]["eway_bills"] for m in sorted_months]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/po-lifecycle")
async def get_po_lifecycle(db: Session = Depends(get_db)):
    """
    Get PO expiry insights
    Note: PurchaseOrder model doesn't have expiry_date field yet,
    so returning zeros for now. This can be implemented when the field is added.
    """
    try:
        # TODO: Add expiry_date field to PurchaseOrder model
        # For now, return zero counts
        return {
            "expiring_0_30": 0,
            "expiring_31_60": 0,
            "expiring_61_90": 0,
            "expired": 0
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/recent-documents")
async def get_recent_documents(limit: int = 10, db: Session = Depends(get_db)):
    """
    Get recent documents across all types
    """
    try:
        documents = []
        
        # Get recent POs
        recent_pos = db.query(PurchaseOrder).order_by(
            PurchaseOrder.created_at.desc()
        ).limit(limit).all()
        
        for po in recent_pos:
            documents.append({
                "type": "PO",
                "number": po.po_number,
                "date": po.po_date.strftime("%Y-%m-%d") if po.po_date else "",
                "status": po.status or "pending",
                "id": po.id,
                "created_at": po.created_at
            })
        
        # Get recent DNs
        recent_dns = db.query(DeliveryNote).order_by(
            DeliveryNote.created_at.desc()
        ).limit(limit).all()
        
        for dn in recent_dns:
            documents.append({
                "type": "DN",
                "number": dn.dn_number,
                "date": dn.dn_date.strftime("%Y-%m-%d") if dn.dn_date else "",
                "status": dn.status or "pending",
                "id": dn.id,
                "created_at": dn.created_at
            })
        
        # Get recent Invoices
        recent_invoices = db.query(TaxInvoice).order_by(
            TaxInvoice.created_at.desc()
        ).limit(limit).all()
        
        for invoice in recent_invoices:
            documents.append({
                "type": "Invoice",
                "number": invoice.invoice_number,
                "date": invoice.invoice_date.strftime("%Y-%m-%d") if invoice.invoice_date else "",
                "status": invoice.status or "pending",
                "id": invoice.id,
                "created_at": invoice.created_at
            })
        
        # Get recent E-Way Bills
        recent_eway = db.query(EwayBill).order_by(
            EwayBill.created_at.desc()
        ).limit(limit).all()
        
        for eway in recent_eway:
            documents.append({
                "type": "E-Way",
                "number": eway.eway_bill_no,
                "date": eway.generated_date.strftime("%Y-%m-%d") if eway.generated_date else "",
                "status": eway.status or "pending",
                "id": eway.id,
                "created_at": eway.created_at
            })
        
        # Sort by created_at and limit
        documents.sort(key=lambda x: x["created_at"], reverse=True)
        documents = documents[:limit]
        
        # Remove created_at from response
        for doc in documents:
            del doc["created_at"]
        
        return {"documents": documents}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
