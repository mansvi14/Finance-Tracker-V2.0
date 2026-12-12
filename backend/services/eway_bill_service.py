"""
e-Way Bill Business Logic Service
Handles compliance rules, generation, validation, and dispatch eligibility
"""
from decimal import Decimal
from datetime import datetime
from typing import Dict, Any, Optional
from sqlalchemy.orm import Session

from backend.models.eway_bill import EwayBill
from backend.models.delivery_note import DeliveryNote
from backend.services import gsp_adapter


class EwayBillService:
    """Service for e-Way Bill operations and compliance logic"""
    
    # Compliance threshold (in Rupees)
    EWAY_BILL_THRESHOLD = Decimal("50000.00")
    
    @staticmethod
    def check_eway_bill_requirement(dn: DeliveryNote) -> bool:
        """
        Check if e-Way Bill is required based on total amount
        
        Args:
            dn: DeliveryNote object
            
        Returns:
            True if e-Way Bill required, False otherwise
        """
        if not dn.total_amount:
            return False
        
        return Decimal(str(dn.total_amount)) > EwayBillService.EWAY_BILL_THRESHOLD
    
    @staticmethod
    def update_eway_bill_requirement(db: Session, dn_id: int) -> None:
        """
        Update eway_bill_required flag on DN based on total amount
        
        Args:
            db: Database session
            dn_id: Delivery Note ID
        """
        dn = db.query(DeliveryNote).filter(DeliveryNote.id == dn_id).first()
        if not dn:
            raise ValueError(f"Delivery Note {dn_id} not found")
        
        required = EwayBillService.check_eway_bill_requirement(dn)
        dn.eway_bill_required = 1 if required else 0
        db.commit()
    
    @staticmethod
    def generate_eway_bill_for_dn(
        db: Session,
        dn_id: int,
        user_input: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Generate e-Way Bill for a Delivery Note
        
        Args:
            db: Database session
            dn_id: Delivery Note ID
            user_input: User-provided data (mode, distance, transporter, vehicle, etc.)
            
        Returns:
            Generated e-Way Bill details
        """
        # Get DN
        dn = db.query(DeliveryNote).filter(DeliveryNote.id == dn_id).first()
        if not dn:
            raise ValueError(f"Delivery Note {dn_id} not found")
        
        # Check if e-Way Bill already exists
        existing = db.query(EwayBill).filter(EwayBill.linked_dn_id == dn_id).first()
        if existing and existing.status == "VALID":
            raise ValueError("Valid e-Way Bill already exists for this DN")
        
        # Prepare payload for GSP
        payload = {
            "dn_number": dn.dn_number,
            "from_gstin": user_input.get("from_gstin") or dn.supplier_gstin,
            "to_gstin": user_input.get("to_gstin") or dn.buyer_gstin,
            "total_amount": float(dn.total_amount) if dn.total_amount else 0,
            "mode": user_input.get("mode"),
            "approx_distance": user_input.get("approx_distance"),
            "supply_type": user_input.get("supply_type", "Outward"),
            "transaction_type": user_input.get("transaction_type", "Regular")
        }
        
        # Call Mock GSP
        gsp_response = gsp_adapter.generate_eway_bill(payload)
        
        if not gsp_response.get("success"):
            raise ValueError(gsp_response.get("error", "GSP generation failed"))
        
        # Create EwayBill record
        eway_bill = EwayBill(
            eway_bill_no=gsp_response["ewayBillNo"],
            linked_dn_id=dn_id,
            
            # Section 1: e-Way Bill Details
            generated_by=user_input.get("generated_by") or dn.supplier_gstin,
            supply_type=user_input.get("supply_type", "Outward"),
            mode=user_input.get("mode"),
            approx_distance=user_input.get("approx_distance"),
            transaction_type=user_input.get("transaction_type", "Regular"),
            generated_date=datetime.fromisoformat(gsp_response["generatedDate"]),
            valid_upto=datetime.fromisoformat(gsp_response["validUpto"]),
            
            # Section 2: Address Details
            from_name=user_input.get("from_name") or dn.supplier_name,
            from_gstin=user_input.get("from_gstin") or dn.supplier_gstin,
            from_address=user_input.get("from_address") or dn.supplier_address,
            to_name=user_input.get("to_name") or dn.buyer_name,
            to_gstin=user_input.get("to_gstin") or dn.buyer_gstin,
            to_address=user_input.get("to_address") or dn.buyer_address,
            dispatch_from_address=user_input.get("dispatch_from_address") or dn.supplier_address,
            ship_to_address=user_input.get("ship_to_address") or dn.destination,
            
            # Section 4: Transportation Details
            transporter_id=user_input.get("transporter_id"),
            transporter_name=user_input.get("transporter_name"),
            transport_doc_no=user_input.get("transport_doc_no"),
            transport_doc_date=user_input.get("transport_doc_date"),
            
            # Section 5: Vehicle Details
            vehicle_no=user_input.get("vehicle_no"),
            vehicle_from_location=user_input.get("vehicle_from_location"),
            cewb_no=user_input.get("cewb_no"),
            
            # Status & Metadata
            status="VALID",
            qr_data=gsp_response["qrData"],
            gsp_response=gsp_response
        )
        
        db.add(eway_bill)
        
        # Update DN status
        dn.dispatch_status = "READY_FOR_DISPATCH"
        
        db.commit()
        db.refresh(eway_bill)
        
        return {
            "id": eway_bill.id,
            "eway_bill_no": eway_bill.eway_bill_no,
            "generated_date": eway_bill.generated_date.isoformat(),
            "valid_upto": eway_bill.valid_upto.isoformat(),
            "status": eway_bill.status,
            "qr_data": eway_bill.qr_data,
            "message": gsp_response.get("message")
        }
    
    @staticmethod
    def validate_dispatch_eligibility(db: Session, dn_id: int) -> Dict[str, Any]:
        """
        Validate if DN is eligible for dispatch
        
        Args:
            db: Database session
            dn_id: Delivery Note ID
            
        Returns:
            {eligible: bool, reason: str}
        """
        dn = db.query(DeliveryNote).filter(DeliveryNote.id == dn_id).first()
        if not dn:
            return {"eligible": False, "reason": "Delivery Note not found"}
        
        # Check if e-Way Bill is required (handle None case)
        if not dn.eway_bill_required or dn.eway_bill_required == 0:
            return {"eligible": True, "reason": "e-Way Bill not required"}
        
        # Get linked e-Way Bill
        eway_bill = db.query(EwayBill).filter(
            EwayBill.linked_dn_id == dn_id,
            EwayBill.status == "VALID"
        ).first()
        
        if not eway_bill:
            return {
                "eligible": False,
                "reason": "e-Way Bill is mandatory for dispatch (amount > ₹50,000)"
            }
        
        # Check if expired (handle both timezone-aware and naive datetimes robustly)
        if eway_bill.valid_upto:
            try:
                # Try direct comparison first
                is_expired = eway_bill.valid_upto < datetime.now()
            except TypeError:
                # If comparison fails due to timezone mismatch, convert to naive
                valid_upto_naive = eway_bill.valid_upto.replace(tzinfo=None) if hasattr(eway_bill.valid_upto, 'tzinfo') and eway_bill.valid_upto.tzinfo else eway_bill.valid_upto
                is_expired = valid_upto_naive < datetime.now()
            
            if is_expired:
                return {
                    "eligible": False,
                    "reason": f"e-Way Bill expired on {eway_bill.valid_upto.strftime('%Y-%m-%d')}"
                }
        
        return {
            "eligible": True,
            "reason": "All compliance requirements met",
            "eway_bill_no": eway_bill.eway_bill_no
        }
    
    @staticmethod
    def cancel_eway_bill(db: Session, eway_bill_id: int, reason: str = "User cancelled") -> Dict[str, Any]:
        """
        Cancel e-Way Bill
        
        Args:
            db: Database session
            eway_bill_id: EwayBill ID
            reason: Cancellation reason
            
        Returns:
            Cancellation result
        """
        eway_bill = db.query(EwayBill).filter(EwayBill.id == eway_bill_id).first()
        if not eway_bill:
            raise ValueError("e-Way Bill not found")
        
        if eway_bill.status == "CANCELLED":
            raise ValueError("e-Way Bill is already cancelled")
        
        # Call GSP to cancel
        gsp_response = gsp_adapter.cancel_eway_bill(eway_bill.eway_bill_no, reason)
        
        if gsp_response.get("success"):
            eway_bill.status = "CANCELLED"
            
            # Update DN dispatch status
            dn = db.query(DeliveryNote).filter(DeliveryNote.id == eway_bill.linked_dn_id).first()
            if dn:
                dn.dispatch_status = "PENDING"
            
            db.commit()
        
        return gsp_response
    
    @staticmethod
    def get_compliance_status(db: Session) -> list:
        """
        Get compliance status for all DNs
        
        Returns:
            List of DN compliance statuses
        """
        dns = db.query(DeliveryNote).all()
        result = []
        
        for dn in dns:
            eway_bill = db.query(EwayBill).filter(
                EwayBill.linked_dn_id == dn.id
            ).first()
            
            dispatch_check = EwayBillService.validate_dispatch_eligibility(db, dn.id)
            
            result.append({
                "dn_id": dn.id,
                "dn_number": dn.dn_number,
                "total_amount": float(dn.total_amount) if dn.total_amount else 0,
                "eway_bill_required": bool(dn.eway_bill_required),
                "eway_bill_no": eway_bill.eway_bill_no if eway_bill else None,
                "eway_bill_status": eway_bill.status if eway_bill else "MISSING",
                "valid_upto": eway_bill.valid_upto.isoformat() if eway_bill and eway_bill.valid_upto else None,
                "dispatch_allowed": dispatch_check["eligible"],
                "dispatch_status": dn.dispatch_status,
                "reason": dispatch_check.get("reason")
            })
        
        return result
