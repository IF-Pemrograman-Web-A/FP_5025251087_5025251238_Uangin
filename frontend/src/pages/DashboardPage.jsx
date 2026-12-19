import { useEffect, useState } from "react";
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Legend,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import api from "../services/api";
import Toast from "../components/Toast";

const FALLBACK_COLORS = [
    "#2563eb",
    "#10b981",
    "#f59e0b",
    "#ef4444",
    "#8b5cf6",
    "#06b6d4",
    "#ec4899",
    "#64748b",
];

const EMPTY_FILTERS = { wallet_id: "", start_date: "", end_date: "" };

// nominal : Rpxx.xxx
function formatRupiah(amount) {
    return (
        "Rp" +
        new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(
            Number(amount) || 0,
        )
    );
}

// sumbu Y diringkas: 15000 -> "15 rb"
function formatCompact(value) {
    return new Intl.NumberFormat("id-ID", { notation: "compact" }).format(
        value,
    );
}

function formatMonth(value) {
    return new Date(`${value}-01T00:00:00`).toLocaleDateString("id-ID", {
        month: "short",
        year: "numeric",
    });
}

function formatDay(value) {
    return new Date(`${value}T00:00:00`).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
    });
}

function SummaryCard({ label, value, valueClass }) {
    return (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-sm text-slate-500">{label}</p>
            <p className={`mt-1 text-xl font-bold ${valueClass}`}>
                {formatRupiah(value)}
            </p>
        </div>
    );
}

function ChartCard({ title, children }) {
    return (
        <section className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="mb-3 text-base font-semibold text-slate-800">
                {title}
            </h2>
            {children}
        </section>
    );
}

