from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field

# Допустимые статусы автосервиса — ровно те же, что описаны в src/models.py:
# created (создана), diagnostics (диагностика), repairing (в ремонте), ready (готова)
RepairStatus = Literal["created", "diagnostics", "repairing", "ready"]


# Схема создания заявки (приходит от клиента в POST /repairs/)
class RepairCreate(BaseModel):
    # Информация об автомобиле (марка, модель, год), не длиннее 255 символов как в String(255)
    car_info: str = Field(min_length=2, max_length=255)
    # Подробное описание неисправности
    description: str = Field(min_length=5)
    # Точная дата и время записи (Pydantic сам распарсит строку вида "2026-12-31T14:30:00" в datetime)
    scheduled_at: datetime


# Схема смены статуса заявки (приходит от сотрудника в PATCH /repairs/{repair_id}/status)
class RepairStatusUpdate(BaseModel):
    status: RepairStatus


# Схема ответа сервера для одной заявки (поля совпадают с колонками RepairRequest в models.py)
class RepairRead(BaseModel):
    id: int
    client_id: int
    car_info: str
    description: str
    status: str
    scheduled_at: datetime
    created_at: datetime

    # from_attributes = True разрешает Pydantic читать поля напрямую из SQLAlchemy-объекта
    model_config = {"from_attributes": True}
