const API = location.hostname === 'localhost' || location.hostname === '127.0.0.1'
    ? 'http://localhost:3000/api'
    : 'https://web-project-ashen-three.vercel.app/api';

const token = sessionStorage.getItem('token');
const user = JSON.parse(sessionStorage.getItem('user') || 'null');
const $ = id => document.getElementById(id);

let scheduledItems = [];
let workLogs = [];
let reportCategories = [];
let editingTaskId = null;
let editingLogId = null;

if (!token) location.href = 'login.html';

document.addEventListener('DOMContentLoaded', async () => {
    try {
        await request('/auth/me');
    } catch {
        logout();
        return;
    }

    const name = user?.name || 'User';
    $('userName').textContent = name;
    $('welcomeName').textContent = name;
    $('userAvatar').textContent = name[0].toUpperCase();

    document.querySelectorAll('.nav-item, [data-open-page]').forEach(button => {
        button.addEventListener('click', () => openPage(button.dataset.page || button.dataset.openPage));
    });
    $('logoutButton').addEventListener('click', logout);
    $('scheduleForm').addEventListener('submit', saveScheduledItem);
    $('workLogForm').addEventListener('submit', saveWorkLog);
    $('reportForm').addEventListener('submit', generateReport);
    $('schedule_category_id').addEventListener('change', () =>
        loadSubcategories('schedule_category_id', 'schedule_subcategory_id'));
    $('category_id').addEventListener('change', () =>
        loadSubcategories('category_id', 'subcategory_id'));

    setToday();
    setReportRange();
    try {
        await Promise.all([loadCategories(), loadScheduledItems(), loadWorkLogs()]);
    } catch (error) {
        alert(error.message);
    }
});

async function request(path, options = {}) {
    const headers = { Authorization: `Bearer ${token}`, ...options.headers };
    if (options.body) headers['Content-Type'] = 'application/json';
    const response = await fetch(API + path, { ...options, headers });
    const text = await response.text();
    const data = text ? JSON.parse(text) : null;
    if (!response.ok) throw new Error(data?.error || 'Request failed');
    return data;
}

function logout() {
    sessionStorage.clear();
    location.href = 'login.html';
}

function openPage(name) {
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(button => button.classList.remove('active'));
    $(`page-${name}`).classList.add('active');
    document.querySelector(`[data-page="${name}"]`)?.classList.add('active');
}

async function loadScheduledItems() {
    scheduledItems = await request('/scheduled-items');
    $('scheduledCount').textContent = scheduledItems.length;
    $('homeScheduleList').innerHTML = scheduledItems.length
        ? scheduledItems.slice(0, 3).map(item => `
            <div class="task-row"><div>
                <strong>${escapeHtml(item.title)}</strong>
                <p>${escapeHtml(item.item_type)} · ${formatDateTime(item.start_date)}</p>
            </div></div>`).join('')
        : 'No scheduled tasks yet.';
    renderScheduleList();
    $('scheduled_item_id').innerHTML = '<option value="">None</option>' +
        scheduledItems.map(item => `<option value="${item.item_id}">${escapeHtml(item.title)}</option>`).join('');
}

function renderScheduleList() {
    $('scheduleList').innerHTML = scheduledItems.length
        ? scheduledItems.map(item => `
            <div class="task-row">
                <div>
                    <strong>${escapeHtml(item.title)}</strong>
                    <p>${escapeHtml(item.item_type)} | ${formatDateTime(item.start_date)} - ${formatDateTime(item.end_date)}</p>
                    <p>${escapeHtml(item.category_name || 'Not set')} | ${escapeHtml(item.subcategory_name || 'Not set')} | ${escapeHtml(item.time_of_day || 'Not set')}</p>
                </div>
                <div class="actions">
                    <button onclick="editScheduledItem(${item.item_id})">Edit</button>
                    <button class="delete-button" onclick="deleteScheduledItem(${item.item_id})">Delete</button>
                </div>
            </div>`).join('')
        : 'No scheduled tasks yet.';
}

