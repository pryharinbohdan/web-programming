# Лабораторна робота №8. Фонові завдання та сповіщення про нові товари

- **Студент:** Пригарін Богдан Сергійович
- **Група:** 6.1224
- **Предметний варіант:** №9 — «Продаж комп’ютерної техніки»
- **Тема оформлення:** `tech-showcase`

## Конфігурація Pusher Channels

- **Назва застосунку Pusher:** `tech-showcase-lab8` *(вкажи фактичну назву з кабінету Pusher)*
- **Кластер:** `eu` *(вкажи фактичний обраний кластер)*
- Секретні ключі (`PUSHER_APP_ID`, `PUSHER_APP_KEY`, `PUSHER_APP_SECRET`) зберігаються лише в локальному `.env` і не додаються до Git чи `.env.example`.

## Реалізована функціональність

- **Черги (`QUEUE_CONNECTION=database`):** завдання зберігаються в таблиці `jobs`, невдалі — у `failed_jobs`, параметри обробки налаштовано з `DB_QUEUE_RETRY_AFTER=90` (> `timeout=60`).
- **Асинхронне надсилання листів (Mailpit + Job + Mailable):**
  - Сервіс `mailpit` (`axllent/mailpit:v1.32.0`) додано до `docker-compose.yml` (SMTP порт `1025`, вебінтерфейс `127.0.0.1:8025:8025`).
  - `NewProductMail` (`resources/views/mail/products/created.blade.php`) формує вміст листа з назвою товару та посиланням на публічну картку (без реалізації `ShouldQueue`).
  - `SendNewProductEmail` (`ShouldQueue`) приймає ID товару, працює в окремій черзі `mail` (`$tries = 3`, `$backoff = 5`, `$timeout = 60`) і надсилає лист через `Mail::to(config('mail.new_product_to'))->send(...)`.
- **Миттєві сповіщення (Pusher Channels + Laravel Echo + React):**
  - Подія `ProductCreated` (`ShouldBroadcast`, `ShouldDispatchAfterCommit`) публікується лише для доступних на сайті товарів у публічний канал `products` з іменем `product.created` через окрему чергу `broadcasts` і містить лише `id`, `title` та `url`.
  - Компонент `resources/js/components/ProductNotifications.jsx` монтується через `createRoot` у `resources/js/public.jsx` в контейнер `#product-notifications-root` шапки `layouts/app.blade.php`, підписується на `products` / `.product.created` у `useEffect` і очищає підписку при демонтуванні.
- **Фіксація транзакції:** `ProductService::create()` зберігає товар у `DB::transaction(...)` і незалежно ставить поштовий Job та broadcast-подію після `commit`; оновлення (`PATCH`), видалення (`DELETE`) та помилка валідації (`422`) сповіщень не запускають.

## Порядок запуску

1. Підготуйте локальний `.env` у каталозі `lab8`:
   `cp .env.example .env`
   Заповніть `CATALOG_VIEWER_PASSWORD`, `CATALOG_EDITOR_PASSWORD`, а також облікові дані `PUSHER_APP_ID`, `PUSHER_APP_KEY`, `PUSHER_APP_SECRET`, `PUSHER_APP_CLUSTER` (змінні `VITE_PUSHER_*` підхоплюють значення автоматично).
2. Запустіть Docker-контейнери (`app`, `mysql`, `mailpit`):
   `docker compose up -d`
3. Встановіть PHP-залежності, згенеруйте ключ, застосуйте міграції та наповніть базу:
   `docker compose exec --user application app composer install`
   `docker compose exec --user application app php artisan key:generate`
   `docker compose exec --user application app php artisan migrate --seed`
   `docker compose exec --user application app php artisan db:seed --class=LocalUsersSeeder`
   `docker compose exec --user application app php artisan config:clear`
4. Встановіть Node-залежності та зберіть фронтенд (після будь-якої зміни `VITE_PUSHER_*` у `.env` перезбирайте бандл):
   `npm install && npm run build`
5. Запустіть два окремі обробники черг у двох різних терміналах:
   - Термінал 1 (черга листів):
     `docker compose exec --user application app php artisan queue:work --queue=mail --tries=3 --backoff=5 --timeout=60`
   - Термінал 2 (черга broadcast-сповіщень):
     `docker compose exec --user application app php artisan queue:work --queue=broadcasts --tries=3 --backoff=5 --timeout=60`
6. Запуск автотестів:
   `docker compose exec --user application app php artisan test`
7. Завершення роботи: зупиніть обидва `queue:work` через `Ctrl+C`, після чого зупиніть контейнери:
   `docker compose stop`

## Адреси

- **Публічний каталог:** http://localhost:8085/catalog
- **Сторінка входу:** http://localhost:8085/login
- **Адмінпанель (`editor`):** http://localhost:8085/admin, http://localhost:8085/admin/products
- **Mailpit Web UI:** http://127.0.0.1:8025
