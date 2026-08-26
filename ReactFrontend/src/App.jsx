import React, { Suspense, lazy, useEffect, useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useParams, Link } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import LoadingSpinner from "./components/Spinner/Spinner";
import ErrorBoundary from "./components/ErrorBoundary/ErrorBoundary";
import { verifyCertificate } from "./services/api";

const Landing = lazy(() => import("./pages/Landing/Landing"));
const Login = lazy(() => import("./pages/Login/Login"));
const Register = lazy(() => import("./pages/Register/Register"));
const Dashboard = lazy(() => import("./pages/Dashboard/Dashboard"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard/AdminDashboard"));
const ProblemWorkspace = lazy(() => import("./pages/ProblemWorkspace/ProblemWorkspace"));
const ContestWorkspace = lazy(() => import("./pages/ContestWorkspace/ContestWorkspace"));
const ContestLobby = lazy(() => import("./pages/ContestLobby/ContestLobby"));
const CourseQuestions = lazy(() => import("./pages/CourseQuestions/CourseQuestions"));

function ProtectedRoute({ children, adminOnly = false }) {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) return <LoadingSpinner message="Verifying session..." />;

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (adminOnly && user?.role !== "ADMIN") {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

function RootRoute() {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) return <LoadingSpinner message="Loading workspace..." />;

  if (!isAuthenticated) {
    return <Landing />;
  }

  return user?.role === "ADMIN" ? (
    <Navigate to="/admin" replace />
  ) : (
    <Navigate to="/dashboard" replace />
  );
}

function PublicCertificateVerify() {
  const { hash } = useParams();
  const [certData, setCertData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCert = async () => {
      try {
        const response = await verifyCertificate(hash);
        setCertData(response.data);
      } catch (err) {
        setError("Invalid or expired certificate.");
      } finally {
        setLoading(false);
      }
    };
    fetchCert();
  }, [hash]);

  if (loading) return <LoadingSpinner message="Verifying certificate..." />;

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#0f172a', color: '#f8fafc', flexDirection: 'column' }}>
      {error ? (
        <div style={{ padding: '2rem', background: '#1e293b', borderRadius: '8px', border: '1px solid #ef4444' }}>
          <h2>❌ Verification Failed</h2>
          <p>{error}</p>
        </div>
      ) : (
        <div style={{ padding: '2rem', background: '#1e293b', borderRadius: '8px', border: '1px solid #22c55e', textAlign: 'center' }}>
          <h2>✅ Certificate Verified</h2>
          <p><strong>Recipient:</strong> {certData?.issuedTo}</p>
          <p><strong>Course/Contest:</strong> {certData?.title}</p>
          <p><strong>Issued on:</strong> {certData?.issueDate ? new Date(certData.issueDate).toLocaleDateString() : 'N/A'}</p>
        </div>
      )}
      <Link to="/" style={{ marginTop: '2rem', color: '#38bdf8', textDecoration: 'none' }}>Return Home</Link>
    </div>
  );
}

function NotFound() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#0f172a', color: '#f8fafc', flexDirection: 'column' }}>
      <h1 style={{ fontSize: '4rem', margin: '0' }}>404</h1>
      <p style={{ fontSize: '1.2rem', marginBottom: '2rem' }}>The page you are looking for doesn't exist.</p>
      <Link to="/" style={{ padding: '0.75rem 1.5rem', backgroundColor: '#3b82f6', color: 'white', borderRadius: '4px', textDecoration: 'none' }}>
        Return to Safety
      </Link>
    </div>
  );
}

function AppRoutes() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<LoadingSpinner message="Loading component..." />}>
        <Routes>
          <Route path="/" element={<RootRoute />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          
          {/* Main User Routes */}
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/problem/:id" element={<ProtectedRoute><ProblemWorkspace /></ProtectedRoute>} />
          <Route path="/course/:id" element={<ProtectedRoute><CourseQuestions /></ProtectedRoute>} />
          
          {/* Contest Arena Routes */}
          <Route path="/contest/:id/lobby" element={<ProtectedRoute><ContestLobby /></ProtectedRoute>} />
          <Route path="/contest/:id/workspace" element={<ProtectedRoute><ContestWorkspace /></ProtectedRoute>} />
          
          {/* Admin Routes */}
          <Route path="/admin" element={<ProtectedRoute adminOnly={true}><AdminDashboard /></ProtectedRoute>} />
          
          {/* Verification & Fallbacks */}
          <Route path="/certificate/verify/:hash" element={<PublicCertificateVerify />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </Router>
  );
}

export default App;
