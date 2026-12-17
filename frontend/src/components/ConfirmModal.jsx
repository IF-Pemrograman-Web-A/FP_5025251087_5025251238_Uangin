import { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';

export default function ConfirmModal({
    isOpen,
    title = 'Konfirmasi',
    message = 'Apakah Anda yakin ingin melanjutkan tindakan ini?',
    confirmText = 'Hapus',
    cancelText = 'Batal',
    variant = 'danger',
    loading = false,
    onConfirm,
    onCancel
}) {
    useEffect(() => {
        if (!isOpen) return;

        function handleKeyDown(e) {
            if (loading) return;

            if (e.key === 'Escape') {
                e.preventDefault();
                onCancel?.();
            } else
            if (e.key === 'Enter') {
                e.preventDefault();
                onConfirm?.();
            }
        }

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, loading, onCancel, onConfirm]);
    
    if (!isOpen) return null;

    const confirmBtnClass =
        variant === 'danger'
            ? 'bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white'
            : 'bg-blue-600 hover:bg-blue-700 disabled:bg-blue-500 text-white';
    
    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-blac/50"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-modal-title"
            onClick={() => !loading && onCancel?.()}
        >
            <div
                className="w=full max-w-md bg-white rounded-2xl shadow-lg border border-slate-200 p-6"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                        {variant === 'danger' && (
                            <div className="p-2 rounded-full bg-red-50 text-red-600 shrink-0">
                                <AlertTriangle size={20} />
                            </div>
                        )}
                        <div>
                            <h2
                                id="confirm-modal-title"
                                className="text-base font-semibold text-slate-900"
                            >
                                {title}
                            </h2>
                            <p className="text-sm text-slate-600 mt-1">{message}</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        disabled={loading}
                        onClick={onCancel}
                        aria-label="Tutup modal"
                        className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                    >
                        <X size={18} />
                    </button>
                </div>
                <div className="flex items-center justify-end gap-2 mt-6">
                    <button
                        type="button"
                        disabled={loading}
                        onClick={onCancel}
                        className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                    >
                        {cancelText}
                    </button>
                    <button
                        type="button"
                        disabled={loading}
                        onClick={onConfirm}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${confirmBtnClass}`}
                    >
                        {loading ? 'Memproses...' : confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
}