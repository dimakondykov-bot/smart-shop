from ast import List

from pydantic import BaseModel, Field
# BaseModel — базовый класс Pydantic для проверки типов данных в запросах и ответах
# Field — инструмент для ограничений (например, запретить отрицательное количество)


# Схема для добавления товара в корзину (приходит от сайта в POST /cart/)
class CartItemCreate(BaseModel):
    # ID запчасти из таблицы products
    product_id: int
    # quantity (количество): по умолчанию 1, а ge=1 (greater or equal — больше или равно) запрещает 0 и минус
    quantity: int = Field(default=1, ge=1)antity: int = Field(default=1,ge=1)

# Схема одной позиции корзины, которую сервер возвращает пользователю
class CartItemRead(BaseModel):
    id: int
    product_id: int
    title: str
    sku: str
    price: float
    quantity: int
    # subtotal (подытог) — цена * количество по этой конкретной позиции
    subtotal: float

# Схема всей корзины целиком (список позиций + общая сумма заказа)
class CartSummary(BaseModel):
    items: list[CartItemRead]
    # total_price (итоговая цена) — сумма всех subtotal в корзине
    total_price: float