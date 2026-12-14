import { useEffect, useRef, useState } from 'react';
import { ApiError, mutateJson, requestJson } from './api';
import CategoryForm from './CategoryForm';
import Modal from './Modal';
import RequestMessage from './RequestMessage';

const EMPTY_CATEGORY = { name: '', slug: '' };
const CATEGORY_FORM_ID = 'category-modal-form';

function CategoryRow({ category, onEdit }) {
    return (
        <tr className="border-b border-admin-line transition-colors last:border-b-0 hover:bg-admin-canvas">
            <td className="w-16 px-4 py-3 font-mono text-xs tabular-nums text-admin-muted">
                {category.id}
            </td>
            <td className="px-4 py-3 font-medium text-admin-ink">{category.name}</td>
            <td className="px-4 py-3 font-mono text-xs text-admin-muted">
                <code>{category.slug}</code>
            </td>
            <td className="px-4 py-3 text-right">
                <button
                    type="button"
                    onClick={(event) => onEdit(category, event.currentTarget)}
                    className="cursor-pointer rounded-lg border border-admin-line bg-admin-surface px-3 py-1.5 text-xs font-bold text-admin-ink transition hover:bg-admin-track"
                >
                    Редагувати
                </button>
            </td>
        </tr>
    );
}

export default function CategoryIndex() {
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [errorStatus, setErrorStatus] = useState(null);
    const [reloadKey, setReloadKey] = useState(0);

    const [modalMode, setModalMode] = useState(null); // null | 'create' | 'edit'
    const [editingId, setEditingId] = useState(null);
    const [values, setValues] = useState(EMPTY_CATEGORY);
    const [fieldErrors, setFieldErrors] = useState({});
    const [generalError, setGeneralError] = useState('');
    const [generalRequiresLogin, setGeneralRequiresLogin] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [refreshError, setRefreshError] = useState('');
    const submittingRef = useRef(false);
    const pendingMutationNoticeRef = useRef('');
    const restoreFocusRef = useRef(null);

    useEffect(() => {
        const controller = new AbortController();

        async function loadCategories() {
            setLoading(true);
            setError('');
            setErrorStatus(null);

            try {
                const payload = await requestJson('/api/categories', controller.signal);

                if (controller.signal.aborted) {
                    return;
                }

                setCategories(Array.isArray(payload.data) ? payload.data : []);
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
                        setError('Недостатньо прав для перегляду списку категорій.');
                    } else if (pendingMutationNoticeRef.current) {
                        setRefreshError(
                            `${pendingMutationNoticeRef.current} Але не вдалося оновити список: ${err.message}`,
                        );
                    } else {
                        setError(err.message || 'Не вдалося завантажити категорії.');
                    }
                } else if (pendingMutationNoticeRef.current) {
                    setRefreshError(
                        `${pendingMutationNoticeRef.current} Але не вдалося оновити список: ${err.message}`,
                    );
                } else {
                    setError(err.message || 'Не вдалося завантажити категорії.');
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        loadCategories();

        return () => controller.abort();
    }, [reloadKey]);

    function openCreate(triggerElement) {
        restoreFocusRef.current = triggerElement ?? null;
        setModalMode('create');
        setEditingId(null);
        setValues(EMPTY_CATEGORY);
        setFieldErrors({});
        setGeneralError('');
        setGeneralRequiresLogin(false);
    }

    function openEdit(category, triggerElement) {
        restoreFocusRef.current = triggerElement ?? null;
        setModalMode('edit');
        setEditingId(category.id);
        setValues({
            name: category.name ?? '',
            slug: category.slug ?? '',
        });
        setFieldErrors({});
        setGeneralError('');
        setGeneralRequiresLogin(false);
    }

    function closeModal({ force = false } = {}) {
        if (isSubmitting && !force) {
            return;
        }
        setModalMode(null);
        setEditingId(null);
        setValues(EMPTY_CATEGORY);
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

    async function handleSubmit(event) {
        event.preventDefault();
        if (submittingRef.current) {
            return;
        }

        submittingRef.current = true;
        setIsSubmitting(true);
        setFieldErrors({});
        setGeneralError('');
        setGeneralRequiresLogin(false);

        const isEdit = modalMode === 'edit' && editingId !== null;
        const url = isEdit ? `/api/categories/${editingId}` : '/api/categories';
        const method = isEdit ? 'PATCH' : 'POST';

        try {
            await mutateJson(url, {
                method,
                body: {
                    name: values.name.trim(),
                    slug: values.slug.trim(),
                },
            });

            pendingMutationNoticeRef.current = isEdit
                ? 'Категорію оновлено.'
                : 'Категорію створено.';
            closeModal({ force: true });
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
                    setGeneralError(err.message || 'Не вдалося зберегти категорію.');
                }
            } else {
                setGeneralError(err.message || 'Не вдалося зберегти категорію.');
            }
        } finally {
            submittingRef.current = false;
            setIsSubmitting(false);
        }
    }

    if (loading && categories.length === 0) {
        return <RequestMessage status="loading" message="Завантаження…" />;
    }

    if (error && categories.length === 0) {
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
                        <h2 className="text-xl font-normal text-admin-ink">Список категорій</h2>
                        <span className="rounded-full bg-admin-track px-3 py-1 text-xs font-bold text-admin-ink">
                            {categories.length} категорій
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={(event) => openCreate(event.currentTarget)}
                        className="cursor-pointer rounded-xl bg-admin-accent px-4 py-2 text-xs font-bold text-admin-on-accent transition hover:opacity-90"
                    >
                        + Додати категорію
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

                {categories.length === 0 ? (
                    <div className="p-5">
                        <RequestMessage status="empty" message="Категорій поки немає." />
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[440px] border-collapse text-left text-sm">
                            <thead className="bg-admin-track text-xs uppercase tracking-wide text-admin-muted">
                                <tr>
                                    <th scope="col" className="px-4 py-3 font-bold">ID</th>
                                    <th scope="col" className="px-4 py-3 font-bold">Назва</th>
                                    <th scope="col" className="px-4 py-3 font-bold">Slug</th>
                                    <th scope="col" className="px-4 py-3 text-right font-bold">Дії</th>
                                </tr>
                            </thead>
                            <tbody>
                                {categories.map((category) => (
                                    <CategoryRow
                                        key={category.id}
                                        category={category}
                                        onEdit={openEdit}
                                    />
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {modalMode && (
                <Modal
                    title={modalMode === 'edit' ? 'Редагувати категорію' : 'Нова категорія'}
                    onClose={() => closeModal()}
                    busy={isSubmitting}
                    restoreFocusRef={restoreFocusRef}
                    footer={
                        <>
                            <button
                                type="button"
                                onClick={() => closeModal()}
                                disabled={isSubmitting}
                                className="cursor-pointer rounded-xl border border-admin-line bg-admin-surface px-4 py-2 text-xs font-bold text-admin-ink transition hover:bg-admin-track disabled:cursor-not-allowed disabled:opacity-45"
                            >
                                Скасувати
                            </button>
                            <button
                                type="submit"
                                form={CATEGORY_FORM_ID}
                                disabled={isSubmitting}
                                className="cursor-pointer rounded-xl bg-admin-accent px-4 py-2 text-xs font-bold text-admin-on-accent transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {isSubmitting ? 'Збереження…' : 'Зберегти'}
                            </button>
                        </>
                    }
                >
                    <CategoryForm
                        formId={CATEGORY_FORM_ID}
                        values={values}
                        errors={fieldErrors}
                        generalError={generalError}
                        requiresLogin={generalRequiresLogin}
                        disabled={isSubmitting}
                        onChange={handleFieldChange}
                        onSubmit={handleSubmit}
                    />
                </Modal>
            )}
        </>
    );
}
