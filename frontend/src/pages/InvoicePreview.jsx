import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit2, Save, X } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import TaxInvoiceDisplay from '../components/TaxInvoiceDisplay';
import { invoiceAPI } from '../api/apiClient';

export default function InvoicePreview() {
    const { invoiceId } = useParams();
    const navigate = useNavigate();
    const [invoice, setInvoice] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [isEditing, setIsEditing] = useState(false);
    const [editedInvoice, setEditedInvoice] = useState(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        fetchInvoice();
    }, [invoiceId]);

    const fetchInvoice = async () => {
        try {
            setLoading(true);
            const data = await invoiceAPI.getById(invoiceId);
            setInvoice(data);
            setEditedInvoice(data);
        } catch (err) {
            setError('Failed to load invoice');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = () => {
        setIsEditing(true);
        setEditedInvoice({ ...invoice });
    };

    const handleCancel = () => {
        setIsEditing(false);
        setEditedInvoice(invoice);
    };

    const handleSave = async () => {
        try {
            setSaving(true);
            const updated = await invoiceAPI.update(invoiceId, editedInvoice);
            setInvoice(updated);
            setIsEditing(false);
            setError('');
        } catch (err) {
            setError('Failed to save changes');
            console.error(err);
        } finally {
            setSaving(false);
        }
    };

    const handleFieldChange = (field, value) => {
        setEditedInvoice(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const handleDownload = async () => {
        setError('');
        try {
            const pdf = await invoiceAPI.getPDF(invoiceId);
            const url = URL.createObjectURL(pdf);
            const link = document.createElement('a');
            link.href = url;
            link.download = `Invoice_${invoice.invoice_number.replaceAll('/', '_')}.pdf`;
            link.click();
            setTimeout(() => URL.revokeObjectURL(url), 0);
        } catch {
            setError('Failed to download invoice PDF');
        }
    };

    if (loading) {
        return (
            <div className="page-container">
                <Sidebar />
                <div className="page-content flex items-center justify-center min-h-screen">
                    <div className="text-center">
                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                        <p className="mt-2 text-gray-600">Loading invoice...</p>
                    </div>
                </div>
            </div>
        );
    }

    if (error && !invoice) {
        return (
            <div className="page-container">
                <Sidebar />
                <div className="page-content flex items-center justify-center min-h-screen">
                    <div className="text-center">
                        <p className="text-red-600 mb-4">{error}</p>
                        <button
                            onClick={() => navigate('/invoices')}
                            className="text-blue-600 hover:underline"
                        >
                            ← Back to Invoices
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="page-container">
            <Sidebar />

            <div className="page-content">
                {/* Header */}
                <div className="mb-6 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => navigate('/invoices')}
                            className="text-gray-600 hover:text-gray-900 flex items-center gap-2"
                        >
                            <ArrowLeft className="w-5 h-5" />
                            Back to Invoices
                        </button>
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">
                                {invoice?.invoice_number}
                            </h1>
                            <p className="text-sm text-gray-600">
                                DN: {invoice?.dn_number}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        {!isEditing && (
                            <button
                                type="button"
                                onClick={handleDownload}
                                className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                Download PDF
                            </button>
                        )}
                        {!isEditing ? (
                            <button
                                onClick={handleEdit}
                                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                            >
                                <Edit2 className="w-4 h-4" />
                                Edit Invoice
                            </button>
                        ) : (
                            <>
                                <button
                                    onClick={handleCancel}
                                    className="flex items-center gap-2 bg-gray-200 hover:bg-gray-300 text-gray-700 px-4 py-2 rounded-lg font-medium transition-colors"
                                >
                                    <X className="w-4 h-4" />
                                    Cancel
                                </button>
                                <button
                                    onClick={handleSave}
                                    disabled={saving}
                                    className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50"
                                >
                                    <Save className="w-4 h-4" />
                                    {saving ? 'Saving...' : 'Save Changes'}
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {error && (
                    <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                        {error}
                    </div>
                )}

                {/* Edit Form */}
                {isEditing && (
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
                        <h2 className="text-lg font-semibold mb-4">Edit Invoice Details</h2>

                        <div className="grid grid-cols-2 gap-4">
                            {/* Invoice Basic Info */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Invoice Number
                                </label>
                                <input
                                    type="text"
                                    value={editedInvoice.invoice_number || ''}
                                    onChange={(e) => handleFieldChange('invoice_number', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Invoice Date
                                </label>
                                <input
                                    type="date"
                                    value={editedInvoice.invoice_date || ''}
                                    onChange={(e) => handleFieldChange('invoice_date', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            {/* Tax Amounts */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Subtotal (Taxable Amount)
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    value={editedInvoice.subtotal || ''}
                                    onChange={(e) => handleFieldChange('subtotal', parseFloat(e.target.value))}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    CGST Amount
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    value={editedInvoice.cgst || ''}
                                    onChange={(e) => handleFieldChange('cgst', parseFloat(e.target.value))}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    SGST Amount
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    value={editedInvoice.sgst || ''}
                                    onChange={(e) => handleFieldChange('sgst', parseFloat(e.target.value))}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    IGST Amount
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    value={editedInvoice.igst || ''}
                                    onChange={(e) => handleFieldChange('igst', parseFloat(e.target.value))}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Total Amount
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    value={editedInvoice.total_amount || ''}
                                    onChange={(e) => handleFieldChange('total_amount', parseFloat(e.target.value))}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            {/* Supplier Details */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Supplier Name
                                </label>
                                <input
                                    type="text"
                                    value={editedInvoice.supplier_name || ''}
                                    onChange={(e) => handleFieldChange('supplier_name', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Supplier GSTIN
                                </label>
                                <input
                                    type="text"
                                    value={editedInvoice.supplier_gstin || ''}
                                    onChange={(e) => handleFieldChange('supplier_gstin', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            <div className="col-span-2">
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Supplier Address
                                </label>
                                <textarea
                                    value={editedInvoice.supplier_address || ''}
                                    onChange={(e) => handleFieldChange('supplier_address', e.target.value)}
                                    rows={2}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            {/* Buyer Details */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Buyer Name
                                </label>
                                <input
                                    type="text"
                                    value={editedInvoice.buyer_name || ''}
                                    onChange={(e) => handleFieldChange('buyer_name', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Buyer GSTIN
                                </label>
                                <input
                                    type="text"
                                    value={editedInvoice.buyer_gstin || ''}
                                    onChange={(e) => handleFieldChange('buyer_gstin', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            <div className="col-span-2">
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Buyer Address
                                </label>
                                <textarea
                                    value={editedInvoice.buyer_address || ''}
                                    onChange={(e) => handleFieldChange('buyer_address', e.target.value)}
                                    rows={2}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Buyer State
                                </label>
                                <input
                                    type="text"
                                    value={editedInvoice.buyer_state || ''}
                                    onChange={(e) => handleFieldChange('buyer_state', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Supplier State
                                </label>
                                <input
                                    type="text"
                                    value={editedInvoice.supplier_state || ''}
                                    onChange={(e) => handleFieldChange('supplier_state', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Supplier Email
                                </label>
                                <input
                                    type="email"
                                    value={editedInvoice.supplier_email || ''}
                                    onChange={(e) => handleFieldChange('supplier_email', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            {/* Reference Details */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    PO Number
                                </label>
                                <input
                                    type="text"
                                    value={editedInvoice.po_number || ''}
                                    onChange={(e) => handleFieldChange('po_number', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    PO Date
                                </label>
                                <input
                                    type="date"
                                    value={editedInvoice.po_date || ''}
                                    onChange={(e) => handleFieldChange('po_date', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Delivery Note Number
                                </label>
                                <input
                                    type="text"
                                    value={editedInvoice.dn_number || ''}
                                    onChange={(e) => handleFieldChange('dn_number', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Vehicle Number
                                </label>
                                <input
                                    type="text"
                                    value={editedInvoice.vehicle_number || ''}
                                    onChange={(e) => handleFieldChange('vehicle_number', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            {/* Dispatch & Terms */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Dispatched Through
                                </label>
                                <input
                                    type="text"
                                    value={editedInvoice.dispatch_through || ''}
                                    onChange={(e) => handleFieldChange('dispatch_through', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Destination
                                </label>
                                <input
                                    type="text"
                                    value={editedInvoice.destination || ''}
                                    onChange={(e) => handleFieldChange('destination', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Terms of Delivery
                                </label>
                                <input
                                    type="text"
                                    value={editedInvoice.terms_of_delivery || ''}
                                    onChange={(e) => handleFieldChange('terms_of_delivery', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Terms of Payment
                                </label>
                                <input
                                    type="text"
                                    value={editedInvoice.terms_of_payment || ''}
                                    onChange={(e) => handleFieldChange('terms_of_payment', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            <div className="col-span-2">
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Amount in Words
                                </label>
                                <input
                                    type="text"
                                    value={editedInvoice.amount_in_words || ''}
                                    onChange={(e) => handleFieldChange('amount_in_words', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    placeholder="e.g., INR One Lakh Thirty Three Thousand Nine Hundred Seventy Eight Only"
                                />
                            </div>

                            <div className="col-span-2">
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Declaration
                                </label>
                                <textarea
                                    value={editedInvoice.declaration || ''}
                                    onChange={(e) => handleFieldChange('declaration', e.target.value)}
                                    rows={3}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Status
                                </label>
                                <select
                                    value={editedInvoice.status || 'draft'}
                                    onChange={(e) => handleFieldChange('status', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                >
                                    <option value="draft">Draft</option>
                                    <option value="finalized">Finalized</option>
                                </select>
                            </div>
                        </div>
                    </div>
                )}

                {/* Invoice Display */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                    <TaxInvoiceDisplay invoiceData={isEditing ? editedInvoice : invoice} />
                </div>
            </div>
        </div>
    );
}
