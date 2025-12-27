// Variables globales
let transactions = [];
let mainChart = null;
let categoryChart = null;
let currentEditingId = null;

// Debug: verificar que todo cargue correctamente
document.addEventListener('DOMContentLoaded', function() {
    console.log('=== DEBUG FINANCE PRO ===');
    console.log('1. DOM cargado');
    console.log('2. Botón hamburguesa:', document.getElementById('hamburgerBtn'));
    console.log('3. Sidebar:', document.getElementById('sidebar'));
    console.log('4. Overlay:', document.getElementById('modalOverlay'));
    
    initSupabase();
    setupEventListeners();
    setupDateDefaults();
    initMobileNav();
    
    // Configurar valores por defecto en modales
    if (document.getElementById('supabaseUrl')) {
        document.getElementById('supabaseUrl').value = window.supabaseConfig.url;
        document.getElementById('supabaseKey').value = window.supabaseConfig.key;
    }
});

// Configurar navegación móvil
function initMobileNav() {
    const mobileNavItems = document.querySelectorAll('.mobile-nav-item');
    mobileNavItems.forEach(item => {
        item.addEventListener('click', function(e) {
            e.preventDefault();
            const section = this.getAttribute('data-section');
            
            if (section === 'new-transaction') {
                showNewTransactionModal();
            } else if (section) {
                scrollToSection(section);
            }
            
            // Actualizar estado activo
            mobileNavItems.forEach(i => i.classList.remove('active'));
            this.classList.add('active');
        });
    });
}

// Configurar escuchadores de eventos
function setupEventListeners() {
    // Login
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    // Nueva transacción
    const transactionForm = document.getElementById('transactionForm');
    if (transactionForm) {
        transactionForm.addEventListener('submit', handleNewTransaction);
    }
    
    // Configuración de usuario
    const settingsForm = document.getElementById('settingsForm');
    if (settingsForm) {
        settingsForm.addEventListener('submit', handleSettingsUpdate);
    }
    
    // Botón hamburguesa - VERSIÓN CORREGIDA
    const hamburgerBtn = document.getElementById('hamburgerBtn');
    console.log('Botón hamburguesa encontrado:', hamburgerBtn);
    if (hamburgerBtn) {
        hamburgerBtn.addEventListener('click', function(e) {
            console.log('Click en hamburguesa detectado!');
            e.stopPropagation();
            e.preventDefault();
            toggleSidebar();
        });
    }
    
    // Cerrar sidebar/modals al hacer clic en el overlay
    const overlay = document.getElementById('modalOverlay');
    if (overlay) {
        overlay.addEventListener('click', function() {
            closeAllModals();
        });
    }
    
    // Cerrar sidebar al hacer clic fuera (solo en mobile)
    document.addEventListener('click', function(event) {
        const sidebar = document.getElementById('sidebar');
        const hamburgerBtn = document.getElementById('hamburgerBtn');
        
        // Solo en móvil
        if (window.innerWidth <= 1200 && sidebar && sidebar.classList.contains('active')) {
            if (!sidebar.contains(event.target) && 
                hamburgerBtn && !hamburgerBtn.contains(event.target)) {
                closeSidebar();
            }
        }
    });
    
    // Menú de usuario
    const userMenu = document.querySelector('.user-menu');
    if (userMenu) {
        userMenu.addEventListener('click', function(e) {
            e.stopPropagation();
            const dropdown = this.querySelector('.dropdown-menu');
            if (dropdown) {
                dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block';
            }
        });
        
        // Cerrar dropdown al hacer clic fuera
        document.addEventListener('click', function() {
            const dropdown = userMenu.querySelector('.dropdown-menu');
            if (dropdown) {
                dropdown.style.display = 'none';
            }
        });
    }
    
    // Sidebar menu items
    const sidebarItems = document.querySelectorAll('.sidebar-menu .menu-item');
    sidebarItems.forEach(item => {
        item.addEventListener('click', function(e) {
            e.preventDefault();
            const onclickAttr = this.getAttribute('onclick');
            if (onclickAttr) {
                const match = onclickAttr.match(/'([^']+)'/);
                if (match && match[1]) {
                    const section = match[1];
                    scrollToSection(section);
                }
            }
        });
    });
}

