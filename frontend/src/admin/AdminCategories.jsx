import React, { useEffect, useState } from 'react';
import { FiEdit2, FiPlus, FiTrash2 } from 'react-icons/fi';
import api from '../services/api';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { resolveAssetUrl } from '../utils/formatters';

export default function AdminCategories() {
  const { categories, refreshStore } = useStore();
  const toast = useToast();

  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [displayOrder, setDisplayOrder] = useState(0);
  const [imageFile, setImageFile] = useState(null);

  useEffect(() => {
    refreshStore();
  }, [refreshStore]);

  const reset = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setDisplayOrder(0);
    setImageFile(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      fd.append('name', name);
      fd.append('description', description);
      fd.append('displayOrder', String(displayOrder));
      if (imageFile) fd.append('image', imageFile);

      if (editing) {
        await api.put(`/categories/${editing._id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Category updated');
      } else {
        await api.post('/categories', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Category created');
      }
      reset();
      refreshStore();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    }
  };

  const handleDelete = async (cat) => {
    try {
      await api.delete(`/categories/${cat._id}`);
      toast.success('Category deleted');
      refreshStore();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete category');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Category Management</h1>
        <p className="text-sm text-slate-500">Organize medicines into pharmacy departments and upload category artwork</p>
      </div>

      <form onSubmit={handleSubmit} className="card-surface p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Category Name *</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ayurvedic Care" className="input-field" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
          <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short summary" className="input-field" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Category Image</label>
          <input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files?.[0] || null)} className="input-field py-1.5 text-xs" />
        </div>
        <div className="flex gap-2">
          <button type="submit" className="btn-primary flex-1">
            <FiPlus className="w-4 h-4" /> {editing ? 'Update' : 'Add Category'}
          </button>
          {editing && (
            <button type="button" onClick={reset} className="btn-secondary">Cancel</button>
          )}
        </div>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => (
          <div key={cat._id} className="card-surface p-4 flex items-center gap-4">
            <img
              src={resolveAssetUrl(cat.image)}
              alt={cat.name}
              className="w-16 h-16 rounded-xl object-cover bg-[#F5F8FC] shrink-0"
            />
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-slate-900 truncate">{cat.name}</h3>
              <p className="text-xs text-slate-500 line-clamp-1">{cat.description}</p>
              <span className="text-xs font-semibold text-[#0877C9]">{cat.medicineCount || 0} medicines</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setEditing(cat);
                  setName(cat.name);
                  setDescription(cat.description || '');
                  setDisplayOrder(cat.displayOrder || 0);
                }}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-[#0877C9]"
              >
                <FiEdit2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(cat)}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-rose-600"
              >
                <FiTrash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
