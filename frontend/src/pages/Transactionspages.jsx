import { useEffect, useState } from "react";
import api from '../services/api';

//nominal : Rpxx.xxx
function formatRupiah(amount) {
  return (
    'Rp' + new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(Number(amount) || 0)
  );
}
function formatDate(value) {
  if (!value) return '';
  return new Date(value.replace(' ', 'T')).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
export default function TransactionsPage() {
  const [transactions, setTransaction] = useState([]);//daftar dri server
  const [loading, setLoading] = useState(true);//data blm dtg
  const [error, setError] = useState('');//gagal

  async function fetchTransactions() {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/transactions.php');
      setTransaction(res.data ?? []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
         fetchTransactions();
     }, []);

     if (loading) return <p>Memuat transaksi...</p>;

     if (error) {
         return (
             <div>
                 <p className="text-red-600 mb-2">{error}</p>
                 <button
                     type="button"
                     onClick={fetchTransactions}
                     className="px-3 py-1 rounded-md border border-gray-300 cursor-pointer"
                 >
                     Coba lagi
                 </button>
             </div>
         );
     }

     return (
         <div>
             <h1 className="text-2xl font-bold mb-4">Transaksi</h1>

             {transactions.length === 0 ? (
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
                                     {t.note ? ` · ${t.note}` : ''}
                                 </p>
                             </div>
                             <p
                                 className={`font-semibold ${
                                     t.type === 'masuk' ? 'text-emerald-600' : 'text-red-600'
                                 }`}
                             >
                                 {t.type === 'masuk' ? '+' : '-'}
                                 {formatRupiah(t.amount)}
                             </p>
                         </li>
                     ))}
                 </ul>
             )}
         </div>
     );
 }
