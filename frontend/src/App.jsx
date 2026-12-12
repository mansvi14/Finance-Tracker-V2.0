import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import Upload from "./pages/Upload";
import ReviewExtractedData from "./pages/ReviewExtractedData";
import DeliveryNotePreview from "./pages/DeliveryNotePreview";
import PurchaseOrders from "./pages/PurchaseOrders";
import DeliveryNotes from "./pages/DeliveryNotes";
import ComplianceDashboard from './pages/ComplianceDashboard';
import EwayBills from './pages/EwayBills';
import Invoices from './pages/Invoices';
import UploadInvoice from './pages/UploadInvoice';
import InvoicePreview from './pages/InvoicePreview';
import ProtectedRoute from './routes/ProtectedRoute';


export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/upload" element={<Upload />} />
        <Route path="/review/:poId" element={<ReviewExtractedData />} />
        <Route path="/delivery-notes" element={<DeliveryNotes />} />
        <Route path="/delivery-notes/:dnId" element={<DeliveryNotePreview />} />
        <Route path="/purchase-orders" element={<PurchaseOrders />} />
        <Route path="/compliance-dashboard" element={<ComplianceDashboard />} />
        <Route path="/eway-bills" element={<EwayBills />} />
        <Route path="/invoices" element={<Invoices />} />
        <Route path="/invoices/upload" element={<UploadInvoice />} />
        <Route path="/invoices/:invoiceId" element={<InvoicePreview />} />
      </Route>

    </Routes>
  );
}
