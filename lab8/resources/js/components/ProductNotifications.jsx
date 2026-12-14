import { useEffect, useId, useRef, useState } from 'react';
import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

function sanitizeProductUrl(rawUrl) {
    if (typeof rawUrl !== 'string' || rawUrl.trim() === '') {
        return null;
    }

    try {
        const parsed = new URL(rawUrl, window.location.origin);
        const isHttp = parsed.protocol === 'http:' || parsed.protocol === 'https:';
        const isSameOrigin = parsed.origin === window.location.origin;
        const isCatalogPath = parsed.pathname.startsWith('/catalog/');

        if (!isHttp || !isSameOrigin || !isCatalogPath) {
            return null;
        }

        return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    } catch {
        return null;
    }
}

export default function ProductNotifications() {
    const [notifications, setNotifications] = useState([]);
    const [isOpen, setIsOpen] = useState(false);
    const rootRef = useRef(null);
    const panelId = useId();

    useEffect(() => {
        const key = import.meta.env.VITE_PUSHER_APP_KEY;
        const cluster = import.meta.env.VITE_PUSHER_APP_CLUSTER;

        if (!key || !cluster) {
            return undefined;
        }

        if (import.meta.env.DEV) {
            Pusher.logToConsole = true;
        }

        window.Pusher = Pusher;

        const echo = new Echo({
            broadcaster: 'pusher',
            key,
            cluster,
            forceTLS: true,
        });

        const channel = echo.channel('products');

        const handleProductCreated = (event) => {
            const id = Number(event?.id);
            const title = typeof event?.title === 'string' ? event.title.trim() : '';
            const safeUrl = sanitizeProductUrl(event?.url);

            if (!Number.isFinite(id) || !title || !safeUrl) {
                return;
            }

            setNotifications((prev) => {
                if (prev.some((item) => item.id === id)) {
                    return prev;
                }
                return [{ id, title, url: safeUrl }, ...prev];
            });
        };

        channel.listen('.product.created', handleProductCreated);

        return () => {
            channel.stopListening('.product.created', handleProductCreated);
            echo.leave('products');
            echo.disconnect();
        };
    }, []);

    useEffect(() => {
        if (!isOpen) {
            return undefined;
        }

        function handleKeyDown(event) {
            if (event.key === 'Escape') {
                setIsOpen(false);
            }
        }

        function handleClickOutside(event) {
            if (rootRef.current && !rootRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        }

        document.addEventListener('keydown', handleKeyDown);
        document.addEventListener('mousedown', handleClickOutside);

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    const count = notifications.length;

    return (
        <div
            ref={rootRef}
            className={`notification-menu ${isOpen ? 'notification-menu--open' : ''}`}
        >
            <button
                type="button"
                className="notification-menu__trigger"
                aria-expanded={isOpen}
                aria-controls={panelId}
                aria-label={`Сповіщення про нові товари (${count})`}
                onClick={() => setIsOpen((prev) => !prev)}
            >
                <svg
                    className="notification-menu__icon"
                    viewBox="0 0 24 24"
                    width="20"
                    height="20"
                    aria-hidden="true"
                >
                    <path
                        d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"
                        fill="none"
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="1.8"
                    />
                </svg>
                <span className="notification-menu__badge" data-notification-count>
                    {count}
                </span>
            </button>

            {isOpen && (
                <div id={panelId} className="notification-menu__panel">
                    <div className="notification-menu__header">
                        <div>
                            <p className="notification-menu__eyebrow">Оновлення каталогу</p>
                            <h2 className="notification-menu__title">Нові товари</h2>
                        </div>
                        {count > 0 && (
                            <button
                                type="button"
                                className="notification-menu__clear"
                                onClick={() => setNotifications([])}
                            >
                                Очистити
                            </button>
                        )}
                    </div>

                    {count === 0 ? (
                        <p className="notification-menu__empty">
                            Нових товарів поки не надходило.
                        </p>
                    ) : (
                        <ul className="notification-menu__list" aria-live="polite">
                            {notifications.map((item) => (
                                <li
                                    key={item.id}
                                    className="notification-menu__item notification-menu__item--unread notification-menu__product-item"
                                >
                                    <span className="notification-menu__dot" aria-hidden="true" />
                                    <div>
                                        <strong>{item.title}</strong>
                                        <p>
                                            <a
                                                className="notification-menu__product-link"
                                                href={item.url}
                                            >
                                                Відкрити картку товару →
                                            </a>
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
}
