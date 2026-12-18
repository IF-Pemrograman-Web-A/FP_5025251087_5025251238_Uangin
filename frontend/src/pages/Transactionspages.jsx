import { useEffect, useState } from "react";
import api from "../services/api";
import Toast from "../components/Toast";
import ConfirmModal from "../components/ConfirmModal";
import { Trash2 } from "lucide-react";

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
    const [transactions, setTransaction] = useState([]); //daftar dri server
    const [wallets, setWallets] = useState([]); //isi dropdown dompet
    const [categories, setCategories] = useState([]); //isi dropdown kategori
    const [loading, setLoading] = useState(true); //data blm dtg
    const [toast, setToast] = useState(null); //pesan sukses/gagal (gantikan error)

    const [formOpen, setFormOpen] = useState(false); //modal form tampil/tidak
    const [form, setForm] = useState(EMPTY_FORM); //isian form
    const [submitting, setSubmitting] = useState(false); //lagi kirim data

    const [deleteTarget, setDeleteTarget] = useState(null); //transaksi yg mau dihapus
    const [deleting, setDeleting] = useState(false); //lagi proses hapus

    // READ: ambil daftar transaksi dari server
    async function fetchTransactions() {
        setLoading(true);
        try {
            const res = await api.get("/transactions.php");
            setTransaction(res.data ?? []);
        } catch (err) {
            setToast({
                type: "error",
                message: err?.message || "Gagal memuat transaksi",
            });
        } finally {
            setLoading(false);
        }
    }

    // ambil dompet + kategori untuk dropdown form
    async function fetchOptions() {
        try {
            const [w, c] = await Promise.all([
                api.get("/wallets.php"),
                api.get("/categories.php"),
            ]);
            setWallets(w.data?.wallets ?? []);
            setCategories(c.data?.categories ?? []);
        } catch (err) {
            setToast({
                type: "error",
                message: err?.message || "Gagal memuat dompet dan kategori",
            });
        }
    }

    useEffect(() => {
        // oxlint-disable-next-line react/set-state-in-effect
        fetchTransactions();
        fetchOptions();
    }, []);

    function openCreateModal() {
        setForm(EMPTY_FORM);
        setFormOpen(true);
    }

    function closeFormModal() {
        if (submitting) return;
        setFormOpen(false);
    }

    // ubah satu kolom form, kolom lain tetap
    function updateField(name, value) {
        setForm((prev) => ({ ...prev, [name]: value }));
    }

    // ganti jenis -> kosongkan kategori (kategori beda jenis)
    function changeType(value) {
        setForm((prev) => ({ ...prev, type: value, category_id: "" }));
    }

    // CREATE: kirim form sebagai FormData
    async function handleSubmit(e) {
        e.preventDefault();
        setSubmitting(true);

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
            await api.post("/transactions.php", body);
            setToast({
                type: "success",
                message: "Transaksi berhasil ditambahkan",
            });
            setFormOpen(false);
            fetchTransactions();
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
            fetchTransactions();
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
            <div>
                <div className="flex items-center justify-between mb-4">
                    <h1 className="text-2xl font-bold">Transaksi</h1>
                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium cursor-pointer"
                    >
                        + Tambah Transaksi
                    </button>
                </div>

                {loading ? (
                    <p>Memuat transaksi...</p>
                ) : transactions.length === 0 ? (
                    <p>Belum ada transaksi.</p>
                ) : (
                    <ul className="space-y-2">
                        {transactions.map((t) => (
                            <li
                                key={t.id}
                                className="flex flex-col gap-1 rounded-xl border border-gray-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                            >
                                <div>
                                    <p className="font-medium">{t.category_name}</p>
                                    <p className="text-sm text-gray-500">
                                        {formatDate(t.transaction_date)} · {t.wallet_name}
                                        {t.note ? ` · ${t.note}` : ""}
                                    </p>
                                </div>
                                <div className="flex items-center gap-3">
                                    <p
                                        className={`font-semibold ${t.type === "masuk" ? "text-emerald-600" : "text-red-600"
                                            }`}
                                    >
                                        {t.type === "masuk" ? "+" : "-"}
                                        {formatRupiah(t.amount)}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => setDeleteTarget(t)}
                                        aria-label={`Hapus transaksi ${t.category_name}`}
                                        className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </li>
                        ))}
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
                        <h2 className="text-lg font-semibold text-slate-900 mb-4">
                            Tambah Transaksi
                        </h2>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label
                                    htmlFor="tx-type"
                                    className="block text-sm font-medium text-slate-700 mb-1"
                                >
                                    Jenis
                                </label>
                                <select
                                    id="tx-type"
                                    value={form.type}
                                    onChange={(e) => changeType(e.target.value)}
                                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                                >
                                    <option value="keluar">Pengeluaran</option>
                                    <option value="masuk">Pemasukan</option>
                                </select>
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
                                    onChange={(e) => updateField("wallet_id", e.target.value)}
                                    required
                                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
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
                                    Tanggal (kosongkan untuk sekarang)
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
                                    className="px-4 py-2 rounded-lg border border-slate-400 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium cursor-pointer"
                                >
                                    {submitting ? "Menyimpan..." : "Simpan"}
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
