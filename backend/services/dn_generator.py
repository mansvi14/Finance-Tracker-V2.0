from sqlalchemy.orm import Session
from backend.models.purchase_order import PurchaseOrder
from backend.models.purchase_order_item import PurchaseOrderItem
from backend.models.delivery_note import DeliveryNote
from backend.models.delivery_note_item import DeliveryNoteItem
from datetime import date

def create_dn_from_po(db: Session, po_id: int) -> int:
    """Generate Delivery Note from Purchase Order with complete data snapshot"""
    
    # 1️⃣ Fetch PO with all items
    po = db.query(PurchaseOrder).filter(PurchaseOrder.id == po_id).first()
    if not po:
        raise Exception(f"Purchase Order with ID {po_id} not found")

    # 2️⃣ Check if DN already exists for this PO
    existing_dn = db.query(DeliveryNote).filter(DeliveryNote.po_id == po_id).first()

    if existing_dn:
        # Reuse existing DN number but refresh all data from latest PO snapshot
        dn = existing_dn
        print(f"⚠️ DN already exists for PO {po.po_number}. Refreshing DN ID: {dn.id}")
    else:
        # 3️⃣ Generate unique DN number
        latest_dn = db.query(DeliveryNote).order_by(DeliveryNote.id.desc()).first()
        dn_sequence = (latest_dn.id + 1) if latest_dn else 1
        dn_number = f"DN-{dn_sequence:06d}"  # DN-000001, DN-000002, etc.

        # 4️⃣ Create DN with required fields set immediately
        dn = DeliveryNote(
            dn_number=dn_number,
            dn_date=date.today(),
            po_id=po.id,
            po_number=po.po_number,  # Set immediately to avoid NOT NULL error
            po_date=po.po_date,
            status="draft",
        )
        db.add(dn)
        db.commit()
        db.refresh(dn)
        print(f"✅ DN created: {dn.dn_number} for PO: {po.po_number}")

    # 4️⃣ Update DN snapshot fields from PO (common path)
    dn.po_number = po.po_number
    dn.po_date = po.po_date

    # Buyer snapshot
    dn.buyer_name = po.buyer_name
    dn.buyer_address = po.buyer_address
    dn.buyer_gstin = po.buyer_gstin

    # Supplier snapshot
    dn.supplier_name = po.supplier_name
    dn.supplier_address = po.supplier_address
    dn.supplier_gstin = po.supplier_gstin
    dn.supplier_state = "Maharashtra"  # TODO: derive from address if needed
    dn.supplier_state_code = "27"

    # Dispatch details (can be edited later, only set defaults if empty)
    if not dn.dispatch_doc_no:
        dn.dispatch_doc_no = dn.dn_number
    if not dn.dispatch_through:
        dn.dispatch_through = "By Road"
    if not dn.destination:
        dn.destination = "Pune"
    if not dn.terms_of_delivery:
        dn.terms_of_delivery = "30 Days"

    # Financial details from PO
    dn.subtotal = po.subtotal
    dn.cgst = po.cgst
    dn.sgst = po.sgst
    dn.igst = po.igst
    dn.total_amount = po.total_amount

    db.commit()

    # 5️⃣ Copy PO items to DN items (always refresh from latest PO snapshot)
    db.query(DeliveryNoteItem).filter(DeliveryNoteItem.dn_id == dn.id).delete()
    po_items = db.query(PurchaseOrderItem).filter(
        PurchaseOrderItem.purchase_order_id == po.id
    ).all()

    total_qty = 0
    for item in po_items:
        dn_item = DeliveryNoteItem(
            dn_id=dn.id,
            description=item.description,
            hsn_sac=item.hsn_sac or "94042190",  # Use from PO or default
            gst_rate=item.gst_rate or 18,
            quantity=item.quantity,
            rate=item.rate,
            amount=item.amount
        )
        db.add(dn_item)
        total_qty += (item.quantity or 0)

    # Update total quantity
    dn.total_quantity = total_qty
    
    db.commit()
    print(f"✅ {len(po_items)} items copied to DN")

    return dn.id
