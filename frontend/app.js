// Переменная let (разрешить изменение) хранит роль текущего пользователя (null — если это Гость)
let currentUserRole = null;

// 1. ГЛАВНАЯ ФУНКЦИЯ: ПЕРЕСТРАИВАЕМ ЭКРАН ПОД РОЛЬ ПОЛЬЗОВАТЕЛЯ
// async function — асинхронная функция (как async def в Python), умеет ждать ответа от сервера
async function updateUIByRole() {
    // localStorage (локальное хранилище) — встроенный сейф браузера.
    // getItem('token') — достаём наш сохранённый JWT-пропуск по ключу 'token'
    const token = localStorage.getItem('token');
    // document.getElementById(...) — ищем на HTML-странице блок по его уникальному паспорту id
    const statusDiv = document.getElementById('auth-status');

    // Сначала на всякий случай вешаем CSS-класс 'hidden' на все закрытые панели (прячем всё)
    // classList.add('hidden') — приклеить наклейку "спрятать" (display: none)
    document.getElementById('panel-admin').classList.add('hidden');
    document.getElementById('panel-staff').classList.add('hidden');
    document.getElementById('panel-client').classList.add('hidden');
    currentUserRole = null;

    // Если токена в сейфе нет — человек Гость:
    // показываем форму входа (remove 'hidden') и прячем кнопку "Выйти" (add 'hidden')
    if (!token) {
        document.getElementById('login-form').classList.remove('hidden');
        document.getElementById('btn-logout').classList.add('hidden');
        statusDiv.innerText = 'Статус: Гость (войдите в аккаунт, чтобы покупать запчасти)';
        statusDiv.style.color = 'black';
        loadProducts();
        return;
    }

    // Если токен есть — спрашиваем у сервера "Кто я?" через роут GET /users/me
    // fetch (сходить и принести) — отправляет HTTP-запрос на твой FastAPI
    const response = await fetch('/users/me', {
        headers: { 'Authorization': 'Bearer ' + token } // Приклеиваем наш пропуск к запросу
    });

    // response.ok — это true (правда), если сервер вернул успешный код (200-299).
    // Если токен просрочен или битый — удаляем его (removeItem) и перезапускаем проверку
    if (!response.ok) {
        localStorage.removeItem('token');
        updateUIByRole();
        return;
    }

    // Распаковываем ответ сервера из текста JSON в обычный объект: {id, email, role}
    const user = await response.json();
    currentUserRole = user.role; // Запоминаем роль ('admin', 'manager' или 'client')

    // Пользователь успешно вошёл: прячем форму с кнопкой "Войти", показываем только кнопку "Выйти"
    document.getElementById('login-form').classList.add('hidden');
    document.getElementById('btn-logout').classList.remove('hidden');

    // .toUpperCase() переводит текст в ЗАГЛАВНЫЕ БУКВЫ (например, admin -> ADMIN)
    statusDiv.innerText = `Статус: Вы вошли как ${user.email} (Роль: ${user.role.toUpperCase()})`;
    statusDiv.style.color = 'green';

    // classList.remove('hidden') — отрываем наклейку "спрятать", блок появляется на экране!
    // Кабинет покупателя открываем для всех вошедших (client, manager, admin)
    document.getElementById('panel-client').classList.remove('hidden');

    // Если роль 'manager' ИЛИ (||) 'admin' — открываем склад и загружаем список клиентов
    if (user.role === 'manager' || user.role === 'admin') {
        document.getElementById('panel-staff').classList.remove('hidden');
        loadUsers();
    }

    // Если роль строго 'admin' — дополнительно открываем красную Панель Главного Администратора
    if (user.role === 'admin') {
        document.getElementById('panel-admin').classList.remove('hidden');
    }

    // Перерисовываем каталог (теперь у авторизованных появятся зелёные кнопки "В корзину")
    loadProducts();
}

