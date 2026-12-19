import { createContext, useContext, useEffect, useState } from "react";
import { api } from "../services/api";

const AuthContext = createContext(null);
const USER_CACHE_KEY = "uangin_cached_user";

function getCachedUser() {
    try {
        const raw = localStorage.getItem(USER_CACHE_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

function setCachedUser(userData) {
    if (userData) {
        localStorage.setItem(USER_CACHE_KEY, JSON.stringify(userData));
    } else {
        localStorage.removeItem(USER_CACHE_KEY);
    }
}

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => getCachedUser());
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;

        async function checkSession() {
            if (!navigator.onLine) {
                if (active) {
                    setUser(getCachedUser());
                    setLoading(false);
                }
                return;
            }

            try {
                const res = await api.get("/me.php");
                const currentUser = res.data?.user || null;
                if (active) {
                    setUser(currentUser);
                    setCachedUser(currentUser);
                }
            } catch (err) {
                if (active) {
                    const status = err?.status || err?.response?.status;
                    if (status === 401 || status === 403) {
                        setUser(null);
                        setCachedUser(null);
                    } else {
                        setUser(getCachedUser());
                    }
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
        setCachedUser(loggedInUser);
        return loggedInUser;
    }

    async function register(name, email, password) {
        const res = await api.post("/register.php", { name, email, password });
        const newUser = res.data?.user || null;
        setUser(newUser);
        setCachedUser(newUser);
        return newUser;
    }

    async function logout() {
        try {
            await api.post("/logout.php");
        } finally {
            setUser(null);
            setCachedUser(null);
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