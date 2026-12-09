import { useCallback, useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import CreateWorkOrderModal from '../components/CreateWorkorderModal';
import AssignTechnicianModal from '../components/AssignTechnicianModal';
import ResolveWorkOrderModal from '../components/ResolveWorkorderModal';

const PRIORITY_STYLES = {
  LOW: 'bg-slate-100 text-slate-700',
  MEDIUM: 'bg-blue-50 text-blue-700',
  HIGH: 'bg-orange-50 text-orange-700',
  CRITICAL: 'bg-red-100 text-red-800 font-semibold',
};

const STATUS_STYLES = {
  OPEN: 'bg-amber-50 text-amber-700 border-amber-200',
  IN_PROGRESS: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  RESOLVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CANCELLED: 'bg-slate-100 text-slate-600 border-slate-300',
};

const STATUS_TABS = ['', 'OPEN', 'IN_PROGRESS', 'RESOLVED', 'CANCELLED'];

export default function WorkOrdersPage() {
  const { isManager, isTechnician, isEmployee } = useAuth();
  const canUpdateStatus = isManager || isTechnician;

  const [myAssignments, setMyAssignments] = useState([]);
  const [checkingAssignments, setCheckingAssignments] = useState(false);
  const [workOrders, setWorkOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Active modals
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [assignTarget, setAssignTarget] = useState(null);
  const [resolveTarget, setResolveTarget] = useState(null);

  const fetchWorkOrders = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const params = {
        page,
        size: 8,
        sort: 'createdAt,desc',
      };
      if (statusFilter) params.status = statusFilter;

      const res = await axiosClient.get('/work-orders', { params });
      setWorkOrders(res.data.content);
      setTotalPages(res.data.totalPages);
      setTotalElements(res.data.totalElements);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load work orders.');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    fetchWorkOrders();
  }, [fetchWorkOrders]);

  useEffect(() =>{
    if(!isEmployee) return;

    setCheckingAssignments(true);
    axiosClient.get('/assignments/my-assets')
      .then((res)=> setMyAssignments(res.data))
      .catch(() => setMyAssignments([]))
      .finally(() => setCheckingAssignments(false));
  }, [isEmployee]);

  const canCreateWorkOrder = !isEmployee || myAssignments.length > 0;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Maintenance & Work Orders</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Showing {workOrders.length} of {totalElements} maintenance tickets
          </p>
        </div>

        <button
          onClick={() => setIsCreateOpen(true)}
          disabled={!canCreateWorkOrder || checkingAssignments}
          title={
            !canCreateWorkOrder
              ? 'You must have an asset assigned to you before reporting an issue': ''
          }
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg shadow-xs transition-colors cursor-pointer"
        >
          + Report Issue
        </button>

        {isEmployee && !checkingAssignments && myAssignments.length === 0 &&(
          <span className='text-xs text-amber-700 mt-1'>No assets assigned to you. Ticket creation is disabled</span>
        )}
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {STATUS_TABS.map((tab) => {
          const isActive = statusFilter === tab;
          return (
            <button
              key={tab || 'ALL'}
              onClick={() => {
                setStatusFilter(tab);
                setPage(0);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                isActive
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {tab || 'ALL TICKETS'}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Work Orders Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-4">Ticket</th>
                <th className="py-3.5 px-4">Asset</th>
                <th className="py-3.5 px-4">Priority</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Reported By</th>
                <th className="py-3.5 px-4">Assigned Tech</th>
                {(isManager || canUpdateStatus) && (
                  <th className="py-3.5 px-4 text-right">Actions</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    Loading work orders...
                  </td>
                </tr>
              ) : workOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No work orders found for this filter.
                  </td>
                </tr>
              ) : (
                workOrders.map((wo) => {
                  const isClosed = wo.status === 'RESOLVED' || wo.status === 'CANCELLED';
                  return (
                    <tr key={wo.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="font-medium text-slate-900">
                          <span className="text-slate-400 font-mono mr-1.5">#{wo.id}</span>
                          {wo.title}
                        </p>
                        <p className="text-xs text-slate-500 truncate mt-0.5">{wo.description}</p>
                        {wo.resolutionNotes && (
                          <p className="text-xs text-emerald-700 mt-1">
                            Resolution: {wo.resolutionNotes}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <p className="text-slate-800 font-medium">{wo.assetName}</p>
                        <p className="text-xs font-mono text-slate-500">{wo.serialNumber}</p>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-xs ${
                            PRIORITY_STYLES[wo.priority] || 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {wo.priority}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                            STATUS_STYLES[wo.status] || 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {wo.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-slate-600">{wo.reportedByName}</td>

                      <td className="py-3.5 px-4 text-slate-600">
                        {wo.assignedTechnicianName || (
                          <span className="text-slate-400 italic">Unassigned</span>
                        )}
                      </td>

                      {(isManager || canUpdateStatus) && (
                        <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                          {isManager && !isClosed && (
                            <button
                              onClick={() => setAssignTarget(wo)}
                              className="px-2.5 py-1 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-md cursor-pointer"
                            >
                              {wo.assignedTechnicianName ? 'Reassign' : 'Assign Tech'}
                            </button>
                          )}

                          {canUpdateStatus && !isClosed && (
                            <button
                              onClick={() => setResolveTarget(wo)}
                              className="px-2.5 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md cursor-pointer"
                            >
                              Update Status
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="bg-slate-50 px-4 py-3 border-t border-slate-200 flex items-center justify-between text-sm">
          <span className="text-slate-600">
            Page <span className="font-medium">{totalPages === 0 ? 0 : page + 1}</span> of{' '}
            <span className="font-medium">{totalPages}</span>
          </span>

          <div className="flex space-x-2">
            <button
              disabled={page === 0}
              onClick={() => setPage((prev) => Math.max(0, prev - 1))}
              className="px-3 py-1.5 border border-slate-300 rounded-md bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              Previous
            </button>
            <button
              disabled={page + 1 >= totalPages}
              onClick={() => setPage((prev) => prev + 1)}
              className="px-3 py-1.5 border border-slate-300 rounded-md bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      <CreateWorkOrderModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={fetchWorkOrders}
        isEmployee = {isEmployee}
        myAssignments = {myAssignments}
      />

      <AssignTechnicianModal
        workOrder={assignTarget}
        onClose={() => setAssignTarget(null)}
        onSuccess={fetchWorkOrders}
      />

      <ResolveWorkOrderModal
        workOrder={resolveTarget}
        onClose={() => setResolveTarget(null)}
        onSuccess={fetchWorkOrders}
      />

    </div>
  );
}