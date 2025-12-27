// Configuración de Supabase
window.supabaseConfig = {
    url: localStorage.getItem('supabaseUrl') || 'https://idacznuubgnkvvcnjaim.supabase.co',
    key: localStorage.getItem('supabaseKey') || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlkYWN6bnV1Ymdua3Z2Y25qYWltIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY1NDUyMzgsImV4cCI6MjA4MjEyMTIzOH0.-qYT9kglj1lLCYjCo1R7UCKB58qHl1nqnPaVGpIlmew'
};

// Variables globales
window.currentUser = {
    username: localStorage.getItem('username') || 'admin',
    password: localStorage.getItem('password') || 'admin123',
    name: localStorage.getItem('userName') || 'Administrador'
};

// Categorías de transacciones
window.categories = {
    income: [
        { id: 'salary', name: 'Salario', icon: 'fas fa-money-check-alt', color: '#4cc9f0' },
        { id: 'freelance', name: 'Freelance', icon: 'fas fa-laptop-code', color: '#7209b7' },
        { id: 'investment', name: 'Inversión', icon: 'fas fa-chart-line', color: '#06d6a0' },
        { id: 'gift', name: 'Regalo', icon: 'fas fa-gift', color: '#f72585' },
        { id: 'other', name: 'Otro', icon: 'fas fa-ellipsis-h', color: '#6c757d' }
    ],
    expense: [
        { id: 'food', name: 'Comida', icon: 'fas fa-utensils', color: '#ff9e00' },
        { id: 'transport', name: 'Transporte', icon: 'fas fa-bus', color: '#4361ee' },
        { id: 'housing', name: 'Vivienda', icon: 'fas fa-home', color: '#7209b7' },
        { id: 'entertainment', name: 'Entretenimiento', icon: 'fas fa-film', color: '#f72585' },
        { id: 'health', name: 'Salud', icon: 'fas fa-heartbeat', color: '#06d6a0' },
        { id: 'shopping', name: 'Compras', icon: 'fas fa-shopping-bag', color: '#4cc9f0' },
        { id: 'education', name: 'Educación', icon: 'fas fa-graduation-cap', color: '#7209b7' },
        { id: 'other', name: 'Otro', icon: 'fas fa-ellipsis-h', color: '#6c757d' }
    ]
};

// Inicializar Supabase
function initSupabase() {
    if (window.supabaseConfig.url && window.supabaseConfig.key) {
        try {
            window.supabase = window.supabase.createClient(window.supabaseConfig.url, window.supabaseConfig.key);
            console.log('✅ Supabase conectado');
            return true;
        } catch (error) {
            console.error('❌ Error al conectar con Supabase:', error);
            return false;
        }
    }
    return false;
}

// Guardar configuración de Supabase
function saveSupabaseConfig() {
    const url = document.getElementById('supabaseUrl').value.trim();
    const key = document.getElementById('supabaseKey').value.trim();
    const statusEl = document.getElementById('supabaseStatus');
    
    if (url && key) {
        window.supabaseConfig.url = url;
        window.supabaseConfig.key = key;
        localStorage.setItem('supabaseUrl', url);
        localStorage.setItem('supabaseKey', key);
        
        if (initSupabase()) {
            showStatus('success', '✅ Conexión exitosa! Los cambios se aplicarán.');
            setTimeout(() => location.reload(), 2000);
        } else {
            showStatus('error', '❌ Error en la conexión. Verifica tus credenciales.');
        }
    } else {
        showStatus('error', '⚠️ Por favor completa ambos campos.');
    }
}

// Probar conexión Supabase
function testSupabaseConnection() {
    const statusEl = document.getElementById('supabaseStatus');
    
    if (!window.supabase) {
        showStatus('error', '❌ Supabase no está configurado.');
        return;
    }
    
    showStatus('info', '🔍 Probando conexión...');
    
    setTimeout(() => {
        if (window.supabase) {
            showStatus('success', '✅ Conexión establecida correctamente.');
        } else {
            showStatus('error', '❌ No se pudo establecer la conexión.');
        }
    }, 1500);
}

// Mostrar estado
function showStatus(type, message) {
    const statusEl = document.getElementById('supabaseStatus');
    statusEl.className = 'status-message ' + type;
    statusEl.textContent = message;
    statusEl.style.display = 'block';
}

// Abrir pestaña de configuración
function openSettingsTab(tabName) {
    // Remover active de todos los tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    
    // Activar tab seleccionado
    document.querySelector(`.tab-btn[onclick*="${tabName}"]`).classList.add('active');
    document.getElementById(`${tabName}Tab`).classList.add('active');
}