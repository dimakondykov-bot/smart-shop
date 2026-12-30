from ast import List
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from src.models import User
from src.users.schemas import UserCreate
from src.users.security import hash_password, verify_password,create_access_token


class UserService:
    @staticmethod
    async def register_user(user_data: UserCreate, session: AsyncSession, hashed_password=None) -> User:
        # Проверяем, нет ли в базе пользователя с таким же email
        query = select(User).where(User.email == user_data.email)
        result = await session.execute(query)
        existing_user = result.scalar_one_or_none()

        # Если такой email уже занят - вежливо останавливаем регистрацию с кодом 409
        if existing_user:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT,
                                detail="Пользователь с таким email уже зарегистрирован"
                                )
        # Создаём объект нового пользователя, сразу шифруя его пароль
        new_user = User(
            email=user_data.email,
            hashed_password=hashed_password,
            role="client",  # Роль задаёт ТОЛЬКО сервер; повысить до manager/admin может лишь действующий admin
        )

        # Кладём в сессию, сохраняем в PostgreSQL и обновляем объект (чтобы получить присвоенный базой id)
        session.add(new_user)
        await session.commit()
        await session.refresh(new_user)

        return new_user

    @staticmethod
    # authenticate (аутентифицировать / проверить подлинность).
    async def authenticate_user(email: str, password: str, session: AsyncSession) -> str:
        # Ищем пользователя в базе по введённой почте
        query = select(User).where(User.email == email)
        result = await session.execute(query)
        user = result.scalar_one_or_none()

        # Проверяем: нашёлся ли человек И совпадает ли его пароль с хэшем в базе
        if not user or not verify_password(password, user.hashed_password):
            raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, # unauthorized (не авторизован).
            detail="Неверный email или пароль",
            headers={"WWW-Authenticate": "Bearer"}, # Технический заголовок, который показывает браузеру и swagger
            # что здесь использовать авторизацию по Bearer-токену.
        )
        # Если всё верно — печатаем и возвращаем JWT-токен (кладем внутрь его email)
        access_token = create_access_token(data={"sub": user.email})
        return access_token

    # Получаем всех пользователей из базы
    @staticmethod
    async def get_all_users(session: AsyncSession) -> List[User]:
        query = select(User)
        result = await session.execute(query)
        # .scalars().all() вытаскивает из ответа базы список всех объектов User
        return list(result.scalars().all())