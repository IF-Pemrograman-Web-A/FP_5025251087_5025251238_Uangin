import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import AuthPage from './pages/AuthPage';
import WalletsPage from './pages/WalletsPage';
import TransactionsPage from './pages/TransictionsPage';

function FullPageLoader() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500 text-sm">
            Memuat sesi...
        </div>
    );
}

function ProtectedRoute({ children }) {
    const { user, loading } = useAuth();
    if (loading) return <FullPageLoader />;
    if (!user) return <Navigate to="/login" replace />;
    return children;
}

function PublicOnlyRoute({ children }) {
    const { user, loading } = useAuth();
    if (loading) return <FullPageLoader />;
    if (user) return <Navigate to="/" replace />;
    return children;
}

function PlaceholderPage({ title }) {
    return (
        <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h1 className="text-xl font-bold text-slate-800">{title}</h1>
            <p className="text-sm text-slate-500 mt-1">
                Halaman ini akan diisi pada Fase 3.
            </p>
        </div>
    );
}

export default function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Routes>
                    <Route
                        path="/login"
                        element={
                            <PublicOnlyRoute>
                                <AuthPage />
                            </PublicOnlyRoute>
                        }
                    />

                    <Route
                        path="/"
                        element={
                            <ProtectedRoute>
                                <Layout />
                            </ProtectedRoute>
                        }
                    >
                        <Route index element={<PlaceholderPage title="Dashboard" />} />
                        <Route
                            path="transactions" element={<TransactionsPage />}
                        />
                        <Route path="wallets" element={<WalletsPage />} />
                        <Route
                            path="categories"
                            element={<PlaceholderPage title="Kategori" />}
                        />
                    </Route>

                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    );
}