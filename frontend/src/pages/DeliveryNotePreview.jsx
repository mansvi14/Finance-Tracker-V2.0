import EwayBillSection from '../components/EwayBillSection';
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { Printer, Save, ArrowLeft } from 'lucide-react';
import DeliveryNoteDocument from '../components/DeliveryNoteDocument';
import { dnAPI } from '../api/apiClient';
import '../components/DeliveryNoteDocument.css';


export default function DeliveryNotePreview() {
  const { dnId } = useParams();
  const navigate = useNavigate();
  const [dnData, setDnData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchDeliveryNote();
  }, [dnId]);

  const fetchDeliveryNote = async () => {
    try {
      const data = await dnAPI.getById(dnId);
      setDnData(data);
    } catch (err) {
      console.error('Failed to fetch delivery note:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Prepare data for update - include items array
      const updateData = {
        ...dnData,
        items: dnData.items || []
      };
      await dnAPI.update(dnId, updateData);
      alert('Delivery Note saved successfully!');
      // Refresh data after save
      await fetchDeliveryNote();
    } catch (err) {
      console.error('Save error:', err);
      alert(`Failed to save delivery note: ${err.response?.data?.detail || err.message || 'Unknown error'}`);
    } finally {
      setSaving(false);
    }
  };

  const handleExportPDF = async () => {
    try {
      const blob = await dnAPI.exportPDF(dnId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `DN-${dnData?.dn_number || dnId}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      alert('Failed to export PDF');
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading delivery note...</p>
        </div>
      </div>
    );
  }

  if (!dnData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">Failed to load delivery note</p>
          <button
            onClick={() => navigate('/delivery-notes')}
            className="text-purple-600 hover:text-purple-700"
          >
            Go back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Sidebar theme="light" />
      <div className="ml-64 p-8">
        {/* Top Bar */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-gray-900">DELIVERY NOTE</h1>
          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 px-4 py-2 rounded-lg transition-colors"
            >
              <Printer className="w-5 h-5" />
              Print
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
            >
              <Save className="w-5 h-5" />
              {saving ? 'Saving...' : 'Save Delivery Note'}
            </button>
          </div>
        </div>

        {/* Document */}
        <div className="bg-white rounded-lg shadow-lg p-8 print:shadow-none print:p-0 delivery-note-print-container">
          <DeliveryNoteDocument
            data={dnData}
            onUpdate={(newData) => setDnData(newData)}
          />
   <EwayBillSection dnId={dnId} dnData={dnData} />
        </div>
      </div>
    </div>
  );
}
