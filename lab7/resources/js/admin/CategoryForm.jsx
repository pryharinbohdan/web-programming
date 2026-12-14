import { useId } from 'react';

export default function CategoryForm({
    formId,
    values,
    errors = {},
    generalError = '',
    requiresLogin = false,
    disabled = false,
    onChange,
    onSubmit,
}) {
    const nameId = useId();
    const slugId = useId();
    const nameErrorId = useId();
    const slugErrorId = useId();

    const nameError = errors.name?.[0] ?? '';
    const slugError = errors.slug?.[0] ?? '';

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
                <label htmlFor={nameId} className="block text-sm font-semibold text-admin-ink">
                    Назва категорії
                </label>
                <input
                    id={nameId}
                    name="name"
                    type="text"
                    required
                    maxLength={80}
                    disabled={disabled}
                    value={values.name ?? ''}
                    onChange={(event) => onChange('name', event.target.value)}
                    aria-invalid={Boolean(nameError)}
                    aria-describedby={nameError ? nameErrorId : undefined}
                    placeholder="Наприклад, Планшети"
                    className="mt-1.5 w-full rounded-xl border border-admin-line bg-admin-canvas px-3.5 py-2 text-sm text-admin-ink focus:border-admin-accent focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-red-500"
                />
                {nameError && (
                    <p id={nameErrorId} role="alert" className="mt-1 text-xs font-medium text-red-700">
                        {nameError}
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
                    placeholder="Наприклад, planshety"
                    className="mt-1.5 w-full rounded-xl border border-admin-line bg-admin-canvas px-3.5 py-2 font-mono text-sm text-admin-ink focus:border-admin-accent focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-red-500"
                />
                {slugError && (
                    <p id={slugErrorId} role="alert" className="mt-1 text-xs font-medium text-red-700">
                        {slugError}
                    </p>
                )}
            </div>
        </form>
    );
}
