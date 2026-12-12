from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models.eway_bill import EwayBill
from backend.services.eway_bill_service import EwayBillService
from pydantic import BaseModel
from typing import Optional
from decimal import Decimal
from datetime import date, datetime

router = APIRouter(tags=["e-Way Bill"])

# Pydantic schemas
class EwayBillGenerateRequest(BaseModel):
    """User input for e-Way Bill generation"""
    # Section 1: Required fields
    mode: str  # Road/Rail/Air/Ship
    approx_distance: Optional[Decimal] = None
    supply_type: Optional[str] = "Outward"
    transaction_type: Optional[str] = "Regular"
    
    # Section 2: Address fields (editable, defaults from DN)
    from_name: Optional[str] = None
    from_gstin: str
    from_address: Optional[str] = None
    to_name: Optional[str] = None
    to_gstin: str
    to_address: Optional[str] = None
    dispatch_from_address: Optional[str] = None
    ship_to_address: Optional[str] = None
    
    # Section 4: Transportation Details
    transporter_id: Optional[str] = None
    transporter_name: Optional[str] = None
    transport_doc_no: Optional[str] = None
    transport_doc_date: Optional[date] = None
    
    # Section 5: Vehicle Details
    vehicle_no: Optional[str] = None
    vehicle_from_location: Optional[str] = None
    cewb_no: Optional[str] = None
    
    generated_by: Optional[str] = None  # GSTIN of generator


class EwayBillResponse(BaseModel):
    """e-Way Bill details response"""
    id: int
    eway_bill_no: str
    linked_dn_id: int
    generated_date: Optional[datetime]
    valid_upto: Optional[datetime]
    status: str
    mode: Optional[str]
    approx_distance: Optional[Decimal]
    from_name: Optional[str]
    from_gstin: Optional[str]
    to_name: Optional[str]
    to_gstin: Optional[str]
    transporter_name: Optional[str]
    vehicle_no: Optional[str]
    qr_data: Optional[str]
    
    class Config:
        from_attributes = True


@router.post("/generate/{dn_id}")
def generate_eway_bill(
    dn_id: int,
    request: EwayBillGenerateRequest,
    db: Session = Depends(get_db)
):
    """
    Generate e-Way Bill for a Delivery Note
    
    **Note:** This generates a MOCK e-Way Bill for demo purposes.
    Not government valid.
    """
    try:
        # ✅ Check for duplicate - e-Way Bill already exists for this DN
        existing_eway_bill = db.query(EwayBill).filter(
            EwayBill.linked_dn_id == dn_id
        ).first()
        
        if existing_eway_bill:
            raise HTTPException(
                status_code=409,
                detail={
                    "error": "duplicate_eway_bill",
                    "message": "e-Way Bill Already Generated",
                    "eway_bill_id": existing_eway_bill.id,
                    "eway_bill_no": existing_eway_bill.eway_bill_no,
                    "dn_id": dn_id
                }
            )
        
        # Update e-Way Bill requirement flag first
        EwayBillService.update_eway_bill_requirement(db, dn_id)
        
        # Generate e-Way Bill
        result = EwayBillService.generate_eway_bill_for_dn(
            db=db,
            dn_id=dn_id,
            user_input=request.dict()
        )
        
        return {
            "success": True,
            "data": result,
            "message": "Mock e-Way Bill generated successfully - Not Government Valid"
        }
    
    except HTTPException:
        # Re-raise HTTP exceptions (including our 409)
        raise
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/all")
def get_all_eway_bills(db: Session = Depends(get_db)):
    """
    Get all e-Way Bills with DN details
    
    For e-Way Bills list page
    """
    from backend.models.delivery_note import DeliveryNote
    
    eway_bills = db.query(EwayBill).join(
        DeliveryNote, 
        EwayBill.linked_dn_id == DeliveryNote.id
    ).all()
    
    return [{
        "id": eb.id,
        "eway_bill_no": eb.eway_bill_no,
        "linked_dn_id": eb.linked_dn_id,
        "dn_number": eb.delivery_note.dn_number if eb.delivery_note else None,
        "generated_date": eb.generated_date.isoformat() if eb.generated_date else None,
        "valid_upto": eb.valid_upto.isoformat() if eb.valid_upto else None,
        "status": eb.status,
        "mode": eb.mode,
        "approx_distance": float(eb.approx_distance) if eb.approx_distance else None,
        "from_name": eb.from_name,
        "from_gstin": eb.from_gstin,
        "to_name": eb.to_name,
        "to_gstin": eb.to_gstin,
        "vehicle_no": eb.vehicle_no,
        "total_amount": float(eb.delivery_note.total_amount) if eb.delivery_note and eb.delivery_note.total_amount else 0
    } for eb in eway_bills]


