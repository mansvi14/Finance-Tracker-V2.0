from sqlalchemy import Column, Integer, String, Numeric, ForeignKey
from sqlalchemy.orm import relationship
from backend.database import Base

class DeliveryNoteItem(Base):
    __tablename__ = "delivery_note_item"

    id = Column(Integer, primary_key=True, index=True)
    dn_id = Column(Integer, ForeignKey("delivery_note.id"), nullable=False)
    delivery_note = relationship("DeliveryNote", back_populates="items")

    description = Column(String)
    hsn_sac = Column(String(20))
    gst_rate = Column(Numeric(5, 2))
    quantity = Column(Numeric(10, 2))
    rate = Column(Numeric(10, 2))
    amount = Column(Numeric(12, 2))

    # ✅ STRING reference
