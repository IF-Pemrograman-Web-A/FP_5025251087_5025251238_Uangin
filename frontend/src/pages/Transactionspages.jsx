import { useState } from "react";
import { useFinance } from "../context/FinanceContext";
import { saveOfflineTransaction } from "../utils/offlineSync";
import api from "../services/api";
import Toast from "../components/Toast";
import ConfirmModal from "../components/ConfirmModal";
import {
    Trash2,
    Pencil,
    Plus,
    X,
    ArrowDownLeft,
    ArrowUpRight,
    Receipt
} from "lucide-react";

//nominal : Rpxx.xxx
function formatRupiah(amount) {
    return (
        "Rp" +
        new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(
            Number(amount) || 0,
        )
    );
}

function formatDate(value) {
    if (!value) return "";
    return new Date(value.replace(" ", "T")).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

// isian form kosong (dipakai saat buka form tambah)
const EMPTY_FORM = {
    wallet_id: "",
    category_id: "",
    type: "keluar",
    amount: "",
    transaction_date: "",
    note: "",
};

export default function TransactionsPage() {
    const {
        transactions,
        wallets,
        categories,
        loading,
        refreshTransactions,
        refreshWallets,
    } = useFinance();

    const [toast, setToast] = useState(null); //pesan sukses/gagal (gantikan error)
    const [formOpen, setFormOpen] = useState(false); //modal form tampil/tidak
    const [form, setForm] = useState(EMPTY_FORM); //isian form
    const [editingTx, setEditingTx] = useState(null); //transaksi yg sedang diedit (null = tambah)
    const [submitting, setSubmitting] = useState(false); //lagi kirim data

    const [deleteTarget, setDeleteTarget] = useState(null); //transaksi yg mau dihapus
    const [deleting, setDeleting] = useState(false); //lagi proses hapus

    function openCreateModal() {
        setEditingTx(null);
        setForm(EMPTY_FORM);
        setFormOpen(true);
    }

    // isi form dengan data transaksi yg dipilih
    function openEditModal(t) {
        setEditingTx(t);
        setForm({
            wallet_id: String(t.wallet_id),
            category_id: String(t.category_id),
            type: t.type,
            amount: String(Number(t.amount)),
            transaction_date: t.transaction_date
                ? t.transaction_date.replace(" ", "T").slice(0, 16)
                : "",
            note: t.note || "",
        });
        setFormOpen(true);
    }

    function closeFormModal() {
        if (submitting) return;
        setFormOpen(false);
        setEditingTx(null);
    }

    // ubah satu kolom form, kolom lain tetap
    function updateField(name, value) {
        setForm((prev) => ({ ...prev, [name]: value }));
    }

    // ganti jenis -> kosongkan kategori (kategori beda jenis)
    function changeType(value) {
        setForm((prev) => ({ ...prev, type: value, category_id: "" }));
    }

    // CREATE / UPDATE: kirim form sebagai FormData
    async function handleSubmit(e) {
        e.preventDefault();
        setSubmitting(true);

        if (editingTx && !navigator.onLine) {
            setToast({
                type: "error",
                message: "Edit transaksi membutuhkan koneksi internet",
            });
            setSubmitting(false);
            return;
        }

        //kalau offline, simpan ke IndexedDB
        if(!navigator.onLine){
            try {
                await saveOfflineTransaction(form);
                setToast({
                    type: "success",
                    message:
                        "Sedang offline. Transaksi disimpan sementara dan akan otomatis disinkronkan saat online.",
                });
                setFormOpen(false);
            } catch {
                setToast({
                    type: "error",
                    message: "Gagal menyimpan transaksi offline",
                });
            } finally {
                setSubmitting(false);
            }
            return;
        }

        const body = new FormData();
        body.append("wallet_id", form.wallet_id);
        body.append("category_id", form.category_id);
        body.append("type", form.type);
        body.append("amount", form.amount);
        body.append("note", form.note);
        if (form.transaction_date) {
            body.append("transaction_date", form.transaction_date);
        }

        try {
            if (editingTx) {
                // backend: POST ?id=X dengan _method=PUT (workaround multipart)
                body.append("_method", "PUT");
                await api.post(`/transactions.php?id=${editingTx.id}`, body);
            } else {
                await api.post("/transactions.php", body);
            }
            setToast({
                type: "success",
                message: editingTx
                    ? "Transaksi berhasil diperbarui"
                    : "Transaksi berhasil ditambahkan",
            });
            await Promise.all([refreshTransactions(), refreshWallets()]);
            setFormOpen(false);
            setEditingTx(null);
        } catch (err) {
            setToast({
                type: "error",
                message: err?.message || "Gagal menyimpan transaksi",
            });
        } finally {
            setSubmitting(false);
        }
    }

    // DELETE: dipanggil setelah user setuju di ConfirmModal
    async function handleDelete() {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await api.delete(`/transactions.php?id=${deleteTarget.id}`);
            setToast({
                type: "success",
                message: "Transaksi berhasil dihapus",
            });
            await Promise.all([refreshTransactions(), refreshWallets()]);
        } catch (err) {
            setToast({
                type: "error",
                message: err?.message || "Gagal menghapus transaksi",
            });
        } finally {
            setDeleting(false);
            setDeleteTarget(null);
        }
    }

    // kategori yg tampil di dropdown = sesuai jenis yg dipilih
    const visibleCategories = categories.filter((c) => c.type === form.type);

    return (
        <>
            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900">
                            Transaksi
                        </h1>
                        <p className="text-sm text-slate-500 mt-0.5">
                            Catat dan pantau seluruh pemasukan serta pengeluaran
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors cursor-pointer"
                    >
                        <Plus size={18} />
                        <span>Tambah Transaksi</span>
                    </button>
                </div>

                {loading ? (
                    <div className="space-y-3">
                        {[1, 2, 3, 4].map((n) => (
                            <div
                                key={n}
                                className="rounded-xl border border-slate-200 bg-white p-4 flex items-center justify-between animate-pulse"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-lg bg-slate-200" />
                                    <div className="space-y-2">
                                        <div className="h-4 w-32 bg-slate-200 rounded" />
                                        <div className="h-3 w-48 bg-slate-100 rounded" />
                                    </div>
                                </div>
                                <div className="h-5 w-24 bg-slate-200 rounded" />
                            </div>
                        ))}
                    </div>
                ) : transactions.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
                        <Receipt
                            size={36}
                            className="mx-auto text-slate-400 mb-3"
                        />
                        <h2 className="text-base font-semibold text-slate-800">
                            Belum ada transaksi
                        </h2>
                        <p className="text-sm text-slate-500 mt-1 mb-4">
                            Tambahkan transaksi untuk mulai mencatat arus kasmu.
                        </p>
                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors cursor-pointer"
                        >
                            <Plus size={16} />
                            <span>Tambah Transaksi</span>
                        </button>
                    </div>
                ) : (
                    <ul className="space-y-3">
                        {transactions.map((t) => {
                            const isIncome = t.type === "masuk";

                            return (
                                <li
                                    key={t.id}
                                    className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 hover:border-slate-300 transition-colors sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div
                                            className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                                                isIncome
                                                    ? "bg-emerald-50 text-emerald-600"
                                                    : "bg-red-50 text-red-600"
                                            }`}
                                        >
                                            {isIncome ? (
                                                <ArrowDownLeft size={18} />
                                            ) : (
                                                <ArrowUpRight size={18} />
                                            )}
                                        </div>

                                        <div className="min-w-0">
                                            <p className="font-semibold text-slate-900 truncate">
                                                {t.category_name}
                                            </p>
                                            <p className="text-sm text-slate-500 truncate">
                                                {formatDate(t.transaction_date)}{" "}
                                                · {t.wallet_name}
                                                {t.note ? ` · ${t.note}` : ""}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                                        <p
                                            className={`font-semibold ${
                                                isIncome
                                                    ? "text-emerald-600"
                                                    : "text-red-600"
                                            }`}
                                        >
                                            {isIncome ? "+" : "-"}
                                            {formatRupiah(t.amount)}
                                        </p>
                                        <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            onClick={() => openEditModal(t)}
                                            aria-label={`Edit transaksi ${t.category_name}`}
                                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                                        >
                                            <Pencil size={16} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setDeleteTarget(t)}
                                            aria-label={`Hapus transaksi ${t.category_name}`}
                                            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                        </div>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>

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
                                {editingTx ? "Edit Transaksi" : "Tambah Transaksi"}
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
                                    onClick={() => changeType("keluar")}
                                    className={`py-2 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                                        form.type === "keluar"
                                            ? "bg-white text-red-600 shadow-xs"
                                            : "text-slate-600 hover:text-slate-900"
                                    }`}
                                >
                                    Pengeluaran
                                </button>
                                <button
                                    type="button"
                                    onClick={() => changeType("masuk")}
                                    className={`py-2 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                                        form.type === "masuk"
                                            ? "bg-white text-emerald-600 shadow-xs"
                                            : "text-slate-600 hover:text-slate-900"
                                    }`}
                                >
                                    Pemasukan
                                </button>
                            </div>

                            <div>
                                <label
                                    htmlFor="tx-wallet"
                                    className="block text-sm font-medium text-slate-700 mb-1"
                                >
                                    Dompet
                                </label>
                                <select
                                    id="tx-wallet"
                                    value={form.wallet_id}
                                    onChange={(e) =>
                                        updateField("wallet_id", e.target.value)
                                    }
                                    required
                                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                >
                                    <option value="">Pilih dompet</option>
                                    {wallets.map((w) => (
                                        <option key={w.id} value={w.id}>
                                            {w.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="tx-category"
                                    className="block text-sm font-medium text-slate-700 mb-1"
                                >
                                    Kategori
                                </label>
                                <select
                                    id="tx-category"
                                    value={form.category_id}
                                    onChange={(e) => updateField("category_id", e.target.value)}
                                    required
                                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                                >
                                    <option value="">Pilih kategori</option>
                                    {visibleCategories.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="tx-amount"
                                    className="block text-sm font-medium text-slate-700 mb-1"
                                >
                                    Nominal
                                </label>
                                <input
                                    id="tx-amount"
                                    type="text"
                                    inputMode="decimal"
                                    value={form.amount}
                                    onChange={(e) => updateField("amount", e.target.value)}
                                    required
                                    placeholder="15000"
                                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="tx-date"
                                    className="block text-sm font-medium text-slate-700 mb-1"
                                >
                                    Tanggal (kosongkan untuk tanggal sekarang)
                                </label>
                                <input
                                    id="tx-date"
                                    type="datetime-local"
                                    value={form.transaction_date}
                                    onChange={(e) =>
                                        updateField("transaction_date", e.target.value)
                                    }
                                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="tx-note"
                                    className="block text-sm font-medium text-slate-700 mb-1"
                                >
                                    Catatan (opsional)
                                </label>
                                <input
                                    id="tx-note"
                                    type="text"
                                    maxLength={255}
                                    value={form.note}
                                    onChange={(e) => updateField("note", e.target.value)}
                                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                                />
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
                                        ? "Menyimpan..."
                                        : editingTx
                                        ? "Simpan Perubahan"
                                        : "Simpan Transaksi"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <ConfirmModal
                isOpen={deleteTarget !== null}
                title="Hapus Transaksi"
                message={
                    deleteTarget
                        ? `Hapus transaksi ${deleteTarget.category_name} sebesar ${formatRupiah(deleteTarget.amount)}? Saldo dompet akan dikembalikan.`
                        : ""
                }
                confirmText="Hapus"
                loading={deleting}
                onConfirm={handleDelete}
                onCancel={() => setDeleteTarget(null)}
            />

            <Toast toast={toast} onClose={() => setToast(null)} />
        </>
    );
}
