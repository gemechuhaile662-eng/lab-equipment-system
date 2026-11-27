import { Link } from 'react-router-dom';

export default function Forbidden() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-surface">
            <div className="text-center">
                <h1 className="text-6xl font-bold text-primary">403</h1>
                <p className="text-ink/70 mt-4 text-lg">You don't have permission to view this page.</p>
                <Link to="/dashboard" className="btn-primary mt-6 inline-flex">
                    Back to Dashboard
                </Link>
            </div>
        </div>
    );
}