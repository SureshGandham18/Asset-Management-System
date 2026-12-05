import { useCallback, useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';
import CreateWorkOrderModal from '../components/CreateWorkorderModal';

export default function MyAssetsPage() {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedAssetForTicket, setSelectedAssetForTicket] = useState(null);

  const fetchMyAssets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axiosClient.get('/assignments/my-assets');
      setAssignments(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load your assigned assets.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMyAssets();
  }, [fetchMyAssets]);

  const formatDate = (isoString) => {
    if (!isoString) return '—';
    return new Date(isoString).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Assigned Equipment</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Hardware currently in your custody ({assignments.length}{' '}
          {assignments.length === 1 ? 'item' : 'items'})
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-sm text-slate-500">
          Loading your equipment...
        </div>
      ) : assignments.length === 0 ? (
        <div className="bg-white p-10 rounded-xl border border-slate-200 text-center">
          <h3 className="text-base font-semibold text-slate-800">No Equipment Assigned</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            You do not have any active company assets checked out to your profile. Contact an Asset
            Manager if you need hardware provisioned.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {assignments.map((item) => (
            <div
              key={item.assignmentId}
              className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900">{item.assetName}</h3>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
                    {item.status}
                  </span>
                </div>

                <p className="text-xs font-mono text-slate-500 mt-1">
                  Serial: {item.serialNumber}
                </p>

                <dl className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Assigned Date</dt>
                    <dd className="font-medium text-slate-800">{formatDate(item.assignedAt)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Assignment ID</dt>
                    <dd className="font-mono text-slate-700">#{item.assignmentId}</dd>
                  </div>
                  {item.notes && (
                    <div className="pt-1">
                      <dt className="text-slate-500 mb-0.5">Handover Notes</dt>
                      <dd className="text-slate-700 bg-slate-50 p-2 rounded border border-slate-100">
                        {item.notes}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100">
                <button
                  onClick={() => setSelectedAssetForTicket(item)}
                  className="w-full py-2 px-3 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors cursor-pointer"
                >
                  Report Issue on This Asset
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pre-scoped Work Order Modal for the clicked asset */}
      <CreateWorkOrderModal
        isOpen={Boolean(selectedAssetForTicket)}
        onClose={() => setSelectedAssetForTicket(null)}
        onSuccess={fetchMyAssets}
        isEmployee={true}
        myAssignments={selectedAssetForTicket ? [selectedAssetForTicket] : []}
      />
    </div>
  );
}