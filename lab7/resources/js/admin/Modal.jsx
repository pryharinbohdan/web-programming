import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';

export default function Modal({
    title,
    onClose,
    busy = false,
    initialFocusRef = null,
    restoreFocusRef = null,
    children,
    footer,
}) {
    const dialogRef = useRef(null);
    const titleId = useId();

    useEffect(() => {
        const dialog = dialogRef.current;
        const previousFocused = document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;

        if (dialog && !dialog.open) {
            dialog.showModal();
        }

        if (initialFocusRef?.current instanceof HTMLElement) {
            initialFocusRef.current.focus();
        }

        return () => {
            if (dialog?.open) {
                dialog.close();
            }

            const target = restoreFocusRef?.current;
            if (target instanceof HTMLElement && document.contains(target)) {
                target.focus();
            } else if (previousFocused && document.contains(previousFocused)) {
                previousFocused.focus();
            }
        };
    }, [initialFocusRef, restoreFocusRef]);

    function handleCancel(event) {
        event.preventDefault();
        if (!busy) {
            onClose();
        }
    }

    const modalRoot = document.getElementById('modal-root');
    if (!modalRoot) {
        return null;
    }

    return createPortal(
        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            onCancel={handleCancel}
            className="admin-modal m-auto w-[calc(100%-24px)] max-w-lg rounded-2xl border border-admin-line bg-admin-surface p-0 text-admin-ink shadow-2xl"
        >
            <div className="flex max-h-[90dvh] flex-col">
                <header className="flex shrink-0 items-center justify-between gap-4 border-b border-admin-line px-5 py-4">
                    <h2 id={titleId} className="text-lg font-semibold text-admin-ink">
                        {title}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={busy}
                        aria-label="Закрити вікно"
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-admin-line text-admin-muted transition hover:bg-admin-track hover:text-admin-ink disabled:cursor-not-allowed disabled:opacity-45"
                    >
                        <span aria-hidden="true">✕</span>
                    </button>
                </header>

                <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
                    {children}
                </div>

                {footer && (
                    <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2.5 border-t border-admin-line bg-admin-canvas/60 px-5 py-3.5">
                        {footer}
                    </footer>
                )}
            </div>
        </dialog>,
        modalRoot,
    );
}