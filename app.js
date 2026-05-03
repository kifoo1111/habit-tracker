// API базовый URL
const API_URL = 'https://habit-tracker-backend-1-t4ua.onrender.com/api';

// DOM элементы
let authButtons, userInfo, loginForm, registerForm, appContent, welcomeMessage;
let loginBtn, registerBtn, logoutBtn, submitLogin, submitRegister, showRegister, showLogin;
let addHabitBtn, habitsList, userName, currentDate, currentTime, totalHabits, completedToday;
let totalCompleted, activeHabits;

// Токен авторизации
let authToken = localStorage.getItem('authToken') || '';

// Инициализация приложения
document.addEventListener('DOMContentLoaded', function() {
    initializeElements();
    setupEventListeners();
    updateDateTime();
    
    // Проверяем авторизацию
    if (authToken) {
        checkAuth();
    } else {
        showWelcomeScreen();
    }
});

// Инициализация DOM элементов
function initializeElements() {
    authButtons = document.getElementById('authButtons');
    userInfo = document.getElementById('userInfo');
    loginForm = document.getElementById('loginForm');
    registerForm = document.getElementById('registerForm');
    appContent = document.getElementById('appContent');
    welcomeMessage = document.getElementById('welcomeMessage');
    
    loginBtn = document.getElementById('loginBtn');
    registerBtn = document.getElementById('registerBtn');
    logoutBtn = document.getElementById('logoutBtn');
    submitLogin = document.getElementById('submitLogin');
    submitRegister = document.getElementById('submitRegister');
    showRegister = document.getElementById('showRegister');
    showLogin = document.getElementById('showLogin');
    
    addHabitBtn = document.getElementById('addHabit');
    habitsList = document.getElementById('habitsList');
    userName = document.getElementById('userName');
    currentDate = document.getElementById('currentDate');
    currentTime = document.getElementById('currentTime');
    
    totalHabits = document.getElementById('totalHabits');
    completedToday = document.getElementById('completedToday');
    totalCompleted = document.getElementById('totalCompleted');
    activeHabits = document.getElementById('activeHabits');
}

// Настройка обработчиков событий
function setupEventListeners() {
    // Кнопки аутентификации
    if (loginBtn) loginBtn.addEventListener('click', () => showForm('login'));
    if (registerBtn) registerBtn.addEventListener('click', () => showForm('register'));
    if (logoutBtn) logoutBtn.addEventListener('click', logout);
    
    // Формы
    if (submitLogin) submitLogin.addEventListener('click', login);
    if (submitRegister) submitRegister.addEventListener('click', register);
    
    // Ссылки переключения форм
    if (showRegister) showRegister.addEventListener('click', (e) => {
        e.preventDefault();
        showForm('register');
    });
    if (showLogin) showLogin.addEventListener('click', (e) => {
        e.preventDefault();
        showForm('login');
    });
    
    // Привычки
    if (addHabitBtn) addHabitBtn.addEventListener('click', addHabit);
}

// Функции отображения экранов
function showWelcomeScreen() {
    if (loginForm) loginForm.classList.add('hidden');
    if (registerForm) registerForm.classList.add('hidden');
    if (appContent) appContent.classList.add('hidden');
    if (userInfo) userInfo.classList.add('hidden');
    
    if (authButtons) authButtons.classList.remove('hidden');
    if (welcomeMessage) welcomeMessage.classList.remove('hidden');
}

function showForm(formType) {
    if (welcomeMessage) welcomeMessage.classList.add('hidden');
    if (loginForm) loginForm.classList.add('hidden');
    if (registerForm) registerForm.classList.add('hidden');
    if (authButtons) authButtons.classList.add('hidden');
    
    if (formType === 'login') {
        if (loginForm) {
            loginForm.classList.remove('hidden');
            document.getElementById('loginEmail').value = '';
            document.getElementById('loginPassword').value = '';
        }
    } else {
        if (registerForm) {
            registerForm.classList.remove('hidden');
            document.getElementById('registerName').value = '';
            document.getElementById('registerEmail').value = '';
            document.getElementById('registerPassword').value = '';
            document.getElementById('confirmPassword').value = '';
        }
    }
}

