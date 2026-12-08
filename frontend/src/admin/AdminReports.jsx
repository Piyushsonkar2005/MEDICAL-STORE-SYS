import React, { useEffect, useState } from 'react';
import { FiDownload, FiFileText } from 'react-icons/fi';
import api, { downloadProtectedFile } from '../services/api';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner } from '../components/LoadingSpinner';

const REPORT_TYPES = [
  { id: 'daily-sales', label: 'Daily Sales Report' },
  { id: 'weekly-sales', label: 'Weekly Sales Report' },
  { id: 'monthly-sales', label: 'Monthly Sales Report' },
  { id: 'yearly-sales', label: 'Yearly Sales Report' },
  { id: 'inventory', label: 'Inventory Report' },
  { id: 'expiry', label: 'Expiry Report' },
  { id: 'purchase', label: 'Purchase Report' },
  { id: 'customer', label: 'Customer Report' },
  { id: 'profit-revenue', label: 'Profit & Revenue Report' },
];

export default function AdminReports() {
  const toast = useToast();
  const [selectedType, setSelectedType] = useState('monthly-sales');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/reports/${selectedType}`)
      .then(({ data }) => setReport(data.report))
      .catch(() => toast.error('Failed to load report'))
      .finally(() => setLoading(false));
  }, [selectedType, toast]);

  const downloadFormat = async (format) => {
    const ext = format === 'pdf' ? 'pdf' : 'xlsx';
    try {
      await downloadProtectedFile(
        `/reports/${selectedType}?format=${format}`,
        `MedCare-${selectedType}-report.${ext}`
      );
      toast.success(`Downloaded ${ext.toUpperCase()} report`);
    } catch {
      toast.error('Export failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reports &amp; Analytics</h1>
          <p className="text-sm text-slate-500">Generate sales, inventory, expiry, customer, and profit reports in PDF or Excel</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => downloadFormat('pdf')} className="btn-primary text-xs">
            <FiFileText className="w-4 h-4" /> Download PDF
          </button>
          <button type="button" onClick={() => downloadFormat('excel')} className="btn-accent text-xs">
            <FiDownload className="w-4 h-4" /> Download Excel (.xlsx)
          </button>
        </div>
      </div>

      {/* Report Tabs */}
      <div className="flex flex-wrap gap-2">
        {REPORT_TYPES.map((rt) => (
          <button
            key={rt.id}
            type="button"
            onClick={() => setSelectedType(rt.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
              selectedType === rt.id
                ? 'bg-[#0877C9] text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {rt.label}
          </button>
        ))}
      </div>

      {loading || !report ? (
        <LoadingSpinner label="Generating report preview..." />
      ) : (
        <div className="card-surface p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-slate-900">{report.title}</h2>
            <div className="flex flex-wrap gap-3">
              {Object.entries(report.summary || {}).map(([k, v]) => (
                <div key={k} className="rounded-xl bg-[#F5F8FC] border border-slate-200 px-3 py-1.5 text-xs">
                  <span className="text-slate-500">{k}: </span>
                  <span className="font-bold text-slate-900">{String(v)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F5F8FC] text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  {report.columns.map((col) => (
                    <th key={col} className="p-3">{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.rows.length === 0 ? (
                  <tr>
                    <td colSpan={report.columns.length} className="p-6 text-center text-slate-500">
                      No records found for this report period.
                    </td>
                  </tr>
                ) : (
                  report.rows.map((row, idx) => (
                    <tr key={idx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="p-3 text-slate-700">{String(cell ?? '')}</td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
