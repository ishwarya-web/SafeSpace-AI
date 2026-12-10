import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import { AuthProvider, useAuth } from "./context/AuthContext";
import AnalyzerPage from "./pages/AnalyzerPage";
import AuthPage from "./pages/AuthPage";
import CreatorShieldPage from "./pages/CreatorShieldPage";
import DashboardPage from "./pages/DashboardPage";
import HistoryPage from "./pages/HistoryPage";
import HomePage from "./pages/HomePage";

function ProtectedRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/auth" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-[#06080B] bg-tactical-grid text-zinc-100 relative overflow-x-hidden">
          <div className="pointer-events-none fixed -top-40 -left-40 w-[520px] h-[520px] rounded-full bg-emerald-500/10 blur-[130px]" />
          <div className="pointer-events-none fixed top-1/3 -right-40 w-[460px] h-[460px] rounded-full bg-teal-400/8 blur-[140px]" />

          <div className="relative z-10">
            <Navbar />
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/analyzer" element={<AnalyzerPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route
                path="/shield"
                element={
                  <ProtectedRoute>
                    <CreatorShieldPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/history"
                element={
                  <ProtectedRoute>
                    <HistoryPage />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </div>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}