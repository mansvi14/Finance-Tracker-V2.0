import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import { Truck, Search, Calendar, Building2, FileText, Plus, ArrowUpRight, Trash2 } from 'lucide-react';
import { dnAPI } from '../api/apiClient';

export default function DeliveryNotes() {
  const [notes, setNotes] = useState([]);
  const [filteredNotes, setFilteredNotes] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchNotes();
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredNotes(notes);
    } else {
      const query = searchQuery.toLowerCase();
      setFilteredNotes(
        notes.filter(
          (note) =>
            note.dn_number?.toLowerCase().includes(query) ||
            note.buyer?.name?.toLowerCase().includes(query) ||
            note.po_reference?.toLowerCase().includes(query)
        )
      );
    }
  }, [searchQuery, notes]);

  const fetchNotes = async () => {
    try {
      const data = await dnAPI.getAll();
      setNotes(data);
      setFilteredNotes(data);
    } catch (err) {
      console.error('Failed to fetch delivery notes:', err);
      // Mock data for demo
      const mockData = [
        {
          id: 1,
          dn_number: 'DN-815507',
          buyer: { name: 'Arcatron Mobility Pvt Ltd - FY26 (Maharashtra)' },
          po_reference: 'POAM2526/001458',
          date: '2026-01-25',
          total_amount: 149270,
          item_count: 4,
          status: 'draft',
        },
        {
          id: 2,
          dn_number: 'DN-344216',
          buyer: { name: 'Arcatron Mobility Pvt Ltd - FY26 (Maharashtra)' },
          po_reference: 'POAM2526/001458',
          date: '2026-01-25',
          total_amount: 149270,
          item_count: 4,
          status: 'draft',
        },
        {
          id: 3,
          dn_number: 'DN-995699',
          buyer: { name: 'Arcatron Mobility Pvt Ltd - FY26 (Maharashtra)' },
          po_reference: 'POAM2526/001458',
          date: '2026-01-25',
          total_amount: 149270,
          item_count: 4,
          status: 'draft',
        },
      ];
      setNotes(mockData);
      setFilteredNotes(mockData);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (e, dnId) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this Delivery Note? This action cannot be undone.')) {
      try {
        await dnAPI.delete(dnId);
        setNotes(notes.filter(n => n.id !== dnId));
        setFilteredNotes(filteredNotes.filter(n => n.id !== dnId));
      } catch (err) {
        console.error('Failed to delete DN:', err);
        alert('Failed to delete Delivery Note');
      }
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      draft: 'bg-gray-100 text-gray-700',
      finalized: 'bg-green-100 text-green-700',
    };
    return (
      <span className={`px-2 py-1 rounded text-xs font-medium ${styles[status] || styles.draft}`}>
        {status}
      </span>
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar theme="dark" />
      <div className="ml-64 p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Delivery Notes</h1>
            <p className="text-gray-600">All created delivery notes / challans</p>
          </div>
          <button
            onClick={() => navigate('/upload')}
            className="bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2 px-4 rounded-lg flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Create from PO
          </button>
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by DN number, buyer or PO reference..."
              className="w-full pl-12 pr-4 py-3 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Notes List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading delivery notes...</p>
          </div>
        ) : filteredNotes.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
            <Truck className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 mb-2">No delivery notes found</p>
            <button
              onClick={() => navigate('/upload')}
              className="text-purple-600 hover:text-purple-700 font-medium"
            >
              Create your first delivery note
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredNotes.map((note) => (
              <div
                key={note.id}
                onClick={() => navigate(`/delivery-notes/${note.id}`)}
                className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                      <Truck className="w-6 h-6 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="font-bold text-gray-900">{note.dn_number}</span>
                        {getStatusBadge(note.status)}
                      </div>
                      <div className="space-y-1 text-sm text-gray-600">
                        <div className="flex items-center gap-2">
                          <Building2 className="w-4 h-4" />
                          <span>{note.buyer?.name || 'N/A'}</span>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4" />
                            <span>Ref: {note.po_reference || 'N/A'}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4" />
                            <span>{formatDate(note.date)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <p className="font-bold text-lg text-gray-900">
                        ₹{note.total_amount?.toLocaleString('en-IN') || '0'}
                      </p>
                      <p className="text-sm text-gray-500">{note.item_count || 0} items</p>
                    </div>
                    <button
                      onClick={(e) => handleDelete(e, note.id)}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                      title="Delete Delivery Note"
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
    </div>
  );
}
