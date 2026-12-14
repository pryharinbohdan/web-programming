import { useId } from 'react';

export default function ProductForm({
    formId,
    values,
    categories = [],
    errors = {},
    generalError = '',
    requiresLogin = false,
    disabled = false,
    onChange,
    onSubmit,
}) {
    const titleId = useId();
    const slugId = useId();
    const categoryId = useId();
    const priceId = useId();

    const titleErrorId = useId();
    const slugErrorId = useId();
    const categoryErrorId = useId();
    const priceErrorId = useId();

    const titleError = errors.title?.[0] ?? '';
    const slugError = errors.slug?.[0] ?? '';
    const categoryError = errors.category_id?.[0] ?? '';
    const priceError = errors.price?.[0] ?? '';

    return (
        <form id={formId} onSubmit={onSubmit} className="space-y-4">
            {generalError && (
                <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
                >
                    <span>{generalError}</span>
                    {requiresLogin && (
                        <a href="/login" className="font-semibold underline">
                            Увійти знову
                        </a>
                    )}
                </div>
            )}

            <div>
                <label htmlFor={titleId} className="block text-sm font-semibold text-admin-ink">
                    Назва товару
                </label>
                <input
                    id={titleId}
                    name="title"
                    type="text"
                    required
                    maxLength={120}
                    disabled={disabled}
                    value={values.title ?? ''}
                    onChange={(event) => onChange('title', event.target.value)}
                    aria-invalid={Boolean(titleError)}
                    aria-describedby={titleError ? titleErrorId : undefined}
                    placeholder="Наприклад, ASUS Ультрабук для роботи 55"
                    className="mt-1.5 w-full rounded-xl border border-admin-line bg-admin-canvas px-3.5 py-2 text-sm text-admin-ink focus:border-admin-accent focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-red-500"
                />
                {titleError && (
                    <p id={titleErrorId} role="alert" className="mt-1 text-xs font-medium text-red-700">
                        {titleError}
                    </p>
                )}
            </div>

            <div>
                <label htmlFor={slugId} className="block text-sm font-semibold text-admin-ink">
                    Slug
                </label>
                <input
                    id={slugId}
                    name="slug"
                    type="text"
                    required
                    maxLength={255}
                    disabled={disabled}
                    value={values.slug ?? ''}
                    onChange={(event) => onChange('slug', event.target.value)}
                    aria-invalid={Boolean(slugError)}
                    aria-describedby={slugError ? slugErrorId : undefined}
                    placeholder="Наприклад, asus-ultrabuk-55"
                    className="mt-1.5 w-full rounded-xl border border-admin-line bg-admin-canvas px-3.5 py-2 font-mono text-sm text-admin-ink focus:border-admin-accent focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-red-500"
                />
                {slugError && (
                    <p id={slugErrorId} role="alert" className="mt-1 text-xs font-medium text-red-700">
                        {slugError}
                    </p>
                )}
            </div>

            <div>
                <label htmlFor={categoryId} className="block text-sm font-semibold text-admin-ink">
                    Категорія
                </label>
                <select
                    id={categoryId}
                    name="category_id"
                    required
                    disabled={disabled}
                    value={values.category_id ?? ''}
                    onChange={(event) => onChange('category_id', event.target.value)}
                    aria-invalid={Boolean(categoryError)}
                    aria-describedby={categoryError ? categoryErrorId : undefined}
                    className="mt-1.5 w-full rounded-xl border border-admin-line bg-admin-canvas px-3.5 py-2 text-sm text-admin-ink focus:border-admin-accent focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-red-500"
                >
                    <option value="">Оберіть категорію</option>
                    {categories.map((category) => (
                        <option key={category.id} value={String(category.id)}>
                            {category.name}
                        </option>
                    ))}
                </select>
                {categoryError && (
                    <p id={categoryErrorId} role="alert" className="mt-1 text-xs font-medium text-red-700">
                        {categoryError}
                    </p>
                )}
            </div>

            <div>
                <label htmlFor={priceId} className="block text-sm font-semibold text-admin-ink">
                    Ціна (₴)
                </label>
                <input
                    id={priceId}
                    name="price"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    disabled={disabled}
                    value={values.price ?? ''}
                    onChange={(event) => onChange('price', event.target.value)}
                    aria-invalid={Boolean(priceError)}
                    aria-describedby={priceError ? priceErrorId : undefined}
                    placeholder="Наприклад, 25500"
                    className="mt-1.5 w-full rounded-xl border border-admin-line bg-admin-canvas px-3.5 py-2 text-sm tabular-nums text-admin-ink focus:border-admin-accent focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-red-500"
                />
                {priceError && (
                    <p id={priceErrorId} role="alert" className="mt-1 text-xs font-medium text-red-700">
                        {priceError}
                    </p>
                )}
            </div>
        </form>
    );
}
