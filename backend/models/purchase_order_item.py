from sqlalchemy import Column, Integer, String, Numeric, ForeignKey, Text
from sqlalchemy.orm import relationship
from backend.database import Base

class PurchaseOrderItem(Base):
    __tablename__ = "purchase_order_item"

    id = Column(Integer, primary_key=True, index=True)
    purchase_order_id = Column(Integer, ForeignKey("purchase_order.id"), nullable=False)

    description = Column(Text, nullable=True)
    hsn_sac = Column(String(20), nullable=True)
    gst_rate = Column(Numeric(5, 2), nullable=True)
    quantity = Column(Numeric(10, 2), nullable=True)
    rate = Column(Numeric(12, 2), nullable=True)
    amount = Column(Numeric(12, 2), nullable=True)

    po = relationship("PurchaseOrder", back_populates="items")

