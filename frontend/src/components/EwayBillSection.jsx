import React, { useState, useEffect } from 'react';
import apiClient from '../api/apiClient';
import EwayBillForm from '../components/EwayBillForm';
import EwayBillDisplay from '../components/EwayBillDisplay';
import './EwayBillSection.css';

/**
 * e-Way Bill Section for Delivery Note Preview
 * Handles compliance gate, generation, and display
 */
const EwayBillSection = ({ dnId, dnData }) => {
    const [ewayBillData, setEwayBillData] = useState(null);
    const [dispatchEligibility, setDispatchEligibility] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (dnId) {
            checkEwayBillStatus();
            checkDispatchEligibility();
        }
    }, [dnId]);

    const checkEwayBillStatus = async () => {
        try {
            const response = await apiClient.get(`/eway-bill/by-dn/${dnId}`);
            if (response.data.exists) {
                setEwayBillData(response.data.data);
            }
        } catch (error) {
            console.error('Error checking e-Way Bill status:', error);
        } finally {
            setLoading(false);
        }
    };

    const checkDispatchEligibility = async () => {
        try {
            const response = await apiClient.get(`/eway-bill/validate-dispatch/${dnId}`);
            if (response.data) {
                setDispatchEligibility(response.data);
            }
        } catch (error) {
            // Silently fail or log as warning - dispatch validation is optional
            console.debug('Dispatch validation skipped (backend unavailable or error):', error.message);
        }
    };

    const handleEwayBillGenerated = (newEwayBillData) => {
        setEwayBillData(newEwayBillData);
        setShowForm(false);
        checkDispatchEligibility();
        alert('e-Way Bill generated successfully!');
    };

    const handleDispatch = async () => {
        if (dispatchEligibility?.eligible) {
            alert('Dispatch approved! DN ready for shipment.');
            // Update DN status to DISPATCHED
            try {
                await apiClient.put(`/dn/${dnId}`, {
                    dispatch_status: 'DISPATCHED'
                });
            } catch (error) {
                console.error('Error updating dispatch status:', error);
            }
        } else {
            alert(`Dispatch blocked: ${dispatchEligibility?.reason}`);
        }
    };

    if (loading) {
        return <div className="eway-section-loading">Loading e-Way Bill status...</div>;
    }

    const totalAmount = parseFloat(dnData?.total_amount || 0);
    const ewayBillRequired = totalAmount > 50000;


    return (
        <div className="eway-bill-section">
            <div className="section-header">
                <h2>e-Way Bill Management</h2>
                {ewayBillRequired && (
                    <div className="compliance-badge">
                        ⚠️ e-Way Bill Mandatory (Amount \u003e ₹50,000)
                    </div>
                )}
            </div>

            {/* Compliance Gate Warning */}
            {ewayBillRequired && !ewayBillData && (
                <div className="compliance-warning">
                    <div className="warning-icon">⚠️</div>
                    <div className="warning-content">
                        <h4>e-Way Bill Required Before Dispatch</h4>
                        <p>
                            Total amount: ₹{totalAmount.toFixed(2)}<br />
                            e-Way Bill is mandatory for consignments above ₹50,000
                        </p>
                        <button
                            className="btn-generate-eway"
                            onClick={() => setShowForm(true)}
                        >
                            Generate e-Way Bill
                        </button>
                    </div>
                </div>
            )}

            {/* e-Way Bill Form */}
            {showForm && (
                <div className="form-section">
                    <button
                        className="btn-close-form"
                        onClick={() => setShowForm(false)}
                    >
                        ✕ Close Form
                    </button>
                    <EwayBillForm
                        dnId={dnId}
                        dnData={dnData}
                        onSuccess={handleEwayBillGenerated}
                    />
                </div>
            )}

            {/* e-Way Bill Display */}
            {ewayBillData && (
                <div className="eway-display-section">
                    <EwayBillDisplay
                        ewayBillData={ewayBillData}
                        dnData={dnData}
                    />
                </div>
            )}

            {/* Dispatch Section */}
            <div className="dispatch-section">
                <h3>Dispatch Control</h3>
                <div className="dispatch-status">
                    <div className="status-row">
                        <span className="status-label">e-Way Bill Required:</span>
                        <span className={ewayBillRequired ? 'status-yes' : 'status-no'}>
                            {ewayBillRequired ? 'Yes' : 'No'}
                        </span>
                    </div>
                    <div className="status-row">
                        <span className="status-label">e-Way Bill Status:</span>
                        <span className={ewayBillData ? 'status-yes' : 'status-no'}>
                            {ewayBillData ? `Generated (${ewayBillData.eway_bill_no})` : 'Not Generated'}
                        </span>
                    </div>
                    <div className="status-row">
                        <span className="status-label">Dispatch Allowed:</span>
                        <span className={dispatchEligibility?.eligible ? 'status-yes' : 'status-no'}>
                            {dispatchEligibility?.eligible ? '✓ YES' : '✗ NO'}
                        </span>
                    </div>
                    {dispatchEligibility && !dispatchEligibility.eligible && (
                        <div className="status-reason">
                            <strong>Reason:</strong> {dispatchEligibility.reason}
                        </div>
                    )}
                </div>

                <button
                    className={`btn-dispatch ${dispatchEligibility?.eligible ? 'enabled' : 'disabled'}`}
                    onClick={handleDispatch}
                    disabled={!dispatchEligibility?.eligible}
                >
                    {dispatchEligibility?.eligible ? '✓ Approve Dispatch' : '✗ Dispatch Blocked'}
                </button>
            </div>
        </div>
    );
};

export default EwayBillSection;
