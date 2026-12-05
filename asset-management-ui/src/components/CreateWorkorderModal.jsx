import { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';

export default function CreateWorkOrderModal({ isOpen, onClose, onSuccess, isEmployee = false, myAssignments = [] }) {
  const [assets, setAssets] = useState([]);
  const [assetId, setAssetId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if(isEmployee){
        const assignedAssets = myAssignments.map((item) => ({
            id: item.assetId,
            name: item.assetName,
            serialNumber: item.serialNumber,
            status: 'ASSIGNED',
        }));
        setAssets(assignedAssets);
        if(assignedAssets.length>0){
            setAssetId(String(assignedAssets[0].id));
        }
        return;
    }

    axiosClient
      .get('/assets', { params: { page: 0, size: 100 } })
      .then((res) => {
        const activeAssets = res.data.content.filter(
          (a) => a.status !== 'DECOMMISSIONED'
        );
        setAssets(activeAssets);
        if (activeAssets.length > 0) {
          setAssetId(String(activeAssets[0].id));
        }
      })
      .catch(() => setError('Unable to load assets list.'));
  }, [isOpen, isEmployee, myAssignments]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await axiosClient.post('/work-orders', {
        assetId: Number(assetId),
        title: title.trim(),
        description: description.trim(),
        priority,
      });

      setTitle('');
      setDescription('');
      setPriority('MEDIUM');
      onSuccess();
      onClose();
    } catch (err) {
      // Displays backend RFC 7807 ProblemDetail message (e.g., if an employee tries to log a ticket for someone else's asset)
      setError(
        err.response?.data?.detail ||
          'Failed to submit work order. Check your permissions and inputs.'
      );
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
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-lg w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-900">Report Maintenance Issue</h3>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="text-slate-400 hover:text-slate-600 text-xl leading-none cursor-pointer"
          >
            &times;
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Target Equipment
            </label>
            <select
              required
              value={assetId}
              onChange={(e) => setAssetId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
            >
              {assets.map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {asset.name} ({asset.serialNumber}) — {asset.status}
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-500 mt-1">
              Standard employees can only submit tickets for assets currently assigned to them.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Issue Title
              </label>
              <input
                type="text"
                required
                minLength={5}
                maxLength={150}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Display flickering on wake"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Detailed Description
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe symptoms, error messages, or steps to reproduce..."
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
              disabled={loading || !assetId}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 rounded-lg cursor-pointer"
            >
              {loading ? 'Submitting...' : 'Create Work Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}