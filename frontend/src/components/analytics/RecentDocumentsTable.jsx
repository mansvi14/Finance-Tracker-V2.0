import { Eye, Download } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import './RecentDocumentsTable.css';

export default function RecentDocumentsTable({ data }) {
    const navigate = useNavigate();

    if (!data || data.documents.length === 0) {
        return (
            <div className="chart-container">
                <h3 className="chart-title">Recent Documents</h3>
                <div className="empty-state">
                    <p>No recent documents available</p>
                </div>
            </div>
        );
    }

    const getStatusClass = (status) => {
        const statusLower = status.toLowerCase();
        if (statusLower === 'processed') return 'status-processed';
        if (statusLower === 'pending') return 'status-pending';
        if (statusLower === 'expired') return 'status-expired';
        return 'status-default';
    };

    const handleView = (doc) => {
        // Navigate to appropriate page based on document type
        switch (doc.type) {
            case 'PO':
                navigate(`/purchase-orders`);
                break;
            case 'DN':
                navigate(`/delivery-notes/${doc.id}`);
                break;
            case 'Invoice':
                navigate(`/invoices/${doc.id}`);
                break;
            case 'E-Way':
                navigate(`/eway-bills`);
                break;
            default:
                break;
        }
    };

    return (
        <div className="chart-container">
            <h3 className="chart-title">Recent Documents</h3>
            <div className="table-wrapper">
                <table className="documents-table">
                    <thead>
                        <tr>
                            <th>Type</th>
                            <th>Document Number</th>
                            <th>Date</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.documents.map((doc, index) => (
                            <tr key={index}>
                                <td>
                                    <span className="doc-type-badge">{doc.type}</span>
                                </td>
                                <td className="doc-number">{doc.number}</td>
                                <td>{doc.date}</td>
                                <td>
                                    <span className={`status-badge ${getStatusClass(doc.status)}`}>
                                        {doc.status}
                                    </span>
                                </td>
                                <td>
                                    <div className="action-buttons">
                                        <button
                                            className="action-btn view-btn"
                                            onClick={() => handleView(doc)}
                                            title="View"
                                        >
                                            <Eye className="w-4 h-4" />
                                        </button>
                                        <button
                                            className="action-btn download-btn"
                                            title="Download"
                                        >
                                            <Download className="w-4 h-4" />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
