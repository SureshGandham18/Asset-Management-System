import { useCallback, useEffect, useState } from "react";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";
import CreateAssetModal from "../components/CreateAssetModal";
import CheckoutModal from "../components/CheckoutModal";
import AssetHistoryModal from "../components/AssetHistoryModal";

const STATUS_BADGES = {
  AVAILABLE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  ASSIGNED: "bg-blue-50 text-blue-700 border-blue-200",
  UNDER_MAINTENANCE: "bg-amber-50 text-amber-700 border-amber-200",
  DECOMMISSIONED: "bg-slate-100 text-slate-600 border-slate-300",
};

export default function AssetsPage() {
  const { isManager, isAdmin } = useAuth();

  // Table & Pagination state
  const [assets, setAssets] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState("");
  const [historyAsset, setHistoryAsset] = useState(null);

  // Filter state
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  // Modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [checkoutAsset, setCheckoutAsset] = useState(null);

  const fetchAssets = useCallback(async () => {
    setLoading(true);
    setActionError("");

    try {
      const params = {
        page,
        size: 8,
        sort: "createdAt,desc",
      };

      if (appliedSearch) params.name = appliedSearch;
      if (statusFilter) params.status = statusFilter;
      if (typeFilter) params.assetType = typeFilter;

      const res = await axiosClient.get("/assets", { params });
      setAssets(res.data.content);
      setTotalPages(res.data.totalPages);
      setTotalElements(res.data.totalElements);
    } catch (err) {
      setActionError(err.response?.data?.detail || "Failed to load assets.");
    } finally {
      setLoading(false);
    }
  }, [page, appliedSearch, statusFilter, typeFilter]);

  useEffect(() => {
    fetchAssets();
  }, [fetchAssets]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(0);
    setAppliedSearch(searchInput.trim());
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setAppliedSearch("");
    setStatusFilter("");
    setTypeFilter("");
    setPage(0);
  };

  const handleCheckin = async (assetId) => {
    if (!window.confirm("Check this asset back into available inventory?"))
      return;
    setActionError("");

    try {
      await axiosClient.post(`/assignments/checkin/${assetId}`, {
        notes: "Returned via Web Portal",
      });
      fetchAssets();
    } catch (err) {
      setActionError(err.response?.data?.detail || "Failed to check in asset.");
    }
  };

  const handleDecommission = async (assetId) => {
    if (
      !window.confirm(
        "Decommission this asset permanently? This cannot be undone.",
      )
    )
      return;
    setActionError("");

    try {
      await axiosClient.patch(`/assets/${assetId}/decommission`);
      fetchAssets();
    } catch (err) {
      setActionError(
        err.response?.data?.detail || "Failed to decommission asset.",
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Asset Inventory</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Showing {assets.length} of {totalElements} total hardware assets
          </p>
        </div>

        {isManager && (
          <button
            onClick={() => setIsCreateOpen(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg shadow-xs transition-colors cursor-pointer"
          >
            + Register Asset
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <form
          onSubmit={handleSearchSubmit}
          className="grid grid-cols-1 md:grid-cols-4 gap-3"
        >
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by asset name..."
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
          />

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(0);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="AVAILABLE">AVAILABLE</option>
            <option value="ASSIGNED">ASSIGNED</option>
            <option value="UNDER_MAINTENANCE">UNDER_MAINTENANCE</option>
            <option value="DECOMMISSIONED">DECOMMISSIONED</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(0);
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
          >
            <option value="">All Types</option>
            <option value="LAPTOP">LAPTOP</option>
            <option value="SERVER">SERVER</option>
            <option value="MONITOR">MONITOR</option>
            <option value="NETWORK">NETWORK</option>
            <option value="MOBILE">MOBILE</option>
          </select>

          <div className="flex space-x-2">
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              Search
            </button>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 border border-slate-300 rounded-lg cursor-pointer"
            >
              Reset
            </button>
          </div>
        </form>
      </div>

      {/* Error Banner */}
      {actionError && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {actionError}
        </div>
      )}

      {/* Data Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-4">Asset</th>
                <th className="py-3.5 px-4">Serial Number</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Warranty Expiry</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Loading assets...
                  </td>
                </tr>
              ) : assets.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No assets match your filter criteria.
                  </td>
                </tr>
              ) : (
                assets.map((asset) => (
                  <tr
                    key={asset.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-medium text-slate-900">
                      {asset.name}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                      {asset.serialNumber}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {asset.assetType}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                          STATUS_BADGES[asset.status] ||
                          "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {asset.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {asset.warrantyExpiryDate || (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>

                    {isManager && (
                      <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          onClick={() => setHistoryAsset(asset)}
                          className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md cursor-pointer"
                        >
                          History
                        </button>

                        {isManager && asset.status === "AVAILABLE" && (
                          <button
                            onClick={() => setCheckoutAsset(asset)}
                            className="px-2.5 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md cursor-pointer"
                          >
                            Checkout
                          </button>
                        )}

                        {isManager && asset.status === "ASSIGNED" && (
                          <button
                            onClick={() => handleCheckin(asset.id)}
                            className="px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer"
                          >
                            Check In
                          </button>
                        )}

                        {isAdmin &&
                          asset.status !== "DECOMMISSIONED" &&
                          asset.status !== "ASSIGNED" && (
                            <button
                              onClick={() => handleDecommission(asset.id)}
                              className="px-2.5 py-1 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md cursor-pointer"
                            >
                              Decommission
                            </button>
                          )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="bg-slate-50 px-4 py-3 border-t border-slate-200 flex items-center justify-between text-sm">
          <span className="text-slate-600">
            Page{" "}
            <span className="font-medium">
              {totalPages === 0 ? 0 : page + 1}
            </span>{" "}
            of <span className="font-medium">{totalPages}</span>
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
      <CreateAssetModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={fetchAssets}
      />

      <CheckoutModal
        asset={checkoutAsset}
        onClose={() => setCheckoutAsset(null)}
        onSuccess={fetchAssets}
      />

      <AssetHistoryModal
        asset={historyAsset}
        onClose={() => setHistoryAsset(null)}
      />
    </div>
  );
}
