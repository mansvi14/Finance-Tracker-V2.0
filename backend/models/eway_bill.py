from sqlalchemy import Column, Integer, String, Date, Numeric, ForeignKey, Text, DateTime, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from backend.database import Base

class EwayBill(Base):
    __tablename__ = "eway_bill"

    id = Column(Integer, primary_key=True, index=True)

    # Section 1: e-Way Bill Details
    eway_bill_no = Column(String(12), unique=True, nullable=False, index=True)
    generated_by = Column(String(15), nullable=True)  # GSTIN
    supply_type = Column(String(20), nullable=True)  # Outward/Inward
    mode = Column(String(20), nullable=True)  # Road/Rail/Air/Ship
    approx_distance = Column(Numeric(10, 2), nullable=True)  # KM
    transaction_type = Column(String(50), nullable=True)  # Regular/Bill To-Ship To
    generated_date = Column(DateTime(timezone=True), nullable=True)
    valid_upto = Column(DateTime(timezone=True), nullable=True)

    # Section 2: Address Details
    from_name = Column(String(255), nullable=True)
    from_gstin = Column(String(15), nullable=True)
    from_address = Column(Text, nullable=True)
    to_name = Column(String(255), nullable=True)
    to_gstin = Column(String(15), nullable=True)
    to_address = Column(Text, nullable=True)
    dispatch_from_address = Column(Text, nullable=True)
    ship_to_address = Column(Text, nullable=True)

    # Section 4: Transportation Details
    transporter_id = Column(String(15), nullable=True)  # GSTIN
    transporter_name = Column(String(255), nullable=True)
    transport_doc_no = Column(String(100), nullable=True)
    transport_doc_date = Column(Date, nullable=True)

    # Section 5: Vehicle Details
    vehicle_no = Column(String(20), nullable=True)
    vehicle_from_location = Column(String(255), nullable=True)
    cewb_no = Column(String(50), nullable=True)

    # Link to Delivery Note
    linked_dn_id = Column(Integer, ForeignKey("delivery_note.id"), nullable=False)

    # Status & Metadata
    status = Column(String(20), default="VALID")  # VALID/CANCELLED/EXPIRED
    qr_data = Column(Text, nullable=True)
    gsp_response = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationship
    delivery_note = relationship("DeliveryNote", back_populates="eway_bill")
