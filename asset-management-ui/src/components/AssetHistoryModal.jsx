import { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';

const PRIORITY_BADGES = {
  LOW: 'bg-slate-100 text-slate-700',
  MEDIUM: 'bg-blue-50 text-blue-700',
  HIGH: 'bg-orange-50 text-orange-700',
  CRITICAL: 'bg-red-100 text-red-800 font-semibold',
};

const TICKET_STATUS_BADGES = {
  OPEN: 'bg-amber-50 text-amber-700 border-amber-200',
  IN_PROGRESS: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  RESOLVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CANCELLED: 'bg-slate-100 text-slate-600 border-slate-300',
};

export default function AssetHistoryModal({ asset, onClose }) {
  const [activeTab, setActiveTab] = useState('CUSTODY');
  const [assignments, setAssignments] = useState([]);
  const [workOrders, setWorkOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!asset) return;

    setLoading(true);
    setError('');
    setActiveTab('CUSTODY');

    Promise.all([
      axiosClient.get(`/assignments/history/asset/${asset.id}`),
      axiosClient.get(`/work-orders/asset/${asset.id}`),
    ])
      .then(([assignRes, woRes]) => {
        setAssignments(assignRes.data);
        setWorkOrders(woRes.data);
      })
      .catch((err) => {
        setError(err.response?.data?.detail || 'Failed to load asset audit history.');
      })
      .finally(() => setLoading(false));
  }, [asset]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && asset) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [asset, onClose]);

  if (!asset) return null;

  const formatDateTime = (isoString) => {
    if (!isoString) return '—';
    return new Date(isoString).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4"
    >
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-2xl w-full max-h-[85vh] flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Asset Audit Trail</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {asset.name} &bull;{' '}
              <span className="font-mono text-slate-700">{asset.serialNumber}</span> &bull; Status:{' '}
              <span className="font-semibold text-slate-700">{asset.status}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="text-slate-400 hover:text-slate-600 text-xl leading-none cursor-pointer"
          >
            &times;
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 pt-3 border-b border-slate-200 flex space-x-4 bg-slate-50/60">
          <button
            onClick={() => setActiveTab('CUSTODY')}
            className={`pb-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
              activeTab === 'CUSTODY'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Custody Timeline ({assignments.length})
          </button>

          <button
            onClick={() => setActiveTab('MAINTENANCE')}
            className={`pb-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
              activeTab === 'MAINTENANCE'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Maintenance Logs ({workOrders.length})
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Loading audit records...
            </div>
          ) : activeTab === 'CUSTODY' ? (
            assignments.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No checkout or assignment records exist for this asset yet.
              </p>
            ) : (
              <div className="space-y-3">
                {assignments.map((record) => (
                  <div
                    key={record.assignmentId}
                    className="p-4 rounded-lg border border-slate-200 bg-slate-50/50 text-sm"
                  >
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-slate-900">{record.employeeName}</p>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                          record.status === 'ACTIVE'
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : 'bg-slate-100 text-slate-600 border-slate-300'
                        }`}
                      >
                        {record.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2 text-xs text-slate-600">
                      <div>
                        <span className="text-slate-400">Checked Out: </span>
                        {formatDateTime(record.assignedAt)}
                      </div>
                      <div>
                        <span className="text-slate-400">Returned: </span>
                        {record.returnedAt ? formatDateTime(record.returnedAt) : 'Currently Held'}
                      </div>
                    </div>

                    {record.notes && (
                      <p className="mt-2 text-xs text-slate-600 bg-white p-2 rounded border border-slate-200">
                        <span className="font-medium text-slate-700">Notes:</span> {record.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )
          ) : workOrders.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No maintenance work orders have been logged for this asset.
            </p>
          ) : (
            <div className="space-y-3">
              {workOrders.map((wo) => (
                <div
                  key={wo.id}
                  className="p-4 rounded-lg border border-slate-200 bg-slate-50/50 text-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-900">
                        <span className="font-mono text-slate-400 mr-1.5">#{wo.id}</span>
                        {wo.title}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">{wo.description}</p>
                    </div>

                    <div className="flex items-center space-x-1.5">
                      <span
                        className={`px-2 py-0.5 rounded text-xs ${
                          PRIORITY_BADGES[wo.priority] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {wo.priority}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                          TICKET_STATUS_BADGES[wo.status] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {wo.status}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3 pt-2 border-t border-slate-200/70 text-xs text-slate-600">
                    <div>
                      <span className="text-slate-400">Reported By: </span>
                      {wo.reportedByName}
                    </div>
                    <div>
                      <span className="text-slate-400">Technician: </span>
                      {wo.assignedTechnicianName || 'Unassigned'}
                    </div>
                    <div>
                      <span className="text-slate-400">Opened: </span>
                      {formatDateTime(wo.createdAt)}
                    </div>
                    <div>
                      <span className="text-slate-400">Completed: </span>
                      {formatDateTime(wo.completedAt)}
                    </div>
                  </div>

                  {wo.resolutionNotes && (
                    <p className="mt-2 text-xs text-emerald-800 bg-emerald-50/70 p-2 rounded border border-emerald-200">
                      <span className="font-semibold">Resolution:</span> {wo.resolutionNotes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex justify-end rounded-b-xl">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-sm font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}