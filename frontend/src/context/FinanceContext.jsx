import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api from "../services/api";
import { useAuth } from "./AuthContext";

const FinanceContext = createContext(null);

export function FinanceProvider({children}){
    const { user } = useAuth();
    const [wallets, setWallets] = useState([]);
    const [categories, setCategories] = useState([]);
    const [transactions, setTransactions] = useState([]);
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
