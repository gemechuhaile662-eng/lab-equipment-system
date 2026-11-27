import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './AuthContext';

export default function ProtectedRoute({ permission }) {
    const { user, loading, can } = useAuth();

    if (loading) return <div className="p-10 text-ink">Loading...</div>;
    if (!user) return <Navigate to="/" replace />;
    if (permission && !can(permission)) return <Navigate to="/403" replace />;

    return <Outlet />;
}