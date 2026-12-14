import { useEffect, useRef, useState } from 'react';
import { ApiError, mutateJson, requestJson } from './api';
import DeleteProductModal from './DeleteProductModal';
import Modal from './Modal';
import ProductForm from './ProductForm';
import RequestMessage from './RequestMessage';

const EMPTY_PRODUCT = {
    title: '',
    slug: '',
    category_id: '',
    price: '',
};
const PRODUCT_FORM_ID = 'product-modal-form';

function ProductRow({ product, onEdit, onDelete }) {
    const formattedPrice = Number(product.price).toLocaleString('uk-UA', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });

    return (
        <tr className="border-b border-admin-line transition-colors last:border-b-0 hover:bg-admin-canvas">
            <td className="w-16 px-4 py-3 font-mono text-xs tabular-nums text-admin-muted">
                {product.id}
            </td>
            <td className="px-4 py-3 font-medium text-admin-ink">{product.title}</td>
            <td className="px-4 py-3 text-admin-muted">{product.category ?? '—'}</td>
            <td className="px-4 py-3">
                <span className="inline-flex rounded-full bg-admin-track px-2.5 py-0.5 text-xs font-semibold text-admin-ink">
                    {product.operation}
                </span>
            </td>
            <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-admin-ink">
                {formattedPrice} {product.currency}
            </td>
            <td className="whitespace-nowrap px-4 py-3 text-right">
                <div className="inline-flex gap-2">
                    <button
                        type="button"
                        onClick={(event) => onEdit(product, event.currentTarget)}
                        className="cursor-pointer rounded-lg border border-admin-line bg-admin-surface px-3 py-1.5 text-xs font-bold text-admin-ink transition hover:bg-admin-track"
                    >
                        Редагувати
                    </button>
                    <button
                        type="button"
                        onClick={(event) => onDelete(product, event.currentTarget)}
                        className="cursor-pointer rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 transition hover:bg-red-100"
                    >
                        Видалити
                    </button>
                </div>
            </td>
        </tr>
    );
}

function Pagination({ meta, onPageChange }) {
    if (!meta) {
        return null;
    }

    const currentPage = meta.current_page ?? 1;
    const lastPage = meta.last_page ?? 1;

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-admin-line px-5 py-3.5 text-sm text-admin-muted">
            <span>
                Сторінка <strong className="text-admin-ink">{currentPage}</strong> з{' '}
                <strong className="text-admin-ink">{lastPage}</strong> (усього {meta.total ?? 0})
            </span>
            <div className="flex gap-2">
                <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => onPageChange(currentPage - 1)}
                    className="cursor-pointer rounded-lg border border-admin-line bg-admin-surface px-3 py-1.5 text-xs font-bold text-admin-ink transition hover:bg-admin-track disabled:cursor-default disabled:opacity-45"
                >
                    ← Назад
                </button>
                <button
                    type="button"
                    disabled={currentPage >= lastPage}
                    onClick={() => onPageChange(currentPage + 1)}
                    className="cursor-pointer rounded-lg border border-admin-line bg-admin-surface px-3 py-1.5 text-xs font-bold text-admin-ink transition hover:bg-admin-track disabled:cursor-default disabled:opacity-45"
                >
                    Далі →
                </button>
            </div>
        </div>
    );
}

