import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Modal from '../components/Modal';
import { FileSpreadsheet, Search, Calendar, Building2, Truck, ArrowUpRight, CheckCircle, XCircle, AlertCircle, Trash2, AlertTriangle } from 'lucide-react';
import { ewayBillAPI } from '../api/apiClient';

export default function EwayBills() {
    const [ewayBills, setEwayBills] = useState([]);
    const [filteredBills, setFilteredBills] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [billToDelete, setBillToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        fetchEwayBills();
    }, []);

    useEffect(() => {
        if (searchQuery.trim() === '') {
            setFilteredBills(ewayBills);
        } else {
            const query = searchQuery.toLowerCase();
            setFilteredBills(
                ewayBills.filter(
                    (bill) =>
                        bill.eway_bill_no?.toLowerCase().includes(query) ||
                        bill.dn_number?.toLowerCase().includes(query) ||
                        bill.from_name?.toLowerCase().includes(query) ||
                        bill.to_name?.toLowerCase().includes(query)
                )
            );
        }
    }, [searchQuery, ewayBills]);

    const fetchEwayBills = async () => {
        try {
            const data = await ewayBillAPI.getAll();
            setEwayBills(data);
            setFilteredBills(data);
        } catch (err) {
            console.error('Failed to fetch e-Way Bills:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteClick = (bill, e) => {
        e.stopPropagation(); // Prevent row click
        setBillToDelete(bill);
        setShowDeleteModal(true);
    };

    const handleConfirmDelete = async () => {
        if (!billToDelete) return;

        setDeleting(true);
        try {
            await ewayBillAPI.delete(billToDelete.id);
            // Refresh the list after deletion
            await fetchEwayBills();
            setShowDeleteModal(false);
            setBillToDelete(null);
        } catch (error) {
            console.error('Failed to delete e-Way Bill:', error);
            alert('Failed to delete e-Way Bill. Please try again.');
        } finally {
            setDeleting(false);
        }
    };

    const handleCancelDelete = () => {
        setShowDeleteModal(false);
        setBillToDelete(null);
    };

    const getStatusBadge = (status) => {
        const styles = {
            VALID: { bg: 'bg-green-100', text: 'text-green-700', icon: CheckCircle },
            EXPIRED: { bg: 'bg-red-100', text: 'text-red-700', icon: XCircle },
            CANCELLED: { bg: 'bg-yellow-100', text: 'text-yellow-700', icon: AlertCircle },
        };
        const style = styles[status] || styles.VALID;
        const Icon = style.icon;

        return (
            <span className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1 ${style.bg} ${style.text}`}>
                <Icon className="w-3 h-3" />
                {status}
            </span>
        );
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    };

    const formatDateTime = (dateString) => {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });
    };

    return (
        <div className="min-h-screen bg-gray-50">
            <Sidebar theme="dark" />
            <div className="ml-64 p-8">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 mb-2">E-Way Bills</h1>
                        <p className="text-gray-600">All generated e-Way Bills for compliance tracking</p>
                    </div>
                </div>

                {/* Search Bar */}
                <div className="mb-6">
                    <div className="relative">
                        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search by e-Way Bill number, DN number, or party names..."
                            className="w-full pl-12 pr-4 py-3 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        />
                    </div>
                </div>

                {/* E-Way Bills List */}
                {loading ? (
                    <div className="text-center py-12">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
                        <p className="text-gray-600">Loading e-Way Bills...</p>
                    </div>
                ) : filteredBills.length === 0 ? (
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
                        <FileSpreadsheet className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-600 mb-2">No e-Way Bills found</p>
                        <p className="text-sm text-gray-500">
                            E-Way Bills are generated automatically for Delivery Notes with amount &gt; ₹50,000
                        </p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {filteredBills.map((bill) => (
                            <div
                                key={bill.id}
                                onClick={() => navigate(`/delivery-notes/${bill.linked_dn_id}`)}
                                className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow cursor-pointer"
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-4 flex-1">
                                        <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                                            <FileSpreadsheet className="w-6 h-6 text-blue-600" />
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex items-center gap-3 mb-2">
                                                <span className="font-bold text-gray-900">{bill.eway_bill_no}</span>
                                                {getStatusBadge(bill.status)}
                                            </div>
                                            <div className="space-y-1 text-sm text-gray-600">
                                                <div className="flex items-center gap-4">
                                                    <div className="flex items-center gap-2">
                                                        <Truck className="w-4 h-4" />
                                                        <span>DN: {bill.dn_number || 'N/A'}</span>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <Calendar className="w-4 h-4" />
                                                        <span>Generated: {formatDateTime(bill.generated_date)}</span>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-4">
                                                    <div className="flex items-center gap-2">
                                                        <Building2 className="w-4 h-4" />
                                                        <span className="truncate max-w-xs">From: {bill.from_name || 'N/A'}</span>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <Building2 className="w-4 h-4" />
                                                        <span className="truncate max-w-xs">To: {bill.to_name || 'N/A'}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-6">
                                        <div className="text-right">
                                            <p className="font-bold text-lg text-gray-900">
                                                ₹{bill.total_amount?.toLocaleString('en-IN') || '0'}
                                            </p>
                                            <p className="text-sm text-gray-500">
                                                {bill.mode || 'N/A'} • {bill.approx_distance ? `${bill.approx_distance} KM` : 'N/A'}
                                            </p>
                                            <p className="text-xs text-gray-500 mt-1">
                                                Valid till: {formatDate(bill.valid_upto)}
                                            </p>
                                        </div>
                                        <button
                                            onClick={(e) => handleDeleteClick(bill, e)}
                                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                            title="Delete e-Way Bill"
                                        >
                                            <Trash2 className="w-5 h-5" />
                                        </button>
                                        <ArrowUpRight className="w-5 h-5 text-gray-400" />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Delete Confirmation Modal */}
            <Modal
                isOpen={showDeleteModal}
                onClose={handleCancelDelete}
                title="Delete e-Way Bill?"
                message={`Are you sure you want to delete e-Way Bill ${billToDelete?.eway_bill_no}? This action cannot be undone.`}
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
