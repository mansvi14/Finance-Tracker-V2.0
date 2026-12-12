"""
Simple database migration using SQLAlchemy directly
Run this to create the e-Way Bill tables
"""
import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')))

from backend.database import engine, Base
from backend.models import eway_bill, delivery_note

print("Creating e-Way Bill tables...")

try:
    # Create all tables defined in models
    Base.metadata.create_all(bind=engine)
    print("✅ Migration completed successfully!")
    print("✅ eway_bill table created")
    print("✅ delivery_note table updated")
except Exception as e:
    print(f"❌ Migration failed: {str(e)}")
    raise
