from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

# Импортируем модели таблиц. Если класс корзины в models.py называется иначе (например, CarItem), поменяй имя здесь
from src.models import CartItem, Product
from src.cart.schemas import CartItemCreate, CartItemRead, CartSummary


class CartService:
    # 1. Добавить запчасть в корзину текущего пользователя
    @staticmethod
    async def add_to_cart(
        user_id: int,
        item_data: CartItemCreate,
        session: AsyncSession,
    ) -> CartItem:
        # Сначала проверяем, что такая запчасть вообще существует на складе
        product_query = select(Product).where(Product.id == item_data.product_id)
        product_result = await session.execute(product_query)
        product = product_result.scalar_one_or_none()

        if product is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Запчасть с таким ID не найдена",
            )

        # Проверяем, нет ли уже этой детали в корзине именно этого пользователя
        cart_query = select(CartItem).where(
            CartItem.user_id == user_id,
            CartItem.product_id == item_data.product_id,
        )
        cart_result = await session.execute(cart_query)
        existing_item = cart_result.scalar_one_or_none()

        # Если деталь уже лежит в корзине — не плодим дубликат строки, а увеличиваем количество
        if existing_item:
            new_quantity = existing_item.quantity + item_data.quantity
            if new_quantity > product.stock:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"На складе доступно только {product.stock} шт.",
                )
            existing_item.quantity = new_quantity
            await session.commit()
            await session.refresh(existing_item)
            return existing_item

        # Если детали ещё нет в корзине — проверяем остаток и создаём новую запись
        if item_data.quantity > product.stock:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"На складе доступно только {product.stock} шт.",
            )

        new_item = CartItem(
            user_id=user_id,
            product_id=item_data.product_id,
            quantity=item_data.quantity,
        )
        session.add(new_item)
        await session.commit()
        await session.refresh(new_item)
        return new_item

    # 2. Получить всю корзину пользователя вместе с названиями, ценами и общей суммой
    @staticmethod
    async def get_user_cart(user_id: int, session: AsyncSession) -> CartSummary:
        # join (соединить) — одним SQL-запросом склеиваем строку корзины CartItem с карточкой товара Product
        query = (
            select(CartItem, Product)
            .join(Product, CartItem.product_id == Product.id)
            .where(CartItem.user_id == user_id)
        )
        result = await session.execute(query)
        # .all() возвращает список пар: [(cart_item_1, product_1), (cart_item_2, product_2), ...]
        rows = result.all()

        items: list[CartItemRead] = []
        total_price = 0.0

        for cart_item, product in rows:
            subtotal = float(product.price) * cart_item.quantity
            total_price += subtotal
            items.append(
                CartItemRead(
                    id=cart_item.id,
                    product_id=product.id,
                    title=product.title,
                    sku=product.sku,
                    price=float(product.price),
                    quantity=cart_item.quantity,
                    subtotal=subtotal,
                )
            )

        return CartSummary(items=items, total_price=total_price)

    # 3. Удалить одну позицию из корзины (проверяя, что она принадлежит именно этому пользователю)
    @staticmethod
    async def remove_from_cart(
        user_id: int,
        item_id: int,
        session: AsyncSession,
    ) -> dict:
        # Фильтруем сразу по двум условиям: id строки И user_id владельца, чтобы нельзя было удалить чужую корзину
        query = select(CartItem).where(
            CartItem.id == item_id,
            CartItem.user_id == user_id,
        )
        result = await session.execute(query)
        cart_item = result.scalar_one_or_none()

        if cart_item is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Позиция в корзине не найдена",
            )

        await session.delete(cart_item)
        await session.commit()
        return {"message": "Позиция удалена из корзины"}

    # 4. Уменьшить количество конкретной позиции в корзине на 1 штуку
    @staticmethod
    async def decrease_quantity(
        user_id: int,
        item_id: int,
        session: AsyncSession,
    ) -> dict:
        # Ищем позицию сразу по id строки И user_id владельца, чтобы нельзя было трогать чужую корзину
        query = select(CartItem).where(
            CartItem.id == item_id,
            CartItem.user_id == user_id,
        )
        result = await session.execute(query)
        cart_item = result.scalar_one_or_none()

        if cart_item is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Позиция в корзине не найдена",
            )

        # Если в корзине было больше 1 штуки — просто отнимаем единицу
        if cart_item.quantity > 1:
            cart_item.quantity -= 1
            await session.commit()
            await session.refresh(cart_item)
            return {"message": "Количество уменьшено", "quantity": cart_item.quantity}

        # Если оставалась ровно 1 штука — удаляем строку из таблицы целиком, чтобы не висел 0 шт.
        await session.delete(cart_item)
        await session.commit()
        return {"message": "Позиция удалена из корзины", "quantity": 0}

