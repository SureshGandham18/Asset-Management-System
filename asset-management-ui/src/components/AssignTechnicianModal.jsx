import { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';

export default function AssignTechnicianModal({ workOrder, onClose, onSuccess }) {
  const [technicians, setTechnicians] = useState([]);
  const [technicianId, setTechnicianId] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!workOrder) return;

    axiosClient
      .get('/employees/technicians')
      .then((res) => {
        setTechnicians(res.data);
        if (res.data.length > 0) {
          setTechnicianId(String(res.data[0].id));
        } else {
          setTechnicianId('');
        }
      })
      .catch(() => setError('Unable to load technicians directory.'));
  }, [workOrder]);

  if (!workOrder) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await axiosClient.patch(`/work-orders/${workOrder.id}/assign/${technicianId}`);
      onSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to assign technician.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4"
    >
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-900">Dispatch Technician</h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-xl leading-none cursor-pointer"
          >
            &times;
          </button>
        </div>

        <div className="mb-4 p-3 rounded-lg bg-slate-50 border border-slate-200 text-sm">
          <p className="font-semibold text-slate-800">
            #{workOrder.id}: {workOrder.title}
          </p>
          <p className="text-slate-500 text-xs mt-0.5">
            Asset: {workOrder.assetName} ({workOrder.serialNumber})
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Select Technician
            </label>

            {technicians.length === 0 ? (
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
                No users with <span className="font-mono font-semibold">ROLE_TECHNICIAN</span> are
                available. Provision a technician account in Admin Directory first.
              </div>
            ) : (
              <select
                required
                value={technicianId}
                onChange={(e) => setTechnicianId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
              >
                {technicians.map((tech) => (
                  <option key={tech.id} value={tech.id}>
                    {tech.firstName} {tech.lastName} — {tech.email}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !technicianId}
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 disabled:cursor-not-allowed rounded-lg cursor-pointer"
            >
              {loading ? 'Dispatching...' : 'Assign & Start'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}