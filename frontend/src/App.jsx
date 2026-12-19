import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { FinanceProvider } from './context/FinanceContext';
import Layout from './components/Layout';
import AuthPage from './pages/AuthPage';
import WalletsPage from './pages/WalletsPage';
import CategoriesPage from './pages/CategoriesPage';
import TransactionsPage from './pages/Transactionspages';
import DashboardPage from './pages/DashboardPage';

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

export default function App() {
    return(
        <AuthProvider>
            <FinanceProvider>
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
                            <Route index element={<DashboardPage />} />
                            <Route path="wallets" element={<WalletsPage />} />
                            <Route path="categories" element={<CategoriesPage />}/>
                            <Route path="transactions" element={<TransactionsPage/>} />
                        </Route>

                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </BrowserRouter>
            </FinanceProvider>
        </AuthProvider>
    );
}
