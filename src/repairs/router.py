from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.core.database import get_async_session
from src.models import User
from src.repairs.schemas import RepairCreate, RepairRead, RepairStatusUpdate
from src.repairs.service import RepairService
# Охранник №1 — любой вошедший пользователь; охранник №2 — сотрудники (manager / admin)
from src.users.dependencies import get_current_staff_user, get_current_user

router = APIRouter(
    prefix="/repairs",
    tags=["Автосервис"],
)


# 1. Записаться на ремонт (доступно любому вошедшему пользователю)
@router.post("/", response_model=RepairRead, status_code=status.HTTP_201_CREATED)
async def create_repair(
    repair_data: RepairCreate,
    session: AsyncSession = Depends(get_async_session),
    current_user: User = Depends(get_current_user),
):
    return await RepairService.create_repair(
        client_id=current_user.id,
        repair_data=repair_data,
        session=session,
    )


# 2. Посмотреть ТОЛЬКО свои заявки на ремонт
@router.get("/my", response_model=list[RepairRead], status_code=status.HTTP_200_OK)
async def get_my_repairs(
    session: AsyncSession = Depends(get_async_session),
    current_user: User = Depends(get_current_user),
):
    return await RepairService.get_my_repairs(
        client_id=current_user.id,
        session=session,
    )


# 3. Посмотреть ВСЕ заявки клиентов (только для сотрудников)
@router.get("/", response_model=list[RepairRead], status_code=status.HTTP_200_OK)
async def get_all_repairs(
    session: AsyncSession = Depends(get_async_session),
    current_user: User = Depends(get_current_staff_user),
):
    return await RepairService.get_all_repairs(session=session)


# 4. Поменять статус заявки (только для сотрудников)
@router.patch("/{repair_id}/status", response_model=RepairRead, status_code=status.HTTP_200_OK)
async def update_repair_status(
    repair_id: int,
    status_data: RepairStatusUpdate,
    session: AsyncSession = Depends(get_async_session),
    current_user: User = Depends(get_current_staff_user),
):
    return await RepairService.update_status(
        repair_id=repair_id,
        new_status=status_data.status,
        session=session,
    )
