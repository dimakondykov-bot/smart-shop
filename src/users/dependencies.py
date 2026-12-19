from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.core.database import get_async_session
from src.models import User
from src.users.security import decode_access_token

# Указываем FastAPI, по какому адресу выдаются токены (нужно для кнопки Authorize в Swagger)
# oauth2_scheme -> вытаскивает строку токена из заголовка браузера.
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/users/login")


# Охранник №1:get_current_user -> расшифровывает токен, берёт почту и находит живого пользователя в PostgreSQL.
async def get_current_user(
    token: str = Depends(oauth2_scheme),
    session: AsyncSession = Depends(get_async_session),
) -> User: # функция обещает вернуть готовый объект строки из таблицы users (модель User).
    # credentials (учётные данные / паспорт), exception (исключение / ошибка).
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Не удалось проверить учётные данные",
        headers={"WWW-Authenticate": "Bearer"},
    )

    # 1. Расшифровываем токен, payload — переводится как «полезная нагрузка» (содержимое посылки)
    payload = decode_access_token(token) #  вызываем нашу функцию из security.py
    if payload is None:
        raise credentials_exception

    # 2. Достаём email из поля "sub"
    email: str | None = payload.get("sub")
    if email is None:
        raise credentials_exception

    # 3. Ищем пользователя в базе данных по этому email
    query = select(User).where(User.email == email)
    result = await session.execute(query)
    user = result.scalar_one_or_none()

    if user is None:
        raise credentials_exception

    return user


# Охранник №2: get_current_staff_user -> смотрит в колонку role этого пользователя и пускает только admin или manager.
# staff (штат сотрудников / персонал).
async def get_current_staff_user(
    current_user: User = Depends(get_current_user),
) -> User:
    if current_user.role not in ("admin", "manager"): # not in читается буквально как «не входит в список»
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, # forbidden (запрещено).
            detail="Недостаточно прав. Доступ только для администратора или менеджера",
        )
    return current_user


# Охранник №3: Пускает ТОЛЬКО главного администратора (role == "admin")
async def get_current_admin_user(
    current_user: User = Depends(get_current_user),
) -> User:
    if current_user.role != "admin": # • Если роль не "admin", сразу выдаёт ошибку 403 Forbidden.

        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Доступ разрешён только главному администратору",
)
    return current_user