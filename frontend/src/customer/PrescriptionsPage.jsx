import React, { useCallback, useEffect, useState } from 'react';
import { FiFileText, FiShield, FiUpload } from 'react-icons/fi';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { formatDateTime, resolveAssetUrl } from '../utils/formatters';

export default function PrescriptionsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [patientName, setPatientName] = useState(user?.name || '');
  const [doctorName, setDoctorName] = useState('');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState(null);

  const loadPrescriptions = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/prescriptions');
      setPrescriptions(data.prescriptions || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPrescriptions();
  }, [loadPrescriptions]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return toast.error('Please select a prescription image or PDF');
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('patientName', patientName);
      fd.append('doctorName', doctorName);
      fd.append('notes', notes);
      const { data } = await api.post('/prescriptions', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(data.message);
      setDoctorName('');
      setNotes('');
      setFile(null);
      loadPrescriptions();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-5">
        <div className="card-surface p-6 space-y-4 sticky top-24">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#E8F4FD] text-[#0877C9] flex items-center justify-center">
              <FiUpload className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Upload Prescription</h1>
              <p className="text-xs text-slate-500">JPG, PNG, WEBP, or PDF up to 10MB</p>
            </div>
          </div>

          <div className="rounded-xl bg-sky-50 border border-sky-200 p-3 text-xs text-slate-700 flex items-start gap-2">
            <FiShield className="w-4 h-4 text-[#0877C9] shrink-0 mt-0.5" />
            <span>
              Every prescription is reviewed manually by a licensed MedCare pharmacist. Rx medicines
              are never dispatched without pharmacist approval.
            </span>
          </div>

          <form onSubmit={handleUpload} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Patient Name</label>
              <input
                type="text"
                required
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Prescribing Doctor</label>
              <input
                type="text"
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
                placeholder="Dr. Meera Iyer"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Prescription File</label>
              <input
                type="file"
                required
                accept="image/*,.pdf"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="input-field py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Notes for Pharmacist</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional dosage or substitution notes"
                className="input-field"
              />
            </div>
            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? 'Uploading...' : 'Submit for Pharmacist Verification'}
            </button>
          </form>
        </div>
      </div>

      <div className="lg:col-span-7 space-y-4">
        <h2 className="text-xl font-bold text-slate-900">My Uploaded Prescriptions</h2>
        {loading ? (
          <LoadingSpinner label="Loading prescriptions..." />
        ) : prescriptions.length === 0 ? (
          <div className="card-surface p-8 text-center text-sm text-slate-500">
            You haven&apos;t uploaded any prescriptions yet.
          </div>
        ) : (
          prescriptions.map((rx) => (
            <div key={rx._id} className="card-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <FiFileText className="w-4 h-4 text-[#0877C9]" />
                  <span className="font-bold text-slate-900">{rx.patientName}</span>
                  <StatusBadge status={rx.status} />
                </div>
                <p className="text-xs text-slate-500">
                  File: {rx.fileName} &bull; Uploaded {formatDateTime(rx.createdAt)}
                </p>
                {rx.doctorName && <p className="text-xs text-slate-600">Doctor: {rx.doctorName}</p>}
                {rx.rejectionReason && (
                  <p className="text-xs text-rose-600 font-medium">Rejection Note: {rx.rejectionReason}</p>
                )}
              </div>
              <a
                href={resolveAssetUrl(rx.fileUrl)}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary py-2 px-3.5 text-xs shrink-0"
              >
                View Document
              </a>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
