import { useEffect } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

const styles = {
    successs: {
        container: 'bg-emerald-50 border-emerald-200 text-emerald-800',
        icon: CheckCircle2,
        iconColor: 'text-emerald-600',
    },
    error: {
        container: 'bg-red-50 border-red-200 text-red-800',
        icon: AlertCircle,
        iconColor: 'text-red-600',
    },
    info: {
        container: 'bg-blue-50 border-blue-200 text-blue-800',
        icon: Info,
        iconColor: 'text-blue-600',
    },
};

export default function Toast({ toast, onClose, duration = 3500}) {
    useEffect(() => {
        if (!toast) return;

        const timer = setTimeout(() => {
            onClose?.();
        }, duration);

        return () => clearTimeout(timer);
    }, [toast, duration, onClose]);

    if (!toast?.message) return null

    const variant = styles[toast.type] || styles.info;
    const Icon = variant.icon;

    return (
        <div
            role="status"
            aria-live="polite"
            className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 maax-w-sm w-full px-4 py-3 rounded-xl border shadow-md ${variant.container}`}
        >
            <Icon size={20} className={`shrink-0 ${variant.iconColor}`} />
            <p className="text-sm font-medium flex-1">{toast.message}</p>
            <button
                type="button"
                onClick={onClose}
                aria-label="Tutup notifikasi"
                className="p-1 rounded-md hover:bg-black/5 cursor-pointer shrink-0"
            >
                <X size={16} />
            </button>
        </div>
    );
}