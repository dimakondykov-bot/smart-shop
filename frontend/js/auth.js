// Переменная let хранит роль текущего пользователя (null — если это Гость); видна всем остальным js-файлам
let currentUserRole = null;

// Главная функция: проверяет токен и показывает только те панели, которые разрешены роли
async function updateUIByRole() {
    const token = localStorage.getItem('token');
    const statusDiv = document.getElementById('auth-status');

    // Сначала прячем все закрытые панели (вешаем CSS-класс hidden)
    document.getElementById('panel-admin').classList.add('hidden');
    document.getElementById('panel-staff').classList.add('hidden');
    document.getElementById('panel-client').classList.add('hidden');
    currentUserRole = null;

    // Если токена нет — режим Гостя: показываем форму входа, прячем анкету регистрации и кнопку "Выйти"
    if (!token) {
        document.getElementById('login-form').classList.remove('hidden');
        document.getElementById('register-form').classList.add('hidden');
        document.getElementById('auth-title').innerText = 'Вход в систему';
        document.getElementById('btn-logout').classList.add('hidden');
        statusDiv.innerText = 'Статус: Гость (войдите в аккаунт, чтобы покупать запчасти)';
        statusDiv.style.color = 'black';
        loadProducts();
        return;
    }

    // Спрашиваем у сервера "Кто я?" через GET /users/me
    const response = await fetch('/users/me', {
        headers: { 'Authorization': 'Bearer ' + token }
    });

    // Если токен просрочен или битый — удаляем его и переходим в режим Гостя
    if (!response.ok) {
        localStorage.removeItem('token');
        updateUIByRole();
        return;
    }

    const user = await response.json();
    currentUserRole = user.role;

    // Пользователь вошёл: прячем форму входа и анкету регистрации, показываем только кнопку "Выйти"
    document.getElementById('login-form').classList.add('hidden');
    document.getElementById('register-form').classList.add('hidden');
    document.getElementById('auth-title').innerText = 'Вход в систему';
    document.getElementById('btn-logout').classList.remove('hidden');

    statusDiv.innerText = `Статус: Вы вошли как ${user.email} (Роль: ${user.role.toUpperCase()})`;
    statusDiv.style.color = 'green';

    // Кабинет покупателя открываем всем вошедшим и сразу грузим корзину и свои заявки в сервис
    document.getElementById('panel-client').classList.remove('hidden');
    loadCart();
    loadMyRepairs();

    // Сотрудникам (manager и admin) открываем склад, список клиентов и все заявки автосервиса
    if (user.role === 'manager' || user.role === 'admin') {
        document.getElementById('panel-staff').classList.remove('hidden');
        loadUsers();
        loadAllRepairs();
    }

    // Главному администратору дополнительно открываем красную панель
    if (user.role === 'admin') {
        document.getElementById('panel-admin').classList.remove('hidden');
    }

    loadProducts();
}

// Загрузка списка пользователей (GET /users/, доступно manager и admin)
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

// Вход в аккаунт (POST /users/login)
async function loginUser() {
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    // OAuth2PasswordRequestForm на бэкенде ждёт поля username и password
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

// Показываем анкету регистрации и прячем форму входа (запрос на сервер здесь НЕ идёт)
function openRegisterForm() {
    document.getElementById('login-form').classList.add('hidden');
    document.getElementById('register-form').classList.remove('hidden');
    document.getElementById('auth-title').innerText = 'Регистрация нового пользователя';
    const statusDiv = document.getElementById('auth-status');
    statusDiv.innerText = 'Заполните анкету и нажмите «Зарегистрироваться»';
    statusDiv.style.color = 'black';
}

// Возвращаем экран обратно к форме входа
function openLoginForm() {
    document.getElementById('register-form').classList.add('hidden');
    document.getElementById('login-form').classList.remove('hidden');
    document.getElementById('auth-title').innerText = 'Вход в систему';
}

// Отправка заполненной анкеты на POST /users/register (сервер всегда выдаёт роль client)
async function submitRegister() {
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;
    const passwordConfirm = document.getElementById('reg-password-confirm').value;
    const statusDiv = document.getElementById('auth-status');

    // Проверяем поля на стороне браузера до отправки запроса
    if (!email || !email.includes('@')) {
        statusDiv.innerText = 'Введите корректный Email со знаком @';
        statusDiv.style.color = 'red';
        return;
    }
    if (password.length < 6) {
        statusDiv.innerText = 'Пароль должен быть не короче 6 символов';
        statusDiv.style.color = 'red';
        return;
    }
    if (password !== passwordConfirm) {
        statusDiv.innerText = 'Пароли не совпадают';
        statusDiv.style.color = 'red';
        return;
    }

    const response = await fetch('/users/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, password: password })
    });

    const data = await response.json();
    if (response.ok) {
        // Подставляем созданную почту и пароль в форму входа и возвращаем пользователя на неё
        document.getElementById('login-email').value = email;
        document.getElementById('login-password').value = password;
        openLoginForm();
        statusDiv.innerText = `Аккаунт создан: ${data.email} (Роль: ${data.role.toUpperCase()}). Нажмите «Войти».`;
        statusDiv.style.color = 'green';
    } else {
        const errorText = Array.isArray(data.detail)
            ? data.detail[0].msg
            : (data.detail || 'Проверьте почту и пароль');
        statusDiv.innerText = 'Ошибка регистрации: ' + errorText;
        statusDiv.style.color = 'red';
    }
}

// Выход из аккаунта
function logoutUser() {
    localStorage.removeItem('token');
    updateUIByRole();
}

// Точка запуска: стоит в auth.js, который подключается ПОСЛЕДНИМ, когда все остальные файлы уже загружены
updateUIByRole();
