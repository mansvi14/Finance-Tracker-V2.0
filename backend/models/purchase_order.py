from sqlalchemy import Column, Integer, String, Numeric, Text, Date, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from backend.database import Base

class PurchaseOrder(Base):
    __tablename__ = "purchase_order"

    id = Column(Integer, primary_key=True, index=True)
    
    # PO Basic Info
    po_number = Column(String(100), unique=True, nullable=False, index=True)
    po_date = Column(Date, nullable=True)
    
    # Buyer Details
    buyer_name = Column(String(255), nullable=True)
    buyer_address = Column(Text, nullable=True)
    buyer_gstin = Column(String(15), nullable=True)
    
    # Supplier Details
    supplier_name = Column(String(255), nullable=True)
    supplier_address = Column(Text, nullable=True)
    supplier_gstin = Column(String(15), nullable=True)
    
    # Financial Details
    subtotal = Column(Numeric(12, 2), nullable=True)
    cgst = Column(Numeric(12, 2), nullable=True)
    sgst = Column(Numeric(12, 2), nullable=True)
    igst = Column(Numeric(12, 2), nullable=True)
    total_amount = Column(Numeric(12, 2), nullable=True)
    
    # Metadata
    raw_text = Column(Text, nullable=True)
    status = Column(String(50), default="pending")  # pending, processed
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    items = relationship("PurchaseOrderItem", back_populates="po", cascade="all, delete-orphan")

