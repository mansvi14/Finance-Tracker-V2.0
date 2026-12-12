import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import Stepper from '../components/Stepper';
import LineItemsTable from '../components/LineItemsTable';
import SummaryBox from '../components/SummaryBox';
import { poAPI } from '../api/apiClient';

export default function ReviewExtractedData() {
  const { poId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  // Get dnId from navigation state OR from PO data fetch
  const [dnId, setDnId] = useState(location.state?.dnId || null);

  const [loading, setLoading] = useState(true);
  const [poData, setPoData] = useState(null);
  const [lineItems, setLineItems] = useState([]);
  const [summary, setSummary] = useState({
    subtotal: 0,
    cgst: 0,
    sgst: 0,
    total: 0,
  });

  useEffect(() => {
    fetchPO();
  }, [poId]);

  const fetchPO = async () => {
    try {
      const data = await poAPI.getById(poId);

      // ✅ NORMALIZE BACKEND RESPONSE
      const normalized = {
        ...data,
        line_items: data.items || [],
        buyer: { name: data.buyer_name },
        supplier: { name: data.supplier_name },
      };

      setPoData(normalized);
      setLineItems(normalized.line_items);
      calculateSummary(normalized);

      // ✅ Set DN ID from PO data if not already set from navigation state
      if (!dnId && data.dn_id) {
        setDnId(data.dn_id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const calculateSummary = (data) => {
    // Ensure values are numbers
    const subtotal = data.line_items.reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0);

    // Use values from backend if available and valid, otherwise calculate
    const backendCGST = parseFloat(data.cgst);
    const backendSGST = parseFloat(data.sgst);
    const backendTotal = parseFloat(data.total_amount);

    const cgst = !isNaN(backendCGST) ? backendCGST : (subtotal * 0.09);
    const sgst = !isNaN(backendSGST) ? backendSGST : (subtotal * 0.09);

    // If backend provided a total, use it. Otherwise sum up components.
    const total = !isNaN(backendTotal) ? backendTotal : (subtotal + cgst + sgst);

    setSummary({
      subtotal: subtotal,
      cgst: cgst,
      sgst: sgst,
      total: total,
    });
  };

  const handleProceed = () => {
    if (!dnId) {
      alert('Delivery Note not found');
      return;
    }
    navigate(`/delivery-notes/${dnId}`);
  };

  if (loading) return <div className="p-10">Loading…</div>;
  if (!poData) return <div className="p-10">Failed to load PO</div>;

  return (
    <div className="min-h-screen bg-gray-50 p-10">
      <Stepper currentStep={2} steps={['Upload', 'Review', 'Generate DN']} />

      <SummaryBox label="PO Number" value={poData.po_number} />

      <SummaryBox
        label="Buyer"
        value={
          <div className="text-sm">
            <div className="font-bold text-base">{poData.buyer_name || poData.buyer?.name}</div>
            <div className="text-gray-600 whitespace-pre-line mt-1">
              {poData.buyer_address || poData.buyer?.address}
            </div>
          </div>
        }
      />

      <SummaryBox
        label="Supplier"
        value={
          <div className="text-sm">
            <div className="font-bold text-base">{poData.supplier_name || poData.supplier?.name}</div>
            <div className="text-gray-600 whitespace-pre-line mt-1">
              {poData.supplier_address || poData.supplier?.address}
            </div>
          </div>
        }
      />

      <LineItemsTable
        items={lineItems}
        onUpdate={(items) => {
          setLineItems(items);
          calculateSummary({ ...poData, line_items: items });
        }}
        editable
      />

      <div className="mt-6">
        <p>Subtotal: ₹{summary.subtotal}</p>
        <p>CGST: ₹{summary.cgst}</p>
        <p>SGST: ₹{summary.sgst}</p>
        <p className="font-bold">Total: ₹{summary.total}</p>
      </div>

      <button
        onClick={handleProceed}
        className="mt-8 bg-purple-600 text-white px-6 py-3 rounded-lg"
      >
        Proceed to Delivery Note →
      </button>
    </div>
  );
}
