import React from 'react';
import { Printer } from 'lucide-react';
import './TaxInvoiceDisplay.css';

const TaxInvoiceDisplay = ({ invoiceData }) => {
    if (!invoiceData) {
        return <div className="no-invoice">No invoice data available</div>;
    }

    const formatDate = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-IN');
    };

    const formatAmount = (amount) => {
        if (!amount) return '0.00';
        return parseFloat(amount).toFixed(2);
    };

    const handlePrint = () => {
        try {
            const invoiceElement = document.querySelector('.tax-invoice-display');
            if (!invoiceElement) {
                alert('Invoice content not found');
                return;
            }

            const clonedContent = invoiceElement.cloneNode(true);

            // Remove print button from cloned content
            const printBtn = clonedContent.querySelector('.print-button-container');
            if (printBtn) printBtn.remove();

            const printWindow = window.open('', '_blank', 'width=900,height=700');
            if (!printWindow) {
                alert('Please allow pop-ups to print the Tax Invoice');
                return;
            }

            printWindow.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="UTF-8">
                    <title>Tax Invoice - ${invoiceData?.invoice_number || 'Print'}</title>
                    <style>
                        * { margin: 0; padding: 0; box-sizing: border-box; }
                        body { 
                            font-family: Arial, sans-serif; 
                            padding: 10px;
                            background: white;
                            font-size: 11px;
                        }
                        
                        .tax-invoice-display {
                            max-width: 210mm;
                            margin: 0 auto;
                            background: white;
                            border: 2px solid #000;
                        }
                        
                        .invoice-header {
                            text-align: center;
                            padding: 10px;
                            border-bottom: 2px solid #000;
                        }
                        
                        .invoice-title {
                            font-size: 18px;
                            font-weight: bold;
                            margin-bottom: 5px;
                        }
                        
                        .invoice-grid {
                            display: grid;
                            grid-template-columns: 1fr 1fr;
                            border-bottom: 1px solid #000;
                        }
                        
                        .invoice-grid-cell {
                            padding: 8px;
                            border-right: 1px solid #000;
                            border-bottom: 1px solid #000;
                        }
                        
                        .invoice-grid-cell:nth-child(even) {
                            border-right: none;
                        }
                        
                        .cell-label {
                            font-weight: bold;
                            font-size: 10px;
                            margin-bottom: 3px;
                        }
                        
                        .cell-value {
                            font-size: 11px;
                        }
                        
                        .party-section {
                            display: grid;
                            grid-template-columns: 1fr 1fr;
                        }
                        
                        .party-box {
                            padding: 10px;
                            border-right: 1px solid #000;
                            border-bottom: 1px solid #000;
                        }
                        
                        .party-box:last-child {
                            border-right: none;
                        }
                        
                        .party-title {
                            font-weight: bold;
                            margin-bottom: 5px;
                            font-size: 11px;
                        }
                        
                        .party-details {
                            font-size: 10px;
                            line-height: 1.4;
                        }
                        
                        .items-table {
                            width: 100%;
                            border-collapse: collapse;
                        }
                        
                        .items-table th {
                            background: #f0f0f0;
                            padding: 6px 4px;
                            font-size: 10px;
                            border: 1px solid #000;
                            font-weight: bold;
                        }
                        
                        .items-table td {
                            padding: 6px 4px;
                            border: 1px solid #000;
                            font-size: 10px;
                        }
                        
                        .items-table td.text-right {
                            text-align: right;
                        }
                        
                        .items-table td.text-center {
                            text-align: center;
                        }
                        
                        .tax-summary {
                            display: grid;
                            grid-template-columns: 2fr 1fr;
                        }
                        
                        .amount-words {
                            padding: 10px;
                            border-right: 1px solid #000;
                            border-bottom: 1px solid #000;
                        }
                        
                        .tax-breakup {
                            border-bottom: 1px solid #000;
                        }
                        
                        .tax-row {
                            display: grid;
                            grid-template-columns: 1fr 1fr;
                            border-bottom: 1px solid #000;
                        }
                        
                        .tax-row:last-child {
                            border-bottom: none;
                        }
                        
                        .tax-cell {
                            padding: 6px;
                            border-right: 1px solid #000;
                            font-size: 10px;
                        }
                        
                        .tax-cell:last-child {
                            border-right: none;
                            text-align: right;
                        }
                        
                        .declaration-section {
                            padding: 10px;
                            border-bottom: 1px solid #000;
                        }
                        
                        .declaration-title {
                            font-weight: bold;
                            margin-bottom: 5px;
                            font-size: 11px;
                        }
                        
                        .declaration-text {
                            font-size: 10px;
                            line-height: 1.4;
                        }
                        
                        .signature-section {
                            display: grid;
                            grid-template-columns: 1fr 1fr;
                            min-height: 80px;
                        }
                        
                        .signature-box {
                            padding: 10px;
                            border-right: 1px solid #000;
                        }
                        
                        .signature-box:last-child {
                            border-right: none;
                            text-align: right;
                        }
                        
                        .signature-label {
                            font-size: 10px;
                            margin-top: 40px;
                        }
                        
                        .computer-generated {
                            text-align: center;
                            padding: 8px;
                            font-size: 10px;
                            font-style: italic;
                            background: #f9f9f9;
                        }
                        
                        @page {
                            margin: 10mm;
                            size: A4;
                        }
                        
                        @media print {
                            body { padding: 0; }
                            .tax-invoice-display { border: none; }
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
        <div className="tax-invoice-container">
            <div className="print-button-container">
                <button onClick={handlePrint} className="print-button">
                    <Printer className="w-4 h-4" />
                    Print Invoice
                </button>
            </div>

            <div className="tax-invoice-display">
                {/* Header */}
                <div className="invoice-header">
                    <div className="invoice-title">Tax Invoice</div>
                </div>

                {/* Top Grid - Invoice Details */}
                <div className="invoice-grid">
                    <div className="invoice-grid-cell">
                        <div className="cell-label">Invoice No.</div>
                        <div className="cell-value">{invoiceData.invoice_number}</div>
                    </div>
                    <div className="invoice-grid-cell">
                        <div className="cell-label">Dated</div>
                        <div className="cell-value">{formatDate(invoiceData.invoice_date)}</div>
                    </div>
                    <div className="invoice-grid-cell">
                        <div className="cell-label">Delivery Note No.</div>
                        <div className="cell-value">{invoiceData.dn_number}</div>
                    </div>
                    <div className="invoice-grid-cell">
                        <div className="cell-label">Mode/Terms of Payment</div>
                        <div className="cell-value">{invoiceData.terms_of_payment || 'N/A'}</div>
                    </div>
                    <div className="invoice-grid-cell">
                        <div className="cell-label">Reference No. & Date</div>
                        <div className="cell-value">{invoiceData.po_number} dt. {formatDate(invoiceData.po_date)}</div>
                    </div>
                    <div className="invoice-grid-cell">
                        <div className="cell-label">Other References</div>
                        <div className="cell-value"></div>
                    </div>
                    <div className="invoice-grid-cell">
                        <div className="cell-label">Buyer's Order No.</div>
                        <div className="cell-value">{invoiceData.po_number}</div>
                    </div>
                    <div className="invoice-grid-cell">
                        <div className="cell-label">Dated</div>
                        <div className="cell-value">{formatDate(invoiceData.po_date)}</div>
                    </div>
                    <div className="invoice-grid-cell">
                        <div className="cell-label">Dispatch Doc No.</div>
                        <div className="cell-value">{invoiceData.dispatch_doc_no || invoiceData.dn_number}</div>
                    </div>
                    <div className="invoice-grid-cell">
                        <div className="cell-label">Delivery Note Date</div>
                        <div className="cell-value">{formatDate(invoiceData.dn_date)}</div>
                    </div>
                    <div className="invoice-grid-cell">
                        <div className="cell-label">Dispatched through</div>
                        <div className="cell-value">{invoiceData.dispatch_through || 'By Road'}</div>
                    </div>
                    <div className="invoice-grid-cell">
                        <div className="cell-label">Destination</div>
                        <div className="cell-value">{invoiceData.destination || ''}</div>
                    </div>
                    <div className="invoice-grid-cell" style={{ gridColumn: '1 / -1' }}>
                        <div className="cell-label">Terms of Delivery</div>
                        <div className="cell-value">{invoiceData.terms_of_delivery || ''}</div>
                    </div>
                </div>

                {/* Supplier and Buyer Details */}
                <div className="party-section">
                    {/* Left side - Seller/Supplier */}
                    <div className="party-box">
                        <div className="party-title" style={{ fontSize: '12px', fontWeight: 'bold', marginBottom: '8px' }}>
                            Restin Designers
                        </div>
                        <div className="party-details">
                            44, Anand Bhavan, Vir Sawarkar Nagar,<br />
                            Ashok Nagar Road, Satpur, Nashik<br />
                            GSTIN/UIN: 27DQCPK2765P2Z7<br />
                            State Name : Maharashtra, Code : 27<br />
                            E-Mail : restinnsk@gmail.com
                        </div>
                    </div>

                    {/* Right side - Buyer (Bill to) */}
                    <div className="party-box">
                        <div className="party-title">Buyer (Bill to)</div>
                        <div className="party-details">
                            {invoiceData.buyer_name}<br />
                            {invoiceData.buyer_address}<br />
                            {invoiceData.buyer_gstin && `GSTIN/UIN: ${invoiceData.buyer_gstin}`}<br />
                            {invoiceData.buyer_state && `State Name: ${invoiceData.buyer_state}`}
                        </div>
                    </div>
                </div>

                {/* Items Table */}
                <table className="items-table">
                    <thead>
                        <tr>
                            <th style={{ width: '5%' }}>Sl No.</th>
                            <th style={{ width: '35%' }}>Description of Goods</th>
                            <th style={{ width: '10%' }}>HSN/SAC</th>
                            <th style={{ width: '10%' }}>GST Rate</th>
                            <th style={{ width: '10%' }}>Quantity</th>
                            <th style={{ width: '10%' }}>Rate</th>
                            <th style={{ width: '8%' }}>per</th>
                            <th style={{ width: '12%' }}>Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        {invoiceData.items && invoiceData.items.map((item, index) => (
                            <tr key={index}>
                                <td className="text-center">{index + 1}</td>
                                <td>{item.description}</td>
                                <td className="text-center">{item.hsn_sac}</td>
                                <td className="text-center">{item.gst_rate}%</td>
                                <td className="text-right">{formatAmount(item.quantity)} {item.per || 'nos'}</td>
                                <td className="text-right">{formatAmount(item.rate)}</td>
                                <td className="text-center">{item.per || 'nos'}</td>
                                <td className="text-right">{formatAmount(item.amount)}</td>
                            </tr>
                        ))}
                        <tr>
                            <td colSpan="7" className="text-right" style={{ fontWeight: 'bold' }}>Total</td>
                            <td className="text-right" style={{ fontWeight: 'bold' }}>₹ {formatAmount(invoiceData.subtotal)}</td>
                        </tr>
                    </tbody>
                </table>

                {/* Tax Summary - Amount Chargeable and Total */}
                <div className="tax-summary">
                    <div className="amount-words">
                        <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>Amount Chargeable (in words)</div>
                        <div style={{ fontSize: '11px', fontWeight: 'bold' }}>
                            {invoiceData.amount_in_words || 'INR Zero Only'}
                        </div>
                        <div style={{ marginTop: '10px', fontSize: '10px' }}>E. & O.E</div>
                    </div>
                    <div className="tax-breakup">
                        <div className="tax-row">
                            <div className="tax-cell" style={{ fontWeight: 'bold' }}>Total</div>
                            <div className="tax-cell" style={{ fontWeight: 'bold' }}>₹ {formatAmount(invoiceData.total_amount)}</div>
                        </div>
                    </div>
                </div>

                {/* HSN/SAC Tax Breakdown Table - Full Width */}
                <div style={{ borderBottom: '1px solid #000' }}>
                    <table className="items-table" style={{ fontSize: '9px' }}>
                        <thead>
                            <tr>
                                <th rowSpan="2" style={{ width: '12%' }}>HSN/SAC</th>
                                <th rowSpan="2" style={{ width: '18%' }}>Taxable Value</th>
                                <th colSpan="2" style={{ width: '28%' }}>CGST</th>
                                <th colSpan="2" style={{ width: '28%' }}>{invoiceData.igst > 0 ? 'IGST' : 'SGST/UTGST'}</th>
                                <th rowSpan="2" style={{ width: '14%' }}>Total Tax Amount</th>
                            </tr>
                            <tr>
                                <th style={{ width: '8%' }}>Rate</th>
                                <th style={{ width: '20%' }}>Amount</th>
                                <th style={{ width: '8%' }}>Rate</th>
                                <th style={{ width: '20%' }}>Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            {invoiceData.items && invoiceData.items.reduce((acc, item) => {
                                const existing = acc.find(i => i.hsn_sac === item.hsn_sac);
                                if (existing) {
                                    existing.amount += parseFloat(item.amount || 0);
                                } else {
                                    acc.push({
                                        hsn_sac: item.hsn_sac,
                                        gst_rate: item.gst_rate,
                                        amount: parseFloat(item.amount || 0)
                                    });
                                }
                                return acc;
                            }, []).map((item, index) => {
                                const taxableValue = item.amount;
                                const gstRate = item.gst_rate || 18;
                                const halfRate = gstRate / 2;
                                const cgstAmount = (taxableValue * halfRate) / 100;
                                const sgstAmount = (taxableValue * halfRate) / 100;
                                const totalTax = cgstAmount + sgstAmount;

                                return (
                                    <tr key={index}>
                                        <td className="text-center">{item.hsn_sac}</td>
                                        <td className="text-right">{formatAmount(taxableValue)}</td>
                                        <td className="text-center">{halfRate}%</td>
                                        <td className="text-right">{formatAmount(cgstAmount)}</td>
                                        <td className="text-center">{halfRate}%</td>
                                        <td className="text-right">{formatAmount(sgstAmount)}</td>
                                        <td className="text-right">{formatAmount(totalTax)}</td>
                                    </tr>
                                );
                            })}
                            <tr style={{ fontWeight: 'bold' }}>
                                <td className="text-right" colSpan="1">Total</td>
                                <td className="text-right">{formatAmount(invoiceData.subtotal)}</td>
                                <td></td>
                                <td className="text-right">{formatAmount(invoiceData.cgst || 0)}</td>
                                <td></td>
                                <td className="text-right">{formatAmount(invoiceData.sgst || 0)}</td>
                                <td className="text-right">{formatAmount(Number(invoiceData.cgst || 0) + Number(invoiceData.sgst || 0))}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                {/* Tax Amount in Words */}
                <div className="amount-words" style={{ borderBottom: '1px solid #000', padding: '10px' }}>
                    <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>Tax Amount (in words) :</div>
                    <div style={{ fontSize: '11px', fontWeight: 'bold' }}>
                        {invoiceData.amount_in_words || 'INR Zero Only'}
                    </div>
                </div>

                {/* Declaration */}
                <div className="declaration-section">
                    <div className="declaration-title">Declaration</div>
                    <div className="declaration-text">
                        {invoiceData.declaration || 'We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.'}
                    </div>
                </div>

                {/* Signature Section */}
                <div className="signature-section">
                    <div className="signature-box">
                        <div className="signature-label">Receiver's Signature</div>
                    </div>
                    <div className="signature-box">
                        <div style={{ fontWeight: 'bold', fontSize: '11px' }}>for Restin Designers</div>
                        <div className="signature-label">Authorised Signatory</div>
                    </div>
                </div>

                {/* Computer Generated */}
                <div className="computer-generated">
                    This is a Computer Generated Invoice
                </div>
            </div>
        </div>
    );
};

export default TaxInvoiceDisplay;
