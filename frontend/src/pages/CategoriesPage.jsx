import { useEffect, useMemo, useState } from 'react';
import {
    Tag,
    Plus,
    Pencil,
    Trash2,
    X,
    ArrowDownLeft,
    ArrowUpRight,
} from 'lucide-react';
import api from '../services/api';
import ConfirmModal from '../components/ConfirmModal';
import Toast from '../components/Toast';

const PRESET_COLORS = [
    '#ef4444',
    '#f97316',
    '#eab308',
    '#22c55e',
    '#10b981',
    '#06b6d4',
    '#3b82f6',
    '#6366f1',
    '#a855f7',
    '#ec4899',
    '#64748b',
];

const DEFAULT_COLOR = '#3b82f6';

export default function CategoriesPage() {
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState(null);
    const [filterType, setFilterType] = useState('all');
    const [formOpen, setFormOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState(null);
    const [name, setName] = useState('');
    const [type, setType] = useState('masuk');
    const [color, setColor] = useState(DEFAULT_COLOR);
    const [submitting, setSubmitting] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({});
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    async function fetchCategories() {
        setLoading(true);
        try {
            const res = await api.get('/categories.php');
            const list = Array.isArray(res?.data)
                ? res.data
                : res?.data?.categories || [];
            setCategories(list);
        } catch (err) {
            setToast({
                type: 'error',
                message: err?.message || 'Gagal memuat daftar kategori',
            });
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchCategories();
    }, []);

    const filteredCategories = useMemo(() => {
        if (filterType === 'all') return categories;
        return categories.filter((c) => c.type === filterType);
    }, [categories, filterType]);

    function openCreateModal() {
        setEditingCategory(null);
        setName('');
        setType('masuk');
        setColor(DEFAULT_COLOR);
        setFieldErrors({});
        setFormOpen(true);
    }

    function openEditModal(category) {
        setEditingCategory(category);
        setName(category.name);
        setType(category.type);
        setColor(category.color || DEFAULT_COLOR);
        setFieldErrors({});
        setFormOpen(true);
    }

    function closeFormModal() {
        if (submitting) return;
        setFormOpen(false);
        setEditingCategory(null);
        setFieldErrors({});
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setSubmitting(true);
        setFieldErrors({});

        const payload = {
            name: name.trim(),
            type,
            color,
        };

        try {
            if (editingCategory) {
                const res = await api.put(
                    `/categories.php?id=${editingCategory.id}`,
                    payload
                );
                const updated = res?.data?.category;
                if (updated) {
                    setCategories((prev) =>
                        prev.map((c) => (c.id === updated.id ? updated : c))
                    );
                } else {
                    await fetchCategories();
                }
                setToast({ type: 'success', message: 'Kategori berhasil diperbarui' });
            } else {
                const res = await api.post('/categories.php', payload);
                const created = res?.data?.category;
                if (created) {
                    setCategories((prev) => [...prev, created]);
                } else {
                    await fetchCategories();
                }
                setToast({ type: 'success', message: 'Kategori berhasil ditambahkan' });
            }
            setFormOpen(false);
            setEditingCategory(null);
        } catch (err) {
            if (err?.errors) {
                setFieldErrors(err.errors);
            }
            setToast({
                type: 'error',
                message: err?.message || 'Gagal menyimpan kategori',
            });
        } finally {
            setSubmitting(false);
        }
    }

    async function handleConfirmDelete() {
        if (!deleteTarget) return;
        setDeleting(true);

        try {
            await api.delete(`/categories.php?id=${deleteTarget.id}`);
            setCategories((prev) => prev.filter((c) => c.id !== deleteTarget.id));
            setToast({ type: 'success', message: 'Kategori berhasil dihapus' });
            setDeleteTarget(null);
        } catch (err) {
            setToast({
                type: 'error',
                message: err?.message || 'Gagal menghapus kategori',
            });
            setDeleteTarget(null);
        } finally {
            setDeleting(false);
        }
    }

    return (
        <>
            <div className="space-y-6">
                {/*header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900">Kategori</h1>
                        <p className="text-sm text-slate-500 mt-0.5">
                            Kelompokkan pemasukan dan pengeluaran
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors cursor-pointer"
                    >
                        <Plus size={18} />
                        <span>Tambah Kategori</span>
                    </button>
                </div>

                {/*filter */}
                <div className="flex items-center gap-2">
                    {[
                        { value: 'all', label: 'Semua' },
                        { value: 'masuk', label: 'Pemasukan' },
                        { value: 'keluar', label: 'Pengeluaran' },
                    ].map((tab) => (
                        <button
                            key={tab.value}
                            type="button"
                            onClick={() => setFilterType(tab.value)}
                            className={`px-3.5 py-1.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                                filterType === tab.value
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/*list */}
                {loading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {[1, 2, 3, 4, 5, 6].map((n) => (
                            <div
                                key={n}
                                className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between animate-pulse"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-lg bg-slate-200" />
                                    <div className="space-y-2">
                                        <div className="h-4 w-28 bg-slate-200 rounded" />
                                        <div className="h-3 w-16 bg-slate-100 rounded" />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : filteredCategories.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
                        <Tag size={36} className="mx-auto text-slate-400 mb-3" />
                        <h2 className="text-base font-semibold text-slate-800">
                            Belum ada kategori
                        </h2>
                        <p className="text-sm text-slate-500 mt-1 mb-4">
                            Tambahkan kategori untuk mempermudah pencatatan transaksi.
                        </p>
                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium cursor-pointer"
                        >
                            <Plus size={16} />
                            <span>Tambah Kategori</span>
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filteredCategories.map((cat) => {
                            const isIncome = cat.type === 'masuk';
                            const categoryColor = cat.color || DEFAULT_COLOR;

                            return (
                                <div
                                    key={cat.id}
                                    className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between gap-2 hover:border-slate-300 transition-colors"
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        <span className="w-1.5 h-10 rounded-full shrink-0" style={{backgroundColor: categoryColor}} />
                                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                                            isIncome ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                                            {isIncome ? (
                                                <ArrowDownLeft size={18} />
                                            ) : (
                                                <ArrowUpRight size={18} />
                                            )}
                                        </div>

                                        <div className="min-w-0">
                                            <h3 className="font-semibold text-slate-900 truncate">
                                                {cat.name}
                                            </h3>
                                            <span
                                                className={`inline-block text-xs font-medium mt-0.5 ${
                                                    isIncome ? 'text-emerald-600' : 'text-red-600'
                                                }`}
                                            >
                                                {isIncome ? 'Pemasukan' : 'Pengeluaran'}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-1 shrink-0 ml-auto">
                                        <button
                                            type="button"
                                            onClick={() => openEditModal(cat)}
                                            aria-label={`Edit ${cat.name}`}
                                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                                        >
                                            <Pencil size={16} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setDeleteTarget(cat)}
                                            aria-label={`Hapus ${cat.name}`}
                                            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/*modal form */}
            {formOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
                    role="dialog"
                    aria-modal="true"
                    onClick={closeFormModal}
                >
                    <div
                        className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-slate-200 p-6"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-lg font-semibold text-slate-900">
                                {editingCategory ? 'Edit Kategori' : 'Tambah Kategori'}
                            </h2>
                            <button
                                type="button"
                                disabled={submitting}
                                onClick={closeFormModal}
                                aria-label="Tutup form"
                                className="p-1 rounded-lg text-slate-500 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setType('masuk')}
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
                                    onClick={() => setType('keluar')}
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
                                <label
                                    htmlFor="category-name"
                                    className="block text-sm font-medium text-slate-700 mb-1"
                                >
                                    Nama Kategori
                                </label>
                                <input
                                    id="category-name"
                                    type="text"
                                    required
                                    maxLength={100}
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Contoh: Makan, Transportasi, Gaji"
                                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                                {fieldErrors.name && (
                                    <p className="text-xs text-red-600 mt-1">{fieldErrors.name}</p>
                                )}
                            </div>

                            {/* Color Picker */}
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-2">
                                    Warna Kategori
                                </label>
                                <div className="flex flex-wrap items-center gap-2">
                                    {PRESET_COLORS.map((hex) => (
                                        <button
                                            key={hex}
                                            type="button"
                                            onClick={() => setColor(hex)}
                                            aria-label={`Pilih warna ${hex}`}
                                            className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                                                color.toLowerCase() === hex.toLowerCase()
                                                    ? 'ring-2 ring-offset-2 ring-slate-900 scale-110'
                                                    : 'hover:scale-105'
                                            }`}
                                            style={{ backgroundColor: hex }}
                                        />
                                    ))}

                                    {/*color picker */}
                                    <label
                                        className="w-7 h-7 rounded-full border border-slate-300 flex items-center justify-center overflow-hidden cursor-pointer"
                                        title="Pilih warna kustom"
                                    >
                                        <input type="color"
                                            value={color}
                                            onChange={(e) => setColor(e.target.value)}
                                            className="w-10 h-10 cursor-pointer border-0 p-0 bg-transparent"
                                        />
                                    </label>
                                </div>
                                {fieldErrors.color && (
                                    <p className="text-xs text-red-600 mt-1">{fieldErrors.color}</p>
                                )}
                            </div>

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
                                    {submitting
                                        ? 'Menyimpan...'
                                        : editingCategory
                                        ? 'Simpan Perubahan'
                                        : 'Simpan Kategori'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal confirm hapus */}
            <ConfirmModal
                isOpen={Boolean(deleteTarget)}
                title="Hapus Kategori"
                message={`Hapus kategori "${deleteTarget?.name || ''}"? Kategori yang masih dipakai transaksi tidak dapat dihapus.`}
                confirmText="Hapus"
                loading={deleting}
                onCancel={() => !deleting && setDeleteTarget(null)}
                onConfirm={handleConfirmDelete}
            />

            <Toast toast={toast} onClose={() => setToast(null)} />
        </>
    );
}