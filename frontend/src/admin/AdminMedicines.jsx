import React, { useCallback, useEffect, useState } from 'react';
import { FiEdit2, FiPlus, FiSearch, FiTrash2, FiX } from 'react-icons/fi';
import api from '../services/api';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner } from '../components/LoadingSpinner';
import ConfirmModal from '../components/ConfirmModal';
import { formatDate, formatINR, resolveAssetUrl } from '../utils/formatters';

const EMPTY_FORM = {
  name: '',
  genericName: '',
  brandName: '',
  category: '',
  manufacturer: '',
  batchNumber: '',
  manufacturingDate: '',
  expiryDate: '',
  mrp: '',
  sellingPrice: '',
  gstPercent: 12,
  availableStock: 50,
  minStockLevel: 10,
  prescriptionRequired: false,
  dosageForm: 'Tablet',
  packSize: '10 Tablets Strip',
  description: '',
  isFeatured: false,
};

export default function AdminMedicines() {
  const { categories } = useStore();
  const toast = useToast();

  const [medicines, setMedicines] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadMedicines = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/medicines?includeInactive=true&limit=100&search=${encodeURIComponent(search)}`);
      setMedicines(data.medicines || []);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadMedicines();
  }, [loadMedicines]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, category: categories[0]?._id || '' });
    setImageFile(null);
    setModalOpen(true);
  };

  const openEdit = (med) => {
    setEditing(med);
    setForm({
      name: med.name,
      genericName: med.genericName,
      brandName: med.brandName,
      category: med.category?._id || med.category || '',
      manufacturer: med.manufacturer,
      batchNumber: med.batchNumber,
      manufacturingDate: String(med.manufacturingDate || '').slice(0, 10),
      expiryDate: String(med.expiryDate || '').slice(0, 10),
      mrp: med.mrp,
      sellingPrice: med.sellingPrice,
      gstPercent: med.gstPercent ?? 12,
      availableStock: med.availableStock,
      minStockLevel: med.minStockLevel ?? 10,
      prescriptionRequired: Boolean(med.prescriptionRequired),
      dosageForm: med.dosageForm || 'Tablet',
      packSize: med.packSize || '',
      description: med.description || '',
      isFeatured: Boolean(med.isFeatured),
    });
    setImageFile(null);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      if (imageFile) fd.append('image', imageFile);

      if (editing) {
        await api.put(`/medicines/${editing._id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Medicine updated');
      } else {
        await api.post('/medicines', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Medicine added');
      }
      setModalOpen(false);
      loadMedicines();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/medicines/${deleteTarget._id}`);
      toast.success('Medicine deleted');
      setDeleteTarget(null);
      loadMedicines();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Medicine Catalog Management</h1>
          <p className="text-sm text-slate-500">Add, edit, price, and manage medicine batches and stock levels</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <FiSearch className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search catalog..."
              className="input-field pl-9 w-56"
            />
          </div>
          <button type="button" onClick={openCreate} className="btn-primary">
            <FiPlus className="w-4 h-4" /> Add Medicine
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading medicines..." />
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F5F8FC] text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="p-3.5">Medicine</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Batch / Expiry</th>
                <th className="p-3.5">MRP / Price</th>
                <th className="p-3.5">Stock</th>
                <th className="p-3.5">Rx</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {medicines.map((m) => (
                <tr key={m._id} className="hover:bg-slate-50/70">
                  <td className="p-3.5">
                    <div className="flex items-center gap-3">
                      <img
                        src={resolveAssetUrl(m.image)}
                        alt={m.name}
                        className="w-11 h-10 rounded-lg object-cover bg-[#F5F8FC]"
                      />
                      <div>
                        <div className="font-semibold text-slate-900">{m.name}</div>
                        <div className="text-xs text-slate-500">{m.genericName} &bull; {m.brandName}</div>
                      </div>
                    </div>
                  </td>
                  <td className="p-3.5 text-slate-600">{m.category?.name || 'General'}</td>
                  <td className="p-3.5">
                    <div className="font-mono text-xs text-slate-800">{m.batchNumber}</div>
                    <div className={`text-xs ${m.isExpired ? 'text-rose-600 font-bold' : 'text-slate-500'}`}>
                      Exp: {formatDate(m.expiryDate)}
                    </div>
                  </td>
                  <td className="p-3.5">
                    <div className="font-bold text-slate-900">{formatINR(m.sellingPrice)}</div>
                    <div className="text-xs text-slate-400 line-through">{formatINR(m.mrp)}</div>
                  </td>
                  <td className="p-3.5">
                    <span
                      className={`font-bold ${
                        m.availableStock === 0
                          ? 'text-rose-600'
                          : m.availableStock <= m.minStockLevel
                          ? 'text-amber-600'
                          : 'text-[#16A36A]'
                      }`}
                    >
                      {m.availableStock}
                    </span>
                    <span className="text-xs text-slate-400"> / min {m.minStockLevel}</span>
                  </td>
                  <td className="p-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                        m.prescriptionRequired ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {m.prescriptionRequired ? 'Yes' : 'No'}
                    </span>
                  </td>
                  <td className="p-3.5 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => openEdit(m)}
                      className="inline-flex p-2 rounded-lg border border-slate-200 text-slate-600 hover:text-[#0877C9]"
                      title="Edit"
                    >
                      <FiEdit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(m)}
                      className="inline-flex p-2 rounded-lg border border-slate-200 text-slate-600 hover:text-rose-600"
                      title="Delete"
                    >
                      <FiTrash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
          <div className="card-surface w-full max-w-3xl p-6 my-8 relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700"
            >
              <FiX className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-bold text-slate-900 mb-4">
              {editing ? `Edit Medicine: ${editing.name}` : 'Add New Medicine'}
            </h2>

            <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Medicine Name *</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Generic Name *</label>
                <input required value={form.genericName} onChange={(e) => setForm({ ...form, genericName: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Brand Name *</label>
                <input required value={form.brandName} onChange={(e) => setForm({ ...form, brandName: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Category *</label>
                <select required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-field">
                  <option value="">Select Category</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Manufacturer *</label>
                <input required value={form.manufacturer} onChange={(e) => setForm({ ...form, manufacturer: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Batch Number *</label>
                <input required value={form.batchNumber} onChange={(e) => setForm({ ...form, batchNumber: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Manufacturing Date *</label>
                <input type="date" required value={form.manufacturingDate} onChange={(e) => setForm({ ...form, manufacturingDate: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Expiry Date *</label>
                <input type="date" required value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">MRP (INR) *</label>
                <input type="number" step="0.01" required value={form.mrp} onChange={(e) => setForm({ ...form, mrp: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Selling Price (INR) *</label>
                <input type="number" step="0.01" required value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Available Stock</label>
                <input type="number" min={0} required value={form.availableStock} onChange={(e) => setForm({ ...form, availableStock: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Min Stock Alert Level</label>
                <input type="number" min={0} required value={form.minStockLevel} onChange={(e) => setForm({ ...form, minStockLevel: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Pack Size</label>
                <input value={form.packSize} onChange={(e) => setForm({ ...form, packSize: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Product Image (optional)</label>
                <input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files?.[0] || null)} className="input-field py-1.5 text-xs" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
                <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field" />
              </div>
              <div className="sm:col-span-2 flex flex-wrap gap-6 pt-1">
                <label className="flex items-center gap-2 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={form.prescriptionRequired}
                    onChange={(e) => setForm({ ...form, prescriptionRequired: e.target.checked })}
                  />
                  <span>Prescription Required (Rx)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                  />
                  <span>Featured on Homepage</span>
                </label>
              </div>
              <div className="sm:col-span-2 flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Saving...' : editing ? 'Update Medicine' : 'Create Medicine'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        danger
        title="Delete Medicine?"
        message={`This will permanently remove "${deleteTarget?.name}" and its batches from the catalog.`}
        confirmLabel="Delete Medicine"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
