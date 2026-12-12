"""
Mock GSP (GST Suvidha Provider) Adapter Service
Simulates real GSP behavior for e-Way Bill generation
Designed for easy replacement with real GSP API in production
"""
import random
from datetime import datetime, timedelta
from typing import Dict, Any, Optional


class MockGSPAdapter:
    """
    Mock implementation of GSP service for e-Way Bill operations.
    
    IMPORTANT: This is a SIMULATION for demo purposes.
    e-Way Bills generated are NOT government valid.
    
    In production, replace this class with real GSP API integration.
    """
    
    def __init__(self):
        self.disclaimer = "Mock e-Way Bill - Not Government Valid"
    
    def generate_eway_bill(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        """
        Generate mock e-Way Bill
        
        Args:
            payload: DN data with required fields
            
        Returns:
            Mock GSP response with EBN, validity, QR data
        """
        # Validate required fields
        validation_error = self._validate_payload(payload)
        if validation_error:
            return {
                "success": False,
                "error": validation_error,
                "message": "Validation failed"
            }
        
        # Generate mock 12-digit e-Way Bill number (starting with 99 for mock)
        eway_bill_no = "99" + "".join([str(random.randint(0, 9)) for _ in range(10)])
        
        # Calculate validity (3 days from generation for demo)
        generated_date = datetime.now()
        valid_upto = generated_date + timedelta(days=3)
        
        # Create QR data payload
        qr_data = self._generate_qr_data(
            eway_bill_no=eway_bill_no,
            dn_number=payload.get("dn_number"),
            date=generated_date.strftime("%Y-%m-%d")
        )
        
        # Mock GSP response
        response = {
            "success": True,
            "ewayBillNo": eway_bill_no,
            "generatedDate": generated_date.isoformat(),
            "validUpto": valid_upto.isoformat(),
            "status": "VALID",
            "qrData": qr_data,
            "message": self.disclaimer,
            "mockData": True,  # Flag to indicate this is mock
            "gspProvider": "MOCK_GSP_DEMO"
        }
        
        return response
    
    def cancel_eway_bill(self, eway_bill_no: str, reason: str) -> Dict[str, Any]:
        """
        Cancel e-Way Bill
        
        Args:
            eway_bill_no: 12-digit EBN
            reason: Cancellation reason
            
        Returns:
            Cancellation confirmation
        """
        if not eway_bill_no or len(eway_bill_no) != 12:
            return {
                "success": False,
                "error": "Invalid e-Way Bill number"
            }
        
        return {
            "success": True,
            "ewayBillNo": eway_bill_no,
            "status": "CANCELLED",
            "cancelledDate": datetime.now().isoformat(),
            "reason": reason,
            "message": f"{self.disclaimer} - Cancelled"
        }
    
    def get_eway_bill_status(self, eway_bill_no: str) -> Dict[str, Any]:
        """
        Get e-Way Bill status
        
        Args:
            eway_bill_no: 12-digit EBN
            
        Returns:
            Status information
        """
        if not eway_bill_no or len(eway_bill_no) != 12:
            return {
                "success": False,
                "error": "Invalid e-Way Bill number"
            }
        
        # Mock status check
        return {
            "success": True,
            "ewayBillNo": eway_bill_no,
            "status": "VALID",
            "message": self.disclaimer
        }
    
    def _validate_payload(self, payload: Dict[str, Any]) -> Optional[str]:
        """Validate e-Way Bill generation payload"""
        required_fields = [
            "dn_number",
            "from_gstin",
            "to_gstin",
            "total_amount",
            "mode"
        ]
        
        for field in required_fields:
            if not payload.get(field):
                return f"Missing required field: {field}"
        
        # Validate GSTIN format (basic check - 15 characters)
        from_gstin = payload.get("from_gstin", "")
        to_gstin = payload.get("to_gstin", "")
        
        if len(from_gstin) != 15:
            return "Invalid From GSTIN - must be 15 characters"
        
        if len(to_gstin) != 15:
            return "Invalid To GSTIN - must be 15 characters"
        
        # Validate mode
        valid_modes = ["Road", "Rail", "Air", "Ship"]
        if payload.get("mode") not in valid_modes:
            return f"Invalid mode. Must be one of: {', '.join(valid_modes)}"
        
        return None
    
    def _generate_qr_data(self, eway_bill_no: str, dn_number: str, date: str) -> str:
        """Generate QR code payload"""
        return f"MOCK_EBN|{eway_bill_no}|DN:{dn_number}|DATE:{date}|DEMO"


# Singleton instance
gsp_adapter = MockGSPAdapter()


# Public API functions
def generate_eway_bill(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Public API: Generate e-Way Bill"""
    return gsp_adapter.generate_eway_bill(payload)


def cancel_eway_bill(eway_bill_no: str, reason: str = "User cancelled") -> Dict[str, Any]:
    """Public API: Cancel e-Way Bill"""
    return gsp_adapter.cancel_eway_bill(eway_bill_no, reason)


def get_eway_bill_status(eway_bill_no: str) -> Dict[str, Any]:
    """Public API: Get e-Way Bill status"""
    return gsp_adapter.get_eway_bill_status(eway_bill_no)
