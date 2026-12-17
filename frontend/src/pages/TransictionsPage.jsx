import { useEffect, useMemo, useState } from "react";
import { 
    ArrowLeftRight,
    Plus,
    ArrowDownLeft,
    ArrowUpRight,
    Trash2,
    X,
    Search,
} from 'lucide-react';
import api from '../services/api';
import ConfirmModal from '../components/ConfirmModal';
import Toast from '../components/Toast';

function formatRp(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(Number(amount) || 0);
}

function formatDate(dateStr) {
    if(!dateStr) return '-';
    const date = new Date(dateStr);
    if(Number.isNaN(date.getTime())) return dateStr;
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(date);
}

function getDate(){
    return new Date().toISOString().split('T')[0];
}

export default function TransactionsPage(){
    const [transactions, setTransactions] = useState([]);
    const [wallets, setWallets] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState(null);
    const [filterType, setFilterType] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [formOpen, setFormOpen] = useState(false);
    const [type, setType] = useState('keluar');
    const [walletId, setWalletId] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [amount, setAmount] = useState('');
    const [transactionDate, setTransactionDate] = useState(getDate());
    const [note, setNote] = useState('0');
    const [submitting, setSubmitting] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({});
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    async function fetchInitialData(){
        setLoading(true);
        try {
            const [txRes, walletRes, catRes] = await Promise.all([
                api.get('/transactions.php').catch(() => ({ data: { transactions: [] }})),
                api.get('/wallets.php').catch(() => ({ data: { wallets: [] }})),
                api.get('/categories.php').catch(() => ({ data: { categories: [] }})),
            ]);

            const txData = Array.isArray(txRes?.data)
                ? txRes.data
                : txRes?.data?.transactions || [];
            
            setTransactions(txData);
            setWallets(walletRes.data?.wallets || []);
            setCategories(catRes.data.categories || []);
        } catch (err) {
            setToast({
                type: 'error',
                message: err?.message || 'Gagal memuat data transaksi',
            });
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => { fetchInitialData(); }, []);

    const filteredFormCategories = useMemo(
        () => categories.filter((c) => c.type === type),
        [categories, type]
    );

    const filteredTransactions = useMemo(() => {
        return transactions.filter((tx) => {
            if(filterType !== 'all' && tx.type !== filterType) return false;
            if(searchQuery.trim() !== ''){
                const q = searchQuery.toLowerCase();
                const matchNote = (tx.note || '').toLowerCase().includes(q);
                const matchCat = (tx.category_name || '').toLowerCase().includes(q);
                const matchWallet = (tx.wallet_name || '').toLowerCase().includes(q);
                return matchNote || matchCat || matchWallet;
            }
            return true;
        });
    }, [transactions, filterType, searchQuery]);

    function openCreateModal() {
        const defaultType = 'masuk';
        const firstWallet = wallets[0]?.id ? String(wallets[0].id) : '';
        const firstCategory = categories.find((c) => c.type === defaultType)?.id;

        setType(defaultType);
        setWalletId(firstWallet);
        setCategoryId(firstCategory ? String(firstCategory) : '');
        setAmount('0');
        setTransactionDate(getDate());
        setNote('');
        setFieldErrors({});
        setFormOpen(true);
    }

    function closeFormModal(){
        if (submitting) return;
        setFormOpen(false);
        setFieldErrors({});
    }

    function handleTypeChange(nextType){
        setType(nextType);
        const firstMatch = categories.find((c) => c.type === nextType);
        setCategoryId(firstMatch ? String(firstMatch.id) : '');
    }

    async function handleSubmit(e){
        e.preventDefault();
        setSubmitting(true);
        setFieldErrors({});

        const formData = new FormData();
        formData.append('type', type);
        formData.append('wallet_id', walletId);
        formData.append('category_id', categoryId);
        formData.append('amount', amount);
        formData.append('transaction_date', transactionDate);
        formData.append('note', note.trim());

        try {
            const response = await fetch('http://localhost:8000/api/transactions.php', {
                method: 'POST',
                credentials: 'include',
                body: formData,
            });
            const res = await response.json();
            
            if(!response.ok || !res.success){
                throw res;
            }

            await fetchInitialData();
            setToast({type: 'success', message: res.message || 'Transaksi berhasil ditambahkan'});
            setFormOpen(false);
        } catch(err) {
            setToast({type: 'error', message: err?.message || 'Gagal menyimpan transaksi'});
        } finally {
            setSubmitting(false);
        }
    }

    async function handleConfirmDelete() {
        if(!deleteTarget) return;
        setDeleting(true);

        try{
            await api.delete(`/transactions.php?id=${deleteTarget.id}`);
            setTransactions((prev) => prev.filter((tx) => tx.id !== deleteTarget.id));
            setToast({type: 'success', message: 'Transaksi berhasil dihapus'});
            setDeleteTarget(null);
        } catch(err) {
            setToast({type: 'error', message: err?.message || 'Gagal menghapus transaksi'});
            setDeleteTarget(null);
        } finally {
            setDeleting(false);
        }
    }

    return (
        <>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900">Transaksi</h1>
                        <p className="text-sm text-slate-500 mt-0.5">
                            Catat dan pantau pemasukan serta pengeluaran harian
                        </p>
                    </div>
                    <button type="button" onClick={openCreateModal} className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors cursor-pointer">
                        <Plus size={18}/>
                        <span>Tambah Transaksi</span>
                    </button>
                </div>

                {/* Searchbar */}
                <div className="bg-white rounded-xl border border-slate-300 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        {[
                            {value: 'all', label: 'Semua'},
                            {value: 'masuk', label: 'Pemasukan'},
                            {value: 'keluar', label: 'Pengeluaran'},
                        ].map((tab) => (
                            <button key={tab.value} type="button" onClick={() => setFilterType(tab.value)}
                                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                                    filterType === tab.value ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                    <div className="relative w-full sm:w-64">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
                        <input 
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari catatan, kategori, dompet..."
                            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                    </div>
                </div>

                {/*Daftar Transaksi*/}
                {loading ? (
                    <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
                        {[1, 2, 3, 4].map((n) => (
                            <div key={n} className="p-4 flex items-center justify-between animate-pulse">
                                <div className="space-y-2">
                                    <div className="h-4 w-36 bg-slate-200 rounded" />
                                    <div className="h-3 w-24 bg-slate-100 rounded" />
                                </div>
                                <div className="h-5 w-24 bg-slate-200 rounded" />
                            </div>
                        ))}
                    </div>
                ) : filteredTransactions.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
                        <ArrowLeftRight size={48} className="mx-auto text-slate-400 mb-1" />
                        <h2 className="text-base font-bold text-slate-500">
                            Belum ada transaksi
                        </h2>
                        <p className="text-sm text-slate-500 mb-4">
                            Mulai catat pemasukan atau pengeluaran di sini.
                        </p>
                        <button type="button" onClick={openCreateModal} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors cursor-pointer">
                            <Plus size={16} />
                            <span>Tambah Transaksi</span>
                        </button>
                    </div>
                ) : (
                    <div className="bg-white rounded-xl border border-slate-300 overflow-hidden">
                        <div className="divide-y divide-slate-200">
                            {filteredTransactions.map((tx) => {
                            const isIncome = tx.type === 'masuk';

                            return (
                                <div key={tx.id} className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className={`p-2.5 rounded-lg shrink-0 ${ isIncome ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                                            {isIncome ? (
                                                <ArrowDownLeft size={18} />
                                            ) : (
                                                <ArrowUpRight size={18} />
                                            )}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="font-medium text-slate-900 truncate">
                                                {tx.category_name || 'Tanpa Kategori'}
                                            </p>
                                            <p className="text-xs text-slate-500 truncate">
                                                {tx.wallet_name || 'Dompet'} • {formatDate(tx.transaction_date)}
                                                {tx.note ? ` • ${tx.note}` : ''}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3 shrink-0">
                                        <span className={`font-semibold text-sm sm:text-base ${ isIncome ? 'text-emerald-600' : 'text-red-600' }`}>
                                            {isIncome ? '+' : '-'} {formatRp(tx.amount)}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setDeleteTarget(tx)}
                                            aria-label="Hapus transaksi"
                                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                            );
                            })}
                        </div>
                    </div>
                )}
            </div>

            {/*Modal form tambah transaksi */}
            {formOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" role="dialog" aria-modal="true" onClick={closeFormModal}>
                    <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-slate-200 p-6" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-lg font-semibold text-slate-900">
                                Tambah Transaksi
                            </h2>
                            <button type="button" disabled={submitting} onClick={closeFormModal} aria-label="Tutup form" className="p-1 rounded-lg text-slate-500 hover:text-slate-600  hover:bg-slate-100 cursor-pointer">
                                <X size={18}/>
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-slate-100">
                                <button
                                    type="button"
                                    onClick={() => handleTypeChange('masuk')}
                                    className={`py-2 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                                        type === 'masuk'
                                        ? 'bg-white text-emerald-600 shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    Pemasukan
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleTypeChange('keluar')}
                                    className={`py-2 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                                        type === 'keluar'
                                        ? 'bg-white text-red-600 shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    Pengeluaran
                                </button>
                            </div>
                            <div>
                                <label htmlFor="tx-amount" className="block text-sm font-medium text-slate-700 mb-1">
                                    Nominal (Rp)
                                </label>
                                <input
                                    id="tx-amount"
                                    type="number"
                                    min="0"
                                    step={1000}
                                    required
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    placeholder="0"
                                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                                {fieldErrors.amount && (
                                    <p className="text-xs text-red-600 mt-1">{fieldErrors.amount}</p>
                                )}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label htmlFor="tx-wallet" className="block text-sm font-medium text-slate-700 mb-1">
                                        Dompet
                                    </label>
                                    <select
                                        id="tx-wallet"
                                        required
                                        value={walletId}
                                        onChange={(e) => setWalletId(e.target.value)}
                                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    >
                                        <option value="">
                                            Pilih dompet
                                        </option>
                                        {wallets.map((w) => (
                                            <option key={w.id} value={w.id}>
                                                {w.name}
                                            </option>
                                        ))}
                                    </select>
                                    {fieldErrors.wallet_id && (
                                        <p className="text-xs text-red-600 mt-1">
                                            {fieldErrors.wallet_id}
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label htmlFor="tx-category" className="block text-sm font-medium text-slate-700 mb-1">
                                        Kategori
                                    </label>
                                    <select
                                        id="tx-category"
                                        required
                                        value={categoryId}
                                        onChange={(e) => setCategoryId(e.target.value)}
                                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    >
                                        <option value="">
                                            Pilih Kategori
                                        </option>
                                        {filteredFormCategories.map((c) => (
                                            <option key={c.id} value={c.id}>
                                                {c.name}
                                            </option>
                                        ))}
                                    </select>
                                    {fieldErrors.category_id && (
                                        <p className="text-xs text-red-600 mt-1">
                                            {fieldErrors.category_id}
                                        </p>
                                    )}
                                </div>
                            </div>
                            <div>
                                <label htmlFor="tx-date" className="block text-sm font-medium text-slate-700 mb-1">
                                    Tanggal
                                </label>
                                <input
                                    id="tx-date"
                                    type="date"
                                    required
                                    value={transactionDate}
                                    onChange={(e) => setTransactionDate(e.target.value)}
                                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                                    {fieldErrors.transaction_date && (
                                    <p className="text-xs text-red-600 mt-1">
                                        {fieldErrors.transaction_date}
                                    </p>
                                )}
                            </div>
                            <div>
                                <label
                                    htmlFor="tx-note"
                                    className="block text-sm font-medium text-slate-700 mb-1"
                                >
                                    Catatan (Opsional)
                                </label>
                                <input
                                    id="tx-note"
                                    type="text"
                                    maxLength={255}
                                    value={note}
                                    onChange={(e) => setNote(e.target.value)}
                                    placeholder="Contoh: Makan siang, gaji bulanan"
                                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                                <div className="flex items-center justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        disabled={submitting}
                                        onClick={closeFormModal}
                                        className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={submitting}
                                        className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium transition-colors cursor-pointer"
                                    >
                                        {submitting ? 'Menyimpan...' : 'Simpan Transaksi'}
                                    </button>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/*confirm hapus */}
            <ConfirmModal
                isOpen={Boolean(deleteTarget)}
                title="Hapus Transaksi"
                message="Yakin ingin menghapus transaksi ini? Saldo dompet terkait akan ikut disesuaikan."
                confirmText="Hapus"
                loading={deleting}
                onCancel={() => !deleting && setDeleteTarget(null)}
                onConfirm={handleConfirmDelete}
            />

            <Toast toast={toast} onClose={() => setToast(null)}/>
        </>
    );
}