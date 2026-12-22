# Smart Shop & Autoservice

Учебный проект интернет-магазина автозапчастей и автосервиса на **FastAPI**, **PostgreSQL** (асинхронный SQLAlchemy) и лёгком фронтенде (**HTML + CSS + JavaScript**).

## Структура проекта

```text
smart_shop/
├── frontend/
│   ├── index.html          # Разметка страниц и панелей по ролям
│   └── app.js              # Запросы к API (fetch), JWT в localStorage, переключение UI
├── src/
│   ├── core/
│   │   ├── config.py       # Чтение настроек из .env (БД, SECRET_KEY, ALGORITHM)
│   │   └── database.py     # Асинхронное подключение к PostgreSQL (get_async_session)
│   ├── products/
│   │   ├── router.py       # Маршруты /products/
│   │   ├── schemas.py      # Pydantic-схемы ProductCreate и ProductRead
│   │   └── service.py      # Бизнес-логика создания и чтения запчастей
│   ├── users/
│   │   ├── dependencies.py # Зависимости проверки JWT и ролей (staff / admin)
│   │   ├── router.py       # Маршруты /users/ (/register, /login, /me, /)
│   │   ├── schemas.py      # Pydantic-схемы UserCreate, UserRead, Token
│   │   ├── security.py     # Хэширование bcrypt и создание/проверка JWT
│   │   └── service.py      # Регистрация, вход и список пользователей
│   └── models.py           # Модели таблиц БД
├── .env                    # Локальные секреты (не попадает в Git)
├── docker-compose.yml      # Контейнер PostgreSQL
├── main.py                 # Точка входа FastAPI, подключение роутеров и /static
└── requirements.txt        # Зависимости Python
```

## Переменные окружения (`.env`)

```env
DB_HOST=localhost
DB_PORT=5432
DB_DATABASE=smart_shop
DB_USER=postgres
DB_PASSWORD=postgres
SECRET_KEY=super_secret_smart_shop_key_2026_change_me
ALGORITHM=HS256
```

## Запуск проекта

1. Запустить базу данных PostgreSQL в Docker:
   ```bash
   docker compose up -d
   ```
2. Запустить сервер FastAPI с автоперезагрузкой:
   ```bash
   uvicorn main:app --reload
   ```
3. Открыть в браузере:
   * Сайт магазина: `http://127.0.0`
   * Документация Swagger: `http://127.0.0`
   * Проверка соединения с БД: `http://127.0.0`

## Тестовые аккаунты (логины и пароли)

| Роль | Email (логин) | Пароль | Что доступно |
| :--- | :--- | :--- | :--- |
| `admin` | `admin@shop.ru` | `adminpassword` | Все разделы: панель администратора, склад, список пользователей, витрина и покупки |
| `manager` | `manager@shop.ru` | `managerpassword` | Склад (добавление запчастей), просмотр списка пользователей, витрина и покупки |
| `client` | `client@shop.ru` | `clientpassword` | Кабинет покупателя, витрина и добавление товаров в корзину |
| Гость | — | — | Только просмотр витрины автозапчастей |

> Внимание: эти логины и пароли предназначены только для локального учебного запуска. Перед публикацией репозитория в открытый доступ удали реальные пароли и не коммить файл `.env`.

## Основные эндпоинты API

* `POST /users/register` — регистрация нового пользователя
* `POST /users/login` — вход по форме OAuth2 (`username` = email, `password`) и выдача JWT (`access_token`)
* `GET /users/me` — данные текущего пользователя по Bearer-токену
* `GET /users/` — список всех пользователей (только `admin` и `manager`)
* `GET /products/` — список всех запчастей (доступно всем)
* `GET /products/{product_id}` — одна запчасть по ID
* `POST /products/` — добавление новой запчасти (только `admin` и `manager`)

## Сохранение рабочей версии в Git

```bash
git add .
git commit -m "feat(frontend): add role-based UI panels and README"
git push
```
