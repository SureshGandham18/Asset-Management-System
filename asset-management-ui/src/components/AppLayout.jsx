import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { NotificationBell } from "./NotificationBell";

const AppLayout = ({ children }) => {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navLinkClass = (path) =>
    `px-3 py-2 rounded-md text-sm font-medium transition-colors ${
      location.pathname === path
        ? "bg-blue-600 text-white"
        : "text-slate-600 hover:bg-slate-200"
    }`;
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-6">
          <span className="text-lg font-bold text-slate-900">AssetManager</span>
          <nav className="flex space-x-2">
            <Link to="/my-assets" className={navLinkClass("/my-assets")}>
              My Assets
            </Link>
            <Link to="/assets" className={navLinkClass("/assets")}>
              All Inventory
            </Link>
            <Link to="/work-orders" className={navLinkClass("/work-orders")}>
              Work Orders
            </Link>
            {isAdmin && (
              <Link to="/directory" className={navLinkClass("/directory")}>
                Admin Directory
              </Link>
            )}
          </nav>
        </div>
        <div className="flex items-center space-x-4">
          <NotificationBell/>
          <div className="text-right">
            <p className="text-sm font-medium text-slate-800">
              {user?.username}
            </p>
            <span className="inline-block text-xs px-2 pu-0.5 rounded bg-slate-100 text-slate-600 font-mono">
              {user?.role}
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg border border-red-200 transition-clors cursor-pointer"
          >
            Logout
          </button>
        </div>
      </header>
      <main className="flex-1 max-w-7xl w-full mx-auto p-6">{children}</main>
    </div>
  );
};

export default AppLayout;