// 2. ФУНКЦИЯ ЗАГРУЗКИ КАТАЛОГА ЗАПЧАСТЕЙ (с учётом 4 фильтров поиска)
async function loadProducts() {
    // URLSearchParams — встроенный сборщик хвоста адреса после знака '?'
    const params = new URLSearchParams();

    // .value (значение) — забираем текст из каждого поля фильтра
    // .trim() (подстричь) — отрезает случайные пробелы в начале и конце строки
    const carBrand = document.getElementById('filter-car-brand').value.trim();
    const carModel = document.getElementById('filter-car-model').value.trim();
    const carBody = document.getElementById('filter-car-body').value.trim();
    const category = document.getElementById('filter-category').value.trim();

    // params.append(ключ, значение) — дописываем фильтр в адрес ТОЛЬКО если поле не пустое
    if (carBrand) params.append('car_brand', carBrand);
    if (carModel) params.append('car_model', carModel);
    if (carBody) params.append('car_body', carBody);
    if (category) params.append('category', category);

    // params.toString() (в строку) — склеивает добавленные фильтры в строку вида 'car_brand=hyundai&car_body=xd'
    const queryString = params.toString();
    // Короткий if: если фильтры есть — ставим '?', иначе просто '/products/'
    const url = queryString ? `/products/?${queryString}` : '/products/';

    const response = await fetch(url);
    const products = await response.json();
    const container = document.getElementById('products-list');

    if (products.length === 0) {
        container.innerHTML = '<p>По заданным фильтрам запчасти не найдены.</p>';
        return;
    }

    // products.map(p => ...) — цикл, который превращает каждую деталь p в HTML-карточку
    container.innerHTML = products.map(p => {
        const buyButton = currentUserRole
            ? `<br><button style="margin-top: 8px; background: #28a745;" onclick="alert('Товар «${p.title}» добавлен в корзину!')">🛒 В корзину</button>`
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

// 3. ФУНКЦИЯ СБРОСА ФИЛЬТРОВ ПОИСКА
function resetFilters() {
    document.getElementById('filter-car-brand').value = '';
    document.getElementById('filter-car-model').value = '';
    document.getElementById('filter-car-body').value = '';
    document.getElementById('filter-category').value = '';
    loadProducts();
}

// 4. ФУНКЦИЯ ЗАГРУЗКИ СПИСКА ПОЛЬЗОВАТЕЛЕЙ (вызывается только для manager и admin)
async function loadUsers() {
    const token = localStorage.getItem('token');
    const response = await fetch('/users/', {
        headers: { 'Authorization': 'Bearer ' + token }
    });

    if (response.ok) {
        const users = await response.json();
        document.getElementById('users-list').innerHTML = users.map(u => `
            <div style="padding: 5px 0; border-bottom: 1px solid #eee;">
                ID: <strong>${u.id}</strong> | Email: ${u.email} | Роль: <strong>${u.role}</strong>
            </div>
        `).join('');
    }
}

// 5. ФУНКЦИЯ ВХОДА В АККАУНТ
async function loginUser() {
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    // URLSearchParams — упаковщик данных формы (нужен для OAuth2PasswordRequestForm в FastAPI)
    const formData = new URLSearchParams();
    formData.append('username', email);
    formData.append('password', password);

    const response = await fetch('/users/login', {
        method: 'POST',
        body: formData
    });

    const data = await response.json();
    if (response.ok) {
        localStorage.setItem('token', data.access_token);
        updateUIByRole();
    } else {
        const statusDiv = document.getElementById('auth-status');
        statusDiv.innerText = 'Ошибка входа: ' + data.detail;
        statusDiv.style.color = 'red';
    }
}

// 6. ФУНКЦИЯ ВЫХОДА ИЗ АККАУНТА
function logoutUser() {
    localStorage.removeItem('token');
    updateUIByRole();
}

// 7. ФУНКЦИЯ ДОБАВЛЕНИЯ НОВОЙ ЗАПЧАСТИ НА СКЛАД
async function createProduct() {
    const token = localStorage.getItem('token');
    const statusDiv = document.getElementById('create-status');

    // Собираем словарь из всех 9 полей формы. Number() превращает текст в число (как int() в Python)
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
        body: JSON.stringify(newProduct)        // JSON.stringify превращает словарь в строку для отправки
    });

    const data = await response.json();
    if (response.ok) {
        statusDiv.innerText = 'Успешно добавлено! ID: ' + data.id;
        statusDiv.style.color = 'green';
        loadProducts(); // Сразу обновляем витрину товаров
    } else {
        statusDiv.innerText = 'Ошибка (' + response.status + '): ' + (data.detail || 'Проверьте поля');
        statusDiv.style.color = 'red';
    }
}

// При первом открытии страницы сразу запускаем проверку роли и отрисовку нужных панелей
updateUIByRole();
