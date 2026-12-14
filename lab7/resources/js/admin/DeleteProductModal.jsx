import { useRef } from 'react';
import Modal from './Modal';

export default function DeleteProductModal({
    product,
    busy = false,
    error = '',
    requiresLogin = false,
    restoreFocusRef,
    onCancel,
    onConfirm,
}) {
    const cancelButtonRef = useRef(null);

    if (!product) {
        return null;
    }

    return (
        <Modal
            title="Видалити товар"
            onClose={onCancel}
            busy={busy}
            initialFocusRef={cancelButtonRef}
            restoreFocusRef={restoreFocusRef}
            footer={
                <>
                    <button
                        ref={cancelButtonRef}
                        type="button"
                        onClick={onCancel}
                        disabled={busy}
                        className="cursor-pointer rounded-xl border border-admin-line bg-admin-surface px-4 py-2 text-xs font-bold text-admin-ink transition hover:bg-admin-track disabled:cursor-not-allowed disabled:opacity-45"
                    >
                        Скасувати
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={busy}
                        className="cursor-pointer rounded-xl bg-red-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {busy ? 'Видалення…' : 'Видалити'}
                    </button>
                </>
            }
        >
            <div className="space-y-3 text-sm text-admin-ink">
                {error && (
                    <div
                        role="alert"
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
                    >
                        <span>{error}</span>
                        {requiresLogin && (
                            <a href="/login" className="font-semibold underline">
                                Увійти знову
                            </a>
                        )}
                    </div>
                )}

                <p>
                    Ви дійсно хочете видалити позицію{' '}
                    <strong className="font-semibold">«{product.title}»</strong>?
                </p>
                <p className="text-xs text-admin-muted">
                    Запис буде видалено з каталогу без можливості відновлення.
                </p>
            </div>
        </Modal>
    );
}