function showApp() {
    if (welcomeMessage) welcomeMessage.classList.add('hidden');
    if (loginForm) loginForm.classList.add('hidden');
    if (registerForm) registerForm.classList.add('hidden');
    if (authButtons) authButtons.classList.add('hidden');
    
    if (userInfo) userInfo.classList.remove('hidden');
    if (appContent) appContent.classList.remove('hidden');
    
    loadHabits();
    updateStats();
}

// API функции
async function apiRequest(endpoint, method = 'GET', data = null) {
    const url = `${API_URL}${endpoint}`;
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json',
        }
    };
    
    if (authToken) {
        options.headers.Authorization = `Bearer ${authToken}`;
    }
    
    if (data) {
        options.body = JSON.stringify(data);
    }
    
    try {
        const response = await fetch(url, options);
        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.error || `Ошибка ${response.status}`);
        }
        
        return result;
    } catch (error) {
        console.error('API ошибка:', error);
        throw error;
    }
}

// Проверка авторизации
async function checkAuth() {
    try {
        const result = await apiRequest('/auth/me');
        if (result.user) {
            if (userName) userName.textContent = result.user.name;
            showApp();
        }
    } catch (error) {
        localStorage.removeItem('authToken');
        authToken = '';
        showWelcomeScreen();
    }
}

