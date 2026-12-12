from sqlalchemy.orm import Session
from backend.models.purchase_order import PurchaseOrder
from backend.models.purchase_order_item import PurchaseOrderItem
import logging

logger = logging.getLogger(__name__)

# Known GSTINs for default assignment
DEFAULT_BUYER_GSTIN = "27AANCA5219P1Z3"  # Arcatron Mobility Pvt Ltd
DEFAULT_SUPPLIER_GSTIN = "27DQCPK2765P2Z7"  # Restin Designers

def validate_and_fix_gstins(po_data: dict) -> dict:
    """
    Validate and fix GSTIN assignments to prevent database constraint violations.
    
    Ensures:
    1. buyer_gstin != supplier_gstin
    2. Both GSTINs are present (not NULL)
    3. Applies default GSTINs when parsing fails
    
    Returns modified po_data with corrected GSTINs
    """
    buyer_gstin = po_data.get("buyer_gstin")
    supplier_gstin = po_data.get("supplier_gstin")
    
    # Check for constraint violation: same GSTIN for both parties
    if buyer_gstin and supplier_gstin and buyer_gstin == supplier_gstin:
        logger.warning(f"⚠️ GSTIN Validation: Same GSTIN detected for buyer and supplier: {buyer_gstin}")
        logger.warning("   Applying default GSTINs to fix constraint violation")
        po_data["buyer_gstin"] = DEFAULT_BUYER_GSTIN
        po_data["supplier_gstin"] = DEFAULT_SUPPLIER_GSTIN
        return po_data
    
    # Check if buyer GSTIN is missing or incorrect
    if not buyer_gstin or buyer_gstin == DEFAULT_SUPPLIER_GSTIN:
        logger.warning(f"⚠️ GSTIN Validation: Invalid buyer GSTIN: {buyer_gstin}")
        logger.warning(f"   Applying default buyer GSTIN: {DEFAULT_BUYER_GSTIN}")
        po_data["buyer_gstin"] = DEFAULT_BUYER_GSTIN
    
    # Check if supplier GSTIN is missing or incorrect
    if not supplier_gstin or supplier_gstin == DEFAULT_BUYER_GSTIN:
        logger.warning(f"⚠️ GSTIN Validation: Invalid supplier GSTIN: {supplier_gstin}")
        logger.warning(f"   Applying default supplier GSTIN: {DEFAULT_SUPPLIER_GSTIN}")
        po_data["supplier_gstin"] = DEFAULT_SUPPLIER_GSTIN
    
    # Final validation: ensure they're different
    if po_data["buyer_gstin"] == po_data["supplier_gstin"]:
        logger.error("❌ Critical: GSTINs still the same after validation. Applying defaults.")
        po_data["buyer_gstin"] = DEFAULT_BUYER_GSTIN
        po_data["supplier_gstin"] = DEFAULT_SUPPLIER_GSTIN
    
    logger.info(f"✅ GSTIN Validation: Buyer={po_data['buyer_gstin']}, Supplier={po_data['supplier_gstin']}")
    return po_data

def save_po_to_db(db: Session, po_data: dict) -> int:
    """Save Purchase Order to database with duplicate detection and update"""
    print("📦 PARSED PO DATA:", po_data)
    
    # 0️⃣ Validate and fix GSTINs before database insertion
    po_data = validate_and_fix_gstins(po_data)

    # 1️⃣ Check duplicate PO by po_number
    existing_po = (
        db.query(PurchaseOrder)
        .filter(PurchaseOrder.po_number == po_data["po_number"])
        .first()
    )

    if existing_po:
        print(f"⚠️ Duplicate PO detected: {po_data['po_number']} (ID: {existing_po.id})")
        # Raise exception with existing PO details for frontend to handle
        raise ValueError(f"DUPLICATE_PO:{existing_po.id}:{existing_po.po_number}")
    
    # 2️⃣ Create new PO with all fields
    po = PurchaseOrder(
        po_number=po_data["po_number"],
        po_date=po_data.get("po_date"),
        buyer_name=po_data.get("buyer_name"),
        buyer_address=po_data.get("buyer_address"),
        buyer_gstin=po_data.get("buyer_gstin"),
        supplier_name=po_data.get("supplier_name"),
        supplier_address=po_data.get("supplier_address"),
        supplier_gstin=po_data.get("supplier_gstin"),
        subtotal=po_data.get("subtotal"),
        cgst=po_data.get("cgst"),
        sgst=po_data.get("sgst"),
        igst=po_data.get("igst"),
        total_amount=po_data.get("total_amount"),
        raw_text=po_data.get("raw_text"),
        status="pending",
    )

    db.add(po)
    db.commit()
    db.refresh(po)
    print(f"✅ PO saved with ID: {po.id}")

    # 3️⃣ Save PO items (always fresh from OCR)
    for item in po_data.get("items", []):
        po_item = PurchaseOrderItem(
            purchase_order_id=po.id,
            description=item.get("description"),
            hsn_sac=item.get("hsn_sac"),
            gst_rate=item.get("gst_rate"),
            quantity=item.get("quantity"),
            rate=item.get("rate"),
            amount=item.get("amount"),
        )
        db.add(po_item)

    db.commit()
    print(f"✅ {len(po_data.get('items', []))} PO items saved")

    return po.id