@router.get("/{eway_bill_id}", response_model=EwayBillResponse)
def get_eway_bill(eway_bill_id: int, db: Session = Depends(get_db)):
    """Get e-Way Bill details by ID"""
    eway_bill = db.query(EwayBill).filter(EwayBill.id == eway_bill_id).first()
    if not eway_bill:
        raise HTTPException(status_code=404, detail="e-Way Bill not found")
    return eway_bill


@router.get("/by-dn/{dn_id}")
def get_eway_bill_by_dn(dn_id: int, db: Session = Depends(get_db)):
    """Get e-Way Bill linked to a Delivery Note"""
    eway_bill = db.query(EwayBill).filter(EwayBill.linked_dn_id == dn_id).first()
    if not eway_bill:
        return {"exists": False, "message": "No e-Way Bill found for this DN"}
    
    return {
        "exists": True,
        "data": {
            "id": eway_bill.id,
            "eway_bill_no": eway_bill.eway_bill_no,
            "generated_date": eway_bill.generated_date.isoformat() if eway_bill.generated_date else None,
            "valid_upto": eway_bill.valid_upto.isoformat() if eway_bill.valid_upto else None,
            "status": eway_bill.status,
            "mode": eway_bill.mode,
            "approx_distance": float(eway_bill.approx_distance) if eway_bill.approx_distance else None,
            "from_name": eway_bill.from_name,
            "from_gstin": eway_bill.from_gstin,
            "from_address": eway_bill.from_address,
            "to_name": eway_bill.to_name,
            "to_gstin": eway_bill.to_gstin,
            "to_address": eway_bill.to_address,
            "dispatch_from_address": eway_bill.dispatch_from_address,
            "ship_to_address": eway_bill.ship_to_address,
            "transporter_id": eway_bill.transporter_id,
            "transporter_name": eway_bill.transporter_name,
            "transport_doc_no": eway_bill.transport_doc_no,
            "transport_doc_date": eway_bill.transport_doc_date.isoformat() if eway_bill.transport_doc_date else None,
            "vehicle_no": eway_bill.vehicle_no,
            "vehicle_from_location": eway_bill.vehicle_from_location,
            "cewb_no": eway_bill.cewb_no,
            "qr_data": eway_bill.qr_data
        }
    }


@router.put("/cancel/{eway_bill_id}")
def cancel_eway_bill(
    eway_bill_id: int,
    reason: Optional[str] = "User cancelled",
    db: Session = Depends(get_db)
):
    """Cancel e-Way Bill"""
    try:
        result = EwayBillService.cancel_eway_bill(db, eway_bill_id, reason)
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/validate-dispatch/{dn_id}")
def validate_dispatch(dn_id: int, db: Session = Depends(get_db)):
    """
    Validate if DN is eligible for dispatch
    
    Returns dispatch eligibility with reason
    """
    result = EwayBillService.validate_dispatch_eligibility(db, dn_id)
    return result


@router.delete("/{eway_bill_id}")
def delete_eway_bill(eway_bill_id: int, db: Session = Depends(get_db)):
    """
    Delete e-Way Bill permanently
    
    - Removes e-Way Bill record from database
    - Unlinks from Delivery Note
    - Does NOT delete linked Tax Invoice or Delivery Note
    - e-Way Bill can be regenerated after deletion
    """
    eway_bill = db.query(EwayBill).filter(EwayBill.id == eway_bill_id).first()
    if not eway_bill:
        raise HTTPException(status_code=404, detail="e-Way Bill not found")
    
    # Store DN ID for response
    dn_id = eway_bill.linked_dn_id
    
    # Delete the e-Way Bill (relationship cascade will handle unlinking)
    db.delete(eway_bill)
    db.commit()
    
    return {
        "success": True,
        "message": "e-Way Bill deleted successfully",
        "dn_id": dn_id
    }


@router.get("/compliance-status/all")
def compliance_dashboard(db: Session = Depends(get_db)):
    """
    Get compliance status for all Delivery Notes
    
    For compliance dashboard view
    """
    result = EwayBillService.get_compliance_status(db)
    return {"data": result}


@router.post("/update-requirement/{dn_id}")
def update_requirement(dn_id: int, db: Session = Depends(get_db)):
    """
    Update e-Way Bill requirement flag based on DN amount
    
    Called automatically when DN is created/updated
    """
    try:
        EwayBillService.update_eway_bill_requirement(db, dn_id)
        return {"success": True, "message": "Requirement updated"}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

