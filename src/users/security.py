import bcrypt
import jwt
from datetime import datetime, timedelta, timezone
from src.core.config import settings



# Превращаем обычный пароль в зашифрованный
def hash_password(password: str) -> str:

    # Переводим строку пароля в байты (bcrypt работает только с байтами)
    pwd_bytes = password.encode("utf-8")

    # Генерирует случайную "соль" уникальную добавку для защиты от взлома
    salt = bcrypt.gensalt()

    # Смешиваем пароль с солью, шифруем и переводим обратно в обычную строку для записи в БД
    hashed = bcrypt.hashpw(pwd_bytes, salt)
    return hashed.decode("utf-8")

# Функция проверяет, подходит ли введённый пароль к тому хэшу, что лежит в базе
def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(
        plain_password.encode("utf-8"),
        hashed_password.encode("utf-8")
    )

# Создание jwt токена
# data: dict — словарь с полезной нагрузкой ( id или email пользователя )
# expires_delta: timedelta = timedelta(minutes=60) — срок годности пропуска.
def create_access_token(data: dict, expires_delta: timedelta = timedelta(60)) -> str:
    to_encode = data.copy() # хорошим тоном считается сделать копию (.copy()) и работать с ней.
    expire = datetime.now(timezone.utc) + expires_delta # Время жизни токена, по мировому времени (по Гринвичу)
    to_encode.update({"exp": expire}) # Записываем срок годности внутрь пропуска: Ключ "exp"
    # (от английского expiration — истечение срока) — это международный стандарт для JWT.
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


# Функция проверки пропуска
def decode_access_token(token: str) -> dict | None:
    # Метод jwt.decode очень строгий. Проверка на правильность токена, без блока try/except весь наш сервер.
    try:
        return jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    except jwt.PyJWTError: # Ловим любую ошибку с токеном и возвращаем None[
        return None