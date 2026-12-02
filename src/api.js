// Frontend API Client — Connected to Express MVC Backend (/api)

const API_BASE = import.meta.env?.VITE_API_URL || '/api';

export const defaultMenu = {
  breakfastRate: 200,
  lunchRate: 200,
  activeDinnerDish: 'Corma',
  dinnerSchedule: [
    { dayIndex: 1, dayName: 'Monday', dish: 'Corma', price: 110 },
    { dayIndex: 2, dayName: 'Tuesday', dish: 'Sabzi', price: 100 },
    { dayIndex: 3, dayName: 'Wednesday', dish: 'Lobia', price: 100 },
    { dayIndex: 4, dayName: 'Thursday', dish: 'Biryani', price: 150 },
    { dayIndex: 5, dayName: 'Friday', dish: 'Aloo Ghost', price: 150 },
    { dayIndex: 6, dayName: 'Saturday', dish: 'Daal Mash', price: 100 },
    { dayIndex: 0, dayName: 'Sunday', dish: 'Afghani', price: 150 },
  ],
  dinnerDishes: [
    { id: 'dish_1', name: 'Corma', price: 110, dayName: 'Monday' },
    { id: 'dish_2', name: 'Sabzi', price: 100, dayName: 'Tuesday' },
    { id: 'dish_3', name: 'Lobia', price: 100, dayName: 'Wednesday' },
    { id: 'dish_4', name: 'Biryani', price: 150, dayName: 'Thursday' },
    { id: 'dish_5', name: 'Aloo Ghost', price: 150, dayName: 'Friday' },
    { id: 'dish_6', name: 'Daal Mash', price: 100, dayName: 'Saturday' },
    { id: 'dish_7', name: 'Afghani', price: 150, dayName: 'Sunday' },
  ],
};

function getTodayString() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getScheduledDinnerForDate(dateStr, menu) {
  const d = new Date(`${dateStr || getTodayString()}T12:00:00`);
  const dayIdx = d.getDay();
  const schedule = menu?.dinnerSchedule || defaultMenu.dinnerSchedule;
  const match = schedule.find((s) => s.dayIndex === dayIdx);
  if (match) {
    return {
      name: match.dish,
      price: Number(match.price) >= 0 ? Number(match.price) : 150,
      dayName: match.dayName,
      dayIndex: match.dayIndex,
    };
  }
  return { name: 'Biryani', price: 150, dayName: 'Thursday', dayIndex: 4 };
}

export function getDayRates(dateStr, menu) {
  const bRate = Number(menu?.breakfastRate) > 0 ? Number(menu.breakfastRate) : 200;
  const lRate = Number(menu?.lunchRate) > 0 ? Number(menu.lunchRate) : 200;
  const dinner = getScheduledDinnerForDate(dateStr, menu);
  const fullDayTotal = bRate + lRate + dinner.price;
  return {
    breakfastRate: bRate,
    lunchRate: lRate,
    dinnerDish: dinner.name,
    dinnerPrice: dinner.price,
    dinnerDayName: dinner.dayName,
    fullDayTotal,
  };
}

const TOKEN_KEY = 'mess_auth_token';
let unauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function logoutAdmin() {
  localStorage.removeItem(TOKEN_KEY);
}

export async function request(endpoint, options = {}) {
  const token = getStoredToken();
  const res = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({
    success: false,
    message: `Invalid server response (${res.status})`,
  }));

  if (res.status === 401) {
    logoutAdmin();
    if (unauthorizedHandler && !endpoint.startsWith('/auth/login')) {
      unauthorizedHandler();
    }
  }

  if (!res.ok || data.success === false) {
    throw new Error(data.message || `Request failed with status ${res.status}`);
  }

  return data;
}

// Auth
export async function loginAdmin(email, password) {
  const data = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  if (data.token) {
    setStoredToken(data.token);
  }
  return data;
}

export function verifySession() {
  return request('/auth/me');
}

// Dashboard
export function fetchDashboard(date) {
  const query = date ? `?date=${encodeURIComponent(date)}` : '';
  return request(`/dashboard${query}`);
}

// Members
export function fetchMembers() {
  return request('/members');
}

export function fetchMemberDetails(id) {
  return request(`/members/${encodeURIComponent(id)}`);
}

export function createMember(memberData) {
  return request('/members', {
    method: 'POST',
    body: JSON.stringify(memberData),
  });
}

export function updateMember(id, memberData) {
  return request(`/members/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(memberData),
  });
}

export function deleteMember(id) {
  return request(`/members/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// Menu & Pricing
export function fetchMenu() {
  return request('/menu');
}

export function updateMenu(menuData) {
  return request('/menu', {
    method: 'POST',
    body: JSON.stringify(menuData),
  });
}

// Attendance
export function fetchAttendance(date) {
  const query = date ? `?date=${encodeURIComponent(date)}` : '';
  return request(`/attendance${query}`);
}

export function markAttendance(memberId, date, status, meals = null) {
  return request('/attendance/mark', {
    method: 'POST',
    body: JSON.stringify({ memberId, date, status, meals }),
  });
}

export function bulkMarkAttendance(date, records) {
  return request('/attendance/bulk', {
    method: 'POST',
    body: JSON.stringify({ date, records }),
  });
}

// Expenses
export function fetchExpenses(filters = {}) {
  const params = new URLSearchParams();
  if (filters.date) params.append('date', filters.date);
  if (filters.month) params.append('month', filters.month);
  if (filters.category) params.append('category', filters.category);
  const qs = params.toString();
  return request(`/expenses${qs ? `?${qs}` : ''}`);
}

export function createExpense(expenseData) {
  return request('/expenses', {
    method: 'POST',
    body: JSON.stringify(expenseData),
  });
}

export function updateExpense(id, expenseData) {
  return request(`/expenses/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(expenseData),
  });
}

export function deleteExpense(id) {
  return request(`/expenses/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// Payments
export function fetchPayments(memberId) {
  const query = memberId ? `?memberId=${encodeURIComponent(memberId)}` : '';
  return request(`/payments${query}`);
}

export function createPayment(paymentData) {
  return request('/payments', {
    method: 'POST',
    body: JSON.stringify(paymentData),
  });
}

export function deletePayment(id) {
  return request(`/payments/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// Reports
export function fetchMonthlyReport(month) {
  const query = month ? `?month=${encodeURIComponent(month)}` : '';
  return request(`/reports/monthly${query}`);
}

// Settings & System
export function fetchSettings() {
  return request('/settings');
}

export function updateSettings(settings) {
  return request('/settings', {
    method: 'POST',
    body: JSON.stringify(settings),
  });
}

export function resetDemoData() {
  return request('/reset-demo', {
    method: 'POST',
  });
}
