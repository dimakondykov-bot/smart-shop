// Словарь понятных русских названий для статусов из базы данных
const REPAIR_STATUS_LABELS = {
    created: 'Создана',
    diagnostics: 'Диагностика',
    repairing: 'В ремонте',
    ready: 'Готова'
};

// Создание заявки на ремонт (POST /repairs/)
async function createRepair() {
    const token = localStorage.getItem('token');
    const statusDiv = document.getElementById('repair-status');

    const carInfo = document.getElementById('r-car-info').value.trim();
    const description = document.getElementById('r-description').value.trim();
    const scheduledAt = document.getElementById('r-scheduled-at').value;

    if (!scheduledAt) {
        statusDiv.innerText = 'Выберите дату и время визита';
        statusDiv.style.color = 'red';
        return;
    }

    const response = await fetch('/repairs/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify({
            car_info: carInfo,
            description: description,
            scheduled_at: scheduledAt
        })
    });

    const data = await response.json();
    if (response.ok) {
        statusDiv.innerText = 'Заявка создана! Номер: #' + data.id;
        statusDiv.style.color = 'green';
        document.getElementById('r-car-info').value = '';
        document.getElementById('r-description').value = '';
        loadMyRepairs();
        if (currentUserRole === 'manager' || currentUserRole === 'admin') {
            loadAllRepairs();
        }
    } else {
        statusDiv.innerText = 'Ошибка (' + response.status + '): ' + (data.detail || 'Проверьте заполнение полей');
        statusDiv.style.color = 'red';
    }
}

// Загрузка заявок текущего пользователя (GET /repairs/my)
async function loadMyRepairs() {
    const token = localStorage.getItem('token');
    const container = document.getElementById('my-repairs-list');
    if (!token) return;

    const response = await fetch('/repairs/my', {
        headers: { 'Authorization': 'Bearer ' + token }
    });

    if (!response.ok) {
        container.innerHTML = 'Не удалось загрузить заявки.';
        return;
    }

    const repairs = await response.json();
    if (repairs.length === 0) {
        container.innerHTML = 'Заявок пока нет.';
        return;
    }

    // replace('T', ' ') меняет разделитель даты (2026-12-31T14:30:00) на обычный пробел
    container.innerHTML = repairs.map(r => `
        <div style="padding: 6px 0; border-bottom: 1px solid #ddd;">
            <strong>#${r.id} — ${r.car_info}</strong> | Статус: <strong>${REPAIR_STATUS_LABELS[r.status] || r.status}</strong><br>
            Проблема: ${r.description} | Запись: ${r.scheduled_at.replace('T', ' ').slice(0, 16)}
        </div>
    `).join('');
}

// Загрузка всех заявок клиентов для сотрудников (GET /repairs/)
async function loadAllRepairs() {
    const token = localStorage.getItem('token');
    const container = document.getElementById('all-repairs-list');
    if (!token) return;

    const response = await fetch('/repairs/', {
        headers: { 'Authorization': 'Bearer ' + token }
    });

    if (!response.ok) {
        container.innerHTML = 'Не удалось загрузить список заявок.';
        return;
    }

    const repairs = await response.json();
    if (repairs.length === 0) {
        container.innerHTML = 'Заявок в автосервис пока нет.';
        return;
    }

    // <select> — выпадающий список статусов; onchange срабатывает сразу при выборе нового пункта
    container.innerHTML = repairs.map(r => `
        <div style="padding: 8px 0; border-bottom: 1px solid #eee;">
            <strong>#${r.id}</strong> (Клиент ID: ${r.client_id}) — <strong>${r.car_info}</strong><br>
            Проблема: ${r.description} | Запись: ${r.scheduled_at.replace('T', ' ').slice(0, 16)}<br>
            Статус:
            <select onchange="changeRepairStatus(${r.id}, this.value)">
                <option value="created" ${r.status === 'created' ? 'selected' : ''}>Создана</option>
                <option value="diagnostics" ${r.status === 'diagnostics' ? 'selected' : ''}>Диагностика</option>
                <option value="repairing" ${r.status === 'repairing' ? 'selected' : ''}>В ремонте</option>
                <option value="ready" ${r.status === 'ready' ? 'selected' : ''}>Готова</option>
            </select>
        </div>
    `).join('');
}

// Смена статуса заявки сотрудником (PATCH /repairs/{repair_id}/status)
async function changeRepairStatus(repairId, newStatus) {
    const token = localStorage.getItem('token');
    if (!token) return;

    const response = await fetch(`/repairs/${repairId}/status`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify({ status: newStatus })
    });

    if (response.ok) {
        loadMyRepairs();
        loadAllRepairs();
    }
}
