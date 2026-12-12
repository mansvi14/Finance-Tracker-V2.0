from sqlalchemy import Column, Integer, String, Date, Numeric, ForeignKey, Text, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from backend.database import Base

class TaxInvoice(Base):
    __tablename__ = "tax_invoice"

    id = Column(Integer, primary_key=True, index=True)

    # Invoice Basic Info
    invoice_number = Column(String(50), unique=True, nullable=False, index=True)
    invoice_date = Column(Date, nullable=True)

    # Link to Delivery Note
    linked_dn_id = Column(Integer, ForeignKey("delivery_note.id"), nullable=False)
    dn_number = Column(String(50), nullable=False)
    dn_date = Column(Date, nullable=True)

    # Link to PO (inherited from DN)
    po_number = Column(String(50), nullable=True)
    po_date = Column(Date, nullable=True)

    # Buyer Details (from DN)
    buyer_name = Column(String(255), nullable=True)
    buyer_address = Column(Text, nullable=True)
    buyer_gstin = Column(String(15), nullable=True)
    buyer_state = Column(String(100), nullable=True)
    buyer_state_code = Column(String(10), nullable=True)
    
    # Consignee Details (from DN)
    consignee_name = Column(String(255), nullable=True)
    consignee_address = Column(Text, nullable=True)
    consignee_gstin = Column(String(15), nullable=True)
    consignee_state = Column(String(100), nullable=True)
    consignee_state_code = Column(String(10), nullable=True)
    
    # Supplier Details (from DN)
    supplier_name = Column(String(255), nullable=True)
    supplier_address = Column(Text, nullable=True)
    supplier_gstin = Column(String(15), nullable=True)
    supplier_state = Column(String(100), nullable=True)
    supplier_state_code = Column(String(10), nullable=True)
    supplier_email = Column(String(255), nullable=True)
    
    # Transport Details (from DN)
    dispatch_doc_no = Column(String(100), nullable=True)
    dispatch_through = Column(String(255), nullable=True)
    destination = Column(String(255), nullable=True)
    terms_of_delivery = Column(String(255), nullable=True)
    terms_of_payment = Column(String(255), nullable=True)
    transport_mode = Column(String(20), nullable=True)
    vehicle_number = Column(String(20), nullable=True)
    
    # Financial Details
    subtotal = Column(Numeric(12, 2), nullable=True)
    cgst = Column(Numeric(12, 2), nullable=True)
    sgst = Column(Numeric(12, 2), nullable=True)
    igst = Column(Numeric(12, 2), nullable=True)
    round_off = Column(Numeric(12, 2), nullable=True)
    total_amount = Column(Numeric(12, 2), nullable=True)
    total_quantity = Column(Numeric(12, 2), nullable=True)
    amount_in_words = Column(Text, nullable=True)
    
    # Tax Invoice Specific Fields
    declaration = Column(Text, default="We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.")
    
    # Metadata
    status = Column(String(50), default="draft")  # draft, finalized
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    items = relationship(
        "TaxInvoiceItem",
        back_populates="tax_invoice",
        cascade="all, delete-orphan"
    )
    
    delivery_note = relationship(
        "DeliveryNote",
        back_populates="tax_invoice"
    )