export default function ProductIndex() {
    const [page, setPage] = useState(1);
    const [products, setProducts] = useState([]);
    const [meta, setMeta] = useState(null);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [errorStatus, setErrorStatus] = useState(null);
    const [reloadKey, setReloadKey] = useState(0);

    const [formMode, setFormMode] = useState(null); // null | 'create' | 'edit'
    const [editingId, setEditingId] = useState(null);
    const [values, setValues] = useState(EMPTY_PRODUCT);
    const [fieldErrors, setFieldErrors] = useState({});
    const [generalError, setGeneralError] = useState('');
    const [generalRequiresLogin, setGeneralRequiresLogin] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleteError, setDeleteError] = useState('');
    const [deleteRequiresLogin, setDeleteRequiresLogin] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const [refreshError, setRefreshError] = useState('');

    const submittingRef = useRef(false);
    const deletingRef = useRef(false);
    const pendingMutationNoticeRef = useRef('');
    const headingRef = useRef(null);
    const restoreFocusRef = useRef(null);

    useEffect(() => {
        const controller = new AbortController();

        async function loadCategories() {
            try {
                const payload = await requestJson('/api/categories', controller.signal);
                if (!controller.signal.aborted) {
                    setCategories(Array.isArray(payload.data) ? payload.data : []);
                }
            } catch {
                // Якщо список категорій не завантажився, селект лишається порожнім,
                // а помилка завантаження товарів покаже стан помилки або 401/403.
            }
        }

        loadCategories();

        return () => controller.abort();
    }, [reloadKey]);

    useEffect(() => {
        const controller = new AbortController();

        async function loadProducts() {
            setLoading(true);
            setError('');
            setErrorStatus(null);

            try {
                const payload = await requestJson(`/api/products?page=${page}`, controller.signal);

                if (controller.signal.aborted) {
                    return;
                }

                const items = Array.isArray(payload.data) ? payload.data : [];
                const lastPage = payload.meta?.last_page ?? 1;

                if (page > lastPage) {
                    setPage(Math.max(1, lastPage));
                    return;
                }

                if (items.length === 0 && page > 1) {
                    setPage(page - 1);
                    return;
                }

                setProducts(items);
                setMeta(payload.meta ?? null);
                setRefreshError('');
                pendingMutationNoticeRef.current = '';
            } catch (err) {
                if (controller.signal.aborted || err.name === 'AbortError') {
                    return;
                }

                if (err instanceof ApiError) {
                    setErrorStatus(err.status);
                    if (err.status === 401) {
                        setError('Сесія закінчилася. Потрібен повторний вхід.');
                    } else if (err.status === 403) {
                        setError('Недостатньо прав для перегляду списку товарів.');
                    } else if (pendingMutationNoticeRef.current) {
                        setRefreshError(
                            `${pendingMutationNoticeRef.current} Але не вдалося оновити список: ${err.message}`,
                        );
                    } else {
                        setError(err.message || 'Не вдалося завантажити позиції каталогу.');
                    }
                } else if (pendingMutationNoticeRef.current) {
                    setRefreshError(
                        `${pendingMutationNoticeRef.current} Але не вдалося оновити список: ${err.message}`,
                    );
                } else {
                    setError(err.message || 'Не вдалося завантажити позиції каталогу.');
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        loadProducts();

        return () => controller.abort();
    }, [page, reloadKey]);

    function openCreate(triggerElement) {
        restoreFocusRef.current = triggerElement ?? null;
        setFormMode('create');
        setEditingId(null);
        setValues(EMPTY_PRODUCT);
        setFieldErrors({});
        setGeneralError('');
        setGeneralRequiresLogin(false);
    }

    function openEdit(product, triggerElement) {
        restoreFocusRef.current = triggerElement ?? null;
        setFormMode('edit');
        setEditingId(product.id);
        setValues({
            title: product.title ?? '',
            slug: product.slug ?? '',
            category_id: product.category_id !== null && product.category_id !== undefined
                ? String(product.category_id)
                : '',
            price: product.price !== null && product.price !== undefined
                ? String(product.price)
                : '',
        });
        setFieldErrors({});
        setGeneralError('');
        setGeneralRequiresLogin(false);
    }

    function closeFormModal({ force = false } = {}) {
        if (isSubmitting && !force) {
            return;
        }
        setFormMode(null);
        setEditingId(null);
        setValues(EMPTY_PRODUCT);
        setFieldErrors({});
        setGeneralError('');
        setGeneralRequiresLogin(false);
    }

    function handleFieldChange(field, value) {
        setValues((prev) => ({ ...prev, [field]: value }));
        setFieldErrors((prev) => {
            if (!prev[field]) {
                return prev;
            }
            const next = { ...prev };
            delete next[field];
            return next;
        });
    }

    async function handleFormSubmit(event) {
        event.preventDefault();
        if (submittingRef.current) {
            return;
        }

        submittingRef.current = true;
        setIsSubmitting(true);
        setFieldErrors({});
        setGeneralError('');
        setGeneralRequiresLogin(false);

        const isEdit = formMode === 'edit' && editingId !== null;
        const url = isEdit ? `/api/products/${editingId}` : '/api/products';
        const method = isEdit ? 'PATCH' : 'POST';

        try {
            await mutateJson(url, {
                method,
                body: {
                    title: values.title.trim(),
                    slug: values.slug.trim(),
                    category_id: Number(values.category_id),
                    price: Number(values.price),
                },
            });

            pendingMutationNoticeRef.current = isEdit
                ? 'Товар оновлено.'
                : 'Товар створено.';
            closeFormModal({ force: true });
            setReloadKey((prev) => prev + 1);
        } catch (err) {
            if (err instanceof ApiError) {
                if (err.status === 401) {
                    setGeneralError('Сесія закінчилася. Потрібен повторний вхід.');
                    setGeneralRequiresLogin(true);
                } else if (err.status === 403) {
                    setGeneralError('Недостатньо прав для цієї операції.');
                } else if (err.status === 422) {
                    setFieldErrors(err.errors);
                    setGeneralError(err.message || 'Перевірте коректність заповнених полів.');
                } else {
                    setGeneralError(err.message || 'Не вдалося зберегти товар.');
                }
            } else {
                setGeneralError(err.message || 'Не вдалося зберегти товар.');
            }
        } finally {
            submittingRef.current = false;
            setIsSubmitting(false);
        }
    }

    function openDelete(product, triggerElement) {
        restoreFocusRef.current = triggerElement ?? null;
        setDeleteTarget(product);
        setDeleteError('');
        setDeleteRequiresLogin(false);
    }

    function closeDeleteModal({ force = false } = {}) {
        if (isDeleting && !force) {
            return;
        }
        setDeleteTarget(null);
        setDeleteError('');
        setDeleteRequiresLogin(false);
    }

    async function handleConfirmDelete() {
        if (deletingRef.current || !deleteTarget) {
            return;
        }

        deletingRef.current = true;
        setIsDeleting(true);
        setDeleteError('');
        setDeleteRequiresLogin(false);

        try {
            await mutateJson(`/api/products/${deleteTarget.id}`, {
                method: 'DELETE',
            });

            restoreFocusRef.current = headingRef.current;
            pendingMutationNoticeRef.current = 'Товар видалено.';
            closeDeleteModal({ force: true });
            setReloadKey((prev) => prev + 1);
        } catch (err) {
            if (err instanceof ApiError) {
                if (err.status === 401) {
                    setDeleteError('Сесія закінчилася. Потрібен повторний вхід.');
                    setDeleteRequiresLogin(true);
                } else if (err.status === 403) {
                    setDeleteError('Недостатньо прав для видалення товару.');
                } else {
                    setDeleteError(err.message || 'Не вдалося видалити товар.');
                }
            } else {
                setDeleteError(err.message || 'Не вдалося видалити товар.');
            }
        } finally {
            deletingRef.current = false;
            setIsDeleting(false);
        }
    }

    if (loading && products.length === 0) {
        return <RequestMessage status="loading" message="Завантаження…" />;
    }

    if (error && products.length === 0) {
        return (
            <RequestMessage
                status="error"
                message={error}
                showLoginLink={errorStatus === 401}
                onRetry={errorStatus === 403 ? undefined : () => setReloadKey((prev) => prev + 1)}
            />
        );
    }

    return (
        <>
            <section className="overflow-hidden rounded-2xl border border-admin-line bg-admin-surface">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-admin-line px-5 py-4">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <h2
                            ref={headingRef}
                            tabIndex={-1}
                            className="text-xl font-normal text-admin-ink focus:outline-none"
                        >
                            Список позицій
                        </h2>
                        <span className="rounded-full bg-admin-track px-3 py-1 text-xs font-bold text-admin-ink">
                            {meta?.total ?? products.length} позицій
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={(event) => openCreate(event.currentTarget)}
                        className="cursor-pointer rounded-xl bg-admin-accent px-4 py-2 text-xs font-bold text-admin-on-accent transition hover:opacity-90"
                    >
                        + Додати товар
                    </button>
                </div>

                {error && (
                    <div
                        role="alert"
                        className="flex flex-wrap items-center justify-between gap-3 border-b border-red-200 bg-red-50 px-5 py-3 text-sm text-red-800"
                    >
                        <p>{error}</p>
                        {errorStatus === 401 && (
                            <a
                                href="/login"
                                className="rounded-lg bg-admin-accent px-3 py-1.5 text-xs font-bold text-admin-on-accent no-underline"
                            >
                                Увійти знову
                            </a>
                        )}
                    </div>
                )}

                {refreshError && (
                    <div
                        role="alert"
                        className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-900"
                    >
                        <p>{refreshError}</p>
                        <button
                            type="button"
                            onClick={() => setReloadKey((prev) => prev + 1)}
                            className="cursor-pointer rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-bold text-amber-900 transition hover:bg-amber-100"
                        >
                            Оновити список
                        </button>
                    </div>
                )}

                {products.length === 0 ? (
                    <div className="p-5">
                        <RequestMessage status="empty" message="Позицій каталогу поки немає." />
                    </div>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                                <thead className="bg-admin-track text-xs uppercase tracking-wide text-admin-muted">
                                    <tr>
                                        <th scope="col" className="px-4 py-3 font-bold">ID</th>
                                        <th scope="col" className="px-4 py-3 font-bold">Назва</th>
                                        <th scope="col" className="px-4 py-3 font-bold">Категорія</th>
                                        <th scope="col" className="px-4 py-3 font-bold">Операція</th>
                                        <th scope="col" className="px-4 py-3 text-right font-bold">Ціна</th>
                                        <th scope="col" className="px-4 py-3 text-right font-bold">Дії</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {products.map((product) => (
                                        <ProductRow
                                            key={product.id}
                                            product={product}
                                            onEdit={openEdit}
                                            onDelete={openDelete}
                                        />
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <Pagination meta={meta} onPageChange={setPage} />
                    </>
                )}
            </section>

            {formMode && (
                <Modal
                    title={formMode === 'edit' ? 'Редагувати товар' : 'Новий товар'}
                    onClose={() => closeFormModal()}
                    busy={isSubmitting}
                    restoreFocusRef={restoreFocusRef}
                    footer={
                        <>
                            <button
                                type="button"
                                onClick={() => closeFormModal()}
                                disabled={isSubmitting}
                                className="cursor-pointer rounded-xl border border-admin-line bg-admin-surface px-4 py-2 text-xs font-bold text-admin-ink transition hover:bg-admin-track disabled:cursor-not-allowed disabled:opacity-45"
                            >
                                Скасувати
                            </button>
                            <button
                                type="submit"
                                form={PRODUCT_FORM_ID}
                                disabled={isSubmitting}
                                className="cursor-pointer rounded-xl bg-admin-accent px-4 py-2 text-xs font-bold text-admin-on-accent transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {isSubmitting ? 'Збереження…' : 'Зберегти'}
                            </button>
                        </>
                    }
                >
                    <ProductForm
                        formId={PRODUCT_FORM_ID}
                        values={values}
                        categories={categories}
                        errors={fieldErrors}
                        generalError={generalError}
                        requiresLogin={generalRequiresLogin}
                        disabled={isSubmitting}
                        onChange={handleFieldChange}
                        onSubmit={handleFormSubmit}
                    />
                </Modal>
            )}

            <DeleteProductModal
                product={deleteTarget}
                busy={isDeleting}
                error={deleteError}
                requiresLogin={deleteRequiresLogin}
                restoreFocusRef={restoreFocusRef}
                onCancel={() => closeDeleteModal()}
                onConfirm={handleConfirmDelete}
            />
        </>
    );
}
