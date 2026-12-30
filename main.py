from fastapi import FastAPI, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from src.core.database import get_async_session #Импортируем наш асинхронный генератор сессий из database.py
from src.users.router import router as users_router
from src.products.router import router as products_router
from fastapi.responses import FileResponse      # <-- 1. Добавили импорт для отправки HTML-файла
from fastapi.staticfiles import StaticFiles
from src.cart.router import router as cart_router
from src.repairs.router import router as repairs_router

# Мы создаём главный объект сайта и кладем его в переменную app
# (именно к ней ты обратился в терминале командой uvicorn main:app).
app = FastAPI(
    title="Smart Shop & Autoservice",
    description="Интернет магазин автозапчастей и автосервис",
    version="1.0",
)

# Подключаем раздел пользователей к главному приложению
app.include_router(users_router)
app.include_router(products_router)
app.include_router(cart_router)
app.include_router(repairs_router)

app.mount("/static", StaticFiles(directory="frontend"), name="static")
# Главная страница сайта.
@app.get("/") #  Это декоратор-маршрутизатор.
# Функция-обработчик. Слово async делает её асинхронной — сайт не «зависнет» для других покупателей
async def root():
    return FileResponse("frontend/index.html")

# Healthcheck — проверка пульса сервера
@app.get("/health")
async def health_check(session: AsyncSession = Depends(get_async_session)):
    # Отправляем простейший тестовый SQL-запрос "SELECT 1" в базу
    await session.execute(text("SELECT 1")) # Функция пауза
    return {"status": "ok","database":"connected"}