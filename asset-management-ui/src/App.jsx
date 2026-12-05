import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import AppLayout from "./components/AppLayout";
import LoginPage from "./pages/LoginPage";
import AssetsPage from "./pages/AssetsPage";
import WorkOrdersPage from "./pages/WorkordersPage";
import AdminDirectoryPage from "./pages/AdminDirectoryPage";
import MyAssetsPage from "./pages/MyAssetsPage";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/assets"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <AssetsPage />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/work-orders"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <WorkOrdersPage />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/directory"
            element={
              <ProtectedRoute requireAdmin>
                <AppLayout>
                  <AdminDirectoryPage />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-assets"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <MyAssetsPage />
                </AppLayout>
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/assets" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
