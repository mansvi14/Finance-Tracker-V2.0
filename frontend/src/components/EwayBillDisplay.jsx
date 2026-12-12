import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import './EwayBillDisplay.css';

const EwayBillDisplay = ({ ewayBillData, dnData }) => {
    if (!ewayBillData) {
        return <div className="no-eway-bill">No e-Way Bill generated yet</div>;
    }

    const formatDate = (dateString) => {
        if (!dateString) return '-';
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

    const getStatusBadge = (status) => {
        const badgeClass = status === 'VALID' ? 'status-valid' :
            status === 'EXPIRED' ? 'status-expired' : 'status-cancelled';
        return <span className={`status-badge ${badgeClass}`}>{status}</span>;
    };

    const handlePrint = () => {
        try {
            // Get the e-way bill content
            const ewayElement = document.querySelector('.eway-bill-display');
            if (!ewayElement) {
                alert('E-way bill content not found');
                return;
            }

            // Clone the content
            const clonedContent = ewayElement.cloneNode(true);

            // Remove print button and disclaimer from cloned content
            const printBtn = clonedContent.querySelector('.print-button-container');
            if (printBtn) printBtn.remove();
            const disclaimer = clonedContent.querySelector('.disclaimer-banner-print');
            if (disclaimer) disclaimer.remove();

            // Create print window
            const printWindow = window.open('', '_blank', 'width=800,height=600');
            if (!printWindow) {
                alert('Please allow pop-ups to print the e-Way Bill');
                return;
            }

            // Write content with inline styles
            printWindow.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="UTF-8">
                    <title>e-Way Bill - ${ewayBillData?.eway_bill_no || 'Print'}</title>
                    <style>
                        * { margin: 0; padding: 0; box-sizing: border-box; }
                        body { 
                            font-family: Arial, sans-serif; 
                            padding: 20px;
                            background: white;
                        }
                        
                        .eway-bill-display {
                            max-width: 900px;
                            margin: 0 auto;
                            padding: 30px;
                            background: white;
                            border: 2px solid #000;
                        }
                        
                        .eway-header-section {
                            display: flex;
                            justify-content: space-between;
                            align-items: flex-start;
                            border-bottom: 2px solid #000;
                            padding-bottom: 15px;
                            margin-bottom: 20px;
                        }
                        
                        .eway-title {
                            margin: 0 0 10px 0;
                            font-size: 24px;
                            font-weight: bold;
                        }
                        
                        .doc-info-row {
                            margin: 5px 0;
                            font-size: 14px;
                        }
                        
                        .qr-code-section {
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            padding: 10px;
                            border: 1px solid #000;
                        }
                        
                        .eway-display-section {
                            border: 1px solid #000;
                            padding: 15px;
                            margin-bottom: 15px;
                        }
                        
                        .eway-display-section h3 {
                            margin: 0 0 15px 0;
                            font-size: 16px;
                            font-weight: bold;
                        }
                        
                        .eway-display-section h4 {
                            margin: 0 0 8px 0;
                            font-size: 14px;
                            font-weight: bold;
                            color: #555;
                        }
                        
                        .details-grid {
                            display: grid;
                            grid-template-columns: repeat(3, 1fr);
                            gap: 15px;
                            margin-bottom: 10px;
                        }
                        
                        .detail-item {
                            display: flex;
                            flex-direction: column;
                            gap: 3px;
                        }
                        
                        .detail-item label {
                            font-size: 12px;
                            color: #666;
                            font-weight: 600;
                        }
                        
                        .detail-item span {
                            font-size: 14px;
                            color: #000;
                        }
                        
                        .detail-item .highlight {
                            font-weight: bold;
                            color: #007bff;
                            font-size: 16px;
                        }
                        
                        .status-badge {
                            display: inline-block;
                            padding: 4px 12px;
                            border-radius: 4px;
                            font-size: 12px;
                            font-weight: bold;
                            text-transform: uppercase;
                        }
                        
                        .status-valid {
                            background: #d4edda;
                            color: #155724;
                            border: 1px solid #c3e6cb;
                        }
                        
                        .address-display-grid {
                            display: grid;
                            grid-template-columns: 1fr 1fr;
                            gap: 15px;
                            margin-bottom: 15px;
                        }
                        
                        .address-display-box {
                            border: 1px solid #ddd;
                            padding: 12px;
                            background: #f9f9f9;
                        }
                        
                        .address-text {
                            margin-top: 8px;
                            font-size: 13px;
                            line-height: 1.5;
                            color: #333;
                        }
                        
                        .goods-display-table {
                            width: 100%;
                            border-collapse: collapse;
                            margin-bottom: 15px;
                        }
                        
                        .goods-display-table th,
                        .goods-display-table td {
                            border: 1px solid #000;
                            padding: 8px;
                            text-align: left;
                            font-size: 13px;
                        }
                        
                        .goods-display-table th {
                            background: #f0f0f0;
                            font-weight: bold;
                        }
                        
                        .goods-display-table tbody tr:nth-child(even) {
                            background: #f9f9f9;
                        }
                        
                        .totals-section {
                            border-top: 2px solid #000;
                            padding-top: 10px;
                        }
                        
                        .total-row {
                            display: flex;
                            justify-content: space-between;
                            padding: 5px 10px;
                            border-bottom: 1px solid #ddd;
                        }
                        
                        .total-row.grand-total {
                            border-top: 2px solid #000;
                            font-size: 16px;
                            margin-top: 5px;
                            padding-top: 8px;
                        }
                        
                        @page {
                            margin: 1cm;
                            size: A4;
                        }
                        
                        @media print {
                            body { padding: 0; }
                        }
                    </style>
                </head>
                <body>
                    ${clonedContent.outerHTML}
                    <script>
                        window.onload = function() {
                            setTimeout(function() {
                                window.print();
                                setTimeout(function() {
                                    window.close();
                                }, 100);
                            }, 250);
                        };
                    </script>
                </body>
                </html>
            `);

            printWindow.document.close();

        } catch (err) {
            console.error('Print error:', err);
            alert('Unable to print. Please use Ctrl+P (Cmd+P on Mac) to print the page.');
        }
    };


    return (
        <div className="eway-bill-display">
            <div className="disclaimer-banner-print">
                ⚠️ MOCK E-WAY BILL - NOT GOVERNMENT VALID - FOR DEMO PURPOSES ONLY
            </div>

            <div className="eway-header-section">
                <div className="header-left-section">
                    <h1 className="eway-title">e-Way Bill</h1>
                    <div className="doc-info-row">
                        <strong>Doc. No:</strong> {dnData?.dn_number || '-'}
                    </div>
                    <div className="doc-info-row">
                        <strong>Date:</strong> {dnData?.dn_date || '-'}
                    </div>
                </div>
                <div className="qr-code-section">
                    {ewayBillData.qr_data && (
                        <QRCodeSVG value={ewayBillData.qr_data} size={120} />
                    )}
                </div>
            </div>

            {/* Section 1: e-Way Bill Details */}
            <div className="eway-display-section">
                <h3>1. e-Way Bill Details</h3>
                <div className="details-grid">
                    <div className="detail-item">
                        <label>e-Way Bill No:</label>
                        <span className="highlight">{ewayBillData.eway_bill_no}</span>
                    </div>
                    <div className="detail-item">
                        <label>Mode:</label>
                        <span>{ewayBillData.mode}</span>
                    </div>
                    <div className="detail-item">
                        <label>Generated Date:</label>
                        <span>{formatDate(ewayBillData.generated_date)}</span>
                    </div>
                </div>
                <div className="details-grid">
                    <div className="detail-item">
                        <label>Generated By (GSTIN):</label>
                        <span>{ewayBillData.from_gstin || '-'}</span>
                    </div>
                    <div className="detail-item">
                        <label>Approx Distance:</label>
                        <span>{ewayBillData.approx_distance} KM</span>
                    </div>
                    <div className="detail-item">
                        <label>Valid Up To:</label>
                        <span>{formatDate(ewayBillData.valid_upto)}</span>
                    </div>
                </div>
                <div className="details-grid">
                    <div className="detail-item">
                        <label>Supply Type:</label>
                        <span>{ewayBillData.supply_type || 'Outward-Supply'}</span>
                    </div>
                    <div className="detail-item">
                        <label>Transaction Type:</label>
                        <span>{ewayBillData.transaction_type || 'Regular'}</span>
                    </div>
                </div>
            </div>


            {/* Section 2: Address Details */}
            <div className="eway-display-section">
                <h3>2. Address Details</h3>
                <div className="address-display-grid">
                    <div className="address-display-box">
                        <h4>From</h4>
                        <div><strong>{ewayBillData.from_name || '-'}</strong></div>
                        <div><small>GSTIN: {ewayBillData.from_gstin}</small></div>
                        <div className="address-text">{ewayBillData.from_address || '-'}</div>
                    </div>
                    <div className="address-display-box">
                        <h4>To</h4>
                        <div><strong>{ewayBillData.to_name || '-'}</strong></div>
                        <div><small>GSTIN: {ewayBillData.to_gstin}</small></div>
                        <div className="address-text">{ewayBillData.to_address || '-'}</div>
                    </div>
                </div>
                <div className="address-display-grid">
                    <div className="address-display-box">
                        <h4>Dispatch From</h4>
                        <div className="address-text">{ewayBillData.dispatch_from_address || '-'}</div>
                    </div>
                    <div className="address-display-box">
                        <h4>Ship To</h4>
                        <div className="address-text">{ewayBillData.ship_to_address || '-'}</div>
                    </div>
                </div>
            </div>

            {/* Section 3: Goods Details (from DN items) */}
            <div className="eway-display-section">
                <h3>3. Goods Details</h3>
                {dnData?.items && dnData.items.length > 0 ? (
                    <table className="goods-display-table">
                        <thead>
                            <tr>
                                <th>HSN</th>
                                <th>Product Description</th>
                                <th>Quantity</th>
                                <th>Taxable Amt</th>
                                <th>Tax Rate</th>
                            </tr>
                        </thead>
                        <tbody>
                            {dnData.items
                                .filter(item => !item.description?.toLowerCase().includes('total'))
                                .map((item, idx) => (
                                    <tr key={idx}>
                                        <td>{item.hsn_sac || '-'}</td>
                                        <td>{item.description || '-'}</td>
                                        <td>{item.quantity} NOS</td>
                                        <td>₹{parseFloat(item.amount).toFixed(2)}</td>
                                        <td>{item.gst_rate}%</td>
                                    </tr>
                                ))}
                        </tbody>
                    </table>
                ) : (
                    <div>No items found</div>
                )}

                {dnData && (
                    <div className="totals-section">
                        <div className="total-row">
                            <strong>Tot Taxable Amt:</strong>
                            <span>₹{parseFloat(dnData.subtotal || 0).toFixed(2)}</span>
                        </div>
                        <div className="total-row">
                            <strong>CGST Amt:</strong>
                            <span>₹{parseFloat(dnData.cgst || 0).toFixed(2)}</span>
                        </div>
                        <div className="total-row">
                            <strong>SGST Amt:</strong>
                            <span>₹{parseFloat(dnData.sgst || 0).toFixed(2)}</span>
                        </div>
                        <div className="total-row grand-total">
                            <strong>Total Inv Amt:</strong>
                            <span>₹{parseFloat(dnData.total_amount || 0).toFixed(2)}</span>
                        </div>
                    </div>
                )}
            </div>

            {/* Section 4: Transportation Details */}
            <div className="eway-display-section">
                <h3>4. Transportation Details</h3>
                <div className="details-grid">
                    <div className="detail-item">
                        <label>Transporter ID (GSTIN):</label>
                        <span>{ewayBillData.transporter_id || '-'}</span>
                    </div>
                    <div className="detail-item">
                        <label>Doc No:</label>
                        <span>{ewayBillData.transport_doc_no || '-'}</span>
                    </div>
                    <div className="detail-item">
                        <label>Date:</label>
                        <span>{ewayBillData.transport_doc_date ? formatDate(ewayBillData.transport_doc_date) : '-'}</span>
                    </div>
                </div>
                <div className="details-grid">
                    <div className="detail-item">
                        <label>Transporter Name:</label>
                        <span>{ewayBillData.transporter_name || '-'}</span>
                    </div>
                </div>
            </div>

            {/* Section 5: Vehicle Details */}
            <div className="eway-display-section">
                <h3>5. Vehicle Details</h3>
                <div className="details-grid">
                    <div className="detail-item">
                        <label>Vehicle No:</label>
                        <span>{ewayBillData.vehicle_no || '-'}</span>
                    </div>
                    <div className="detail-item">
                        <label>From:</label>
                        <span>{ewayBillData.vehicle_from_location || '-'}</span>
                    </div>
                    <div className="detail-item">
                        <label>CEWB No:</label>
                        <span>{ewayBillData.cewb_no || '-'}</span>
                    </div>
                </div>
            </div>

            <div className="print-button-container">
                <button onClick={handlePrint} className="btn-print">
                    Print e-Way Bill
                </button>
                <p style={{ marginTop: '10px', fontSize: '12px', color: '#666', textAlign: 'center' }}>
                    If print dialog doesn't open, press <strong>Ctrl+P</strong> (or <strong>Cmd+P</strong> on Mac) or right-click and select "Print"
                </p>
            </div>
        </div>
    );
};

export default EwayBillDisplay;
