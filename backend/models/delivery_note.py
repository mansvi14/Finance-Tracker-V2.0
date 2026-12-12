from sqlalchemy import Column, Integer, String, Date, Numeric, ForeignKey, Text, DateTime, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from backend.database import Base

class DeliveryNote(Base):
    __tablename__ = "delivery_note"

    id = Column(Integer, primary_key=True, index=True)

    # DN Basic Info
    dn_number = Column(String(50), unique=True, nullable=False, index=True)
    dn_date = Column(Date, nullable=True)

    # Link to PO
    po_id = Column(Integer, ForeignKey("purchase_order.id"), nullable=False)
    po_number = Column(String(50), nullable=False)
    po_date = Column(Date, nullable=True)

    # Buyer Details (Snapshot from PO)
    buyer_name = Column(String(255), nullable=True)
    buyer_address = Column(Text, nullable=True)
    buyer_gstin = Column(String(15), nullable=True)
    
    # Supplier Details (Snapshot from PO)
    supplier_name = Column(String(255), nullable=True)
    supplier_address = Column(Text, nullable=True)
    supplier_gstin = Column(String(15), nullable=True)
    supplier_state = Column(String(100), nullable=True)
    supplier_state_code = Column(String(10), nullable=True)
    
    # Dispatch & Transport Details
    dispatch_doc_no = Column(String(100), nullable=True)
    dispatch_through = Column(String(255), nullable=True)
    destination = Column(String(255), nullable=True)
    terms_of_delivery = Column(String(255), nullable=True)
    transport_mode = Column(String(20), nullable=True)  # Road/Rail/Air/Ship/Non-motorized
    vehicle_number = Column(String(20), nullable=True)
    
    # e-Way Bill Compliance Fields
    eway_bill_required = Column(Integer, default=0)  # 0=No, 1=Yes (computed based on amount)
    dispatch_status = Column(String(50), default="PENDING")  # PENDING/READY_FOR_DISPATCH/DISPATCHED
    
    # Financial Details
    subtotal = Column(Numeric(12, 2), nullable=True)
    cgst = Column(Numeric(12, 2), nullable=True)
    sgst = Column(Numeric(12, 2), nullable=True)
    igst = Column(Numeric(12, 2), nullable=True)
    total_amount = Column(Numeric(12, 2), nullable=True)
    total_quantity = Column(Numeric(12, 2), nullable=True)
    
    # Metadata
    status = Column(String(50), default="draft")  # draft, finalized
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    items = relationship(
        "DeliveryNoteItem",
        back_populates="delivery_note",
        cascade="all, delete-orphan"
    )
    
    eway_bill = relationship(
        "EwayBill",
        back_populates="delivery_note",
        uselist=False,
        cascade="all, delete-orphan"
    )
    
    tax_invoice = relationship(
        "TaxInvoice",
        back_populates="delivery_note",
        uselist=False,
        cascade="all, delete-orphan"
    )

