from sqlalchemy import Column, Integer, String, Numeric, ForeignKey
from sqlalchemy.orm import relationship
from backend.database import Base

class TaxInvoiceItem(Base):
    __tablename__ = "tax_invoice_item"

    id = Column(Integer, primary_key=True, index=True)
    invoice_id = Column(Integer, ForeignKey("tax_invoice.id"), nullable=False)
    tax_invoice = relationship("TaxInvoice", back_populates="items")

    # Item Details (exact copy from DN)
    description = Column(String)
    hsn_sac = Column(String(20))
    gst_rate = Column(Numeric(5, 2))
    quantity = Column(Numeric(10, 2))
    rate = Column(Numeric(10, 2))
    per = Column(String(10))  # Unit (nos, kg, etc.)
    amount = Column(Numeric(12, 2))
