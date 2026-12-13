import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CareerProvider } from './context/CareerContext';
import AuthPage from './pages/AuthPage';
import SidebarLayout from './components/SidebarLayout';
import OverviewPage from './pages/OverviewPage';
import BuilderPage from './pages/BuilderPage';
import AnalyzerPage from './pages/AnalyzerPage';
import JobsPage from './pages/JobsPage';
import RoadmapPage from './pages/RoadmapPage';
import ChatPage from './pages/ChatPage';
import SettingsPage from './pages/SettingsPage';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#060913]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 rounded-full border-4 border-emerald-500/30 border-t-emerald-400 animate-spin" />
          <span className="text-xs font-medium text-slate-400">Loading CareerPilot AI...</span>
        </div>
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CareerProvider>
          <Routes>
            <Route path="/login" element={<AuthPage />} />
            <Route path="/signup" element={<AuthPage />} />

            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <SidebarLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<OverviewPage />} />
              <Route path="overview" element={<OverviewPage />} />
              <Route path="builder" element={<BuilderPage />} />
              <Route path="analyzer" element={<AnalyzerPage />} />
              <Route path="jobs" element={<JobsPage />} />
              <Route path="roadmap" element={<RoadmapPage />} />
              <Route path="chat" element={<ChatPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </CareerProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
