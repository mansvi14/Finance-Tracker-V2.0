import { useState } from 'react';
import { Edit2, Trash2, Plus } from 'lucide-react';

export default function LineItemsTable({ items, onUpdate, editable = true }) {
  const [editingId, setEditingId] = useState(null);
  const [editedItem, setEditedItem] = useState(null);

  const handleEdit = (item) => {
    setEditingId(item.id || item.temp_id);
    setEditedItem({ ...item });
  };

  const handleSave = () => {
    if (editedItem && onUpdate) {
      onUpdate(editedItem);
    }
    setEditingId(null);
    setEditedItem(null);
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditedItem(null);
  };

  const handleDelete = (itemId) => {
    if (onUpdate && window.confirm('Are you sure you want to delete this item?')) {
      onUpdate({ id: itemId, action: 'delete' });
    }
  };

  const handleAdd = () => {
    const newItem = {
      temp_id: Date.now(),
      description: '',
      quantity: 0,
      rate: 0,
      amount: 0,
    };
    setEditingId(newItem.temp_id);
    setEditedItem(newItem);
  };

  const calculateAmount = (qty, rate) => {
    return (parseFloat(qty) || 0) * (parseFloat(rate) || 0);
  };

  const updateField = (field, value) => {
    const updated = { ...editedItem, [field]: value };
    if (field === 'quantity' || field === 'rate') {
      updated.amount = calculateAmount(
        field === 'quantity' ? value : updated.quantity,
        field === 'rate' ? value : updated.rate
      );
    }
    setEditedItem(updated);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Line Items</h3>
        {editable && (
          <button
            onClick={handleAdd}
            className="flex items-center gap-2 text-purple-600 hover:text-purple-700 text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            Add Item
          </button>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Description
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Qty
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Rate
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Amount
              </th>
              {editable && (
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              )}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {items.map((item, index) => {
              const itemId = item.id || item.temp_id || index;
              const isEditing = editingId === itemId;

              if (isEditing && editable) {
                return (
                  <tr key={itemId} className="bg-purple-50">
                    <td className="px-6 py-4">
                      <input
                        type="text"
                        value={editedItem.description || ''}
                        onChange={(e) => updateField('description', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                        placeholder="Item description"
                      />
                    </td>
                    <td className="px-6 py-4">
                      <input
                        type="number"
                        value={editedItem.quantity || ''}
                        onChange={(e) => updateField('quantity', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-right focus:outline-none focus:ring-2 focus:ring-purple-500"
                        placeholder="0"
                      />
                    </td>
                    <td className="px-6 py-4">
                      <input
                        type="number"
                        value={editedItem.rate || ''}
                        onChange={(e) => updateField('rate', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-right focus:outline-none focus:ring-2 focus:ring-purple-500"
                        placeholder="0.00"
                      />
                    </td>
                    <td className="px-6 py-4 text-right font-medium">
                      {formatCurrency(editedItem.amount || 0)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={handleSave}
                          className="text-green-600 hover:text-green-700 text-sm font-medium"
                        >
                          Save
                        </button>
                        <button
                          onClick={handleCancel}
                          className="text-gray-600 hover:text-gray-700 text-sm font-medium"
                        >
                          Cancel
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              }

              return (
                <tr key={itemId} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm text-gray-900">{item.description}</td>
                  <td className="px-6 py-4 text-sm text-gray-900 text-right">
                    {item.quantity} {item.unit || 'Nos'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900 text-right">
                    {formatCurrency(item.rate || 0)}
                  </td>
                  <td className="px-6 py-4 text-sm font-semibold text-gray-900 text-right">
                    {formatCurrency(item.amount || 0)}
                  </td>
                  {editable && (
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleEdit(item)}
                          className="text-purple-600 hover:text-purple-700"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(itemId)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
