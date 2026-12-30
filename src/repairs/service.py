from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models import RepairRequest
from src.repairs.schemas import RepairCreate, RepairStatus


class RepairService:
    # 1. Создать новую заявку на ремонт от имени текущего пользователя
    @staticmethod
    async def create_repair(
        client_id: int,
        repair_data: RepairCreate,
        session: AsyncSession,
    ) -> RepairRequest:
        # Убираем часовой пояс (.replace(tzinfo=None)), потому что колонка DateTime в models.py без timezone=True
        naive_scheduled_at = repair_data.scheduled_at.replace(tzinfo=None)

        # Новая заявка всегда стартует со статусом "created" (как default='created' в models.py)
        new_repair = RepairRequest(
            client_id=client_id,
            car_info=repair_data.car_info,
            description=repair_data.description,
            scheduled_at=naive_scheduled_at,
            status="created",
        )
        session.add(new_repair)
        await session.commit()
        await session.refresh(new_repair)
        return new_repair

    # 2. Получить список заявок ТОЛЬКО конкретного клиента (для личного кабинета)
    @staticmethod
    async def get_my_repairs(
        client_id: int,
        session: AsyncSession,
    ) -> list[RepairRequest]:
        # order_by(RepairRequest.id.desc()) — сортируем от новых заявок к старым (desc = по убыванию)
        query = (
            select(RepairRequest)
            .where(RepairRequest.client_id == client_id)
            .order_by(RepairRequest.id.desc())
        )
        result = await session.execute(query)
        return list(result.scalars().all())

    # 3. Получить ВСЕ заявки всех клиентов (для сотрудников: manager / admin)
    @staticmethod
    async def get_all_repairs(session: AsyncSession) -> list[RepairRequest]:
        query = select(RepairRequest).order_by(RepairRequest.id.desc())
        result = await session.execute(query)
        return list(result.scalars().all())

    # 4. Обновить статус заявки (created -> diagnostics -> repairing -> ready)
    @staticmethod
    async def update_status(
        repair_id: int,
        new_status: RepairStatus,
        session: AsyncSession,
    ) -> RepairRequest:
        query = select(RepairRequest).where(RepairRequest.id == repair_id)
        result = await session.execute(query)
        repair = result.scalar_one_or_none()

        if repair is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Заявка на ремонт не найдена",
            )

        repair.status = new_status
        await session.commit()
        await session.refresh(repair)
        return repair
