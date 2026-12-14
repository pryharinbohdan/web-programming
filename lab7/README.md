# Лабораторна робота №7. Аутентифікація та авторизація

- **Студент:** Пригарін Богдан Сергійович
- **Група:** 6.1224
- **Предметний варіант:** №9 — «Продаж комп’ютерної техніки»
- **Тема оформлення:** `tech-showcase`

## Реалізована функціональність

- **Вхід і вихід через Laravel Fortify:** підключено Blade-форму входу (`resources/views/auth/login.blade.php` через `Fortify::loginView()`), перенаправлення після входу на `/admin`, вимкнено відкриту реєстрацію (`Features::registration()` закоментовано), додано форми `POST /logout` із `@csrf` у публічній шапці та сайдбарі адмінпанелі.
- **Сесійний API через Laravel Sanctum:** у `bootstrap/app.php` увімкнено `$middleware->statefulApi()`, у `.env.example` задано `SANCTUM_STATEFUL_DOMAINS=localhost:8084`.
- **Обмеження доступу за роллю:** додано міграцію `users.role` (за замовчуванням `viewer`), правило `Gate::define('manage-catalog')` для ролі `editor` та послідовний захист маршрутів:
  - `/admin`, `/admin/products`, `/admin/categories` → `['auth', 'can:manage-catalog']`
  - `/api/products`, `/api/categories` → `['auth:sanctum', 'can:manage-catalog']`
  - Публічні `/`, `/catalog`, `/catalog/{slug}`, `/api/catalog`, `/api/catalog/{slug}` лишаються відкритими.
- **Узгодження React і CSRF:** додано `<meta name="csrf-token">` в `resources/views/admin/index.blade.php`; у `resources/js/admin/api.js` усі запити виконуються з `credentials: 'same-origin'` та `Accept: application/json`, мутації передають `X-CSRF-TOKEN`, а UI коректно обробляє `401` (пропозиція повторного входу) і `403` (брак прав).
- **Локальні облікові записи без секретів у Git:** `LocalUsersSeeder` створює/оновлює `viewer@local` (`viewer`) і `editor@local` (`editor`), зчитуючи паролі лише з локального `.env` (`CATALOG_VIEWER_PASSWORD`, `CATALOG_EDITOR_PASSWORD`).

## Порядок запуску

1. Перейдіть до каталогу `lab7` і підготуйте `.env`:
   `cp .env.example .env`
   Задайте власні паролі для `CATALOG_VIEWER_PASSWORD` та `CATALOG_EDITOR_PASSWORD` у локальному `.env` (файл `.env.example` секретів не містить).
2. Запустіть Docker-контейнери (проєкт `lab7`, порт `8084`):
   `docker compose up -d`
3. Встановіть PHP-залежності, згенеруйте ключ, застосуйте міграції та наповніть каталог і локальних користувачів:
   `docker compose exec --user application app composer install`
   `docker compose exec --user application app php artisan key:generate`
   `docker compose exec --user application app php artisan migrate --seed`
   `docker compose exec --user application app php artisan db:seed --class=LocalUsersSeeder`
   `docker compose exec --user application app php artisan config:clear`
4. Встановіть Node-залежності та зберіть фронтенд:
   `npm install && npm run build`
5. Запуск автотестів:
   `docker compose exec --user application app php artisan test`
6. Після завершення роботи зупиніть контейнери:
   `docker compose stop`

## Адреси

- **Публічний каталог:** http://localhost:8084/catalog
- **Сторінка входу:** http://localhost:8084/login
- **Адмінпанель (лише `editor`):** http://localhost:8084/admin, http://localhost:8084/admin/products, http://localhost:8084/admin/categories
- **Публічне API:** `GET /api/catalog`, `GET /api/catalog/{slug}`
- **Захищене API (сесія + `editor`):** `/api/products`, `/api/categories`
