import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({ allowedRole, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFFCF6] text-[#77766F] text-sm">
        Verifying session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/staff/login" replace />;
  }

  if (allowedRole && user.role !== allowedRole) {
    return <Navigate to={`/staff/${user.role}`} replace />;
  }

  return children;
}
