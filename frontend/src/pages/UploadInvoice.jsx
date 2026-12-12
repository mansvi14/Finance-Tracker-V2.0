import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Upload as UploadIcon, CheckCircle, AlertCircle } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import Modal from '../components/Modal';
import { dnAPI, invoiceAPI } from '../api/apiClient';

export default function UploadInvoice() {
    const [deliveryNotes, setDeliveryNotes] = useState([]);
    const [selectedDN, setSelectedDN] = useState('');
    const [invoiceNumber, setInvoiceNumber] = useState('');
    const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
    const [declaration, setDeclaration] = useState('We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [loadingDNs, setLoadingDNs] = useState(true);
    const [showDuplicateModal, setShowDuplicateModal] = useState(false);
    const [duplicateInvoiceData, setDuplicateInvoiceData] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        fetchDeliveryNotes();
        fetchNextInvoiceNumber();
    }, []);

    const fetchDeliveryNotes = async () => {
        try {
            const data = await dnAPI.getAll();
            setDeliveryNotes(data);
        } catch (err) {
            console.error('Failed to fetch delivery notes:', err);
        } finally {
            setLoadingDNs(false);
        }
    };

    const fetchNextInvoiceNumber = async () => {
        try {
            const data = await invoiceAPI.getNextNumber();
            setInvoiceNumber(data.next_invoice_number);
        } catch (err) {
            console.error('Failed to fetch next invoice number:', err);
        }
    };

    const handleGenerateInvoice = async () => {
        if (!selectedDN) {
            setError('Please select a Delivery Note');
            return;
        }

        if (!invoiceNumber) {
            setError('Please enter an invoice number');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const invoice = await invoiceAPI.createFromDN({
                dn_id: parseInt(selectedDN),
                invoice_number: invoiceNumber,
                invoice_date: invoiceDate,
                declaration: declaration
            });

            // Navigate to the created invoice
            navigate(`/invoices/${invoice.id}`);
        } catch (err) {
            // Check for duplicate invoice error (409 status)
            if (err.response?.status === 409 && err.response?.data?.detail?.error === 'duplicate_invoice') {
                setDuplicateInvoiceData({
                    invoice_id: err.response.data.detail.invoice_id,
                    invoice_number: err.response.data.detail.invoice_number,
                    dn_id: err.response.data.detail.dn_id
                });
                setShowDuplicateModal(true);
            } else {
                setError(
                    err.response?.data?.detail ||
                    'Failed to generate invoice. Please try again.'
                );
            }
        } finally {
            setLoading(false);
        }
    };

    const handleViewExistingInvoice = () => {
        setShowDuplicateModal(false);
        navigate(`/invoices/${duplicateInvoiceData.invoice_id}`);
    };

    const handleCloseDuplicateModal = () => {
        setShowDuplicateModal(false);
        setSelectedDN('');
    };

    return (
        <div className="flex h-screen bg-gray-50">
            <Sidebar />

            <div className="flex-1 flex flex-col overflow-hidden ml-64">
                <main className="flex-1 overflow-y-auto">
                    <div className="max-w-4xl mx-auto px-6 py-12">

                        <div className="flex justify-center mb-6">
                            <div className="inline-flex items-center gap-2 bg-blue-100 text-blue-700 px-4 py-2 rounded-full text-sm font-medium">
                                <FileText className="w-4 h-4" />
                                Invoice Generator
                            </div>
                        </div>

                        <div className="text-center mb-8">
                            <h1 className="text-4xl font-bold text-gray-900 mb-2">
                                Generate Tax Invoice
                            </h1>
                            <p className="text-gray-600">
                                Select a Delivery Note to generate an invoice
                            </p>
                        </div>

                        {error && (
                            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                                {error}
                            </div>
                        )}

                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 mb-6">
                            <h2 className="text-lg font-semibold mb-4">Invoice Details</h2>

                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Select Delivery Note *
                                    </label>
                                    {loadingDNs ? (
                                        <div className="text-gray-500 text-sm">Loading delivery notes...</div>
                                    ) : (
                                        <select
                                            value={selectedDN}
                                            onChange={(e) => setSelectedDN(e.target.value)}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        >
                                            <option value="">-- Select a Delivery Note --</option>
                                            {deliveryNotes.map((dn) => (
                                                <option key={dn.id} value={dn.id}>
                                                    {dn.dn_number} - {dn.buyer_name} (₹{parseFloat(dn.total_amount || 0).toLocaleString('en-IN')})
                                                </option>
                                            ))}
                                        </select>
                                    )}
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Invoice Number *
                                        </label>
                                        <input
                                            type="text"
                                            value={invoiceNumber}
                                            onChange={(e) => setInvoiceNumber(e.target.value)}
                                            placeholder="RDS-26/0001"
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Invoice Date *
                                        </label>
                                        <input
                                            type="date"
                                            value={invoiceDate}
                                            onChange={(e) => setInvoiceDate(e.target.value)}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Declaration
                                    </label>
                                    <textarea
                                        value={declaration}
                                        onChange={(e) => setDeclaration(e.target.value)}
                                        rows={3}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
                            <h3 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
                                <CheckCircle className="w-5 h-5" />
                                What happens next:
                            </h3>
                            <ol className="space-y-2 text-blue-800 text-sm">
                                <li>1. All data from the selected Delivery Note will be copied to the invoice</li>
                                <li>2. The invoice will be created with your specified number and date</li>
                                <li>3. You can view, edit, and print the invoice</li>
                                <li>4. Download as PDF for your records</li>
                            </ol>
                        </div>

                        <div className="flex justify-center gap-4">
                            <button
                                onClick={() => navigate('/invoices')}
                                className="bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold py-3 px-8 rounded-lg transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleGenerateInvoice}
                                disabled={loading || !selectedDN}
                                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-8 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                            >
                                {loading ? (
                                    <>
                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                        Generating...
                                    </>
                                ) : (
                                    <>
                                        <FileText className="w-5 h-5" />
                                        Generate Invoice
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </main>
            </div>

            {/* Duplicate Invoice Modal */}
            <Modal
                isOpen={showDuplicateModal}
                onClose={handleCloseDuplicateModal}
                title="Tax Invoice Already Generated"
                message="An invoice already exists for this Delivery Note."
                icon={AlertCircle}
                iconBgColor="bg-yellow-100"
                iconColor="text-yellow-600"
                primaryButton={{
                    text: 'View Existing Invoice',
                    onClick: handleViewExistingInvoice
                }}
                secondaryButton={{
                    text: 'Cancel',
                    onClick: handleCloseDuplicateModal
                }}
            />
        </div>
    );
}