// dua batang: pemasukan dan pengeluaran (dipakai untuk per bulan dan per hari)
function IncomeExpenseChart({ data, xKey, formatX }) {
    return (
        <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey={xKey} tickFormatter={formatX} fontSize={12} />
                    <YAxis tickFormatter={formatCompact} fontSize={12} width={48} />
                    <Tooltip
                        formatter={(v) => formatRupiah(v)}
                        labelFormatter={formatX}
                    />
                    <Legend />
                    <Bar dataKey="income" name="Pemasukan" fill="#10b981" />
                    <Bar dataKey="expense" name="Pengeluaran" fill="#ef4444" />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}

export default function DashboardPage() {
    const [summary, setSummary] = useState(null); //data dari summary.php
    const [wallets, setWallets] = useState([]); //isi dropdown filter dompet
    const [filters, setFilters] = useState(EMPTY_FILTERS);
    const [categoryType, setCategoryType] = useState("keluar"); //pie: keluar/masuk
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState(null);

    const dateError =
        filters.start_date !== "" &&
        filters.end_date !== "" &&
        filters.start_date > filters.end_date;

    // ambil dompet sekali untuk dropdown filter
    useEffect(() => {
        let cancelled = false;
        api.get("/wallets.php")
            .then((res) => {
                if (!cancelled) setWallets(res.data?.wallets ?? []);
            })
            .catch(() => {
                // dropdown kosong saja, ringkasan tetap bisa tampil
            });
        return () => {
            cancelled = true;
        };
    }, []);

    // ambil ringkasan setiap filter berubah
    useEffect(() => {
        if (dateError) return undefined;

        let cancelled = false;
        const params = new URLSearchParams();
        Object.entries(filters).forEach(([key, value]) => {
            if (value) params.set(key, value);
        });
        const query = params.toString();

        api.get(`/summary.php${query ? `?${query}` : ""}`)
            .then((res) => {
                if (!cancelled) setSummary(res.data);
            })
            .catch((err) => {
                if (!cancelled) {
                    setToast({
                        type: "error",
                        message: err?.message || "Gagal memuat ringkasan",
                    });
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [filters, dateError]);

    // ubah satu filter (loading dinyalakan di sini, bukan di effect)
    function updateFilter(name, value) {
        setLoading(true);
        setFilters((prev) => ({ ...prev, [name]: value }));
    }

    function resetFilters() {
        setLoading(true);
        setFilters(EMPTY_FILTERS);
    }

    const hasFilter = Object.values(filters).some((v) => v !== "");

    const categoryData = (summary?.by_category ?? [])
        .filter((c) => c.type === categoryType)
        .map((c, i) => ({
            ...c,
            fill: c.color || FALLBACK_COLORS[i % FALLBACK_COLORS.length],
        }));

    const isEmpty =
        summary !== null &&
        summary.by_month.length === 0 &&
        summary.by_category.length === 0;

    return (
        <>
            <div className="space-y-4">
                <h1 className="text-2xl font-bold">Dashboard</h1>

                <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-end">
                    <div className="flex-1">
                        <label
                            htmlFor="dash-wallet"
                            className="mb-1 block text-sm font-medium text-slate-700"
                        >
                            Dompet
                        </label>
                        <select
                            id="dash-wallet"
                            value={filters.wallet_id}
                            onChange={(e) =>
                                updateFilter("wallet_id", e.target.value)
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
                        >
                            <option value="">Semua dompet</option>
                            {wallets.map((w) => (
                                <option key={w.id} value={w.id}>
                                    {w.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="flex-1">
                        <label
                            htmlFor="dash-start"
                            className="mb-1 block text-sm font-medium text-slate-700"
                        >
                            Dari tanggal
                        </label>
                        <input
                            id="dash-start"
                            type="date"
                            value={filters.start_date}
                            onChange={(e) =>
                                updateFilter("start_date", e.target.value)
                            }
                            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                        />
                    </div>
                    <div className="flex-1">
                        <label
                            htmlFor="dash-end"
                            className="mb-1 block text-sm font-medium text-slate-700"
                        >
                            Sampai tanggal
                        </label>
                        <input
                            id="dash-end"
                            type="date"
                            value={filters.end_date}
                            onChange={(e) =>
                                updateFilter("end_date", e.target.value)
                            }
                            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                        />
                    </div>
                    {hasFilter && (
                        <button
                            type="button"
                            onClick={resetFilters}
                            className="cursor-pointer rounded-lg border border-slate-400 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                        >
                            Reset
                        </button>
                    )}
                </div>

                {dateError && (
                    <p role="alert" className="text-sm text-red-600">
                        Tanggal awal tidak boleh lebih besar dari tanggal akhir
                    </p>
                )}

                {loading || summary === null ? (
                    <p>Memuat ringkasan...</p>
                ) : (
                    <>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <SummaryCard
                                label="Total Saldo"
                                value={summary.total_balance}
                                valueClass="text-slate-900"
                            />
                            <SummaryCard
                                label="Total Pemasukan"
                                value={summary.total_income}
                                valueClass="text-emerald-600"
                            />
                            <SummaryCard
                                label="Total Pengeluaran"
                                value={summary.total_expense}
                                valueClass="text-red-600"
                            />
                        </div>

                        {isEmpty ? (
                            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                                Belum ada data transaksi untuk ditampilkan
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                                <ChartCard title="Per kategori">
                                    <div className="mb-3 flex gap-2">
                                        {[
                                            ["keluar", "Pengeluaran"],
                                            ["masuk", "Pemasukan"],
                                        ].map(([value, label]) => (
                                            <button
                                                key={value}
                                                type="button"
                                                aria-pressed={
                                                    categoryType === value
                                                }
                                                onClick={() =>
                                                    setCategoryType(value)
                                                }
                                                className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium ${
                                                    categoryType === value
                                                        ? "bg-blue-600 text-white"
                                                        : "border border-slate-300 text-slate-700 hover:bg-slate-50"
                                                }`}
                                            >
                                                {label}
                                            </button>
                                        ))}
                                    </div>
                                    {categoryData.length === 0 ? (
                                        <p className="py-10 text-center text-sm text-slate-500">
                                            Belum ada data untuk jenis ini
                                        </p>
                                    ) : (
                                        <div className="h-64">
                                            <ResponsiveContainer
                                                width="100%"
                                                height="100%"
                                            >
                                                <PieChart>
                                                    <Pie
                                                        data={categoryData}
                                                        dataKey="total"
                                                        nameKey="name"
                                                        outerRadius={90}
                                                    >
                                                        {categoryData.map(
                                                            (c) => (
                                                                <Cell
                                                                    key={c.id}
                                                                    fill={
                                                                        c.fill
                                                                    }
                                                                />
                                                            ),
                                                        )}
                                                    </Pie>
                                                    <Tooltip
                                                        formatter={(v) =>
                                                            formatRupiah(v)
                                                        }
                                                    />
                                                    <Legend />
                                                </PieChart>
                                            </ResponsiveContainer>
                                        </div>
                                    )}
                                </ChartCard>

                                <ChartCard title="Per bulan">
                                    <IncomeExpenseChart
                                        data={summary.by_month}
                                        xKey="month"
                                        formatX={formatMonth}
                                    />
                                </ChartCard>

                                <div className="lg:col-span-2">
                                    <ChartCard
                                        title={
                                            filters.start_date ||
                                            filters.end_date
                                                ? "Per hari"
                                                : "Per hari (30 hari terakhir)"
                                        }
                                    >
                                        {summary.by_day.length === 0 ? (
                                            <p className="py-10 text-center text-sm text-slate-500">
                                                Belum ada transaksi pada
                                                rentang ini
                                            </p>
                                        ) : (
                                            <IncomeExpenseChart
                                                data={summary.by_day}
                                                xKey="day"
                                                formatX={formatDay}
                                            />
                                        )}
                                    </ChartCard>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>

            <Toast toast={toast} onClose={() => setToast(null)} />
        </>
    );
}
