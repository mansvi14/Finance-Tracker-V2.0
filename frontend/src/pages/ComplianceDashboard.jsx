import React, { useState, useEffect } from 'react';
import apiClient from '../api/apiClient';
import './ComplianceDashboard.css';

const ComplianceDashboard = () => {
    const [complianceData, setComplianceData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all'); // all, non-compliant, expired

    useEffect(() => {
        fetchComplianceStatus();
    }, []);

    const fetchComplianceStatus = async () => {
        try {
            const response = await apiClient.get('/eway-bill/compliance-status/all');
            setComplianceData(response.data.data);
        } catch (error) {
            console.error('Error fetching compliance status:', error);
        } finally {
            setLoading(false);
        }
    };

    const getFilteredData = () => {
        switch (filter) {
            case 'non-compliant':
                return complianceData.filter(item => !item.dispatch_allowed);
            case 'expired':
                return complianceData.filter(item =>
                    item.eway_bill_status === 'EXPIRED' ||
                    (item.valid_upto && new Date(item.valid_upto) < new Date())
                );
            default:
                return complianceData;
        }
    };

    const getStatusBadge = (status) => {
        const badgeClass = status === 'VALID' ? 'badge-valid' :
            status === 'EXPIRED' ? 'badge-expired' :
                status === 'CANCELLED' ? 'badge-cancelled' : 'badge-missing';
        const displayText = status === 'MISSING' ? 'NOT GENERATED' : status;
        return <span className={`status-badge ${badgeClass}`}>{displayText}</span>;
    };

    const getDispatchBadge = (allowed) => {
        return (
            <span className={allowed ? 'badge-allowed' : 'badge-blocked'}>
                {allowed ? '✓ YES' : '✗ NO'}
            </span>
        );
    };

    const formatDate = (dateString) => {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-IN');
    };

    if (loading) {
        return <div className="loading">Loading compliance data...</div>;
    }

    const filteredData = getFilteredData();

    return (
        <div className="compliance-dashboard">
            <div className="dashboard-header">
                <h1>e-Way Bill Compliance Dashboard</h1>
                <p className="subtitle">Track e-Way Bill status and dispatch eligibility for all Delivery Notes</p>
            </div>

            <div className="dashboard-filters">
                <button
                    className={filter === 'all' ? 'filter-btn active' : 'filter-btn'}
                    onClick={() => setFilter('all')}
                >
                    All ({complianceData.length})
                </button>
                <button
                    className={filter === 'non-compliant' ? 'filter-btn active' : 'filter-btn'}
                    onClick={() => setFilter('non-compliant')}
                >
                    Non-Compliant ({complianceData.filter(i => !i.dispatch_allowed).length})
                </button>
                <button
                    className={filter === 'expired' ? 'filter-btn active' : 'filter-btn'}
                    onClick={() => setFilter('expired')}
                >
                    Expired ({complianceData.filter(i => i.eway_bill_status === 'EXPIRED').length})
                </button>
                <button
                    className="refresh-btn"
                    onClick={fetchComplianceStatus}
                >
                    🔄 Refresh
                </button>
            </div>

            <div className="dashboard-stats">
                <div className="stat-card">
                    <div className="stat-value">{complianceData.filter(i => i.eway_bill_required).length}</div>
                    <div className="stat-label">e-Way Bill Required</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value">{complianceData.filter(i => i.eway_bill_no).length}</div>
                    <div className="stat-label">Generated</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value">{complianceData.filter(i => i.dispatch_allowed).length}</div>
                    <div className="stat-label">Dispatch Allowed</div>
                </div>
                <div className="stat-card alert">
                    <div className="stat-value">{complianceData.filter(i => !i.dispatch_allowed).length}</div>
                    <div className="stat-label">Blocked</div>
                </div>
            </div>

            {filteredData.length === 0 ? (
                <div className="no-data">No delivery notes found</div>
            ) : (
                <div className="table-container">
                    <table className="compliance-table">
                        <thead>
                            <tr>
                                <th>DN Number</th>
                                <th>Total Amount</th>
                                <th>e-Way Bill Required</th>
                                <th>e-Way Bill No</th>
                                <th>Status</th>
                                <th>Valid Up To</th>
                                <th>Dispatch Allowed</th>
                                <th>Reason</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredData.map((item, idx) => (
                                <tr key={idx} className={!item.dispatch_allowed ? 'row-blocked' : ''}>
                                    <td className="dn-number">{item.dn_number}</td>
                                    <td className="amount">₹{parseFloat(item.total_amount).toFixed(2)}</td>
                                    <td>{item.eway_bill_required ? 'Yes' : 'No'}</td>
                                    <td className="eway-no">
                                        {item.eway_bill_no || '-'}
                                    </td>
                                    <td>{getStatusBadge(item.eway_bill_status)}</td>
                                    <td>{formatDate(item.valid_upto)}</td>
                                    <td>{getDispatchBadge(item.dispatch_allowed)}</td>
                                    <td className="reason-text">{item.reason || '-'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <div className="compliance-legend">
                <h4>Legend:</h4>
                <div className="legend-items">
                    <div className="legend-item">
                        <span className="status-badge badge-valid">VALID</span>
                        <span>e-Way Bill is active and valid</span>
                    </div>
                    <div className="legend-item">
                        <span className="status-badge badge-missing">NOT GENERATED</span>
                        <span>e-Way Bill not generated yet</span>
                    </div>
                    <div className="legend-item">
                        <span className="status-badge badge-expired">EXPIRED</span>
                        <span>e-Way Bill validity expired</span>
                    </div>
                    <div className="legend-item">
                        <span className="badge-blocked">✗ NO</span>
                        <span>Dispatch blocked due to compliance issue</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ComplianceDashboard;
