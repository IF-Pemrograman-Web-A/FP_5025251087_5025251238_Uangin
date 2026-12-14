import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
    const { login, register } = useAuth();
    const navigate = useNavigate();

    const [mode, setMode] = useState('login'); // 'login' | 'register'
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const [submitting, setSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});

    function switchMode(nextMode) {
        setMode(nextMode);
        setErrorMsg('');
        setFieldErrors({});
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setErrorMsg('');
        setFieldErrors({});
        setSubmitting(true);

        try {
            if (mode === 'login') {
                await login(email, password);
            } else {
                await register(name, email, password);
            }
            navigate('/', { replace: true });
        } catch (err) {
            setErrorMsg(err?.message || 'Terjadi kesalahan, silakan coba lagi.');
            if (err?.errors) {
                setFieldErrors(err.errors);
            }
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
                <div className="text-center mb-6">
                    <h1 className="text-2xl font-bold text-blue-600">Uangin</h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Kelola dompet, kategori, dan transaksi harianmu
                    </p>
                </div>

                {/* Login / Daftar */}
                <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-lg mb-6">
                    <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className={`py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                            mode === 'login'
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        Masuk
                    </button>
                    <button
                        type="button"
                        onClick={() => switchMode('register')}
                        className={`py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                            mode === 'register'
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        Daftar
                    </button>
                </div>

                {errorMsg && (
                    <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                        {errorMsg}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    {mode === 'register' && (
                        <div>
                            <label
                                htmlFor="name"
                                className="block text-sm font-medium text-slate-700 mb-1"
                            >
                                Nama Lengkap
                            </label>
                            <input
                                id="name"
                                type="text"
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Contoh: John Doe"
                                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            />
                            {fieldErrors.name && (
                                <p className="text-xs text-red-600 mt-1">{fieldErrors.name}</p>
                            )}
                        </div>
                    )}

                    <div>
                        <label
                            htmlFor="email"
                            className="block text-sm font-medium text-slate-700 mb-1"
                        >
                            Email
                        </label>
                        <input
                            id="email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="nama@email.com"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                        {fieldErrors.email && (
                            <p className="text-xs text-red-600 mt-1">{fieldErrors.email}</p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="password"
                            className="block text-sm font-medium text-slate-700 mb-1"
                        >
                            Password
                        </label>
                        <input
                            id="password"
                            type="password"
                            required
                            minLength={mode === 'register' ? 6 : undefined}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder={mode === 'register' ? 'Minimal 6 karakter' : '••••••••'}
                            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                        {fieldErrors.password && (
                            <p className="text-xs text-red-600 mt-1">
                                {fieldErrors.password}
                            </p>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={submitting}
                        className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium transition-colors cursor-pointer"
                    >
                        {submitting
                            ? 'Memproses...'
                            : mode === 'login'
                            ? 'Masuk'
                            : 'Buat Akun'}
                    </button>
                </form>
            </div>
        </div>
    );
}