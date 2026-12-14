import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
    LayoutDashboard,
    Wallet,
    Tag,
    ArrowLeftRight,
    LogOut,
    Menu,
    X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const navItems = [
    { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/transactions", label: "Transaksi", icon: ArrowLeftRight },
    { to: "/wallets", label: "Dompet", icon: Wallet },
    { to: "/categories", label: "Kategori", icon: Tag },
];

export default function Layout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [mobileOpen, setMobileOpen] = useState(false);

    async function handleLogout() {
        await logout();
        navigate('/login', { replace: true });
    }

    const linkClass = ({ isActive }) =>
        `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
            isActive
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
        }`

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
            {/*Header Mobile*/}
            <header className="md:hidden sticky top-0 z-30 flex items-center justify-between bg-white border-b border-slate-200 px-4 py-3">
                <span className="font-bold text-lg text-blue-600">Uangin</span>
                <button
                    type="button"
                    onClick={() => setMobileOpen((prev) => !prev)}
                    aria-label="Toggle menu"
                    className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                >
                {mobileOpen ? <X size={22} /> : <Menu size={22} />}
                </button>
            </header>

            {/* Overlay Mobile */}
            {mobileOpen && (
                <div
                    className="fixed inset-0 z-30 bg-black/40 md:hidden"
                    onClick={() => setMobileOpen(false)}
                />
            )}

            {/* Sidebar (Desktop tetap, Mobile slide-in) */}
            <aside
                className={`fixed md:static inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 md:translate-x-0 ${
                mobileOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
                <div className="p-4">
                    <div className="hidden md:flex items-center px-3 py-2 mb-6">
                        <span className="font-bold text-xl text-blue-600">Uangin</span>
                    </div>
                    <nav className="space-y-1">
                        {navItems.map(({ to, label, icon: Icon, end }) => (
                        <NavLink
                            key={to}
                            to={to}
                            end={end}
                            className={linkClass}
                            onClick={() => setMobileOpen(false)}
                        >
                            <Icon size={18} />
                            <span>{label}</span>
                        </NavLink>
                        ))}
                    </nav>
                </div>

                <div className="p-4 border-t border-slate-200">
                    <div className="px-3 py-2 mb-2">
                        <p className="text-sm font-semibold text-slate-800 truncate">
                            {user?.name}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                            {user?.email}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                    >
                        <LogOut size={18} />
                        <span>Keluar</span>
                    </button>
                </div>
            </aside>

            {/* Konten Utama */}
            <main className="flex-1 p-4 md:p-8 max-w-6xl w-full mx-auto">
                <Outlet />
            </main>
        </div>
    )
}