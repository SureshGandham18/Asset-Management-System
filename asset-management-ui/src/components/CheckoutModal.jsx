import { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';

export default function CheckoutModal({ asset, onClose, onSuccess }) {
  const [employees, setEmployees] = useState([]);
  const [employeeId, setEmployeeId] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!asset) return;

    axiosClient
      .get('/employees')
      .then((res) => {
        setEmployees(res.data);
        if (res.data.length > 0) {
          setEmployeeId(String(res.data[0].id));
        }
      })
      .catch(() => setError('Unable to load employees list.'));
  }, [asset]);

  if (!asset) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await axiosClient.post('/assignments/checkout', {
        assetId: asset.id,
        employeeId: Number(employeeId),
        notes: notes.trim() || null,
      });

      setNotes('');
      onSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.detail || 'Checkout failed. Asset may no longer be available.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-900">Assign Asset</h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-xl leading-none cursor-pointer"
          >
            &times;
          </button>
        </div>

        <div className="mb-4 p-3 rounded-lg bg-slate-50 border border-slate-200 text-sm">
          <p className="font-semibold text-slate-800">{asset.name}</p>
          <p className="text-slate-500 font-mono text-xs mt-0.5">Serial: {asset.serialNumber}</p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Assign To Employee</label>
            <select
              required
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
            >
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.firstName} {emp.lastName} ({emp.departmentName})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Handover Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Issued with charger and sleeve"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
            />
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
              disabled={loading || !employeeId}
              className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 rounded-lg cursor-pointer"
            >
              {loading ? 'Assigning...' : 'Confirm Checkout'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}