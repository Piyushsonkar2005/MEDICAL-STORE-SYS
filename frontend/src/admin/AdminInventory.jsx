import React, { useCallback, useEffect, useState } from 'react';
import { FiAlertOctagon, FiAlertTriangle, FiPlusCircle, FiTrash } from 'react-icons/fi';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner } from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import { formatDate, formatDateTime } from '../utils/formatters';

export default function AdminInventory() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stockForm, setStockForm] = useState({
    medicineId: '',
    batchNumber: '',
    manufacturingDate: '',
    expiryDate: '',
    quantity: 25,
    reason: 'New batch stock-in',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [invRes, medRes] = await Promise.all([
        api.get('/inventory'),
        api.get('/medicines?includeInactive=true&limit=100'),
      ]);
      setData(invRes.data);
      const meds = medRes.data.medicines || [];
      setMedicines(meds);
      if (meds[0] && !stockForm.medicineId) {
        setStockForm((prev) => ({ ...prev, medicineId: meds[0]._id }));
      }
    } finally {
      setLoading(false);
    }
  }, [stockForm.medicineId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStockIn = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/inventory/stock-in', stockForm);
      toast.success(res.data.message);
      setStockForm((prev) => ({ ...prev, batchNumber: '', quantity: 25 }));
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Stock-in failed');
    }
  };

  const handleWriteOff = async (batchId) => {
    try {
      const res = await api.put(`/inventory/batches/${batchId}/write-off`);
      toast.success(res.data.message);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Write-off failed');
    }
  };

  if (loading || !data) return <LoadingSpinner label="Loading inventory & batch ledger..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Inventory &amp; FEFO Expiry Management</h1>
        <p className="text-sm text-slate-500">
          Batch-wise First-Expiry-First-Out stock tracking, expiry blocking, and stock-in/out audit ledger
        </p>
      </div>

      {/* Alert Banners */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card-surface p-4 border-l-4 border-l-rose-500">
          <div className="flex items-center gap-2 font-bold text-rose-700 text-sm">
            <FiAlertOctagon /> Expired Batches ({data.expiredBatches.length})
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Automatically blocked from customer sale. Write off to clear quarantine.
          </p>
        </div>
        <div className="card-surface p-4 border-l-4 border-l-amber-500">
          <div className="flex items-center gap-2 font-bold text-amber-700 text-sm">
            <FiAlertTriangle /> Low / Out-of-Stock ({data.summary.lowStockCount + data.summary.outOfStockCount})
          </div>
          <p className="text-xs text-slate-600 mt-1">
            {data.summary.outOfStockCount} out-of-stock &bull; {data.summary.lowStockCount} below minimum level
          </p>
        </div>
        <div className="card-surface p-4 border-l-4 border-l-[#0877C9]">
          <div className="font-bold text-[#0877C9] text-sm">
            Expiring in 90 Days ({data.expiringSoonBatches.length})
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Prioritized automatically via FEFO allocation on orders.
          </p>
        </div>
      </div>

      {/* Add Batch Stock Form */}
      <form onSubmit={handleStockIn} className="card-surface p-6 space-y-4">
        <h2 className="font-bold text-slate-900 flex items-center gap-2">
          <FiPlusCircle className="text-[#16A36A]" /> Add Batch Stock (Stock-In)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <select
            required
            value={stockForm.medicineId}
            onChange={(e) => setStockForm({ ...stockForm, medicineId: e.target.value })}
            className="input-field lg:col-span-2"
          >
            {medicines.map((m) => (
              <option key={m._id} value={m._id}>
                {m.name} (Cur: {m.availableStock})
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            placeholder="Batch #"
            value={stockForm.batchNumber}
            onChange={(e) => setStockForm({ ...stockForm, batchNumber: e.target.value })}
            className="input-field"
          />
          <input
            type="date"
            required
            title="Manufacturing Date"
            value={stockForm.manufacturingDate}
            onChange={(e) => setStockForm({ ...stockForm, manufacturingDate: e.target.value })}
            className="input-field"
          />
          <input
            type="date"
            required
            title="Expiry Date"
            value={stockForm.expiryDate}
            onChange={(e) => setStockForm({ ...stockForm, expiryDate: e.target.value })}
            className="input-field"
          />
          <div className="flex gap-2">
            <input
              type="number"
              min={1}
              required
              placeholder="Qty"
              value={stockForm.quantity}
              onChange={(e) => setStockForm({ ...stockForm, quantity: e.target.value })}
              className="input-field"
            />
            <button type="submit" className="btn-accent shrink-0">
              Add
            </button>
          </div>
        </div>
      </form>

      {/* Batch Table */}
      <div className="card-surface p-6 overflow-x-auto">
        <h2 className="font-bold text-slate-900 mb-4">Batch-Wise Inventory (Sorted by FEFO Expiry)</h2>
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F5F8FC] text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="p-3">Medicine</th>
              <th className="p-3">Batch #</th>
              <th className="p-3">Mfg Date</th>
              <th className="p-3">Expiry Date</th>
              <th className="p-3">Available</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.batches.map((b) => (
              <tr key={b._id}>
                <td className="p-3 font-semibold text-slate-900">{b.medicine?.name || 'Medicine'}</td>
                <td className="p-3 font-mono text-xs">{b.batchNumber}</td>
                <td className="p-3 text-slate-600">{formatDate(b.manufacturingDate)}</td>
                <td className="p-3 text-slate-600">{formatDate(b.expiryDate)}</td>
                <td className="p-3 font-bold">{b.quantityAvailable}</td>
                <td className="p-3"><StatusBadge status={b.status} /></td>
                <td className="p-3 text-right">
                  {b.status === 'EXPIRED' && b.quantityAvailable > 0 && (
                    <button
                      type="button"
                      onClick={() => handleWriteOff(b._id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 px-2.5 py-1 text-xs font-semibold hover:bg-rose-100"
                    >
                      <FiTrash className="w-3.5 h-3.5" /> Write Off
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Transactions Ledger */}
      <div className="card-surface p-6 overflow-x-auto">
        <h2 className="font-bold text-slate-900 mb-4">Stock-In &amp; Stock-Out Transaction Ledger</h2>
        <table className="w-full text-xs text-left">
          <thead className="bg-[#F5F8FC] uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="p-3">Date</th>
              <th className="p-3">Medicine</th>
              <th className="p-3">Batch</th>
              <th className="p-3">Type</th>
              <th className="p-3">Change</th>
              <th className="p-3">Balance</th>
              <th className="p-3">Reason</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.transactions.map((tx) => (
              <tr key={tx._id}>
                <td className="p-3 text-slate-500">{formatDateTime(tx.createdAt)}</td>
                <td className="p-3 font-semibold text-slate-900">{tx.medicine?.name || 'Medicine'}</td>
                <td className="p-3 font-mono">{tx.batchNumber}</td>
                <td className="p-3 font-semibold">{tx.type}</td>
                <td className={`p-3 font-bold ${tx.quantity >= 0 ? 'text-[#16A36A]' : 'text-rose-600'}`}>
                  {tx.quantity >= 0 ? `+${tx.quantity}` : tx.quantity}
                </td>
                <td className="p-3">{tx.newStock}</td>
                <td className="p-3 text-slate-600">{tx.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