async function saveScheduledItem(event) {
    event.preventDefault();
    const item = {
        title: $('title').value,
        item_type: $('item_type').value,
        category_id: $('schedule_category_id').value,
        subcategory_id: $('schedule_subcategory_id').value || null,
        time_of_day: $('schedule_time_of_day').value,
        start_date: $('start_date').value,
        end_date: $('end_date').value || null
    };
    try {
        await request(editingTaskId ? `/scheduled-items/${editingTaskId}` : '/scheduled-items', {
            method: editingTaskId ? 'PUT' : 'POST',
            body: JSON.stringify(item)
        });
        editingTaskId = null;
        $('scheduleForm').reset();
        $('scheduleSubmitButton').textContent = 'Add Task';
        resetSubcategory('schedule_subcategory_id');
        await loadScheduledItems();
    } catch (error) {
        alert(error.message);
    }
}

async function editScheduledItem(id) {
    const item = scheduledItems.find(task => task.item_id == id);
    if (!item) return;
    editingTaskId = id;
    $('title').value = item.title;
    $('item_type').value = item.item_type;
    $('schedule_category_id').value = item.category_id || '';
    await loadSubcategories('schedule_category_id', 'schedule_subcategory_id');
    $('schedule_subcategory_id').value = item.subcategory_id || '';
    $('schedule_time_of_day').value = item.time_of_day || '';
    $('start_date').value = inputDate(item.start_date);
    $('end_date').value = inputDate(item.end_date);
    $('scheduleSubmitButton').textContent = 'Update Task';
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function deleteScheduledItem(id) {
    if (!confirm('Delete this scheduled task?')) return;
    try {
        await request(`/scheduled-items/${id}`, { method: 'DELETE' });
        await loadScheduledItems();
    } catch (error) {
        alert(error.message);
    }
}

async function loadCategories() {
    const categories = await request('/categories');
    const options = '<option value="">Select Category</option>' +
        categories.map(item => `<option value="${item.category_id}">${escapeHtml(item.category_name)}</option>`).join('');
    $('category_id').innerHTML = options;
    $('schedule_category_id').innerHTML = options;
}

async function loadSubcategories(categoryId, subcategoryId) {
    resetSubcategory(subcategoryId);
    const id = $(categoryId).value;
    if (!id) return;
    const items = await request(`/categories/${id}/subcategories`);
    $(subcategoryId).innerHTML += items.map(item =>
        `<option value="${item.subcategory_id}">${escapeHtml(item.subcategory_name)}</option>`).join('');
}

function resetSubcategory(id) {
    $(id).innerHTML = '<option value="">Select Subcategory</option>';
}

async function loadWorkLogs() {
    workLogs = await request('/worklogs');
    $('workLogCount').textContent = workLogs.length;
    $('workLogList').innerHTML = workLogs.length
        ? workLogs.map(log => `
            <div class="task-row">
                <div>
                    <strong>${escapeHtml(log.category_name)}</strong>
                    <p>${escapeHtml(log.description)}</p>
                </div>
                <div class="actions">
                    <span>${log.hours}h · ${formatDate(log.work_date)}</span>
                    <button onclick="editWorkLog(${log.log_id})">Edit</button>
                    <button class="delete-button" onclick="deleteWorkLog(${log.log_id})">Delete</button>
                </div>
            </div>`).join('')
        : 'No work logs yet.';
}

async function saveWorkLog(event) {
    event.preventDefault();
    const log = {
        work_date: $('work_date').value,
        hours: $('hours').value,
        time_of_day: $('time_of_day').value,
        scheduled_item_id: $('scheduled_item_id').value || null,
        category_id: $('category_id').value,
        subcategory_id: $('subcategory_id').value || null,
        description: $('description').value
    };
    try {
        await request(editingLogId ? `/worklogs/${editingLogId}` : '/worklogs', {
            method: editingLogId ? 'PUT' : 'POST',
            body: JSON.stringify(log)
        });
        editingLogId = null;
        $('workLogForm').reset();
        $('workLogSubmitButton').textContent = 'Add Work Log';
        resetSubcategory('subcategory_id');
        setToday();
        await loadWorkLogs();
    } catch (error) {
        alert(error.message);
    }
}

async function editWorkLog(id) {
    const log = workLogs.find(item => item.log_id == id);
    if (!log) return;
    editingLogId = id;
    $('work_date').value = inputDate(log.work_date).slice(0, 10);
    $('hours').value = log.hours;
    $('time_of_day').value = log.time_of_day;
    $('scheduled_item_id').value = log.scheduled_item_id || '';
    $('category_id').value = log.category_id;
    await loadSubcategories('category_id', 'subcategory_id');
    $('subcategory_id').value = log.subcategory_id || '';
    $('description').value = log.description;
    $('workLogSubmitButton').textContent = 'Update Work Log';
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function deleteWorkLog(id) {
    if (!confirm('Delete this work log?')) return;
    try {
        await request(`/worklogs/${id}`, { method: 'DELETE' });
        await loadWorkLogs();
    } catch (error) {
        alert(error.message);
    }
}

async function generateReport(event) {
    event.preventDefault();
    try {
        const from = $('reportFrom').value;
        const to = $('reportTo').value;
        const report = await request(`/reports?from=${from}&to=${to}`);
        renderReport(report);
    } catch (error) {
        alert(error.message);
    }
}

function sumHours(logs) {
    return logs.reduce((total, log) => total + Number(log.hours), 0);
}

function renderReport(report) {
    const grouped = {};
    for (const log of report.work_logs) {
        const name = log.category_name || 'Uncategorized';
        const subcategory = log.subcategory_name || 'Other';
        if (!grouped[name]) grouped[name] = { name, hours: 0, subcategories: {} };
        grouped[name].hours += Number(log.hours);
        if (!grouped[name].subcategories[subcategory]) grouped[name].subcategories[subcategory] = [];
        grouped[name].subcategories[subcategory].push(log);
    }
    reportCategories = Object.values(grouped);
    $('reportResult').innerHTML = reportCategories.length
        ? reportCategories.map(renderCategoryReport).join('')
        : '<div class="card">No work recorded.</div>';
}

function renderCategoryReport(category, index) {
    const sections = Object.entries(category.subcategories).map(([name, logs]) => `
        <div class="report-subcategory">
            <h4>${escapeHtml(name)} — ${sumHours(logs)} hours</h4>
            ${logs.map(log => `
                <div class="task-row">
                    <div>
                        <strong>${escapeHtml(log.scheduled_item || log.description)}</strong>
                        ${log.scheduled_item ? `<p>${escapeHtml(log.description)}</p>` : ''}
                    </div>
                    <span>${log.hours}h · ${escapeHtml(log.time_of_day)} · ${formatDate(log.work_date)}</span>
                </div>`).join('')}
        </div>`).join('');

    return `
        <div class="report-category">
            <div class="report-category-header">
                <div><h2>${escapeHtml(category.name)}</h2>
                    <strong>Total Hours: ${category.hours}</strong></div>
                <button class="primary-button" onclick="copyCategoryReport(${index})">Copy</button>
            </div>
            ${sections}
        </div>`;
}

async function copyCategoryReport(index) {
    const category = reportCategories[index];
    if (!category) return;
    let text = `${category.name}\nTotal Hours: ${category.hours}\n\n`;
    for (const [name, logs] of Object.entries(category.subcategories)) {
        text += `${name} - ${sumHours(logs)} hours\n`;
        for (const log of logs) {
            const description = log.scheduled_item
                ? `${log.scheduled_item}: ${log.description}`
                : log.description;
            text += `- ${description} (${log.hours} hours, ${log.time_of_day}, ${formatDate(log.work_date)})\n`;
        }
        text += '\n';
    }
    try {
        await navigator.clipboard.writeText(text);
        alert('Category report copied.');
    } catch {
        alert('Could not copy the report.');
    }
}

function setToday() {
    $('work_date').value = formatInputDate(new Date());
}

function setReportRange() {
    const today = new Date();
    $('reportFrom').value = formatInputDate(new Date(today.getFullYear(), today.getMonth() - 1, 16));
    $('reportTo').value = formatInputDate(new Date(today.getFullYear(), today.getMonth(), 15));
}

function formatInputDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function inputDate(date) {
    return date ? String(date).slice(0, 16) : '';
}

function formatDate(date) {
    if (!date) return 'N/A';
    const [year, month, day] = String(date).split('T')[0].split('-');
    return `${month}/${day}/${year}`;
}

function formatDateTime(date) {
    if (!date) return 'N/A';
    const [day, time = ''] = String(date).split('T');
    return `${formatDate(day)} ${time.slice(0, 5)}`.trim();
}

function escapeHtml(text) {
    return String(text ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
    })[character]);
}
