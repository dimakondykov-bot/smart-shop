// Загрузка корзины текущего пользователя (GET /cart/)
async function loadCart() {
    const token = localStorage.getItem('token');
    const container = document.getElementById('cart-items');

    // Гостю корзину не запрашиваем
    if (!token) {
        container.innerHTML = 'Войдите в аккаунт, чтобы пользоваться корзиной.';
        return;
    }

    const response = await fetch('/cart/', {
        headers: { 'Authorization': 'Bearer ' + token }
    });

    if (!response.ok) {
        container.innerHTML = 'Не удалось загрузить корзину.';
        return;
    }

    // Сервер вернёт объект CartSummary: { items: [...], total_price: число }
    const cart = await response.json();

    if (cart.items.length === 0) {
        container.innerHTML = 'Корзина пока пуста.';
        return;
    }

    // Рисуем каждую позицию из базы: кнопки "-" (-1 шт.), "+" (+1 шт.) и "Убрать" (удалить всю строку)
    const rowsHtml = cart.items.map(item => `
        <div style="padding: 6px 0; border-bottom: 1px solid #ddd;">
            <strong>${item.title}</strong> (<code>${item.sku}</code>) —
            ${item.price} ₽ × <strong>${item.quantity} шт.</strong> = <strong>${item.subtotal} ₽</strong>
            <button style="margin-left: 10px; padding: 3px 9px; background: #f0ad4e;"
                    onclick="decreaseCartItem(${item.id})">−</button>
            <button style="margin-left: 4px; padding: 3px 9px; background: #28a745;"
                    onclick="addToCart(${item.product_id})">+</button>
            <button style="margin-left: 8px; padding: 3px 8px; background: #d9534f;"
                    onclick="removeFromCart(${item.id})">Убрать</button>
        </div>
    `).join('');

    container.innerHTML = rowsHtml + `
        <div style="margin-top: 10px; font-weight: bold;">
            Итого к оплате: ${cart.total_price} ₽
        </div>
    `;
}

// Уменьшение количества позиции на 1 штуку (PATCH /cart/{item_id}/decrease)
async function decreaseCartItem(itemId) {
    const token = localStorage.getItem('token');
    if (!token) return;

    const response = await fetch(`/cart/${itemId}/decrease`, {
        method: 'PATCH',
        headers: { 'Authorization': 'Bearer ' + token }
    });

    if (response.ok) {
        loadCart();
    }
}

// Добавление запчасти в корзину или +1 шт. (POST /cart/)
async function addToCart(productId) {
    const token = localStorage.getItem('token');
    if (!token) return;

    const response = await fetch('/cart/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify({ product_id: productId, quantity: 1 })
    });

    if (response.ok) {
        loadCart();
    } else {
        const data = await response.json();
        alert('Ошибка: ' + (data.detail || 'Не удалось добавить товар'));
    }
}

// Удаление всей позиции из корзины (DELETE /cart/{item_id})
async function removeFromCart(itemId) {
    const token = localStorage.getItem('token');
    if (!token) return;

    const response = await fetch(`/cart/${itemId}`, {
        method: 'DELETE',
        headers: { 'Authorization': 'Bearer ' + token }
    });

    if (response.ok) {
        loadCart();
    }
}
