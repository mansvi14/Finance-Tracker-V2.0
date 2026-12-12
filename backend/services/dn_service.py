from backend.database import SessionLocal
from backend.models.delivery_note import DeliveryNote
from backend.models.delivery_note_item import DeliveryNoteItem

def get_dn_by_id(dn_id: int):
    db = SessionLocal()
    try:
        dn = db.query(DeliveryNote).filter(DeliveryNote.id == dn_id).first()

        if not dn:
            return None

        items = (
            db.query(DeliveryNoteItem)
            .filter(DeliveryNoteItem.dn_id == dn.id)
            .all()
        )

        return {
            "header": {
                "dn_id": dn.id,
                "dn_number": dn.dn_number,
                "dn_date": dn.dn_date,
                "po_number": dn.po_number,
                "buyer_name": dn.buyer_name,
                "destination": dn.destination,
                "total_amount": float(dn.total_amount) if dn.total_amount else 0
            },
            "items": [
                {
                    "id": item.id,
                    "description": item.description,
                    "hsn_sac": item.hsn_sac,
                    "gst_rate": float(item.gst_rate),
                    "quantity": float(item.quantity),
                    "rate": float(item.rate),
                    "amount": float(item.amount)
                }
                for item in items
            ]
        }
    finally:
        db.close()
