const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors({
    origin: 'http://localhost:3000',
    credentials: true
}));
app.use(express.json());
app.use(express.static('../frontend'));

// Имитация базы данных
let users = [];
let habits = [];

// Middleware для проверки токена
const authMiddleware = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ error: 'Нет токена авторизации' });
    }
    
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.userId = decoded.userId;
        next();
    } catch (error) {
        return res.status(401).json({ error: 'Неверный токен' });
    }
};

// Генерация токена
const generateToken = (userId) => {
    return jwt.sign({ userId }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRE || '7d'
    });
};

// Маршруты

// Проверка здоровья сервера
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'Сервер работает' });
});

// Регистрация
app.post('/api/auth/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        
        // Проверка email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ error: 'Неверный формат email' });
        }
        
        // Проверка пароля
        if (password.length < 6) {
            return res.status(400).json({ error: 'Пароль должен быть минимум 6 символов' });
        }
        
        // Проверка существования пользователя
        if (users.find(u => u.email === email)) {
            return res.status(400).json({ error: 'Пользователь уже существует' });
        }
        
        // Хеширование пароля
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // Создание пользователя
        const user = {
            id: Date.now().toString(),
            name,
            email,
            password: hashedPassword,
            registrationDate: new Date().toISOString(),
            streak: 0,
            bestStreak: 0
        };
        
        users.push(user);
        
        // Создание токена
        const token = generateToken(user.id);
        
        res.json({
            success: true,
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                streak: user.streak,
                bestStreak: user.bestStreak
            }
        });
    } catch (error) {
        console.error('Ошибка регистрации:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Вход
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        const user = users.find(u => u.email === email);
        if (!user) {
            return res.status(401).json({ error: 'Неверный email или пароль' });
        }
        
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({ error: 'Неверный email или пароль' });
        }
        
        const token = generateToken(user.id);
        
        res.json({
            success: true,
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                streak: user.streak,
                bestStreak: user.bestStreak
            }
        });
    } catch (error) {
        console.error('Ошибка входа:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Получение информации о пользователе
app.get('/api/auth/me', authMiddleware, (req, res) => {
    try {
        const user = users.find(u => u.id === req.userId);
        
        if (!user) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }
        
        res.json({
            success: true,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                streak: user.streak,
                bestStreak: user.bestStreak
            }
        });
    } catch (error) {
        console.error('Ошибка получения пользователя:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Выход
app.post('/api/auth/logout', authMiddleware, (req, res) => {
    res.json({ success: true, message: 'Выход выполнен' });
});

// Получение привычек пользователя
app.get('/api/habits', authMiddleware, (req, res) => {
    try {
        const userHabits = habits.filter(h => h.userId === req.userId);
        const today = new Date().toISOString().split('T')[0];
        
        const habitsWithToday = userHabits.map(habit => ({
            ...habit,
            isCompletedToday: habit.completedDates?.includes(today) || false
        }));
        
        res.json({
            success: true,
            habits: habitsWithToday
        });
    } catch (error) {
        console.error('Ошибка получения привычек:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Создание привычки
app.post('/api/habits', authMiddleware, (req, res) => {
    try {
        const { name, category, time } = req.body;
        
        if (!name) {
            return res.status(400).json({ error: 'Название привычки обязательно' });
        }
        
        const habit = {
            _id: Date.now().toString(),
            userId: req.userId,
            name,
            category: category || 'Личное',
            time: time || null,
            completedDates: [],
            streak: 0,
            bestStreak: 0,
            createdAt: new Date().toISOString()
        };
        
        habits.push(habit);
        
        res.json({
            success: true,
            habit
        });
    } catch (error) {
        console.error('Ошибка создания привычки:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Отметить привычку как выполненную
app.post('/api/habits/complete/:id', authMiddleware, (req, res) => {
    try {
        const { id } = req.params;
        const habit = habits.find(h => h._id === id && h.userId === req.userId);
        
        if (!habit) {
            return res.status(404).json({ error: 'Привычка не найдена' });
        }
        
        const today = new Date().toISOString().split('T')[0];
        
        if (!habit.completedDates.includes(today)) {
            habit.completedDates.push(today);
            updateStreak(habit);
        }
        
        res.json({
            success: true,
            habit
        });
    } catch (error) {
        console.error('Ошибка отметки привычки:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Убрать отметку о выполнении
app.post('/api/habits/uncomplete/:id', authMiddleware, (req, res) => {
    try {
        const { id } = req.params;
        const habit = habits.find(h => h._id === id && h.userId === req.userId);
        
        if (!habit) {
            return res.status(404).json({ error: 'Привычка не найдена' });
        }
        
        const today = new Date().toISOString().split('T')[0];
        habit.completedDates = habit.completedDates.filter(date => date !== today);
        updateStreak(habit);
        
        res.json({
            success: true,
            habit
        });
    } catch (error) {
        console.error('Ошибка удаления отметки:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Удалить привычку
app.delete('/api/habits/:id', authMiddleware, (req, res) => {
    try {
        const { id } = req.params;
        const index = habits.findIndex(h => h._id === id && h.userId === req.userId);
        
        if (index === -1) {
            return res.status(404).json({ error: 'Привычка не найдена' });
        }
        
        habits.splice(index, 1);
        
        res.json({
            success: true,
            message: 'Привычка удалена'
        });
    } catch (error) {
        console.error('Ошибка удаления привычки:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Получить статистику
app.get('/api/habits/stats/summary', authMiddleware, (req, res) => {
    try {
        const userHabits = habits.filter(h => h.userId === req.userId);
        const today = new Date().toISOString().split('T')[0];
        
        const completedToday = userHabits.filter(h => 
            h.completedDates?.includes(today)
        ).length;
        
        const totalCompleted = userHabits.reduce(
            (sum, habit) => sum + (habit.completedDates?.length || 0), 0
        );
        
        const bestStreak = Math.max(...userHabits.map(h => h.bestStreak), 0);
        const currentStreak = Math.max(...userHabits.map(h => h.streak), 0);
        
        res.json({
            success: true,
            stats: {
                totalHabits: userHabits.length,
                completedToday,
                totalCompleted,
                activeHabits: userHabits.length,
                bestStreak,
                currentStreak,
                completionRate: userHabits.length > 0 ? 
                    Math.round((completedToday / userHabits.length) * 100) : 0
            }
        });
    } catch (error) {
        console.error('Ошибка получения статистики:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Обновить серию дней
function updateStreak(habit) {
    const dates = habit.completedDates
        .map(d => new Date(d).getTime())
        .sort((a, b) => a - b);
    
    if (dates.length === 0) {
        habit.streak = 0;
        return;
    }
    
    let currentStreak = 1;
    let maxStreak = 1;
    
    for (let i = dates.length - 1; i > 0; i--) {
        const diffDays = (dates[i] - dates[i-1]) / (1000 * 60 * 60 * 24);
        if (diffDays === 1) {
            currentStreak++;
            maxStreak = Math.max(maxStreak, currentStreak);
        } else {
            currentStreak = 1;
        }
    }
    
    habit.streak = currentStreak;
    habit.bestStreak = Math.max(habit.bestStreak, maxStreak);
}

// Обслуживание фронтенда
app.get('*', (req, res) => {
    res.sendFile('index.html', { root: '../frontend' });
});

// Запуск сервера
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 Сервер запущен на порту ${PORT}`);
    console.log(`📡 API: http://localhost:${PORT}/api`);
    console.log(`🌐 Фронтенд: http://localhost:${PORT}`);
});