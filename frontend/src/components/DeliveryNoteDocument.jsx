import { useState, useEffect } from 'react';
import { Calendar, Plus, Trash2 } from 'lucide-react';

export default function DeliveryNoteDocument({ data, onUpdate }) {
  // Local state for calculations, but strict sync with parent 'data'
  // We use 'data' directly for values to ensure single source of truth

  // Filter out any "Total" rows that might have been added incorrectly
  const filteredItems = (data.items || []).filter(item =>
    !item.description?.toLowerCase().includes('total ₹')
  );

  const updateField = (field, value) => {
    onUpdate({ ...data, [field]: value });
  };

  const updateSupplier = (field, value) => {
    // If we want to support editing supplier/buyer fields that were flat-mapped
    // The backend uses flat fields: supplier_name, supplier_address etc.
    // So we just update those.
    onUpdate({ ...data, [field]: value });
  };

  const updateItem = (index, field, value) => {
    // Work with actual data.items to preserve indices
    const newItems = [...(data.items || [])];
    // Map filtered index back to actual index
    const actualIndex = data.items.findIndex(item => item === filteredItems[index]);
    if (actualIndex === -1) return;

    newItems[actualIndex] = { ...newItems[actualIndex], [field]: value };

    // Auto-calculate amount if rate/qty changes
    if (field === 'quantity' || field === 'rate') {
      const qty = parseFloat(newItems[actualIndex].quantity) || 0;
      const rate = parseFloat(newItems[actualIndex].rate) || 0;
      newItems[actualIndex].amount = qty * rate;
    }

    onUpdate({ ...data, items: newItems });
  };

  const addItem = () => {
    console.log('Adding new item...');
    const newItem = {
      description: '',
      hsn_sac: '',
      gst_rate: 18,
      quantity: 0,
      rate: 0,
      amount: 0
    };
    const updatedData = { ...data, items: [...(data.items || []), newItem] };
    console.log('Updated data:', updatedData);
    onUpdate(updatedData);
  };

  const deleteItem = (index) => {
    // Map filtered index back to actual index
    const actualIndex = data.items.findIndex(item => item === filteredItems[index]);
    if (actualIndex === -1) return;
    const newItems = data.items.filter((_, i) => i !== actualIndex);
    onUpdate({ ...data, items: newItems });
  };

  // Calculations - use filteredItems to exclude Total row
  const subtotal = filteredItems.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);

  // Tax Calc (Simple logic: mostly 9+9% or IGST)
  // For editable DN, we might want to let user override taxes? 
  // For now, let's keep them auto-calculated based on items or allow overrides if structure permits.
  // The flat schema has cgst, sgst, igst. Let's start with auto-calc specific totals if items change, 
  // OR just trust the data passed. The user wants "editable".
  // Let's rely on the inputs being editable.

  // Formatting
  const formatCurrency = (val) => new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2 }).format(val || 0);
  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-GB') : '';

  // Number to Words (Indian Format)
  const numberToWords = (num) => {
    const n = parseFloat(num);
    if (isNaN(n) || n === 0) return 'Zero Only';

    const parts = n.toFixed(2).split('.');
    let whole = parseInt(parts[0]);
    let fraction = parseInt(parts[1]);

    const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
    const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

    const inWords = (num) => {
      if ((num = num.toString()).length > 9) return 'overflow';
      let n = ('000000000' + num).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
      if (!n) return;
      let str = '';
      str += (n[1] != 0) ? (a[Number(n[1])] || b[n[1][0]] + ' ' + a[n[1][1]]) + 'Crore ' : '';
      str += (n[2] != 0) ? (a[Number(n[2])] || b[n[2][0]] + ' ' + a[n[2][1]]) + 'Lakh ' : '';
      str += (n[3] != 0) ? (a[Number(n[3])] || b[n[3][0]] + ' ' + a[n[3][1]]) + 'Thousand ' : '';
      str += (n[4] != 0) ? (a[Number(n[4])] || b[n[4][0]] + ' ' + a[n[4][1]]) + 'Hundred ' : '';
      str += (n[5] != 0) ? ((str != '') ? 'and ' : '') + (a[Number(n[5])] || b[n[5][0]] + ' ' + a[n[5][1]]) : '';
      return str;
    };

    let result = "INR " + inWords(whole).trim();
    if (fraction > 0) {
      result += " and " + inWords(fraction).trim() + " paise";
    }
    return result + " Only";
  };


  return (
    <div className="bg-white text-black font-sans text-sm border border-gray-400 p-8 max-w-4xl mx-auto print:border-0 print:p-0 print:max-w-full">

      {/* HEADER TITLE */}
      <div className="text-center font-bold text-xl uppercase mb-2 border-b-2 border-gray-800 pb-1">
        Delivery Note
      </div>

      {/* TOP SECTION: Grid */}
      <div className="grid grid-cols-2 border border-black">

        <div className="border-r border-black p-2">
          {/* Editable Supplier Name */}
          <input
            className="font-bold w-full mb-1 text-lg border-b border-dashed border-gray-300 focus:border-purple-500 outline-none print:border-0"
            value={data.supplier_name || 'Restin Designers'}
            onChange={(e) => updateSupplier('supplier_name', e.target.value)}
            placeholder="Supplier Name"
          />
          <textarea
            className="w-full h-16 resize-none text-sm border-b border-dashed border-gray-300 focus:border-purple-500 outline-none print:border-0"
            value={data.supplier_address || '44, Anand Bhavan, Vir Sawarkar Nagar,\nAshok Nagar Road, Satpur, Nashik'}
            onChange={(e) => updateSupplier('supplier_address', e.target.value)}
            placeholder="Supplier Address"
          />
          <div className="flex gap-2 mt-1">
            <span className="font-semibold text-xs">GSTIN/UIN:</span>
            <input
              className="flex-1 text-xs outline-none print:bg-transparent"
              value={data.supplier_gstin || '27DQCPK2765P2Z7'}
              onChange={(e) => updateSupplier('supplier_gstin', e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <span className="font-semibold text-xs">State:</span>
            <input
              className="flex-1 text-xs outline-none print:bg-transparent"
              value={data.supplier_state || 'Maharashtra'}
              onChange={(e) => updateSupplier('supplier_state', e.target.value)}
            />
            <span className="font-semibold text-xs">Code:</span>
            <input
              className="w-10 text-xs outline-none print:bg-transparent"
              value={data.supplier_state_code || '27'}
              onChange={(e) => updateSupplier('supplier_state_code', e.target.value)}
            />
          </div>
          <div className="flex gap-2 mt-1">
            <span className="font-semibold text-xs">E-Mail :</span>
            <input
              className="flex-1 text-xs outline-none print:bg-transparent"
              value={data.supplier_email || 'restinnsk@gmail.com'}
              onChange={(e) => updateSupplier('supplier_email', e.target.value)}
            />
          </div>
        </div>

        {/* RIGHT: INVOICE DETAILS */}
        <div className="grid grid-rows-4 divide-y divide-black">
          <div className="grid grid-cols-2 divide-x divide-black h-12">
            <div className="p-1">
              <span className="text-xs text-gray-600 block">Delivery Note No.</span>
              <input
                className="font-bold w-full outline-none"
                value={data.dn_number || ''}
                onChange={(e) => updateField('dn_number', e.target.value)}
              />
            </div>
            <div className="p-1">
              <span className="text-xs text-gray-600 block">Dated</span>
              <input
                type="date"
                className="w-full outline-none font-bold"
                value={data.dn_date ? new Date(data.dn_date).toISOString().split('T')[0] : ''}
                onChange={(e) => updateField('dn_date', e.target.value)}
              />
            </div>
          </div>

          <div className="p-1 h-12">
            <span className="text-xs text-gray-600 block">Reference No. & Date.</span>
            <input
              className="w-full outline-none"
              value={data.po_reference || data.po_number || ''}
              onChange={(e) => updateField('po_reference', e.target.value)}
            />
          </div>

          <div className="p-1 h-12">
            <span className="text-xs text-gray-600 block">Buyer's Order No.</span>
            <input
              className="w-full outline-none"
              value={data.buyer_order_no || ''}
              onChange={(e) => updateField('buyer_order_no', e.target.value)}
            />
          </div>

          <div className="p-1 h-12">
            <span className="text-xs text-gray-600 block">Dated</span>
            {/* Use PO date usually */}
            <div className="font-semibold">{formatDate(data.po_date)}</div>
          </div>
        </div>
      </div>

      {/* MIDDLE SECTION: CONSIGNEE / BUYER + DISPATCH */}
      <div className="grid grid-cols-2 border-x border-b border-black">
        {/* LEFT COL: Consignee & Buyer */}
        <div className="border-r border-black divide-y divide-black">
          {/* Consignee */}
          <div className="p-2">
            <div className="text-xs text-gray-600 mb-1">Consignee (Ship to)</div>
            <input
              className="font-bold w-full mb-1 border-dashed border-b border-gray-300 focus:border-purple-500 outline-none print:border-0"
              value={data.buyer_name || ''} // Using buyer_name as default per user "Consignee IS Buyer" rule
              onChange={(e) => updateField('buyer_name', e.target.value)}
            />
            <textarea
              className="w-full h-20 resize-none text-sm border-dashed border-b border-gray-300 focus:border-purple-500 outline-none print:border-0"
              value={data.buyer_address || ''}
              onChange={(e) => updateField('buyer_address', e.target.value)}
            />
            <div className="flex gap-2">
              <span className="text-xs">GSTIN/UIN:</span>
              <input className="flex-1 text-xs outline-none" value={data.buyer_gstin || ''} onChange={(e) => updateField('buyer_gstin', e.target.value)} />
            </div>
          </div>

          {/* Buyer (Bill to) - Often same as Consignee in this context logic */}
          <div className="p-2">
            <div className="text-xs text-gray-600 mb-1">Buyer (Bill to)</div>
            {/* Provide option to have different bill to, but default sync */}
            <input
              className="font-bold w-full mb-1 outline-none"
              value={data.buyer_name || ''}
              readOnly
            // Making it read-only to enforce the "Consignee IS Buyer" rule, or editable if they want divergence
            />
            <div className="text-sm h-16 overflow-hidden">{data.buyer_address}</div>
          </div>
        </div>

        {/* RIGHT COL: Dispatch Details */}
        <div className="divide-y divide-black">
          <div className="grid grid-cols-2 divide-x divide-black">
            <div className="p-1 h-12">
              <span className="text-xs text-gray-600 block">Dispatch Doc No.</span>
              <input className="w-full outline-none" value={data.dispatch_doc_no || ''} onChange={(e) => updateField('dispatch_doc_no', e.target.value)} />
            </div>
            <div className="p-1 h-12">
              <span className="text-xs text-gray-600 block">Delivery Note Date</span>
              <input type="date" className="w-full outline-none" value={data.dn_date ? new Date(data.dn_date).toISOString().split('T')[0] : ''} onChange={(e) => updateField('dn_date', e.target.value)} />
            </div>
          </div>

          <div className="p-1 h-12">
            <span className="text-xs text-gray-600 block">Despatched through</span>
            <input className="w-full outline-none" value={data.dispatch_through || 'By Road'} onChange={(e) => updateField('dispatch_through', e.target.value)} />
          </div>

          <div className="p-1 h-12">
            <span className="text-xs text-gray-600 block">Destination</span>
            <input className="w-full outline-none" value={data.destination || 'Pune'} onChange={(e) => updateField('destination', e.target.value)} />
          </div>

          <div className="p-1 h-auto min-h-[4rem]">
            <span className="text-xs text-gray-600 block">Terms of Delivery</span>
            <textarea className="w-full outline-none resize-none h-full" value={data.terms_of_delivery || ''} onChange={(e) => updateField('terms_of_delivery', e.target.value)} />
          </div>
        </div>
      </div>

      {/* ITEMS TABLE */}
      <div className="border-x border-b border-black">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-black text-center">
              <th className="border-r border-black p-1 w-10">Sl No.</th>
              <th className="border-r border-black p-1">Description of Goods</th>
              <th className="border-r border-black p-1 w-20">HSN/SAC</th>
              <th className="border-r border-black p-1 w-16">GST Rate</th>
              <th className="border-r border-black p-1 w-20">Quantity</th>
              <th className="border-r border-black p-1 w-20">Rate</th>
              <th className="border-r border-black p-1 w-12">per</th>
              <th className="p-1 w-24">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-300">
            {filteredItems.map((item, idx) => (
              <tr key={idx} className="group">
                <td className="border-r border-black p-1 text-center">{idx + 1}</td>
                <td className="border-r border-black p-1">
                  <input
                    className="w-full outline-none font-bold"
                    value={item.description}
                    onChange={(e) => updateItem(idx, 'description', e.target.value)}
                  />
                </td>
                <td className="border-r border-black p-1 text-center">
                  <input
                    className="w-full text-center outline-none"
                    value={item.hsn_sac || ''}
                    onChange={(e) => updateItem(idx, 'hsn_sac', e.target.value)}
                    placeholder="HSN"
                  />
                </td>
                <td className="border-r border-black p-1 text-center">
                  <input
                    className="w-full text-center outline-none"
                    value={item.gst_rate}
                    onChange={(e) => updateItem(idx, 'gst_rate', e.target.value)}
                  />%
                </td>
                <td className="border-r border-black p-1 text-right font-bold">
                  <input
                    className="w-full text-right outline-none font-bold"
                    value={item.quantity}
                    onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                  />
                </td>
                <td className="border-r border-black p-1 text-right">
                  <input
                    className="w-full text-right outline-none"
                    value={item.rate}
                    onChange={(e) => updateItem(idx, 'rate', e.target.value)}
                  />
                </td>
                <td className="border-r border-black p-1 text-center">Nos</td>
                <td className="p-1 text-right font-bold flex justify-between items-center print:block">
                  <span>{formatCurrency(item.amount)}</span>
                  <Trash2 className="w-4 h-4 text-red-500 cursor-pointer hover:text-red-700 print:hidden" onClick={() => deleteItem(idx)} />
                </td>
              </tr>
            ))}
            {/* Empty rows filler if needed */}
            <tr className="h-6">
              <td colSpan={8}></td>
            </tr>
          </tbody>
          <tfoot>
            {/* Subtotal Row */}
            <tr className="border-t border-black">
              <td className="border-r border-black p-1"></td>
              <td className="border-r border-black p-1 text-right"></td>
              <td className="border-r border-black"></td>
              <td className="border-r border-black"></td>
              <td className="border-r border-black p-1 text-right">
                {filteredItems.reduce((s, i) => s + (parseFloat(i.quantity) || 0), 0)} Nos
              </td>
              <td className="border-r border-black"></td>
              <td className="border-r border-black"></td>
              <td className="p-1 text-right">₹ {formatCurrency(subtotal)}</td>
            </tr>
            {/* CGST Row */}
            <tr>
              <td className="border-r border-black p-1"></td>
              <td className="border-r border-black p-1 text-right italic" colSpan="6">Input CGST</td>
              <td className="p-1 text-right">{formatCurrency(data.cgst || (subtotal * 0.09))}</td>
            </tr>
            {/* SGST Row */}
            <tr>
              <td className="border-r border-black p-1"></td>
              <td className="border-r border-black p-1 text-right italic" colSpan="6">Input SGST</td>
              <td className="p-1 text-right">{formatCurrency(data.sgst || (subtotal * 0.09))}</td>
            </tr>
            {/* Grand Total Row */}
            <tr className="border-t border-black font-bold">
              <td className="border-r border-black p-1"></td>
              <td className="border-r border-black p-1 text-right">Total</td>
              <td className="border-r border-black"></td>
              <td className="border-r border-black"></td>
              <td className="border-r border-black p-1 text-right">
                {filteredItems.reduce((s, i) => s + (parseFloat(i.quantity) || 0), 0)} Nos
              </td>
              <td className="border-r border-black"></td>
              <td className="border-r border-black"></td>
              <td className="p-1 text-right">₹ {formatCurrency(data.total_amount || (subtotal + (parseFloat(data.cgst) || subtotal * 0.09) + (parseFloat(data.sgst) || subtotal * 0.09)))}</td>
            </tr>
          </tfoot>
        </table>
        <div className="p-2 border-t border-black print:hidden">
          <button onClick={addItem} className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors">
            <Plus className="w-4 h-4" /> Add Item
          </button>
        </div>
      </div>

      {/* FOOTER */}
      <div className="border border-t-0 border-black">
        {/* Amount in Words */}
        <div className="border-b border-black p-1 text-xs">
          <span className="text-[10px]">Amount Chargeable (in words)</span>
          <div className="font-bold">
            {numberToWords(data.total_amount || (subtotal + (parseFloat(data.cgst) || 0) + (parseFloat(data.sgst) || 0)))}
          </div>
        </div>

        {/* Tax Table */}
        <div className="flex">
          <div className="flex-grow">
            <table className="w-full text-center text-[10px] border-collapse">
              <thead>
                <tr className="border-b border-black">
                  <th rowSpan="2" className="border-r border-black w-24">HSN/SAC</th>
                  <th rowSpan="2" className="border-r border-black">Taxable <br /> Value</th>
                  <th colSpan="2" className="border-r border-black">CGST</th>
                  <th colSpan="2" className="border-r border-black">SGST/UTGST</th>
                  <th rowSpan="2" className="w-24">Total <br /> Tax Amount</th>
                </tr>
                <tr className="border-b border-black">
                  <th className="border-r border-black">Rate</th>
                  <th className="border-r border-black">Amount</th>
                  <th className="border-r border-black">Rate</th>
                  <th className="border-r border-black">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border-r border-black font-medium">{data.items?.[0]?.hsn_sac || '94042190'}</td>
                  <td className="border-r border-black font-bold text-right pr-2">{formatCurrency(subtotal)}</td>
                  <td className="border-r border-black">9%</td>
                  <td className="border-r border-black text-right pr-2">{formatCurrency(data.cgst || (subtotal * 0.09))}</td>
                  <td className="border-r border-black">9%</td>
                  <td className="border-r border-black text-right pr-2">{formatCurrency(data.sgst || (subtotal * 0.09))}</td>
                  <td className="text-right pr-2 font-bold">{formatCurrency((parseFloat(data.cgst) || 0) + (parseFloat(data.sgst) || 0))}</td>
                </tr>
                <tr className="border-t border-black font-bold">
                  <td className="border-r border-black text-right pr-2">Total</td>
                  <td className="border-r border-black text-right pr-2">{formatCurrency(subtotal)}</td>
                  <td className="border-r border-black"></td>
                  <td className="border-r border-black text-right pr-2">{formatCurrency(data.cgst || (subtotal * 0.09))}</td>
                  <td className="border-r border-black"></td>
                  <td className="border-r border-black text-right pr-2">{formatCurrency(data.sgst || (subtotal * 0.09))}</td>
                  <td className="text-right pr-2">{formatCurrency((parseFloat(data.cgst) || 0) + (parseFloat(data.sgst) || 0))}</td>
                </tr>
              </tbody>
            </table>

            <div className="border-t border-black p-1 text-[10px]">
              Tax Amount (in words) : <span className="font-bold">{numberToWords((parseFloat(data.cgst) || 0) + (parseFloat(data.sgst) || 0))}</span>
            </div>

            <div className="border-t border-black p-1 text-[10px]">
              <div><span className="italic">Remarks:</span></div>
              <div>JOBWORK ONLY, {data.po_number} dt. {data.po_date ? new Date(data.po_date).toLocaleDateString('en-GB') : ''}</div>
            </div>

            <div className="border-t border-black flex h-24">
              <div className="w-1/2 border-r border-black p-1 text-[10px]">
                Recd. in Good Condition
              </div>
              <div className="w-1/2 flex flex-col justify-between p-1">
                <div className="text-[10px] font-bold text-right">for {data.supplier_name || 'Restin Designers'}</div>
                <div className="text-[10px] text-right mt-auto">Authorised Signatory</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="text-center text-[10px] mt-1 print:hidden">
        This is a Computer Generated Document
      </div>

    </div>
  );
}
