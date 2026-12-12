import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, AlertCircle } from 'lucide-react';
import Stepper from '../components/Stepper';
import Sidebar from '../components/Sidebar';
import FileUpload from '../components/FileUpload';
import Modal from '../components/Modal';
import { poAPI } from '../api/apiClient';

export default function UploadPO() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [duplicatePOData, setDuplicatePOData] = useState(null);
  const navigate = useNavigate();

  const handleFileSelect = (selectedFile) => {
    setFile(selectedFile);
    setError('');
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Please select a file to upload');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await poAPI.upload(file);

      // ✅ IMPORTANT FIX
      navigate(`/review/${response.po_id}`, {
        state: { dnId: response.dn_id },
      });
    } catch (err) {
      // Check for duplicate PO error (409 status)
      if (err.response?.status === 409 && err.response?.data?.detail?.error === 'duplicate_po') {
        setDuplicatePOData({
          po_id: err.response.data.detail.po_id,
          po_number: err.response.data.detail.po_number,
          dn_id: err.response.data.detail.dn_id
        });
        setShowDuplicateModal(true);
      } else {
        setError(
          err.response?.data?.detail ||
          'Failed to upload file. Please try again.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleViewExistingPO = () => {
    setShowDuplicateModal(false);
    navigate(`/review/${duplicatePOData.po_id}`, {
      state: { dnId: duplicatePOData.dn_id }
    });
  };

  const handleCloseDuplicateModal = () => {
    setShowDuplicateModal(false);
    setFile(null);
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />

      <div className="flex-1 flex items-center justify-center p-8">
        <div className="bg-white rounded-2xl shadow-xl p-10 w-full max-w-3xl">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-3 bg-purple-100 rounded-xl">
              <Sparkles className="w-8 h-8 text-purple-600" />
            </div>
          </div>

          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-2">
              Upload Purchase Order
            </h1>
            <p className="text-gray-600">
              Upload your Purchase Order PDF and we'll extract details automatically
            </p>
          </div>

          <Stepper
            currentStep={1}
            steps={['Upload', 'Review', 'Generate DN']}
            theme="light"
          />

          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <FileUpload
            onFileSelect={handleFileSelect}
            accept=".pdf,.jpg,.jpeg,.png"
            maxSizeMB={10}
          />

          <div className="flex justify-center mt-8">
            <button
              onClick={handleUpload}
              disabled={!file || loading}
              className="bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 px-8 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Processing…' : 'Upload & Process →'}
            </button>
          </div>
        </div>
      </div>

      {/* Duplicate PO Modal */}
      <Modal
        isOpen={showDuplicateModal}
        onClose={handleCloseDuplicateModal}
        title="Purchase Order Already Uploaded"
        message={`This Purchase Order has already been uploaded and processed. You can view the existing record from the Purchase Orders list.${duplicatePOData ? ` (PO: ${duplicatePOData.po_number})` : ''}`}
        icon={AlertCircle}
        iconBgColor="bg-yellow-100"
        iconColor="text-yellow-600"
        primaryButton={{
          text: 'View Existing PO',
          onClick: handleViewExistingPO
        }}
        secondaryButton={{
          text: 'Cancel',
          onClick: handleCloseDuplicateModal
        }}
      />
    </div>
  );
}
