import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Search, Calendar, Package, IndianRupee, Trash2, AlertTriangle } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import Modal from '../components/Modal';
import { invoiceAPI } from '../api/apiClient';

export default function Invoices() {
    const [invoices, setInvoices] = useState([]);
    const [filteredInvoices, setFilteredInvoices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [invoiceToDelete, setInvoiceToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        fetchInvoices();
    }, []);

    useEffect(() => {
        filterInvoices();
    }, [searchTerm, invoices]);

    const fetchInvoices = async () => {
        try {
            const data = await invoiceAPI.getAll();
            setInvoices(data);
            setFilteredInvoices(data);
        } catch (error) {
            console.error('Failed to fetch invoices:', error);
        } finally {
            setLoading(false);
        }
    };

    const filterInvoices = () => {
        if (!searchTerm.trim()) {
            setFilteredInvoices(invoices);
            return;
        }

        const term = searchTerm.toLowerCase();
        const filtered = invoices.filter(invoice =>
            invoice.invoice_number?.toLowerCase().includes(term) ||
            invoice.dn_number?.toLowerCase().includes(term) ||
            invoice.buyer_name?.toLowerCase().includes(term) ||
            invoice.supplier_name?.toLowerCase().includes(term)
        );
        setFilteredInvoices(filtered);
    };

    const handleDeleteClick = (invoice, e) => {
        e.stopPropagation(); // Prevent row click
        setInvoiceToDelete(invoice);
        setShowDeleteModal(true);
    };

    const handleConfirmDelete = async () => {
        if (!invoiceToDelete) return;

        setDeleting(true);
        try {
            await invoiceAPI.delete(invoiceToDelete.id);
            // Refresh the list after deletion
            await fetchInvoices();
            setShowDeleteModal(false);
            setInvoiceToDelete(null);
        } catch (error) {
            console.error('Failed to delete invoice:', error);
            alert('Failed to delete invoice. Please try again.');
        } finally {
            setDeleting(false);
        }
    };

    const handleCancelDelete = () => {
        setShowDeleteModal(false);
        setInvoiceToDelete(null);
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    const formatAmount = (amount) => {
        if (!amount) return '₹0.00';
        return `₹${parseFloat(amount).toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;
    };

    return (
        <div className="flex h-screen bg-gray-50">
            <Sidebar />

            <div className="flex-1 flex flex-col overflow-hidden ml-64">
                {/* Header */}
                <div className="bg-white border-b border-gray-200 px-8 py-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="flex items-center gap-3 mb-2">
                                <div className="p-2 bg-blue-100 rounded-lg">
                                    <FileText className="w-6 h-6 text-blue-600" />
                                </div>
                                <h1 className="text-3xl font-bold text-gray-900">Tax Invoices</h1>
                            </div>
                            <p className="text-gray-600">Manage and view all tax invoices</p>
                        </div>
                        <button
                            onClick={() => navigate('/invoices/upload')}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold flex items-center gap-2 transition-colors"
                        >
                            <FileText className="w-5 h-5" />
                            Generate Invoice
                        </button>
                    </div>
                </div>

                {/* Search Bar */}
                <div className="bg-white px-8 py-4 border-b border-gray-200">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                        <input
                            type="text"
                            placeholder="Search by invoice number, DN number, buyer or supplier..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                    </div>
                </div>

                {/* Main Content */}
                <main className="flex-1 overflow-y-auto px-8 py-6">
                    {loading ? (
                        <div className="text-center py-12">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                            <p className="text-gray-600 mt-4">Loading invoices...</p>
                        </div>
                    ) : filteredInvoices.length === 0 ? (
                        <div className="text-center py-12">
                            <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">
                                {searchTerm ? 'No invoices found' : 'No invoices yet'}
                            </h3>
                            <p className="text-gray-600 mb-6">
                                {searchTerm
                                    ? 'Try adjusting your search terms'
                                    : 'Get started by generating your first tax invoice'}
                            </p>
                            {!searchTerm && (
                                <button
                                    onClick={() => navigate('/invoices/upload')}
                                    className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold inline-flex items-center gap-2"
                                >
                                    <FileText className="w-5 h-5" />
                                    Generate Invoice
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                            <table className="w-full">
                                <thead className="bg-gray-50 border-b border-gray-200">
                                    <tr>
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            Invoice Details
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            DN Number
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            Buyer
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            Date
                                        </th>
                                        <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            Amount
                                        </th>
                                        <th className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {filteredInvoices.map((invoice) => (
                                        <tr
                                            key={invoice.id}
                                            onClick={() => navigate(`/invoices/${invoice.id}`)}
                                            className="hover:bg-gray-50 cursor-pointer transition-colors"
                                        >
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="p-2 bg-blue-100 rounded">
                                                        <FileText className="w-4 h-4 text-blue-600" />
                                                    </div>
                                                    <div>
                                                        <div className="font-semibold text-gray-900">
                                                            {invoice.invoice_number || 'N/A'}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="text-gray-700">{invoice.dn_number || 'N/A'}</span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="text-gray-700">{invoice.buyer_name || 'N/A'}</span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2 text-gray-700">
                                                    <Calendar className="w-4 h-4 text-gray-400" />
                                                    {formatDate(invoice.invoice_date)}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <span className="font-semibold text-gray-900">
                                                    {formatAmount(invoice.total_amount)}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <button
                                                    onClick={(e) => handleDeleteClick(invoice, e)}
                                                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                    title="Delete Invoice"
                                                >
                                                    <Trash2 className="w-5 h-5" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </main>
            </div>

            {/* Delete Confirmation Modal */}
            <Modal
                isOpen={showDeleteModal}
                onClose={handleCancelDelete}
                title="Delete Tax Invoice?"
                message={`Are you sure you want to delete invoice ${invoiceToDelete?.invoice_number}? This action cannot be undone.`}
                icon={AlertTriangle}
                iconBgColor="bg-red-100"
                iconColor="text-red-600"
                primaryButton={{
                    text: deleting ? 'Deleting...' : 'Delete',
                    onClick: handleConfirmDelete,
                    disabled: deleting
                }}
                secondaryButton={{
                    text: 'Cancel',
                    onClick: handleCancelDelete,
                    disabled: deleting
                }}
                closeOnBackdrop={!deleting}
            />
        </div>
    );
}
