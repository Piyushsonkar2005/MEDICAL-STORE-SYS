import React, { useCallback, useEffect, useState } from 'react';
import { FiCheck, FiExternalLink, FiFileText, FiX } from 'react-icons/fi';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner } from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import { formatDateTime, resolveAssetUrl } from '../utils/formatters';

export default function AdminPrescriptions() {
  const toast = useToast();
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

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

  const handleApprove = async (id) => {
    try {
      const { data } = await api.put(`/prescriptions/${id}/status`, { status: 'APPROVED' });
      toast.success(data.message);
      loadPrescriptions();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Approval failed');
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    try {
      const { data } = await api.put(`/prescriptions/${rejectTarget._id}/status`, {
        status: 'REJECTED',
        rejectionReason: rejectReason,
      });
      toast.success(data.message);
      setRejectTarget(null);
      setRejectReason('');
      loadPrescriptions();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Rejection failed');
    }
  };

  if (loading) return <LoadingSpinner label="Loading prescriptions queue..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Pharmacist Prescription Verification</h1>
        <p className="text-sm text-slate-500">
          Manually review uploaded doctor prescriptions. Prescription orders remain locked from dispatch until approved.
        </p>
      </div>

      {prescriptions.length === 0 ? (
        <div className="card-surface p-10 text-center text-sm text-slate-500">
          No prescriptions uploaded yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {prescriptions.map((rx) => (
            <div key={rx._id} className="card-surface p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <FiFileText className="text-[#0877C9]" />
                    <span className="font-bold text-slate-900">{rx.patientName}</span>
                    <StatusBadge status={rx.status} />
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Customer: {rx.user?.name} ({rx.user?.phone}) &bull; {formatDateTime(rx.createdAt)}
                  </p>
                  {rx.doctorName && <p className="text-xs text-slate-600">Doctor: {rx.doctorName}</p>}
                  {rx.notes && <p className="text-xs text-slate-600">Notes: {rx.notes}</p>}
                </div>
                <a
                  href={resolveAssetUrl(rx.fileUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary py-1.5 px-3 text-xs shrink-0"
                >
                  Inspect <FiExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {rx.rejectionReason && (
                <p className="text-xs text-rose-600 bg-rose-50 p-2 rounded-lg">
                  Rejection Reason: {rx.rejectionReason}
                </p>
              )}

              {rx.status === 'PENDING' && (
                <div className="flex gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => handleApprove(rx._id)}
                    className="btn-accent flex-1 py-2 text-xs"
                  >
                    <FiCheck className="w-4 h-4" /> Approve Prescription
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRejectTarget(rx);
                      setRejectReason('');
                    }}
                    className="btn-secondary flex-1 py-2 text-xs text-rose-600 border-rose-200 hover:bg-rose-50"
                  >
                    <FiX className="w-4 h-4" /> Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleReject} className="card-surface w-full max-w-md p-6 space-y-4">
            <h2 className="font-bold text-slate-900">Reject Prescription for {rejectTarget.patientName}</h2>
            <textarea
              required
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Explain why (e.g. blurry scan, expired Rx date, missing doctor signature)"
              className="input-field"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRejectTarget(null)} className="btn-secondary">Cancel</button>
              <button type="submit" className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white">
                Confirm Reject
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
