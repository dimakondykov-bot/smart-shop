from fastapi import APIRouter, Depends, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from src.core.database import get_async_session
from src.users.schemas import UserCreate, UserRead, Token
from src.users.service import UserService
from src.models import User
from src.users.dependencies import get_current_user, get_current_staff_user



# Создам мини-приложение (роутер) специально для раздела пользователей
router = APIRouter(
    prefix="/users",        # Все адреса в этом файле будут начинаться с /users
    tags=["Пользователи"],  # Красивый заголовок для группировки кнопок в Swagger
)

# Получение данных о самом себе по текущему токену, всю работу делает охранник get_current_user из dependencies.py
@router.get("/me",response_model=UserRead, status_code=status.HTTP_200_OK)
async def get_me(
        current_user: User = Depends(get_current_user),
        ):
    return current_user

@router.post("/register",response_model=UserRead, status_code=status.HTTP_201_CREATED)
async def register(
        user_data: UserCreate,
        session: AsyncSession = Depends(get_async_session),
):

    # Вызываем наш бизнес-сервис и передаём туда проверенные данные и сессию базы
    new_user = await UserService.register_user(user_data, session)
    return new_user

# Просмотр всех пользователей
@router.get("/", response_model=list[UserRead], status_code=status.HTTP_200_OK)
async def get_users(
        session: AsyncSession = Depends(get_async_session),
        current_user: User = Depends(get_current_staff_user),# Закрыли от обычных клиентов!
):
    return await UserService.get_all_users(session)

@router.post("/login",response_model=Token)
async def login(
        # OAuth2PasswordRequestForm = Depends() — готовая форма входа от FastAPI.
        # Она автоматически создаёт в Swagger два поля ввода: username и password.
        form_data:OAuth2PasswordRequestForm = Depends(),
        session: AsyncSession = Depends(get_async_session),
):
    # Поле логина всегда называется username, даже если пользователь вводит туда свой email
    token = await UserService.authenticate_user(form_data.username, form_data.password, session)
    return {"access_token": token, "token_type": "bearer"}