// Configurar fechas por defecto
function setupDateDefaults() {
    const dateInput = document.getElementById('date');
    if (dateInput) {
        const today = new Date();
        const formattedDate = today.toISOString().split('T')[0];
        dateInput.value = formattedDate;
    }
}

// Manejar login
async function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const errorEl = document.getElementById('loginError');
    
    if (username === window.currentUser.username && password === window.currentUser.password) {
        // Mostrar animación de carga
        const loginBtn = document.querySelector('.login-btn');
        const originalText = loginBtn.innerHTML;
        loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Iniciando sesión...';
        loginBtn.disabled = true;
        
        setTimeout(() => {
            document.getElementById('loginScreen').style.display = 'none';
            document.getElementById('mainApp').style.display = 'block';
            
            // Actualizar información del usuario en el sidebar
            const sidebarUser = document.getElementById('sidebarUser');
            if (sidebarUser) sidebarUser.textContent = window.currentUser.name;
            
            // Inicializar aplicación
            initApp();
            
            // Restaurar botón
            loginBtn.innerHTML = originalText;
            loginBtn.disabled = false;
        }, 1500);
    } else {
        errorEl.style.display = 'block';
        errorEl.style.animation = 'shake 0.5s';
        setTimeout(() => {
            errorEl.style.animation = '';
        }, 500);
    }
}

// Inicializar aplicación principal
function initApp() {
    loadTransactions();
    setupCategoryChart();
}

// Cargar transacciones
async function loadTransactions() {
    const tbody = document.getElementById('transactionsBody');
    if (!tbody) return;
    
    tbody.innerHTML = `
        <tr>
            <td colspan="6" class="text-center">
                <i class="fas fa-spinner fa-spin"></i> Cargando transacciones...
            </td>
        </tr>
    `;
    
    if (window.supabase) {
        try {
            const { data, error } = await window.supabase
                .from('transactions')
                .select('*')
                .order('date', { ascending: false })
                .limit(50);
            
            if (error) throw error;
            
            transactions = data || [];
            console.log(`✅ Cargadas ${transactions.length} transacciones`);
        } catch (error) {
            console.error('❌ Error al cargar desde Supabase:', error);
            loadTransactionsFromLocal();
        }
    } else {
        loadTransactionsFromLocal();
    }
    
    renderTransactions();
    updateDashboard();
    updateCharts();
}

// Cargar transacciones desde localStorage
function loadTransactionsFromLocal() {
    const saved = localStorage.getItem('transactions');
    if (saved) {
        transactions = JSON.parse(saved);
    } else {
        // Datos de ejemplo
        transactions = [
            {
                id: 1,
                type: 'income',
                amount: 5000,
                description: 'Salario mensual',
                category: 'salary',
                date: '2024-12-01',
                notes: '',
                created_at: new Date().toISOString()
            },
            {
                id: 2,
                type: 'expense',
                amount: 1200,
                description: 'Pago de alquiler',
                category: 'housing',
                date: '2024-12-05',
                notes: 'Departamento centro',
                created_at: new Date().toISOString()
            },
            {
                id: 3,
                type: 'expense',
                amount: 350,
                description: 'Supermercado',
                category: 'food',
                date: '2024-12-07',
                notes: '',
                created_at: new Date().toISOString()
            },
            {
                id: 4,
                type: 'income',
                amount: 800,
                description: 'Trabajo freelance',
                category: 'freelance',
                date: '2024-12-10',
                notes: 'Desarrollo web',
                created_at: new Date().toISOString()
            }
        ];
        localStorage.setItem('transactions', JSON.stringify(transactions));
    }
    console.log('📦 Cargadas transacciones desde localStorage');
}

