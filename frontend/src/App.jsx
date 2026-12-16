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
import CoverLettersPage from './pages/CoverLettersPage';
import ApplicationsPage from './pages/ApplicationsPage';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F9F8]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-4 border-[#E2E8F0] border-t-[#0F766E] animate-spin" />
          <span className="text-xs font-medium text-[#6B7280]">Loading CareerPilot AI...</span>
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
              <Route path="cover-letters" element={<CoverLettersPage />} />
              <Route path="applications" element={<ApplicationsPage />} />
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
