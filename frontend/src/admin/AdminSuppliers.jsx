import React, { useCallback, useEffect, useState } from 'react';
import { FiDollarSign, FiPlus, FiTrash2 } from 'react-icons/fi';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { formatDate, formatINR } from '../utils/formatters';

export default function AdminSuppliers() {
  const toast = useToast();
  const [suppliers, setSuppliers] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);

  const [supForm, setSupForm] = useState({
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
    gstNumber: '',
  });

  const [purForm, setPurForm] = useState({
    supplierId: '',
    medicineId: '',
    batchNumber: '',
    manufacturingDate: '',
    expiryDate: '',
    quantity: 50,
    unitCost: 50,
    amountPaid: 0,
    invoiceRef: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, pRes, mRes] = await Promise.all([
        api.get('/suppliers'),
        api.get('/suppliers/purchases/list'),
        api.get('/medicines?includeInactive=true&limit=100'),
      ]);
      const sups = sRes.data.suppliers || [];
      const meds = mRes.data.medicines || [];
      setSuppliers(sups);
      setPurchases(pRes.data.purchases || []);
      setMedicines(meds);
      setPurForm((prev) => ({
        ...prev,
        supplierId: prev.supplierId || sups[0]?._id || '',
        medicineId: prev.medicineId || meds[0]?._id || '',
      }));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddSupplier = async (e) => {
    e.preventDefault();
    try {
      await api.post('/suppliers', supForm);
      toast.success('Supplier added');
      setSupForm({ name: '', contactPerson: '', phone: '', email: '', address: '', gstNumber: '' });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add supplier');
    }
  };

  const handleDeleteSupplier = async (id) => {
    try {
      await api.delete(`/suppliers/${id}`);
      toast.info('Supplier deleted');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  const handleRecordPurchase = async (e) => {
    e.preventDefault();
    try {
      await api.post('/suppliers/purchases', {
        supplierId: purForm.supplierId,
        amountPaid: Number(purForm.amountPaid || 0),
        invoiceRef: purForm.invoiceRef,
        items: [
          {
            medicineId: purForm.medicineId,
            batchNumber: purForm.batchNumber,
            manufacturingDate: purForm.manufacturingDate,
            expiryDate: purForm.expiryDate,
            quantity: Number(purForm.quantity),
            unitCost: Number(purForm.unitCost),
          },
        ],
      });
      toast.success('Purchase recorded & batch stock added');
      setPurForm((prev) => ({ ...prev, batchNumber: '', invoiceRef: '' }));
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Purchase failed');
    }
  };

  const handlePayBalance = async (purchase) => {
    const due = Number(purchase.totalAmount) - Number(purchase.amountPaid || 0);
    if (due <= 0) return;
    try {
      await api.put(`/suppliers/purchases/${purchase._id}/pay`, { amount: due });
      toast.success('Supplier payment settled');
      loadData();
    } catch {
      toast.error('Payment failed');
    }
  };

  if (loading) return <LoadingSpinner label="Loading suppliers & purchase records..." />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Supplier &amp; Purchase Management</h1>
        <p className="text-sm text-slate-500">Manage pharma distributors, record batch stock purchases, and track supplier dues</p>
      </div>

      {/* Add Supplier & Record Purchase */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleAddSupplier} className="card-surface p-6 space-y-3">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <FiPlus className="text-[#0877C9]" /> Add Wholesale Supplier
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input required placeholder="Company Name" value={supForm.name} onChange={(e) => setSupForm({ ...supForm, name: e.target.value })} className="input-field" />
            <input required placeholder="Contact Person" value={supForm.contactPerson} onChange={(e) => setSupForm({ ...supForm, contactPerson: e.target.value })} className="input-field" />
            <input required placeholder="Phone" value={supForm.phone} onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })} className="input-field" />
            <input required type="email" placeholder="Email" value={supForm.email} onChange={(e) => setSupForm({ ...supForm, email: e.target.value })} className="input-field" />
            <input required placeholder="Address" value={supForm.address} onChange={(e) => setSupForm({ ...supForm, address: e.target.value })} className="input-field sm:col-span-2" />
            <input placeholder="GSTIN" value={supForm.gstNumber} onChange={(e) => setSupForm({ ...supForm, gstNumber: e.target.value })} className="input-field" />
            <button type="submit" className="btn-primary">Save Supplier</button>
          </div>
        </form>

        <form onSubmit={handleRecordPurchase} className="card-surface p-6 space-y-3">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <FiDollarSign className="text-[#16A36A]" /> Record Medicine Purchase (Auto Stock-In)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select required value={purForm.supplierId} onChange={(e) => setPurForm({ ...purForm, supplierId: e.target.value })} className="input-field">
              {suppliers.map((s) => (
                <option key={s._id} value={s._id}>{s.name}</option>
              ))}
            </select>
            <select required value={purForm.medicineId} onChange={(e) => setPurForm({ ...purForm, medicineId: e.target.value })} className="input-field">
              {medicines.map((m) => (
                <option key={m._id} value={m._id}>{m.name}</option>
              ))}
            </select>
            <input required placeholder="Batch Number" value={purForm.batchNumber} onChange={(e) => setPurForm({ ...purForm, batchNumber: e.target.value })} className="input-field" />
            <input placeholder="Supplier Invoice Ref" value={purForm.invoiceRef} onChange={(e) => setPurForm({ ...purForm, invoiceRef: e.target.value })} className="input-field" />
            <input required type="date" title="Mfg Date" value={purForm.manufacturingDate} onChange={(e) => setPurForm({ ...purForm, manufacturingDate: e.target.value })} className="input-field" />
            <input required type="date" title="Expiry Date" value={purForm.expiryDate} onChange={(e) => setPurForm({ ...purForm, expiryDate: e.target.value })} className="input-field" />
            <input required type="number" min={1} placeholder="Quantity" value={purForm.quantity} onChange={(e) => setPurForm({ ...purForm, quantity: e.target.value })} className="input-field" />
            <input required type="number" min={1} step="0.01" placeholder="Unit Cost (INR)" value={purForm.unitCost} onChange={(e) => setPurForm({ ...purForm, unitCost: e.target.value })} className="input-field" />
            <input type="number" min={0} step="0.01" placeholder="Amount Paid (INR)" value={purForm.amountPaid} onChange={(e) => setPurForm({ ...purForm, amountPaid: e.target.value })} className="input-field" />
            <button type="submit" className="btn-accent">Record Purchase</button>
          </div>
        </form>
      </div>

      {/* Suppliers Table */}
      <div className="card-surface p-6 overflow-x-auto">
        <h2 className="font-bold text-slate-900 mb-3">Registered Suppliers</h2>
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F5F8FC] text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="p-3">Supplier</th>
              <th className="p-3">Contact</th>
              <th className="p-3">Purchased</th>
              <th className="p-3">Paid</th>
              <th className="p-3">Balance Due</th>
              <th className="p-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {suppliers.map((s) => (
              <tr key={s._id}>
                <td className="p-3">
                  <div className="font-semibold text-slate-900">{s.name}</div>
                  <div className="text-xs text-slate-500">GSTIN: {s.gstNumber || 'N/A'}</div>
                </td>
                <td className="p-3 text-xs text-slate-600">
                  <div>{s.contactPerson} &bull; {s.phone}</div>
                  <div>{s.email}</div>
                </td>
                <td className="p-3 font-medium">{formatINR(s.totalPurchased)}</td>
                <td className="p-3 text-[#16A36A] font-medium">{formatINR(s.totalPaid)}</td>
                <td className="p-3 font-bold text-rose-600">{formatINR(s.balanceDue)}</td>
                <td className="p-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleDeleteSupplier(s._id)}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600"
                  >
                    <FiTrash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Purchase Ledger */}
      <div className="card-surface p-6 overflow-x-auto">
        <h2 className="font-bold text-slate-900 mb-3">Supplier Purchase History</h2>
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F5F8FC] text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="p-3">Purchase #</th>
              <th className="p-3">Date</th>
              <th className="p-3">Supplier</th>
              <th className="p-3">Total</th>
              <th className="p-3">Paid</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Payment</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {purchases.map((p) => (
              <tr key={p._id}>
                <td className="p-3 font-bold">{p.purchaseNumber}</td>
                <td className="p-3 text-xs text-slate-500">{formatDate(p.purchaseDate)}</td>
                <td className="p-3">{p.supplier?.name || 'Supplier'}</td>
                <td className="p-3 font-bold">{formatINR(p.totalAmount)}</td>
                <td className="p-3 text-[#16A36A]">{formatINR(p.amountPaid)}</td>
                <td className="p-3 font-semibold text-xs">{p.paymentStatus}</td>
                <td className="p-3 text-right">
                  {p.paymentStatus !== 'PAID' && (
                    <button
                      type="button"
                      onClick={() => handlePayBalance(p)}
                      className="btn-secondary py-1 px-2.5 text-xs"
                    >
                      Settle Due
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