// Renderizar transacciones
function renderTransactions() {
    const tbody = document.getElementById('transactionsBody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    if (transactions.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center">
                    <i class="fas fa-inbox"></i>
                    <p>No hay transacciones registradas</p>
                    <button class="btn-primary" onclick="showNewTransactionModal()">
                        <i class="fas fa-plus"></i> Crear primera transacción
                    </button>
                </td>
            </tr>
        `;
        return;
    }
    
    const sorted = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date));
    
    sorted.forEach(transaction => {
        const category = getCategoryInfo(transaction.type, transaction.category);
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>
                <div class="date-cell">
                    <span class="date-day">${new Date(transaction.date).getDate()}</span>
                    <span class="date-month">${new Date(transaction.date).toLocaleDateString('es-ES', { month: 'short' })}</span>
                </div>
            </td>
            <td>
                <span class="type-${transaction.type}">
                    <i class="fas fa-${transaction.type === 'income' ? 'arrow-down' : 'arrow-up'}"></i>
                    ${transaction.type === 'income' ? 'Ingreso' : 'Gasto'}
                </span>
            </td>
            <td>
                <div class="description-cell">
                    <strong>${transaction.description}</strong>
                    ${transaction.notes ? `<small>${transaction.notes}</small>` : ''}
                </div>
            </td>
            <td>
                <span class="category-badge" style="background: ${category.color}20; color: ${category.color};">
                    <i class="${category.icon}"></i> ${category.name}
                </span>
            </td>
            <td class="${transaction.type === 'income' ? 'income' : 'expense'}">
                <strong>${transaction.type === 'income' ? '+' : '-'}$${parseFloat(transaction.amount).toFixed(2)}</strong>
            </td>
            <td>
                <div class="action-buttons">
                    <button class="btn-action btn-edit" onclick="editTransaction(${transaction.id})" title="Editar">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-action btn-delete" onclick="deleteTransaction(${transaction.id})" title="Eliminar">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
    
    // Actualizar contador
    const countEl = document.getElementById('transactionCount');
    if (countEl) {
        countEl.textContent = transactions.length;
    }
}

// Obtener información de categoría
function getCategoryInfo(type, categoryId) {
    const categoryList = window.categories[type];
    return categoryList.find(cat => cat.id === categoryId) || 
           { name: 'Otro', icon: 'fas fa-ellipsis-h', color: '#6c757d' };
}

// Actualizar dashboard
function updateDashboard() {
    const period = document.getElementById('periodFilter')?.value || 'month';
    const filtered = filterByPeriod(transactions, period);
    
    const income = filtered.filter(t => t.type === 'income').reduce((sum, t) => sum + parseFloat(t.amount), 0);
    const expense = filtered.filter(t => t.type === 'expense').reduce((sum, t) => sum + parseFloat(t.amount), 0);
    const balance = income - expense;
    const savings = income > 0 ? ((income - expense) / income * 100).toFixed(1) : 0;
    
    const totalBalanceEl = document.getElementById('totalBalance');
    const totalIncomeEl = document.getElementById('totalIncome');
    const totalExpenseEl = document.getElementById('totalExpense');
    const totalSavingsEl = document.getElementById('totalSavings');
    
    if (totalBalanceEl) totalBalanceEl.textContent = `$${balance.toFixed(2)}`;
    if (totalIncomeEl) totalIncomeEl.textContent = `$${income.toFixed(2)}`;
    if (totalExpenseEl) totalExpenseEl.textContent = `$${expense.toFixed(2)}`;
    if (totalSavingsEl) totalSavingsEl.textContent = `$${(income - expense).toFixed(2)}`;
    
    // Actualizar tendencia
    const trendEl = document.querySelector('.stat-trend');
    if (trendEl) {
        trendEl.className = `stat-trend ${balance >= 0 ? 'positive' : 'negative'}`;
        trendEl.innerHTML = `<i class="fas fa-arrow-${balance >= 0 ? 'up' : 'down'}"></i> ${Math.abs(balance).toFixed(2)} vs mes anterior`;
    }
    
    // Actualizar porcentaje de ahorro
    const savingsPercentEl = document.querySelector('.stat-percentage');
    if (savingsPercentEl) {
        savingsPercentEl.textContent = `${savings}% de ingresos`;
    }
}

// Filtrar por período
function filterByPeriod(data, period) {
    const now = new Date();
    const filtered = data.filter(t => {
        const date = new Date(t.date);
        switch (period) {
            case 'week':
                const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                return date >= weekAgo;
            case 'month':
                return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
            case 'quarter':
                const quarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
                return date >= quarterStart && date <= now;
            case 'year':
                return date.getFullYear() === now.getFullYear();
            default:
                return true;
        }
    });
    return filtered;
}

// Actualizar gráficos
function updateCharts() {
    updateMainChart();
    updateCategoryChart();
}

// Actualizar gráfico principal
function updateMainChart() {
    const period = document.getElementById('periodFilter')?.value || 'month';
    const chartType = document.getElementById('chartType')?.value || 'line';
    const filtered = filterByPeriod(transactions, period);
    
    const income = filtered.filter(t => t.type === 'income').reduce((sum, t) => sum + parseFloat(t.amount), 0);
    const expense = filtered.filter(t => t.type === 'expense').reduce((sum, t) => sum + parseFloat(t.amount), 0);
    
    const ctx = document.getElementById('mainChart');
    if (!ctx) return;
    
    if (mainChart) {
        mainChart.destroy();
    }
    
    const isCircular = chartType === 'pie' || chartType === 'doughnut';
    
    mainChart = new Chart(ctx, {
        type: isCircular ? 'doughnut' : chartType,
        data: {
            labels: ['Ingresos', 'Gastos'],
            datasets: [{
                label: 'Monto',
                data: [income, expense],
                backgroundColor: [
                    'rgba(76, 201, 240, 0.7)',
                    'rgba(247, 37, 133, 0.7)'
                ],
                borderColor: [
                    'rgba(76, 201, 240, 1)',
                    'rgba(247, 37, 133, 1)'
                ],
                borderWidth: 2,
                borderRadius: isCircular ? 0 : 6,
                fill: chartType === 'line' ? true : false,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'top',
                    labels: {
                        color: '#6c757d',
                        font: { 
                            size: 14,
                            family: "'Inter', sans-serif"
                        },
                        padding: 20
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    titleFont: { size: 14 },
                    bodyFont: { size: 14 },
                    padding: 12,
                    cornerRadius: 6,
                    displayColors: false
                }
            },
            scales: isCircular ? {} : {
                y: {
                    beginAtZero: true,
                    ticks: { 
                        color: '#6c757d',
                        font: { size: 12 }
                    },
                    grid: { 
                        color: 'rgba(0, 0, 0, 0.05)',
                        drawBorder: false
                    }
                },
                x: {
                    ticks: { 
                        color: '#6c757d',
                        font: { size: 12 }
                    },
                    grid: { 
                        color: 'rgba(0, 0, 0, 0.05)',
                        drawBorder: false
                    }
                }
            }
        }
    });
    
    updateDashboard();
}

// Configurar gráfico de categorías
function setupCategoryChart() {
    const ctx = document.getElementById('categoryChart');
    if (!ctx) return;
    
    categoryChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: [],
            datasets: [{
                data: [],
                backgroundColor: [],
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'right',
                    labels: {
                        color: '#6c757d',
                        font: { 
                            size: 12,
                            family: "'Inter', sans-serif"
                        },
                        padding: 15,
                        boxWidth: 12
                    }
                }
            },
            cutout: '70%'
        }
    });
    
    updateCategoryChart();
}

// Actualizar gráfico de categorías
function updateCategoryChart() {
    if (!categoryChart) return;
    
    const period = document.getElementById('periodFilter')?.value || 'month';
    const filtered = filterByPeriod(transactions, period);
    const expenses = filtered.filter(t => t.type === 'expense');
    
    // Agrupar gastos por categoría
    const categories = {};
    expenses.forEach(expense => {
        const category = getCategoryInfo('expense', expense.category);
        if (!categories[category.name]) {
            categories[category.name] = {
                amount: 0,
                color: category.color
            };
        }
        categories[category.name].amount += parseFloat(expense.amount);
    });
    
    // Ordenar por monto descendente
    const sortedCategories = Object.entries(categories)
        .sort(([,a], [,b]) => b.amount - a.amount)
        .slice(0, 5);
    
    categoryChart.data.labels = sortedCategories.map(([name]) => name);
    categoryChart.data.datasets[0].data = sortedCategories.map(([,data]) => data.amount);
    categoryChart.data.datasets[0].backgroundColor = sortedCategories.map(([,data]) => data.color + '80');
    
    categoryChart.update();
}

// Manejar nueva transacción
async function handleNewTransaction(e) {
    e.preventDefault();
    
    const transaction = {
        type: document.getElementById('transactionType').value,
        amount: parseFloat(document.getElementById('amount').value),
        description: document.getElementById('description').value,
        category: document.getElementById('category').value,
        date: document.getElementById('date').value,
        notes: document.getElementById('notes').value || ''
    };
    
    if (currentEditingId) {
        // Actualizar transacción existente
        transaction.id = currentEditingId;
        await updateTransaction(transaction);
    } else {
        // Crear nueva transacción
        await createTransaction(transaction);
    }
}

// Crear nueva transacción
async function createTransaction(transaction) {
    if (window.supabase) {
        try {
            const { data, error } = await window.supabase
                .from('transactions')
                .insert([{
                    type: transaction.type,
                    amount: transaction.amount,
                    description: transaction.description,
                    category: transaction.category,
                    date: transaction.date,
                    notes: transaction.notes,
                    created_at: new Date().toISOString()
                }])
                .select();
            
            if (error) throw error;
            
            console.log('✅ Transacción creada en Supabase');
            await loadTransactions();
        } catch (error) {
            console.error('❌ Error al crear en Supabase:', error);
            showNotification('error', 'Error al guardar: ' + error.message);
            return;
        }
    } else {
        transaction.id = Date.now();
        transaction.created_at = new Date().toISOString();
        transactions.push(transaction);
        localStorage.setItem('transactions', JSON.stringify(transactions));
        renderTransactions();
        updateDashboard();
        updateCharts();
    }
    
    closeTransactionModal();
    showNotification('success', 'Transacción guardada exitosamente');
}

// Actualizar transacción
async function updateTransaction(transaction) {
    if (window.supabase) {
        try {
            const { error } = await window.supabase
                .from('transactions')
                .update({
                    type: transaction.type,
                    amount: transaction.amount,
                    description: transaction.description,
                    category: transaction.category,
                    date: transaction.date,
                    notes: transaction.notes
                })
                .eq('id', transaction.id);
            
            if (error) throw error;
            
            console.log('✅ Transacción actualizada en Supabase');
            await loadTransactions();
        } catch (error) {
            console.error('❌ Error al actualizar en Supabase:', error);
            showNotification('error', 'Error al actualizar: ' + error.message);
            return;
        }
    } else {
        const index = transactions.findIndex(t => t.id === transaction.id);
        if (index !== -1) {
            transactions[index] = { ...transactions[index], ...transaction };
            localStorage.setItem('transactions', JSON.stringify(transactions));
            renderTransactions();
            updateDashboard();
            updateCharts();
        }
    }
    
    closeTransactionModal();
    showNotification('success', 'Transacción actualizada exitosamente');
    currentEditingId = null;
}

// Editar transacción
function editTransaction(id) {
    const transaction = transactions.find(t => t.id === id);
    if (!transaction) return;
    
    currentEditingId = id;
    
    // Configurar modal para edición
    document.getElementById('transactionType').value = transaction.type;
    document.getElementById('amount').value = transaction.amount;
    document.getElementById('description').value = transaction.description;
    document.getElementById('category').value = transaction.category;
    document.getElementById('date').value = transaction.date;
    document.getElementById('notes').value = transaction.notes || '';
    
    // Actualizar tipo seleccionado
    selectType(transaction.type);
    
    // Cambiar título del modal
    const modalTitle = document.querySelector('#transactionModal h2');
    if (modalTitle) {
        modalTitle.innerHTML = '<i class="fas fa-edit"></i> Editar Transacción';
    }
    
    showTransactionModal();
}

// Eliminar transacción
async function deleteTransaction(id) {
    if (!confirm('¿Estás seguro de eliminar esta transacción? Esta acción no se puede deshacer.')) {
        return;
    }
    
    if (window.supabase) {
        try {
            const { error } = await window.supabase
                .from('transactions')
                .delete()
                .eq('id', id);
            
            if (error) throw error;
            
            console.log('✅ Transacción eliminada de Supabase');
            await loadTransactions();
        } catch (error) {
            console.error('❌ Error al eliminar de Supabase:', error);
            showNotification('error', 'Error al eliminar: ' + error.message);
            return;
        }
    } else {
        transactions = transactions.filter(t => t.id !== id);
        localStorage.setItem('transactions', JSON.stringify(transactions));
        renderTransactions();
        updateDashboard();
        updateCharts();
    }
    
    showNotification('success', 'Transacción eliminada exitosamente');
}

// Manejar actualización de configuración
function handleSettingsUpdate(e) {
    e.preventDefault();
    
    const newUsername = document.getElementById('newUsername').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    if (newPassword && newPassword !== confirmPassword) {
        showNotification('error', 'Las contraseñas no coinciden');
        return;
    }
    
    if (newUsername) {
        window.currentUser.username = newUsername;
        localStorage.setItem('username', newUsername);
    }
    
    if (newPassword) {
        window.currentUser.password = newPassword;
        localStorage.setItem('password', newPassword);
    }
    
    closeSettings();
    showNotification('success', 'Configuración actualizada exitosamente');
    
    // Limpiar formulario
    document.getElementById('settingsForm').reset();
}

// ==================== FUNCIONES DE UI CORREGIDAS ====================

// Toggle sidebar - VERSIÓN CORREGIDA
function toggleSidebar() {
    // Solo funcionar en pantallas pequeñas
    if (window.innerWidth > 1200) {
        console.log('Toggle sidebar ignorado en desktop');
        return;
    }
    
    console.log('toggleSidebar ejecutado');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('modalOverlay');
    
    if (!sidebar) {
        console.error('Sidebar no encontrado!');
        return;
    }
    
    const isActive = sidebar.classList.toggle('active');
    console.log('Sidebar activo?', isActive);
    
    // Controlar el overlay
    if (overlay) {
        if (isActive) {
            overlay.style.display = 'block';
            setTimeout(() => {
                overlay.classList.add('show');
                document.body.style.overflow = 'hidden'; // Prevenir scroll
            }, 10);
        } else {
            overlay.classList.remove('show');
            setTimeout(() => {
                overlay.style.display = 'none';
                document.body.style.overflow = ''; // Restaurar scroll
            }, 300);
        }
    }
}

// Close sidebar - VERSIÓN CORREGIDA
function closeSidebar() {
    // Solo cerrar en móvil
    if (window.innerWidth > 1200) {
        return;
    }
    
    console.log('closeSidebar ejecutado');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('modalOverlay');
    
    if (sidebar) sidebar.classList.remove('active');
    if (overlay) {
        overlay.classList.remove('show');
        setTimeout(() => {
            overlay.style.display = 'none';
            document.body.style.overflow = '';
        }, 300);
    }
}

// Scroll to section
function scrollToSection(sectionId) {
    const element = document.getElementById(sectionId);
    if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
        
        // Cerrar sidebar en móvil
        if (window.innerWidth <= 1200) {
            closeSidebar();
        }
        
        // Actualizar navegación móvil
        updateMobileNav(sectionId);
    }
}

function updateMobileNav(sectionId) {
    document.querySelectorAll('.mobile-nav-item').forEach(item => {
        item.classList.remove('active');
        if (item.getAttribute('data-section') === sectionId) {
            item.classList.add('active');
        }
    });
}

function selectType(type) {
    document.querySelectorAll('.type-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.type === type) {
            btn.classList.add('active');
        }
    });
    const typeInput = document.getElementById('transactionType');
    if (typeInput) {
        typeInput.value = type;
    }
}

// ==================== FUNCIONES DE MODALES ====================

function showTransactionModal() {
    const modal = document.getElementById('transactionModal');
    const overlay = document.getElementById('modalOverlay');
    if (modal) modal.style.display = 'block';
    if (overlay) {
        overlay.style.display = 'block';
        setTimeout(() => overlay.classList.add('show'), 10);
    }
}

function closeTransactionModal() {
    const modal = document.getElementById('transactionModal');
    const overlay = document.getElementById('modalOverlay');
    
    // Solo cerrar el modal si no hay otros modales abiertos
    const settingsModal = document.getElementById('settingsModal');
    const otherModalsOpen = settingsModal && settingsModal.style.display === 'block';
    
    if (modal) modal.style.display = 'none';
    
    if (overlay && !otherModalsOpen) {
        overlay.classList.remove('show');
        setTimeout(() => overlay.style.display = 'none', 300);
    }
    
    const modalTitle = document.querySelector('#transactionModal h2');
    if (modalTitle) {
        modalTitle.innerHTML = '<i class="fas fa-plus-circle"></i> Nueva Transacción';
    }
    
    const form = document.getElementById('transactionForm');
    if (form) {
        form.reset();
        const dateInput = document.getElementById('date');
        if (dateInput) {
            const today = new Date();
            dateInput.value = today.toISOString().split('T')[0];
        }
    }
    currentEditingId = null;
}

function showNewTransactionModal() {
    currentEditingId = null;
    const modalTitle = document.querySelector('#transactionModal h2');
    if (modalTitle) {
        modalTitle.innerHTML = '<i class="fas fa-plus-circle"></i> Nueva Transacción';
    }
    const form = document.getElementById('transactionForm');
    if (form) {
        form.reset();
        const dateInput = document.getElementById('date');
        if (dateInput) {
            const today = new Date();
            dateInput.value = today.toISOString().split('T')[0];
        }
    }
    selectType('income');
    showTransactionModal();
}

function showReportModal() {
    showNotification('info', 'Función de reportes próximamente');
}

function showCategoriesModal() {
    showNotification('info', 'Función de categorías próximamente');
}

function showSettings() {
    const modal = document.getElementById('settingsModal');
    const overlay = document.getElementById('modalOverlay');
    if (modal) modal.style.display = 'block';
    if (overlay) {
        overlay.style.display = 'block';
        setTimeout(() => overlay.classList.add('show'), 10);
    }
    openSettingsTab('supabase');
}

function closeSettings() {
    const modal = document.getElementById('settingsModal');
    const overlay = document.getElementById('modalOverlay');
    
    // Solo cerrar overlay si no hay otros modales abiertos
    const transactionModal = document.getElementById('transactionModal');
    const otherModalsOpen = transactionModal && transactionModal.style.display === 'block';
    
    if (modal) modal.style.display = 'none';
    
    if (overlay && !otherModalsOpen) {
        overlay.classList.remove('show');
        setTimeout(() => overlay.style.display = 'none', 300);
    }
}

function closeAllModals() {
    const transactionModal = document.getElementById('transactionModal');
    const settingsModal = document.getElementById('settingsModal');
    const overlay = document.getElementById('modalOverlay');
    
    if (transactionModal) transactionModal.style.display = 'none';
    if (settingsModal) settingsModal.style.display = 'none';
    
    if (overlay) {
        overlay.classList.remove('show');
        setTimeout(() => overlay.style.display = 'none', 300);
    }
    
    closeSidebar();
}

// Logout
function logout() {
    if (confirm('¿Estás seguro de cerrar sesión?')) {
        document.getElementById('mainApp').style.display = 'none';
        document.getElementById('loginScreen').style.display = 'flex';
        
        // Limpiar formulario de login
        document.getElementById('username').value = '';
        document.getElementById('password').value = '';
        const errorEl = document.getElementById('loginError');
        if (errorEl) errorEl.style.display = 'none';
        
        // Cerrar sidebar si está abierto
        closeSidebar();
    }
}

// Notificaciones
function showNotification(type, message) {
    // Crear notificación
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'info' ? 'info-circle' : 'exclamation-circle'}"></i>
        <span>${message}</span>
        <button onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    // Estilos para la notificación
    notification.style.cssText = `
        position: fixed;
        top: 80px;
        right: 20px;
        background: ${type === 'success' ? '#06d6a0' : type === 'info' ? '#4361ee' : '#f72585'};
        color: white;
        padding: 16px 20px;
        border-radius: 8px;
        display: flex;
        align-items: center;
        gap: 12px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 10000;
        animation: slideInRight 0.3s ease;
    `;
    
    notification.querySelector('button').style.cssText = `
        background: none;
        border: none;
        color: white;
        cursor: pointer;
        padding: 4px;
        margin-left: 10px;
    `;
    
    document.body.appendChild(notification);
    
    // Auto-remover después de 3 segundos
    setTimeout(() => {
        if (notification.parentNode) {
            notification.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }
    }, 3000);
}

// Añadir estilos de animación para notificaciones
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
    
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
        20%, 40%, 60%, 80% { transform: translateX(5px); }
    }
    
    .date-cell {
        display: flex;
        flex-direction: column;
        align-items: center;
        min-width: 50px;
    }
    
    .date-day {
        font-size: 20px;
        font-weight: 700;
        color: var(--dark-color);
    }
    
    .date-month {
        font-size: 12px;
        color: var(--gray-color);
        text-transform: uppercase;
        letter-spacing: 1px;
    }
    
    .description-cell {
        display: flex;
        flex-direction: column;
    }
    
    .description-cell small {
        color: var(--gray-color);
        font-size: 12px;
        margin-top: 4px;
    }
    
    .category-badge {
        padding: 6px 12px;
        border-radius: 20px;
        font-size: 12px;
        font-weight: 600;
        display: inline-flex;
        align-items: center;
        gap: 6px;
    }
    
    .text-center {
        text-align: center;
        padding: 40px !important;
        color: var(--gray-color);
    }
    
    .text-center i {
        font-size: 48px;
        margin-bottom: 16px;
        opacity: 0.5;
    }
    
    .text-center p {
        margin-bottom: 20px;
    }
    
    .type-income {
        color: var(--success-color);
        background: rgba(76, 201, 240, 0.1);
        padding: 6px 12px;
        border-radius: 20px;
        font-size: 12px;
        font-weight: 600;
        display: inline-flex;
        align-items: center;
        gap: 4px;
    }
    
    .type-expense {
        color: var(--danger-color);
        background: rgba(247, 37, 133, 0.1);
        padding: 6px 12px;
        border-radius: 20px;
        font-size: 12px;
        font-weight: 600;
        display: inline-flex;
        align-items: center;
        gap: 4px;
    }
`;
document.head.appendChild(style);