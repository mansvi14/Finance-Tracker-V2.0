from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from sqlalchemy.orm import Session
from backend.database import get_db

from backend.services.ocr_service import extract_text
from backend.services.po_parser import parse_po
from backend.services.po_service import save_po_to_db
from backend.services.dn_generator import create_dn_from_po

router = APIRouter(tags=["Upload"])


@router.post("/")
async def upload_po(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    try:
        file_bytes = await file.read()

        # 1️⃣ OCR
        text = extract_text(file_bytes, file.filename)

        # 2️⃣ Parse PO
        po_data = parse_po(text)
        po_data["raw_text"] = text

        # 3️⃣ Save PO (will raise ValueError if duplicate)
        po_id = save_po_to_db(db, po_data)

        # 4️⃣ Create DN
        dn_id = create_dn_from_po(db, po_id)

        return {
            "po_id": po_id,
            "dn_id": dn_id,
            "message": "PO uploaded and DN created successfully"
        }
    
    except ValueError as e:
        error_msg = str(e)
        # Check if it's a duplicate PO error
        if error_msg.startswith("DUPLICATE_PO:"):
            parts = error_msg.split(":")
            existing_po_id = int(parts[1])
            po_number = parts[2]
            
            # Get the DN ID associated with this PO
            from backend.models import DeliveryNote
            dn = db.query(DeliveryNote).filter(DeliveryNote.po_id == existing_po_id).first()
            dn_id = dn.id if dn else None
            
            raise HTTPException(
                status_code=409,
                detail={
                    "error": "duplicate_po",
                    "message": "Purchase Order Already Uploaded",
                    "po_id": existing_po_id,
                    "po_number": po_number,
                    "dn_id": dn_id
                }
            )
        else:
            # Other ValueError - bad data
            raise HTTPException(status_code=400, detail=str(e))

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
