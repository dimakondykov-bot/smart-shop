from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.cart.schemas import CartItemCreate, CartSummary
from src.cart.service import CartService
from src.core.database import get_async_session
from src.models import User
# Берём Охранника №1: корзина доступна любому вошедшему пользователю (client, manager, admin), но не Гостю
from src.users.dependencies import get_current_user

router = APIRouter(
    prefix="/cart",
    tags=["Корзина"],
)


# Добавить товар в свою корзину
@router.post("/", status_code=status.HTTP_201_CREATED)
async def add_item(
    item_data: CartItemCreate,
    session: AsyncSession = Depends(get_async_session),
    current_user: User = Depends(get_current_user),
):
    item = await CartService.add_to_cart(
        user_id=current_user.id,
        item_data=item_data,
        session=session,
    )
    return {"id": item.id, "product_id": item.product_id, "quantity": item.quantity}


# Посмотреть свою корзину и итоговую сумму
@router.get("/", response_model=CartSummary, status_code=status.HTTP_200_OK)
async def get_cart(
    session: AsyncSession = Depends(get_async_session),
    current_user: User = Depends(get_current_user),
):
    return await CartService.get_user_cart(user_id=current_user.id, session=session)


# Удалить позицию из своей корзины по её ID
@router.delete("/{item_id}", status_code=status.HTTP_200_OK)
async def delete_item(
    item_id: int,
    session: AsyncSession = Depends(get_async_session),
    current_user: User = Depends(get_current_user),
):
    return await CartService.remove_from_cart(
        user_id=current_user.id,
        item_id=item_id,
        session=session,
    )

# Уменьшить количество позиции в своей корзине на 1 штуку
@router.patch("/{item_id}/decrease", status_code=status.HTTP_200_OK)
async def decrease_item(
    item_id: int,
    session: AsyncSession = Depends(get_async_session),
    current_user: User = Depends(get_current_user),
):
    return await CartService.decrease_quantity(
        user_id=current_user.id,
        item_id=item_id,
        session=session,
    )
