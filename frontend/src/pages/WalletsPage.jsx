import { useEffect, useMemo, useState } from "react";
import { 
    Wallet,
    Plus,
    Pencil,
    Trash2,
    Banknote,
    Landmark,
    Smartphone,
    X,
} from "lucide-react";
import api from '../services/api'
import ConfirmModal from "../components/ConfirmModal";
import Toast from "../components/Toast";

const WALLET_TYPES = [
    { value: 'tunai', label: 'Tunai', icon: Banknote, badge: 'bg-emerald-50 text-emerald-700'},
    { value: 'bank', label: 'Bank', icon: Landmark, badge: 'bg-blue-50 text-blue-700'},
    { value: 'ewallet', label: 'E-Wallet', icon: Smartphone, badge: 'bg-purple-50, text-purple-700'}
];

function formatRupiah(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(Number(amount) || 0);
}

function getTypeMeta(type) {
    return WALLET_TYPES.find((t) => t.value === type) || WALLET_TYPES[0];
}

export default function WalletsPage() {
    const [wallets, setWallets] = useState([]);
    const [loading, setloading] = useState(true);
    const [toast, setToast] = useState(null);

    const [formOpen, setFormOpen] = useState(false);
    const [editingWallet, setEditingWallet] = useState(null);
    const [name, setName] = useState('');
    const [type, setType] = useState('tunai');
    const [balance, setBalance] = useState('0');
    const [submitting, setSubmitting] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({});

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    async function fetchWallets() {
        setloading(true);
        try {
            const res = await api.get('/wallets.php');
            setWallets(res.data?.wallets || []);
        } catch (err) {
            setToast({
                type: 'error',
                message: err?.message || 'Gagal memuat daftar dompet',
            });
        } finally {
            setloading(false);
        }
    }

    useEffect(() => {
        fetchWallets();
    }, []);

    const totalBalance = useMemo(
        () => wallets.reduce((sum, w) => sum + (Number(w.balance) || 0), 0),
        [wallets]
    );

    function openCreateModal() {
        setEditingWallet(null);
        setName('');
        setType('tunai');
        setBalance('0');
        setFieldErrors({});
        setFormOpen(true);
    }

    function openEditModal(wallet) {
        setEditingWallet(wallet);
        setName(wallet.name);
        setType(wallet.type);
        setBalance(String(wallet.balance));
        setFieldErrors({});
        setFormOpen(true);
    }

    function closeFormModal() {
        if (submitting) return;
        setFormOpen(false);
        setEditingWallet(null);
        setFieldErrors({});
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setSubmitting(true);
        setFieldErrors({});

        const payload = {
            name: name.trim(),
            type,
            balance: Number(balance),
        };

        try {
            if (editingWallet) {
                const res = await api.put(`/wallets.php?id=${editingWallet.id}`, payload);
                const updated = res.data?.wallet;
                setWallets((prev) =>
                    prev.map((w) => (w.id === editingWallet.id ? updated : w))
            );
            setToast({ type: 'success', message: 'Dompet berhasil diperbarui' });
            } else {
                const res = await api.post('/wallets.php', payload);
                const created = res.data?.wallet;
                setWallets((prev) => [created, ...prev]);
                setToast({ type: 'success', message: 'Dompet berhasil ditambahkan'});
            }
            setFormOpen(false);
            setEditingWallet(null);
        } catch (err) {
            if (err?.errors) {
                setFieldErrors(err.errors);
            }
            setToast({
                type: 'error',
                message: err?.message || 'Gagal menyimpan dompet',
            });
        } finally {
            setSubmitting(false);
        }
    }

    async function handleConfirmDelete() {
        if (!deleteTarget) return;
        setDeleting(true);

        try {
            await api.delete(`/wallets.php?id=${deleteTarget.id}`);
            setWallets((prev) => prev.filter((w) => w.id !== deleteTarget.id));
            setToast({ type: 'success', message: 'Dompet berhasil dihapus'});
            setDeleteTarget(null);
        } catch(err) {
            setToast({
                type: 'error',
                message: err?.message || 'Gagal menghapus dompet',
            });
            setDeleteTarget(null);
        } finally {
            setDeleting(false);
        }
    }

    return (
        <>
            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900">Dompet</h1>
                        <p className="text-sm text-slate-500 mt-0.5">
                            Kelola akun kas, rekening bank, dan e-wallet
                        </p>
                    </div>

                    <button type="button" onClick={openCreateModal} className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors cursor-pointer">
                        <Plus size={18} />
                        <span>Tambah Dompet</span>
                    </button>
                </div>

                <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-2xl p-6 text-white shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-blue-100">Total Saldo</p>
                            <p className="text-3xl font-bold mt-1">{formatRupiah(totalBalance)}</p>
                            <p className="text-xs text-blue-100 mt-2">
                                {wallets.length} dompet aktif
                            </p>
                        </div>
                        <div className="p-3 rounded-xl bg-white/15">
                            <Wallet size={28} />
                        </div>
                    </div>
                </div>

                {loading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {[1, 2, 3].map((n) => (
                            <div
                            key={n}
                            className="h-36 rounded-xl bg-white border border-slate-200 p-5 animate-pulse"
                            >
                            <div className="h-4 w-24 bg-slate-200 rounded mb-3" />
                            <div className="h-6 w-36 bg-slate-200 rounded mb-4" />
                            <div className="h-3 w-20 bg-slate-100 rounded" />
                            </div>
                        ))}
                    </div>
            ) : wallets.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
                        <Wallet size={48} className="mx-auto text-slate-400 mb-1" />
                        <h2 className="text-base font-bold text-slate-500">
                            Belum ada dompet
                        </h2>
                        <p className="text-sm text-slate-500 mb-4">
                            Tambahkan dompet untuk mulai mencatat transaksi.
                        </p>
                        <button type="button" onClick={openCreateModal} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors cursor-pointer">
                            <Plus size={16} />
                            <span>Tambah Dompet</span>
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {wallets.map((wallet) => {
                            const meta = getTypeMeta(wallet.type);
                            const Icon = meta.icon;

                            return (
                                <div key={wallet.id} className="bg-white rounded-xl border border-slate-300 p-5 fledx flex-col justify-between hover:shadow-sm transition-shadow">
                                    <div className="flex items-start justify-betweeen gap-2">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className={`p-2.5 rounded-lg shrink-0 ${meta.badge}`}>
                                                <Icon size={20} />
                                            </div>
                                            <div className="min-w-0">
                                                <h3 className="text-xl font-semibold text-slate-900">
                                                    {wallet.name}
                                                </h3>
                                                <span className="text-xs text-slate-500">
                                                    {meta.label}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-1 shrink-0 ml-auto">
                                            <button type="button" onClick={() => openEditModal(wallet)} aria-label={`Edit ${wallet.name}`} className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer">
                                                <Pencil size={16} />
                                            </button>
                                            <button type="button" onClick={() => setDeleteTarget(wallet)} aria-label={`Hapus ${wallet.name}`} className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer">
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </div>
                                    <div className="mt-5 pt-4 border-t border-slate-200">
                                        <p className="text-xs text-slate-500">Saldo</p>
                                        <p className="text-xl font-bold text-slate-900">
                                            {formatRupiah(wallet.balance)}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
                
            </div>
            {formOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" role="dialog" aria-modal="true" onClick={closeFormModal}>
                    <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-slate-200 p-6" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-lg font-semibold text-slate-900">
                                {editingWallet ? 'Edit Dompet' : 'Tambah Dompet Baru'}
                            </h2>
                            <button type="button" disabled={submitting} onClick={closeFormModal} aria-label="Tutup form" className="p-1 rounded-lg text-slate-500 hover:text-slate-600 hover:bg-slate-100 cursor-pointer">
                                <X size={18}/>
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label htmlFor="wallet-name" className="block text-sm font-medium text-slate-700 mb-1">
                                    Nama Dompet
                                </label>
                                <input
                                    id="wallet-name"
                                    type="text"
                                    required
                                    maxLength={100}
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Contoh: Dompet Utama / BCA / GoPay"
                                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:border-blue-500"
                                />
                                {fieldErrors.name && (
                                    <p className="text-xs text-red-600 mt-1">{fieldErrors.name}</p>
                                )}
                            </div>
                            <div>
                                <label htmlFor="wallet-type" className="block text-sm font-medium text-slate-700 mb-1">
                                    Tipe Dompet
                                </label>
                                <select
                                    id="wallet-type"
                                    value={type}
                                    onChange={(e) => setType(e.target.value)}
                                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:border-blue-500"
                                >
                                    {WALLET_TYPES.map((t) => (
                                        <option key={t.value} value={t.value}>
                                            {t.label}
                                        </option>
                                    ))}
                                </select>
                                {fieldErrors.type && (
                                    <p className="text-xs text-red-600 mt-1">{fieldErrors.type}</p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="wallet-balance" className="block text-sm font-medium text-slate-700 mb-1">
                                    Saldo (Rp)
                                </label>
                                <input
                                    id="wallet-balance"
                                    type="number"
                                    min="0"
                                    step={1000}
                                    required
                                    value={balance}
                                    onChange={(e) => setBalance(e.target.value)}
                                    placeholder="0"
                                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focusz:border-blue-500"
                                />
                                {fieldErrors.balance && (
                                    <p className="text-xs text-red-600 mt-1">
                                        {fieldErrors.balance}
                                    </p>
                                )}
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2">
                                <button type="button" disabled={submitting} onClick={closeFormModal} className="px-4 py-2 rounded-lg border border-slate-400 text-sm font-mediumm text-slate-700 hover:bg-slate-50 cursor-pointer">
                                    Batal
                                </button>
                                <button type="submit" disabled={submitting} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium transition-colors cursor-pointer">
                                    {submitting
                                        ? 'Menyimpan...'
                                        : editingWallet
                                        ? 'Simpan Perubahan'
                                        : 'Simpan Dompet'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <ConfirmModal
                isOpen={Boolean(deleteTarget)}
                title="Hapus"
                message={`Hapus dompet "${deleteTarget?.name}"? Tindakan ini tidak dapat dibatalkan.`}
                confirmText="Hapus"
                loading={deleting}
                onCancel={() => !deleting && setDeleteTarget(null)}
                onConfirm={handleConfirmDelete}
            />

            <Toast toast={toast} onClose={() => setToast(null)}/>
        </>
    );
}