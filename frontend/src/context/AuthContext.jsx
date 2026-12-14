import { createContext, useContext, useEffect, useState } from "react";
import { api } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        async function checkSession() {
            try {
                const res = await api.get("/me.php");
                if (active) {
                    setUser(res.data?.user);
                }
            } catch {
                if (active) {
                    setUser(null);
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        checkSession();

        return () => {
            active = false;
        };
    }, []);

    async function login(email, password) {
        const res = await api.post("/login.php", { email, password });
        const loggedInUser = res.data?.user || null;
        setUser(loggedInUser);
        return loggedInUser;
    }

    async function register(name, email, password) {
        const res = await api.post("/register.php", { name, email, password });
        const newUser = res.data?.user || null;
        setUser(newUser);
        return newUser;
    }

    async function logout() {
        try {
            await api.post("/logout.php");
        } finally {
            setUser(null);
        }
    }

    return (
        <AuthContext.Provider value={{ user, loading, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth harus digunakan di dalam AuthProvider");
    }
    return context;
}