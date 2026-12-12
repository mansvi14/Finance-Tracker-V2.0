
from backend.database import SessionLocal
from sqlalchemy import text
from fastapi import APIRouter, HTTPException

router = APIRouter(prefix="/dn", tags=["Delivery Note"])

@router.get("/{dn_id}")
def get_delivery_note(dn_id: int):
    db = SessionLocal()

    dn = db.execute(
        text("SELECT * FROM delivery_note WHERE id = :id"),
        {"id": dn_id}
    ).fetchone()

    if not dn:
        raise HTTPException(status_code=404, detail="DN not found")

    items = db.execute(
        text("SELECT * FROM delivery_note_item WHERE dn_id = :id"),
        {"id": dn_id}
    ).fetchall()

    return {
        "dn": dict(dn._mapping),
        "items": [dict(i._mapping) for i in items]
    }
