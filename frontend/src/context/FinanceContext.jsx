import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api from "../services/api";
import { useAuth } from "./AuthContext";
import { syncOfflineTransactions } from "../utils/offlineSync";

const CACHE_KEYS = {
    wallets: "uangin_cached_wallets",
    categories: "uangin_cached_categories",
    transactions: "uangin_cached_transactions",
};

function getCache(key) {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

function setCache(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data || []));
    } catch {

    }
}

const FinanceContext = createContext(null);

export function FinanceProvider({children}){
    const { user } = useAuth();
    const [wallets, setWallets] = useState(() => getCache(CACHE_KEYS.wallets));
const [categories, setCategories] = useState(() => getCache(CACHE_KEYS.categories));
const [transactions, setTransactions] = useState(() => getCache(CACHE_KEYS.transactions));
    const [loading, setLoading] = useState(false);
    
    const refreshWallets = useCallback(async () => {
        const res = await api.get('/wallets.php');
        const list = Array.isArray(res?.data) ? res.data : res?.data?.wallets || [];
        setWallets(list);
        return list;
    }, []);

    const refreshCategories = useCallback(async () => {
        const res = await api.get('/categories.php');
        const list = Array.isArray(res?.data) ? res.data : res?.data?.categories || [];
        setCategories(list);
        return list;
    }, []);

    const refreshTransactions = useCallback(async () => {
        const res = await api.get('/transactions.php');
        const list = Array.isArray(res?.data) ? res.data : res?.data?.transactions || [];
        setTransactions(list);
        return list;
    }, []);

    const refreshAll = useCallback(async () => {
        setLoading(true);
        try {
            await Promise.all([
                refreshWallets().catch(() => []),
                refreshCategories().catch(() => []),
                refreshTransactions().catch(() => []),
            ]);
        } finally {
            setLoading(false);
        }
    }, [refreshWallets, refreshCategories, refreshTransactions]);

    useEffect(() => {
        if(user) refreshAll();
        else {
            setWallets([]);
            setCategories([]);
            setTransactions([]);
        }
    }, [user, refreshAll]);

    useEffect(() => {
        if (!user) return;

        async function handleSync() {
            const { syncedCount } = await syncOfflineTransactions(api);
            if (syncedCount > 0) {
                await Promise.all([refreshTransactions(), refreshWallets()]);
            }
        }

        if (navigator.onLine) {
            handleSync();
        }

        window.addEventListener("online", handleSync);
        return () => window.removeEventListener("online", handleSync);
    }, [user, refreshTransactions, refreshWallets]);

    return (
        <FinanceContext.Provider
            value={{
                wallets,
                categories,
                transactions,
                loading,
                setWallets,
                setCategories,
                setTransactions,
                refreshWallets,
                refreshCategories,
                refreshTransactions,
                refreshAll,
            }}
        >
            {children}
        </FinanceContext.Provider>
    );
}

export function useFinance(){
    const ctx =  useContext(FinanceContext);
    if (!ctx) throw new Error('useFinance harus digunakan di dalam FinanceProvider');
    return ctx;
}
