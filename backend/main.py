import os

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.database import engine, Base
from backend.api.auth import router as auth_router
from backend.api.upload_po import router as upload_po_router
from backend.api.dn_api import router as dn_router
from backend.api.po_api import router as po_router
from backend.api.dashboard import router as dashboard_router
from backend.api.eway_bill_api import router as eway_bill_router
from backend.api.tax_invoice_api import router as tax_invoice_router
from backend.api.analytics_api import router as analytics_router
from backend.utils.dependencies import get_current_user



app = FastAPI(title="PO → DN Automation")

# ✅ CORS
frontend_url = os.getenv("FRONTEND_URL", "").strip().rstrip("/")
if os.getenv("RENDER") and (
    not frontend_url.startswith("https://")
    or not os.getenv("DOCFLOW_JWT_SECRET")
    or not os.getenv("DATABASE_URL")
):
    raise RuntimeError("Set HTTPS FRONTEND_URL, DOCFLOW_JWT_SECRET and DATABASE_URL on Render")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
        *([frontend_url] if frontend_url else []),
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ✅ CREATE TABLES SAFELY (ON STARTUP, NOT IMPORT)
@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)


@app.get("/health")
def health():
    return {"status": "ok"}

# ✅ ROUTERS
app.include_router(auth_router, prefix="/api/auth", tags=["Auth"])
require_session = [Depends(get_current_user)]
app.include_router(upload_po_router, prefix="/api/upload", tags=["Upload"], dependencies=require_session)
app.include_router(dn_router, prefix="/api/dn", tags=["Delivery Notes"], dependencies=require_session)
app.include_router(po_router, prefix="/api/po", tags=["Purchase Orders"], dependencies=require_session)
app.include_router(dashboard_router, prefix="/api/dashboard", tags=["Dashboard"], dependencies=require_session)
app.include_router(eway_bill_router, prefix="/api/eway-bill", tags=["e-Way Bill"], dependencies=require_session)
app.include_router(tax_invoice_router, prefix="/api/invoice", tags=["Tax Invoice"], dependencies=require_session)
app.include_router(analytics_router, dependencies=require_session)
