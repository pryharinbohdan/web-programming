# Лабораторна робота №6. Модальні форми та композиція компонентів у React

- **Студент:** Пригарін Богдан Сергійович
- **Група:** 6.1224
- **Предметний варіант:** №9 — «Продаж комп’ютерної техніки»
- **Тема оформлення:** `tech-showcase`

## Реалізована функціональність

- Спільне модальне вікно `Modal` на базі HTML-елемента `<dialog>` (`showModal()`), порталу `createPortal` у `#modal-root` та слотів `children` і `footer`.
- Створення (`POST`) та редагування (`PATCH`) категорій у `CategoryIndex` через керовану форму `CategoryForm`.
- Створення (`POST`) та редагування (`PATCH`) товарів у `ProductIndex` через керовану форму `ProductForm`.
- Підтвердження видалення товарів (`DELETE`, обробка відповіді `204 No Content`) через `DeleteProductModal` із переведенням фокусу на заголовок списку та узгодженням пагінації.
- Відображення помилок валідації `422` біля відповідних полів, захист від повторного надсилання під час запиту та окреме повідомлення при збої оновлення списку.

## Порядок запуску

1. Перейдіть до каталогу `lab6` і підготуйте змінні середовища:
   ```bash
   cp .env.example .env
   ```
2. Запустіть Docker-контейнери (проєкт `lab6`, порт `8083`):
   ```bash
   docker compose up -d
   ```
3. Встановіть PHP-залежності, згенеруйте ключ і наповніть базу даних:
   ```bash
   docker compose exec --user application app composer install
   docker compose exec --user application app php artisan key:generate
   docker compose exec --user application app php artisan migrate --seed
   ```
4. Встановіть Node-залежності та зберіть ресурси Vite + React:
   ```bash
   npm install
   npm run build
   ```
5. Після завершення роботи зупиніть контейнери:
   ```bash
   docker compose stop
   ```

## Адреси адмінпанелі та каталогу

- **Огляд каталогу:** <http://localhost:8083/admin>
- **Позиції каталогу:** <http://localhost:8083/admin/products>
- **Категорії:** <http://localhost:8083/admin/categories>
- **Публічний каталог:** <http://localhost:8083/catalog>
- **API позицій і категорій:**
  - `GET /api/products`, `POST /api/products`, `PATCH /api/products/{product}`, `DELETE /api/products/{product}`
  - `GET /api/categories`, `POST /api/categories`, `PATCH /api/categories/{category}`
  