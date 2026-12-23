import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import CommandPalette from './components/CommandPalette.jsx';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import CaseLibrary from './pages/CaseLibrary.jsx';
import InvestigationRoom from './pages/InvestigationRoom.jsx';
import Verdict from './pages/Verdict.jsx';
import Analytics from './pages/Analytics.jsx';
import AdminStudio from './pages/AdminStudio.jsx';
import EducatorDashboard from './pages/EducatorDashboard.jsx';
import DailyCase from './pages/DailyCase.jsx';
import AboutArchitecture from './pages/AboutArchitecture.jsx';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <div className="flex min-h-screen flex-col bg-obsidian text-dossier-text">
          <Navbar />
          <CommandPalette />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route path="/cases" element={<CaseLibrary />} />
              <Route path="/demo" element={<InvestigationRoom demoMode />} />
              <Route path="/daily" element={<DailyCase />} />
              <Route path="/architecture" element={<AboutArchitecture />} />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/investigate/:caseId"
              element={
                <ProtectedRoute>
                  <InvestigationRoom />
                </ProtectedRoute>
              }
            />
            <Route
              path="/verdict/:investigationId"
              element={
                <ProtectedRoute>
                  <Verdict />
                </ProtectedRoute>
              }
            />
            <Route
              path="/analytics"
              element={
                <ProtectedRoute>
                  <Analytics />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/studio"
              element={
                <ProtectedRoute>
                  <AdminStudio />
                </ProtectedRoute>
              }
            />
            <Route
              path="/educator"
              element={
                <ProtectedRoute>
                  <EducatorDashboard />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <footer className="border-t border-dossier-border bg-obsidian/80 py-5 text-xs text-dossier-dim">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
            <span className="font-mono">CASE ZERO // Think, Don&apos;t Just Ask</span>
            <div className="flex items-center gap-4">
              <Link to="/demo" className="hover:text-amber-glow">
                Live Demo
              </Link>
              <Link to="/architecture" className="hover:text-amber-glow">
                Architecture
              </Link>
              <Link to="/cases" className="hover:text-amber-glow">
                Cases
              </Link>
            </div>
          </div>
        </footer>
      </div>
      </ErrorBoundary>
    </MotionConfig>
  );
}