// Основные функции приложения
async function login() {
    try {
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;
        
        const result = await apiRequest('/auth/login', 'POST', { email, password });
        
        if (result.token) {
            authToken = result.token;
            localStorage.setItem('authToken', authToken);
            
            if (userName && result.user) {
                userName.textContent = result.user.name;
            }
            
            showNotification('Вход выполнен успешно', 'success');
            showApp();
        }
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function register() {
    try {
        const name = document.getElementById('registerName').value;
        const email = document.getElementById('registerEmail').value;
        const password = document.getElementById('registerPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        
        // Базовая валидация
        if (password !== confirmPassword) {
            throw new Error('Пароли не совпадают');
        }
        
        const result = await apiRequest('/auth/register', 'POST', { name, email, password });
        
        if (result.token) {
            authToken = result.token;
            localStorage.setItem('authToken', authToken);
            
            if (userName && result.user) {
                userName.textContent = result.user.name;
            }
            
            showNotification('Регистрация прошла успешно!', 'success');
            showApp();
        }
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function logout() {
    try {
        await apiRequest('/auth/logout', 'POST');
        authToken = '';
        localStorage.removeItem('authToken');
        showNotification('Вы вышли из системы', 'success');
        showWelcomeScreen();
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function addHabit() {
    try {
        const name = document.getElementById('habitName').value;
        const category = document.getElementById('habitCategory').value;
        const time = document.getElementById('habitTime').value;
        
        if (!name) {
            throw new Error('Введите название привычки');
        }
        
        const result = await apiRequest('/habits', 'POST', { 
            name, 
            category, 
            time: time || null 
        });
        
        if (result.success) {
            showNotification('Привычка добавлена', 'success');
            document.getElementById('habitName').value = '';
            document.getElementById('habitTime').value = '';
            loadHabits();
            updateStats();
        }
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function toggleHabitCompletion(habitId, isCompleted) {
    try {
        const endpoint = isCompleted ? '/habits/uncomplete' : '/habits/complete';
        const result = await apiRequest(`${endpoint}/${habitId}`, 'POST');
        
        if (result.success) {
            const action = isCompleted ? 'не выполнена' : 'выполнена';
            showNotification(`Привычка ${action}`, 'success');
            loadHabits();
            updateStats();
        }
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function deleteHabit(habitId) {
    if (!confirm('Вы уверены, что хотите удалить эту привычку?')) return;
    
    try {
        const result = await apiRequest(`/habits/${habitId}`, 'DELETE');
        
        if (result.success) {
            showNotification('Привычка удалена', 'success');
            loadHabits();
            updateStats();
        }
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function loadHabits() {
    try {
        const result = await apiRequest('/habits', 'GET');
        
        if (result.success && habitsList) {
            habitsList.innerHTML = '';
            
            if (result.habits.length === 0) {
                habitsList.innerHTML = `
                    <div style="text-align: center; grid-column: 1 / -1; padding: 3rem; color: var(--gray);">
                        <i class="fas fa-clipboard-list" style="font-size: 4rem; margin-bottom: 1rem;"></i>
                        <h3>У вас пока нет привычек</h3>
                        <p>Добавьте свою первую привычку с помощью формы слева</p>
                    </div>
                `;
                return;
            }
            
            result.habits.forEach(habit => {
                const habitCard = document.createElement('div');
                habitCard.className = `habit-card ${habit.isCompletedToday ? 'completed' : ''}`;
                
                const timeInfo = habit.time ? `
                    <div class="time-info">
                        <i class="far fa-clock"></i>
                        <span>Ежедневно в ${habit.time}</span>
                    </div>
                ` : '';
                
                habitCard.innerHTML = `
                    <div class="habit-header">
                        <div>
                            <div class="habit-title">${habit.name}</div>
                            <span class="habit-category">${habit.category}</span>
                            ${timeInfo}
                        </div>
                        <div class="streak">
                            <i class="fas fa-fire"></i>
                            <span>${habit.streak} дней</span>
                        </div>
                    </div>
                    <div class="habit-progress">
                        <div>Лучшая серия: <strong>${habit.bestStreak} дней</strong></div>
                        <div>Всего выполнено: <strong>${habit.completedDates?.length || 0} раз</strong></div>
                    </div>
                    <div class="checkbox-container">
                        <input type="checkbox" id="check-${habit._id}" class="checkbox" ${habit.isCompletedToday ? 'checked' : ''}>
                        <label for="check-${habit._id}" class="checkbox-label">Выполнено сегодня</label>
                    </div>
                    <div class="habit-actions">
                        <button class="btn btn-success" data-id="${habit._id}">
                            <i class="fas fa-check"></i> ${habit.isCompletedToday ? 'Отменить' : 'Отметить'}
                        </button>
                        <button class="btn btn-danger" data-id="${habit._id}">
                            <i class="fas fa-trash"></i> Удалить
                        </button>
                    </div>
                `;
                
                habitsList.appendChild(habitCard);
                
                // Назначаем обработчики событий
                const completeBtn = habitCard.querySelector('.btn-success');
                const deleteBtn = habitCard.querySelector('.btn-danger');
                const checkbox = habitCard.querySelector('.checkbox');
                
                completeBtn.addEventListener('click', () => 
                    toggleHabitCompletion(habit._id, habit.isCompletedToday)
                );
                deleteBtn.addEventListener('click', () => deleteHabit(habit._id));
                checkbox.addEventListener('change', (e) => 
                    toggleHabitCompletion(habit._id, !e.target.checked)
                );
            });
        }
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function updateStats() {
    try {
        const result = await apiRequest('/habits/stats/summary', 'GET');
        
        if (result.success) {
            const stats = result.stats;
            
            if (totalHabits) totalHabits.textContent = stats.totalHabits;
            if (completedToday) completedToday.textContent = stats.completedToday;
            if (totalCompleted) totalCompleted.textContent = stats.totalCompleted;
            if (activeHabits) activeHabits.textContent = stats.activeHabits;
        }
    } catch (error) {
        console.error('Ошибка обновления статистики:', error);
    }
}

function updateDateTime() {
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    if (currentDate) {
        currentDate.textContent = now.toLocaleDateString('ru-RU', options);
    }
    
    // Обновляем время каждую секунду
    setInterval(() => {
        const now = new Date();
        if (currentTime) {
            currentTime.textContent = now.toLocaleTimeString('ru-RU');
        }
    }, 1000);
}

function showNotification(message, type) {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
        ${message}
    `;
    
    const container = document.getElementById('notificationContainer');
    if (container) {
        container.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }
}