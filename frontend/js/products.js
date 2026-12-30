// Загрузка каталога запчастей с учётом 4 фильтров поиска (GET /products/)
async function loadProducts() {
    // URLSearchParams — сборщик хвоста адреса после знака '?'
    const params = new URLSearchParams();

    // .value — забираем текст из поля, .trim() — отрезаем случайные пробелы по краям
    const carBrand = document.getElementById('filter-car-brand').value.trim();
    const carModel = document.getElementById('filter-car-model').value.trim();
    const carBody = document.getElementById('filter-car-body').value.trim();
    const category = document.getElementById('filter-category').value.trim();

    // Дописываем фильтр в адрес ТОЛЬКО если поле не пустое
    if (carBrand) params.append('car_brand', carBrand);
    if (carModel) params.append('car_model', carModel);
    if (carBody) params.append('car_body', carBody);
    if (category) params.append('category', category);

    const queryString = params.toString();
    const url = queryString ? `/products/?${queryString}` : '/products/';

    const response = await fetch(url);
    const products = await response.json();
    const container = document.getElementById('products-list');

    if (products.length === 0) {
        container.innerHTML = '<p>По заданным фильтрам запчасти не найдены.</p>';
        return;
    }

    // Превращаем каждую деталь p в HTML-карточку; кнопка покупки видна только вошедшим пользователям
    container.innerHTML = products.map(p => {
        const buyButton = currentUserRole
            ? `<br><button style="margin-top: 8px; background: #28a745;" onclick="addToCart(${p.id})">🛒 В корзину</button>`
            : '';

        return `
            <div class="card">
                <strong>${p.title}</strong> (${p.brand}) — Артикул: <code>${p.sku}</code><br>
                Авто: ${p.car_brand} ${p.car_model} (${p.car_body}) | Категория: ${p.category}<br>
                Цена: <strong>${p.price} ₽</strong> | В наличии: ${p.stock} шт.
                ${buyButton}
            </div>
        `;
    }).join('');
}

// Сброс всех 4 полей фильтра и повторная загрузка полного каталога
function resetFilters() {
    document.getElementById('filter-car-brand').value = '';
    document.getElementById('filter-car-model').value = '';
    document.getElementById('filter-car-body').value = '';
    document.getElementById('filter-category').value = '';
    loadProducts();
}

// Добавление новой запчасти на склад (POST /products/, доступно admin и manager)
async function createProduct() {
    const token = localStorage.getItem('token');
    const statusDiv = document.getElementById('create-status');

    // Number() превращает текст из окошка ввода в число (как int() в Python)
    const newProduct = {
        title: document.getElementById('p-title').value,
        sku: document.getElementById('p-sku').value,
        brand: document.getElementById('p-brand').value,
        price: Number(document.getElementById('p-price').value),
        stock: Number(document.getElementById('p-stock').value),
        car_brand: document.getElementById('p-car-brand').value,
        car_model: document.getElementById('p-car-model').value,
        car_body: document.getElementById('p-car-body').value,
        category: document.getElementById('p-category').value
    };

    const response = await fetch('/products/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json', // Предупреждаем сервер, что шлём JSON
            'Authorization': 'Bearer ' + token  // Предъявляем пропуск сотрудника
        },
        body: JSON.stringify(newProduct)        // Превращаем объект в JSON-строку
    });

    const data = await response.json();
    if (response.ok) {
        statusDiv.innerText = 'Успешно добавлено! ID: ' + data.id;
        statusDiv.style.color = 'green';
        loadProducts();
    } else {
        statusDiv.innerText = 'Ошибка (' + response.status + '): ' + (data.detail || 'Проверьте поля');
        statusDiv.style.color = 'red';
    }
}
