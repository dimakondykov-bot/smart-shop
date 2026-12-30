from pydantic import BaseModel, EmailStr, Field


# Входная схема для POST /users/register — пользователь НЕ может передать поле role
class UserCreate(BaseModel):
    email: EmailStr
    password: str



# Анкета ИСХОДЯЩИХ данных (что сервер возвращает в ответ)
class UserRead(BaseModel):
    # фильтрует ответ сервера так,
    # чтобы наружу уходили только id,
    # email и role, а пароль оставался скрытым.
    id: int
    email: EmailStr
    role: str

    class Config:
        from_attributes = True # Позволяет Pydantic считывать данные напрямую
        # из объекта базы данных SQLAlchemy.

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

class Token(BaseModel):
    access_token: str
    token_type: str ="bearer"
