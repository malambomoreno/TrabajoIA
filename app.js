/**
 * Sistema de Reservas Pro
 * Sistema completo de gestión de reservas con múltiples roles
 * 
 * Roles:
 * - Administrador: Visualizar todas las reservas, cambiar estados, eliminar, panel estadístico, gestionar usuarios
 * - Operador: Confirmar reservas, reprogramar fechas, consultar agenda
 * - Cliente: Registrarse, crear reservas, cancelar propias, consultar historial
 */

// ============================================
// CONFIGURACIÓN Y ESTADO GLOBAL
// ============================================
const CONFIG = {
    APP_NAME: 'Reservas Pro',
    STORAGE_KEYS: {
        USERS: 'reservas_users',
        RESERVATIONS: 'reservas_reservations',
        CURRENT_USER: 'reservas_current_user',
        NOTIFICATIONS: 'reservas_notifications'
    },
    ROLES: {
        ADMIN: 'administrador',
        OPERATOR: 'operador',
        CLIENT: 'cliente'
    },
    STATUS: {
        PENDING: 'pendiente',
        CONFIRMED: 'confirmada',
        CANCELLED: 'cancelada',
        COMPLETED: 'completada'
    },
    SERVICES: [
        { id: 'consulta', name: 'Consulta General', duration: 30, price: 50 },
        { id: 'revision', name: 'Revisión Técnica', duration: 60, price: 100 },
        { id: 'instalacion', name: 'Instalación', duration: 120, price: 200 },
        { id: 'mantenimiento', name: 'Mantenimiento', duration: 90, price: 150 },
        { id: 'capacitacion', name: 'Capacitación', duration: 180, price: 300 }
    ]
};

let currentUser = null;
let currentView = 'dashboard';
let notificationsPanelOpen = false; // Estado del panel de notificaciones

/**
 * Sección de Inicialización del Sistema
 * Configura el estado inicial de la aplicación cuando se carga la página
 */
document.addEventListener('DOMContentLoaded', () => {
    initializeStorage(); // Inicializar datos en localStorage
    loadCurrentUser(); // Cargar usuario logueado si existe
    updateDateTime(); // Actualizar fecha y hora
    setInterval(updateDateTime, 60000); // Actualizar cada minuto

    // Configurar event listeners para formularios
    document.getElementById('loginForm')?.addEventListener('submit', handleLogin);
    document.getElementById('registerForm')?.addEventListener('submit', handleRegister);
});

/**
 * Inicializa el almacenamiento local con datos por defecto
 * Crea usuarios de prueba, arrays vacíos para reservas y notificaciones si no existen
 */
function initializeStorage() {
    // Crear usuarios por defecto si no existen
    if (!localStorage.getItem(CONFIG.STORAGE_KEYS.USERS)) {
        const defaultUsers = [
            {
                id: 'admin_1',
                name: 'Administrador',
                email: 'admin@test.com',
                password: 'admin123',
                role: CONFIG.ROLES.ADMIN,
                phone: '+1 000 000 001',
                createdAt: new Date().toISOString(),
                active: true
            },
            {
                id: 'op_1',
                name: 'Operador Principal',
                email: 'operador@test.com',
                password: 'operador123',
                role: CONFIG.ROLES.OPERATOR,
                phone: '+1 000 000 002',
                createdAt: new Date().toISOString(),
                active: true
            },
            {
                id: 'client_1',
                name: 'Cliente Demo',
                email: 'cliente@test.com',
                password: 'cliente123',
                role: CONFIG.ROLES.CLIENT,
                phone: '+1 000 000 003',
                createdAt: new Date().toISOString(),
                active: true
            }
        ];
        localStorage.setItem(CONFIG.STORAGE_KEYS.USERS, JSON.stringify(defaultUsers));
    }

    // Inicializar array de reservas si no existe
    if (!localStorage.getItem(CONFIG.STORAGE_KEYS.RESERVATIONS)) {
        localStorage.setItem(CONFIG.STORAGE_KEYS.RESERVATIONS, JSON.stringify([]));
    }

    // Inicializar notificaciones si no existe
    if (!localStorage.getItem(CONFIG.STORAGE_KEYS.NOTIFICATIONS)) {
        localStorage.setItem(CONFIG.STORAGE_KEYS.NOTIFICATIONS, JSON.stringify([]));
    }
}

/**
 * Carga el usuario actualmente logueado desde localStorage
 * Si existe un usuario guardado, lo establece como currentUser y muestra la app principal
 */
function loadCurrentUser() {
    const stored = localStorage.getItem(CONFIG.STORAGE_KEYS.CURRENT_USER);
    if (stored) {
        currentUser = JSON.parse(stored);
        showMainApp();
    }
}

/**
 * Actualiza la fecha y hora actual en la interfaz
 * Muestra la fecha completa y la hora en formato español
 */
function updateDateTime() {
    const now = new Date();
    const dateElement = document.getElementById('currentDate');
    const timeElement = document.getElementById('currentTime');

    if (dateElement) {
        dateElement.textContent = now.toLocaleDateString('es-ES', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }

    if (timeElement) {
        timeElement.textContent = now.toLocaleTimeString('es-ES', {
            hour: '2-digit',
            minute: '2-digit'
        });
    }
}

/**
 * Sección de Autenticación
 * Maneja el login, registro y logout de usuarios
 */

/**
 * Maneja el proceso de inicio de sesión
 * Valida las credenciales y establece la sesión del usuario
 * @param {Event} e - Evento del formulario de login
 */
function handleLogin(e) {
    e.preventDefault(); // Prevenir envío del formulario

    // Obtener valores del formulario
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    // Buscar usuario en localStorage
    const users = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.USERS));
    const user = users.find(u => u.email === email && u.password === password && u.active);

    if (user) {
        // Usuario encontrado - establecer sesión
        currentUser = { ...user, password: undefined }; // No guardar contraseña en memoria
        localStorage.setItem(CONFIG.STORAGE_KEYS.CURRENT_USER, JSON.stringify(currentUser));
        showMainApp(); // Mostrar aplicación principal
        showNotification('Bienvenido', `Hola ${user.name}, has iniciado sesión correctamente.`, 'success');
    } else {
        // Credenciales inválidas
        showNotification('Error', 'Credenciales incorrectas o usuario inactivo', 'error');
    }
}

/**
 * Maneja el proceso de registro de nuevos usuarios
 * Crea una cuenta de cliente con los datos proporcionados
 * @param {Event} e - Evento del formulario de registro
 */
function handleRegister(e) {
    e.preventDefault(); // Prevenir envío del formulario

    // Obtener valores del formulario
    const name = document.getElementById('registerName').value.trim();
    const email = document.getElementById('registerEmail').value.trim();
    const phone = document.getElementById('registerPhone').value.trim();
    const password = document.getElementById('registerPassword').value;

    const users = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.USERS));

    // Verificar si el email ya existe
    if (users.some(u => u.email === email)) {
        showNotification('Error', 'Este correo electrónico ya está registrado', 'error');
        return;
    }

    // Crear nuevo usuario con rol de cliente
    const newUser = {
        id: 'user_' + Date.now(),
        name,
        email,
        phone,
        password,
        role: CONFIG.ROLES.CLIENT,
        createdAt: new Date().toISOString(),
        active: true
    };

    // Guardar nuevo usuario
    users.push(newUser);
    localStorage.setItem(CONFIG.STORAGE_KEYS.USERS, JSON.stringify(users));

    showNotification('Éxito', 'Cuenta creada correctamente. Ahora puedes iniciar sesión.', 'success');
    showLogin(); // Volver a pantalla de login
}

/**
 * Cierra la sesión del usuario actual
 * Limpia la variable global y localStorage, regresa a pantalla de login
 */
function logout() {
    currentUser = null; // Limpiar usuario en memoria
    localStorage.removeItem(CONFIG.STORAGE_KEYS.CURRENT_USER); // Limpiar localStorage
    showLogin(); // Mostrar pantalla de login
}

/**
 * Sección de Navegación y Vistas
 * Maneja la navegación entre diferentes secciones de la aplicación
 */

/**
 * Muestra la pantalla de inicio de sesión
 * Oculta otras pantallas y resetea el formulario de login
 */
function showLogin() {
    document.getElementById('loginScreen').classList.remove('hidden');
    document.getElementById('registerScreen').classList.add('hidden');
    document.getElementById('mainApp').classList.add('hidden');
    document.getElementById('loginForm')?.reset(); // Limpiar formulario
}

/**
 * Muestra la pantalla de registro
 * Oculta otras pantallas para mostrar el formulario de registro
 */
function showRegister() {
    document.getElementById('loginScreen').classList.add('hidden');
    document.getElementById('registerScreen').classList.remove('hidden');
    document.getElementById('mainApp').classList.add('hidden');
}

/**
 * Muestra la aplicación principal después del login
 * Configura la interfaz con la información del usuario y carga el dashboard
 */
function showMainApp() {
    // Ocultar pantallas de login/registro y mostrar app principal
    document.getElementById('loginScreen').classList.add('hidden');
    document.getElementById('registerScreen').classList.add('hidden');
    document.getElementById('mainApp').classList.remove('hidden');

    // Actualizar información del usuario en la interfaz
    document.getElementById('userName').textContent = currentUser.name;
    document.getElementById('userEmail').textContent = currentUser.email;
    document.getElementById('userRole').textContent = capitalizeFirst(currentUser.role);

    // Actualizar avatar del usuario (inicial del nombre)
    const userAvatar = document.getElementById('userAvatar');
    userAvatar.innerHTML = `<span style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-weight: 700; color: white; font-size: 1.1rem;">${currentUser.name.charAt(0).toUpperCase()}</span>`;

    // Generar menú lateral según el rol del usuario
    generateSidebarMenu();

    // Mostrar vista inicial (dashboard)
    navigateTo('dashboard');
}

/**
 * Genera el menú lateral dinámicamente según el rol del usuario
 * Crea diferentes opciones de menú para admin, operador y cliente
 */
function generateSidebarMenu() {
    const menu = document.getElementById('sidebarMenu');
    let items = [];

    // Definir items del menú según el rol
    switch (currentUser.role) {
        case CONFIG.ROLES.ADMIN:
            items = [
                { id: 'dashboard', icon: 'fa-tachometer-alt', label: 'Dashboard' },
                { id: 'reservations', icon: 'fa-calendar-alt', label: 'Todas las Reservas' },
                { id: 'users', icon: 'fa-users', label: 'Gestión de Usuarios' },
                { id: 'statistics', icon: 'fa-chart-bar', label: 'Estadísticas' },
                { id: 'settings', icon: 'fa-cog', label: 'Configuración' }
            ];
            break;
        case CONFIG.ROLES.OPERATOR:
            items = [
                { id: 'dashboard', icon: 'fa-tachometer-alt', label: 'Dashboard' },
                { id: 'daily-agenda', icon: 'fa-calendar-day', label: 'Agenda Diaria' },
                { id: 'pending-reservations', icon: 'fa-clock', label: 'Reservas Pendientes' },
                { id: 'reservations', icon: 'fa-calendar-check', label: 'Todas las Reservas' }
            ];
            break;
        case CONFIG.ROLES.CLIENT:
            items = [
                { id: 'dashboard', icon: 'fa-tachometer-alt', label: 'Dashboard' },
                { id: 'new-reservation', icon: 'fa-plus-circle', label: 'Nueva Reserva' },
                { id: 'my-reservations', icon: 'fa-calendar', label: 'Mis Reservas' },
                { id: 'history', icon: 'fa-history', label: 'Historial' }
            ];
            break;
    }

    // Renderizar items del menú como HTML
    menu.innerHTML = items.map(item => `
        <li>
            <button onclick="navigateTo('${item.id}')"
                    class="sidebar-item w-full text-left px-6 py-3 flex items-center space-x-3 ${currentView === item.id ? 'bg-purple-600' : 'hover:bg-gray-800'}">
                <i class="fas ${item.icon} w-6"></i>
                <span>${item.label}</span>
            </button>
        </li>
    `).join('');
}

/**
 * Navega a una vista específica de la aplicación
 * Verifica permisos, actualiza el contenido y título de la página
 * @param {string} view - ID de la vista a mostrar
 */
function navigateTo(view) {
    currentView = view;
    generateSidebarMenu(); // Actualizar menú activo

    const contentArea = document.getElementById('contentArea');
    const pageTitle = document.getElementById('pageTitle');

    // Verificar permisos del usuario para acceder a la vista
    if (!hasPermission(view)) {
        showNotification('Acceso denegado', 'No tienes permiso para acceder a esta sección', 'error');
        return;
    }

    // Renderizar contenido según la vista seleccionada
    switch (view) {
        case 'dashboard':
            pageTitle.textContent = 'Dashboard';
            contentArea.innerHTML = renderDashboard();
            break;
        case 'reservations':
            pageTitle.textContent = 'Gestión de Reservas';
            contentArea.innerHTML = renderReservations();
            break;
        case 'users':
            pageTitle.textContent = 'Gestión de Usuarios';
            contentArea.innerHTML = renderUsers();
            break;
        case 'statistics':
            pageTitle.textContent = 'Estadísticas';
            contentArea.innerHTML = renderStatistics();
            break;
        case 'settings':
            pageTitle.textContent = 'Configuración';
            contentArea.innerHTML = renderSettings();
            break;
        case 'daily-agenda':
            pageTitle.textContent = 'Agenda Diaria';
            contentArea.innerHTML = renderDailyAgenda();
            break;
        case 'pending-reservations':
            pageTitle.textContent = 'Reservas Pendientes';
            contentArea.innerHTML = renderPendingReservations();
            break;
        case 'new-reservation':
            pageTitle.textContent = 'Nueva Reserva';
            contentArea.innerHTML = renderNewReservation();
            break;
        case 'my-reservations':
            pageTitle.textContent = 'Mis Reservas';
            contentArea.innerHTML = renderMyReservations();
            break;
        case 'history':
            pageTitle.textContent = 'Historial';
            contentArea.innerHTML = renderHistory();
            break;
    }

    // Re-inicializar eventos específicos de la vista
    initializeViewEvents(view);
}

/**
 * Verifica si el usuario actual tiene permiso para acceder a una vista
 * @param {string} view - ID de la vista a verificar
 * @returns {boolean} true si tiene permiso, false si no
 */
function hasPermission(view) {
    const permissions = {
        [CONFIG.ROLES.ADMIN]: ['dashboard', 'reservations', 'users', 'statistics', 'settings'],
        [CONFIG.ROLES.OPERATOR]: ['dashboard', 'daily-agenda', 'pending-reservations', 'reservations'],
        [CONFIG.ROLES.CLIENT]: ['dashboard', 'new-reservation', 'my-reservations', 'history']
    };

    return permissions[currentUser.role]?.includes(view) || false;
}

/**
 * Inicializa eventos específicos para cada vista
 * Configura funcionalidades adicionales según la vista cargada
 * @param {string} view - ID de la vista actual
 */
function initializeViewEvents(view) {
    // Inicializar eventos específicos según la vista
    switch (view) {
        case 'dashboard':
            initializeDashboardCharts(); // Gráficos del dashboard
            break;
        case 'new-reservation':
            initializeReservationForm(); // Formulario de nueva reserva
            break;
        case 'reservations':
            initializeReservationFilters(); // Filtros de reservas
            break;
        case 'statistics':
            initializeStatisticsCharts(); // Gráficos de estadísticas
            break;
    }
}

/**
 * Sección de Vistas - Dashboard
 * Renderiza la vista principal con estadísticas y acciones rápidas
 */

/**
 * Renderiza el contenido completo del dashboard
 * Incluye tarjetas de estadísticas, acciones rápidas y reservas recientes
 * @returns {string} HTML del dashboard
 */
function renderDashboard() {
    const stats = getDashboardStats(); // Obtener estadísticas calculadas

    return `
        <div class="fade-in space-y-6">
            <!-- Tarjetas de Estadísticas -->
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                <!-- Tarjeta: Total de Reservas -->
                <div class="stat-card">
                    <div class="stat-card-icon blue">
                        <i class="fas fa-calendar"></i>
                    </div>
                    <p class="stat-card-label">Total Reservas</p>
                    <p class="stat-card-value">${stats.totalReservations}</p>
                    <p class="stat-card-trend ${stats.reservationsGrowth >= 0 ? 'up' : 'down'}">
                        <i class="fas fa-arrow-${stats.reservationsGrowth >= 0 ? 'up' : 'down'}"></i>
                        ${Math.abs(stats.reservationsGrowth)}% este mes
                    </p>
                </div>

                <!-- Tarjeta: Reservas Pendientes -->
                <div class="stat-card">
                    <div class="stat-card-icon orange">
                        <i class="fas fa-clock"></i>
                    </div>
                    <p class="stat-card-label">Pendientes</p>
                    <p class="stat-card-value" style="color: #ea580c;">${stats.pendingReservations}</p>
                    <p class="text-sm text-gray-500 mt-2">Por confirmar</p>
                </div>

                <!-- Tarjeta: Reservas Confirmadas -->
                <div class="stat-card">
                    <div class="stat-card-icon green">
                        <i class="fas fa-check-circle"></i>
                    </div>
                    <p class="stat-card-label">Confirmadas</p>
                    <p class="stat-card-value" style="color: #059669;">${stats.confirmedReservations}</p>
                    <p class="text-sm text-gray-500 mt-2">Activas</p>
                </div>

                <!-- Tarjeta: Reservas Canceladas -->
                <div class="stat-card">
                    <div class="stat-card-icon" style="background: linear-gradient(135deg, #fee2e2 0%, #fecaca 100%); color: #dc2626;">
                        <i class="fas fa-times-circle"></i>
                    </div>
                    <p class="stat-card-label">Canceladas</p>
                    <p class="stat-card-value" style="color: #dc2626;">${stats.cancelledReservations}</p>
                    <p class="text-sm text-gray-500 mt-2">Este mes</p>
                </div>

                <!-- Tarjeta: Reservas Completadas -->
                <div class="stat-card">
                    <div class="stat-card-icon" style="background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%); color: #2563eb;">
                        <i class="fas fa-check-double"></i>
                    </div>
                    <p class="stat-card-label">Completadas</p>
                    <p class="stat-card-value" style="color: #2563eb;">${stats.completedReservations}</p>
                    <p class="text-sm text-gray-500 mt-2">Finalizadas</p>
                </div>
            </div>

            <!-- Acciones Rápidas y Actividad Reciente -->
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <!-- Panel de Acciones Rápidas -->
                <div class="lg:col-span-1">
                    <div class="bg-white rounded-xl shadow-sm p-6">
                        <h3 class="font-semibold text-gray-800 mb-4">Acciones Rápidas</h3>
                        <div class="quick-actions">
                            ${getQuickActions()} <!-- Generar botones de acciones según rol -->
                        </div>
                    </div>
                </div>

                <!-- Tabla de Reservas Recientes -->
                <div class="lg:col-span-2">
                    <div class="card">
                        <div class="card-header">
                            <h3 class="card-title">Reservas Recientes</h3>
                            <button onclick="navigateTo('reservations')" class="btn btn-outline btn-sm">
                                Ver todas <i class="fas fa-arrow-right ml-2"></i>
                            </button>
                        </div>
                        <div class="table-container" style="border-radius: 0;">
                            <table class="data-table">
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>Cliente</th>
                                        <th>Servicio</th>
                                        <th>Fecha</th>
                                        <th>Estado</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${getRecentReservations(5)} <!-- Mostrar últimas 5 reservas -->
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

/**
 * Calcula las estadísticas principales para el dashboard
 * Obtiene conteos de reservas por estado y calcula el crecimiento mensual
 * @returns {Object} Objeto con estadísticas calculadas
 */
function getDashboardStats() {
    const reservations = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.RESERVATIONS));
    const thisMonth = new Date().getMonth();
    const thisYear = new Date().getFullYear();

    // Inicializar objeto de estadísticas con conteos por estado
    let stats = {
        totalReservations: reservations.length,
        pendingReservations: reservations.filter(r => r.status === CONFIG.STATUS.PENDING).length,
        confirmedReservations: reservations.filter(r => r.status === CONFIG.STATUS.CONFIRMED).length,
        cancelledReservations: reservations.filter(r => r.status === CONFIG.STATUS.CANCELLED).length,
        completedReservations: reservations.filter(r => r.status === CONFIG.STATUS.COMPLETED).length,
        reservationsGrowth: 0 // Porcentaje de crecimiento respecto al mes anterior
    };

    // Calcular reservas de este mes
    const thisMonthCount = reservations.filter(r => {
        const date = new Date(r.createdAt);
        return date.getMonth() === thisMonth && date.getFullYear() === thisYear;
    }).length;

    // Calcular reservas del mes anterior
    const lastMonthCount = reservations.filter(r => {
        const date = new Date(r.createdAt);
        return date.getMonth() === (thisMonth - 1) && date.getFullYear() === thisYear;
    }).length;

    // Calcular porcentaje de crecimiento si hay datos del mes anterior
    if (lastMonthCount > 0) {
        stats.reservationsGrowth = Math.round(((thisMonthCount - lastMonthCount) / lastMonthCount) * 100);
    }

    return stats;
}

/**
 * Obtiene las acciones rápidas disponibles según el rol del usuario actual
 * Genera botones de acceso directo para las funciones más utilizadas
 * @returns {string} HTML con las acciones rápidas formateadas
 */
function getQuickActions() {
    const actions = {
        [CONFIG.ROLES.ADMIN]: [
            { icon: 'fa-plus', label: 'Nueva Reserva', action: 'openNewReservationModal()', color: 'blue', desc: 'Crear nueva reserva' },
            { icon: 'fa-user-plus', label: 'Nuevo Usuario', action: 'openNewUserModal()', color: 'green', desc: 'Agregar usuario' },
            { icon: 'fa-file-export', label: 'Exportar Datos', action: 'exportData()', color: 'purple', desc: 'Descargar backup' }
        ],
        [CONFIG.ROLES.OPERATOR]: [
            { icon: 'fa-calendar-day', label: 'Ver Agenda Hoy', action: "navigateTo('daily-agenda')", color: 'blue', desc: 'Consultar agenda' },
            { icon: 'fa-check-double', label: 'Confirmar Pendientes', action: "navigateTo('pending-reservations')", color: 'green', desc: 'Gestionar reservas' }
        ],
        [CONFIG.ROLES.CLIENT]: [
            { icon: 'fa-calendar-plus', label: 'Hacer Reserva', action: "navigateTo('new-reservation')", color: 'blue', desc: 'Nueva reserva' },
            { icon: 'fa-eye', label: 'Ver Mis Reservas', action: "navigateTo('my-reservations')", color: 'green', desc: 'Consultar estado' }
        ]
    };
    
    return actions[currentUser.role]?.map(action => `
        <button onclick="${action.action}" class="quick-action-card">
            <div class="quick-action-icon ${action.color}">
                <i class="fas ${action.icon}"></i>
            </div>
            <div class="quick-action-content">
                <h4>${action.label}</h4>
                <p>${action.desc}</p>
            </div>
        </button>
    `).join('') || '';
}

/**
 * Obtiene las reservas más recientes para mostrar en el dashboard
 * @param {number} limit - Número máximo de reservas a mostrar (por defecto 5)
 * @returns {string} HTML con las reservas formateadas en filas de tabla
 */
function getRecentReservations(limit = 5) {
    const reservations = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.RESERVATIONS));
    const users = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.USERS));
    
    // Filtrar según rol
    let filtered = reservations;
    if (currentUser.role === CONFIG.ROLES.CLIENT) {
        filtered = reservations.filter(r => r.clientId === currentUser.id);
    }
    
    return filtered
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, limit)
        .map(r => {
            const client = users.find(u => u.id === r.clientId);
            return `
                <tr>
                    <td style="font-family: monospace; font-weight: 600;">#${r.id.slice(-6)}</td>
                    <td>
                        <div style="display: flex; align-items: center; gap: 0.75rem;">
                            <div style="width: 32px; height: 32px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: 600; font-size: 0.875rem;">
                                ${client?.name?.charAt(0)?.toUpperCase() || '?'}
                            </div>
                            <span style="font-weight: 500;">${client?.name || 'N/A'}</span>
                        </div>
                    </td>
                    <td style="color: var(--gray-600);">${r.serviceName}</td>
                    <td>
                        <div>
                            <div style="font-weight: 500;">${formatDate(r.date)}</div>
                            <div style="font-size: 0.8rem; color: var(--gray-400);">${r.time}</div>
                        </div>
                    </td>
                    <td>${getStatusBadge(r.status)}</td>
                </tr>
            `;
        }).join('') || `
            <tr>
                <td colspan="5" style="text-align: center; padding: 3rem;">
                    <div class="empty-state">
                        <div class="empty-state-icon" style="width: 80px; height: 80px;">
                            <i class="fas fa-inbox"></i>
                        </div>
                        <h3>No hay reservas recientes</h3>
                        <p>Las reservas aparecerán aquí cuando se creen</p>
                    </div>
                </td>
            </tr>
        `;
}

// ============================================
// VISTAS - RESERVAS
// ============================================

/**
 * Renderiza la vista completa de gestión de reservas
 * Incluye filtros de búsqueda y tabla de reservas
 * @returns {string} HTML de la vista de reservas
 */
function renderReservations() {
    return `
        <div class="fade-in space-y-6">
            <!-- Filters -->
            <div class="bg-white rounded-xl shadow-sm p-6">
                <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Buscar</label>
                        <input type="text" id="searchReservation" placeholder="ID, cliente o servicio..."
                               class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Estado</label>
                        <select id="filterStatus" class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent">
                            <option value="">Todos</option>
                            <option value="${CONFIG.STATUS.PENDING}">Pendiente</option>
                            <option value="${CONFIG.STATUS.CONFIRMED}">Confirmada</option>
                            <option value="${CONFIG.STATUS.CANCELLED}">Cancelada</option>
                            <option value="${CONFIG.STATUS.COMPLETED}">Completada</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Fecha desde</label>
                        <input type="date" id="filterDateFrom"
                               class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Fecha hasta</label>
                        <input type="date" id="filterDateTo"
                               class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent">
                    </div>
                </div>
                <div class="mt-4 flex justify-between">
                    <button onclick="applyFilters()" class="btn-primary text-white px-6 py-2 rounded-lg">
                        <i class="fas fa-filter mr-2"></i>Filtrar
                    </button>
                    ${currentUser.role === CONFIG.ROLES.ADMIN ? `
                        <button onclick="openNewReservationModal()" class="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg">
                            <i class="fas fa-plus mr-2"></i>Nueva Reserva
                        </button>
                    ` : ''}
                </div>
            </div>
            
            <!-- Reservations Table -->
            <div class="bg-white rounded-xl shadow-sm overflow-hidden">
                <div class="overflow-x-auto">
                    <table class="w-full" id="reservationsTable">
                        <thead class="bg-gray-50">
                            <tr>
                                <th class="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">ID</th>
                                <th class="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Cliente</th>
                                <th class="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Servicio</th>
                                <th class="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Fecha y Hora</th>
                                <th class="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Estado</th>
                                <th class="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Acciones</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-200" id="reservationsTableBody">
                            ${renderReservationsTable()}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}

/**
 * Renderiza la tabla de reservas con información de clientes
 * Filtra las reservas según el rol del usuario actual
 * @returns {string} HTML con las filas de la tabla de reservas
 */
function renderReservationsTable() {
    const reservations = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.RESERVATIONS));
    const users = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.USERS));
    
    // Filtrar según rol
    let filtered = reservations;
    if (currentUser.role === CONFIG.ROLES.CLIENT) {
        filtered = reservations.filter(r => r.clientId === currentUser.id);
    }
    
    if (filtered.length === 0) {
        return '<tr><td colspan="6" class="px-6 py-12 text-center text-gray-500">No hay reservas para mostrar</td></tr>';
    }
    
    return filtered
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .map(r => {
            const client = users.find(u => u.id === r.clientId);
            return `
                <tr class="hover:bg-gray-50 transition-colors">
                    <td class="px-6 py-4 text-sm font-medium text-gray-900">#${r.id.slice(-6)}</td>
                    <td class="px-6 py-4">
                        <div class="flex items-center">
                            <div class="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center mr-3">
                                <i class="fas fa-user text-gray-500 text-sm"></i>
                            </div>
                            <div>
                                <p class="text-sm font-medium text-gray-900">${client?.name || 'N/A'}</p>
                                <p class="text-xs text-gray-500">${client?.email || ''}</p>
                            </div>
                        </div>
                    </td>
                    <td class="px-6 py-4 text-sm text-gray-600">${r.serviceName}</td>
                    <td class="px-6 py-4">
                        <p class="text-sm text-gray-900">${formatDate(r.date)}</p>
                        <p class="text-xs text-gray-500">${r.time}</p>
                    </td>
                    <td class="px-6 py-4">${getStatusBadge(r.status)}</td>
                    <td class="px-6 py-4">
                        <div class="flex space-x-2">
                            <button onclick="viewReservation('${r.id}')" class="text-blue-600 hover:text-blue-800 p-2" title="Ver detalles">
                                <i class="fas fa-eye"></i>
                            </button>
                            ${canEditReservation(r) ? `
                                <button onclick="editReservation('${r.id}')" class="text-yellow-600 hover:text-yellow-800 p-2" title="Editar">
                                    <i class="fas fa-edit"></i>
                                </button>
                            ` : ''}
                            ${canChangeStatus(r) ? `
                                <button onclick="changeStatus('${r.id}')" class="text-purple-600 hover:text-purple-800 p-2" title="Cambiar estado">
                                    <i class="fas fa-exchange-alt"></i>
                                </button>
                            ` : ''}
                            ${canDeleteReservation(r) ? `
                                <button onclick="deleteReservation('${r.id}')" class="text-red-600 hover:text-red-800 p-2" title="Eliminar">
                                    <i class="fas fa-trash"></i>
                                </button>
                            ` : ''}
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
}

// ============================================
// VISTAS - USUARIOS (SOLO ADMIN)
// ============================================

/**
 * Renderiza la vista de gestión de usuarios (solo para administradores)
 * Muestra tabla con todos los usuarios y opciones de gestión
 * @returns {string} HTML de la vista de usuarios
 */
function renderUsers() {
    return `
        <div class="fade-in space-y-6">
            <div class="flex justify-between items-center">
                <h2 class="text-xl font-semibold text-gray-800">Gestión de Usuarios</h2>
                <button onclick="openNewUserModal()" class="btn-primary text-white px-6 py-2 rounded-lg">
                    <i class="fas fa-user-plus mr-2"></i>Nuevo Usuario
                </button>
            </div>
            
            <div class="bg-white rounded-xl shadow-sm overflow-hidden">
                <div class="overflow-x-auto">
                    <table class="w-full">
                        <thead class="bg-gray-50">
                            <tr>
                                <th class="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Usuario</th>
                                <th class="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Rol</th>
                                <th class="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Teléfono</th>
                                <th class="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Estado</th>
                                <th class="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Registro</th>
                                <th class="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Acciones</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-200">
                            ${renderUsersTable()}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}
/**
 * Renderiza la tabla de usuarios con información detallada
 * Muestra avatar, nombre, email, rol, estado y acciones disponibles
 * @returns {string} HTML con las filas de la tabla de usuarios
 */
function renderUsersTable() {
    const users = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.USERS));
    
    return users.map(user => `
        <tr class="hover:bg-gray-50">
            <td class="px-6 py-4">
                <div class="flex items-center">
                    <div class="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center mr-3">
                        <span class="text-white font-semibold">${user.name.charAt(0).toUpperCase()}</span>
                    </div>
                    <div>
                        <p class="text-sm font-medium text-gray-900">${user.name}</p>
                        <p class="text-xs text-gray-500">${user.email}</p>
                    </div>
                </div>
            </td>
            <td class="px-6 py-4">
                <span class="px-3 py-1 rounded-full text-xs font-medium ${getRoleBadgeClass(user.role)}">
                    ${capitalizeFirst(user.role)}
                </span>
            </td>
            <td class="px-6 py-4 text-sm text-gray-600">${user.phone}</td>
            <td class="px-6 py-4">
                <span class="px-3 py-1 rounded-full text-xs font-medium ${user.active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}">
                    ${user.active ? 'Activo' : 'Inactivo'}
                </span>
            </td>
            <td class="px-6 py-4 text-sm text-gray-600">${formatDate(user.createdAt)}</td>
            <td class="px-6 py-4">
                <div class="flex space-x-2">
                    <button onclick="editUser('${user.id}')" class="text-blue-600 hover:text-blue-800 p-2">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button onclick="toggleUserStatus('${user.id}')" class="${user.active ? 'text-red-600 hover:text-red-800' : 'text-green-600 hover:text-green-800'} p-2">
                        <i class="fas ${user.active ? 'fa-ban' : 'fa-check'}"></i>
                    </button>
                    ${user.role !== CONFIG.ROLES.ADMIN ? `
                        <button onclick="deleteUser('${user.id}')" class="text-red-600 hover:text-red-800 p-2">
                            <i class="fas fa-trash"></i>
                        </button>
                    ` : ''}
                </div>
            </td>
        </tr>
    `).join('');
}

// ============================================
// VISTAS - ESTADÍSTICAS (SOLO ADMIN)
// ============================================

/**
 * Renderiza la vista de estadísticas con gráficos y métricas
 * Muestra ingresos, tasa de éxito, clientes activos y tendencias
 * @returns {string} HTML de la vista de estadísticas
 */
function renderStatistics() {
    return `
        <div class="animate-fade-in space-y-6">
            <!-- Stats Overview -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div class="card" style="background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%); color: white;">
                    <div class="card-body">
                        <h3 class="text-lg font-semibold mb-2" style="color: rgba(255,255,255,0.9);">Ingresos Totales</h3>
                        <p class="text-4xl font-bold">$${getTotalRevenue()}</p>
                        <p style="color: rgba(255,255,255,0.7); margin-top: 0.5rem;">
                            <i class="fas fa-calendar-alt mr-2"></i>Este mes
                        </p>
                    </div>
                </div>
                <div class="card" style="background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); color: white;">
                    <div class="card-body">
                        <h3 class="text-lg font-semibold mb-2" style="color: rgba(255,255,255,0.9);">Tasa de Éxito</h3>
                        <p class="text-4xl font-bold">${getConfirmationRate()}%</p>
                        <p style="color: rgba(255,255,255,0.7); margin-top: 0.5rem;">
                            <i class="fas fa-chart-line mr-2"></i>Confirmadas + Completadas
                        </p>
                    </div>
                </div>
                <div class="card" style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white;">
                    <div class="card-body">
                        <h3 class="text-lg font-semibold mb-2" style="color: rgba(255,255,255,0.9);">Clientes Activos</h3>
                        <p class="text-4xl font-bold">${getActiveClients()}</p>
                        <p style="color: rgba(255,255,255,0.7); margin-top: 0.5rem;">
                            <i class="fas fa-users mr-2"></i>Con reservas este mes
                        </p>
                    </div>
                </div>
            </div>
            
            <!-- Charts -->
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div class="card">
                    <div class="card-body" style="height: 400px;">
                        <canvas id="statusChart"></canvas>
                    </div>
                </div>
                <div class="card">
                    <div class="card-body" style="height: 400px;">
                        <canvas id="serviceChart"></canvas>
                    </div>
                </div>
            </div>
            
            <!-- Monthly Trend -->
            <div class="card">
                <div class="card-header">
                    <div>
                        <h3 class="card-title">Tendencias Mensuales</h3>
                        <p style="font-size: 0.875rem; color: var(--gray-500); margin-top: 0.25rem;">
                            Análisis de volumen de reservas y proyecciones
                        </p>
                    </div>
                </div>
                <div class="card-body" style="height: 400px;">
                    <canvas id="trendChart"></canvas>
                </div>
                <div class="card-footer" style="background: var(--gray-50);">
                    <div style="display: flex; gap: 2rem; font-size: 0.875rem; color: var(--gray-600);">
                        <div>
                            <i class="fas fa-info-circle mr-2" style="color: var(--primary-color);"></i>
                            <strong>Tendencias:</strong> Muestra la evolución de reservas creadas en los últimos 6 meses
                        </div>
                        <div>
                            <i class="fas fa-chart-line mr-2" style="color: var(--success-color);"></i>
                            <strong>Proyección:</strong> Ayuda a identificar patrones estacionales y planificar capacidad
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- Explicación de Métricas -->
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title"><i class="fas fa-lightbulb mr-2" style="color: #f59e0b;"></i>Guía de Interpretación</h3>
                </div>
                <div class="card-body">
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <h4 style="font-weight: 600; margin-bottom: 0.75rem; color: var(--gray-800);">
                                <i class="fas fa-chart-pie mr-2" style="color: var(--primary-color);"></i>
                                Reservas por Estado
                            </h4>
                            <p style="font-size: 0.9rem; color: var(--gray-600); line-height: 1.6;">
                                Visualiza la distribución actual de todas las reservas según su estado. 
                                Una proporción alta de confirmadas indica buena gestión. Muchas pendientes 
                                pueden señalar necesidad de más operadores.
                            </p>
                        </div>
                        <div>
                            <h4 style="font-weight: 600; margin-bottom: 0.75rem; color: var(--gray-800);">
                                <i class="fas fa-chart-bar mr-2" style="color: var(--success-color);"></i>
                                Reservas por Servicio
                            </h4>
                            <p style="font-size: 0.9rem; color: var(--gray-600); line-height: 1.6;">
                                Identifica cuáles son los servicios más demandados. Esta información es 
                                clave para optimizar recursos, ajustar precios y enfocar esfuerzos de 
                                marketing en los servicios más populares.
                            </p>
                        </div>
                        <div>
                            <h4 style="font-weight: 600; margin-bottom: 0.75rem; color: var(--gray-800);">
                                <i class="fas fa-chart-line mr-2" style="color: #f59e0b;"></i>
                                Tendencias Mensuales
                            </h4>
                            <p style="font-size: 0.9rem; color: var(--gray-600); line-height: 1.6;">
                                Muestra el volumen de nuevas reservas mes a mes. Una línea ascendente 
                                indica crecimiento. Los picos pueden indicar temporadas altas o el 
                                impacto de campañas promocionales específicas.
                            </p>
                        </div>
                        <div>
                            <h4 style="font-weight: 600; margin-bottom: 0.75rem; color: var(--gray-800);">
                                <i class="fas fa-dollar-sign mr-2" style="color: #10b981;"></i>
                                Ingresos y Tasa de Éxito
                            </h4>
                            <p style="font-size: 0.9rem; color: var(--gray-600); line-height: 1.6;">
                                Los ingresos representan el valor de reservas confirmadas y completadas. 
                                La tasa de éxito mide el porcentaje de reservas que no fueron canceladas, 
                                indicando satisfacción del cliente y eficiencia operativa.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// ============================================
// VISTAS - AGENDA DIARIA (OPERADOR)
// ============================================

/**
 * Renderiza la vista de agenda diaria para operadores
 * Muestra todas las reservas del día seleccionado con opciones de gestión
 * @returns {string} HTML de la agenda diaria
 */
function renderDailyAgenda() {
    // Obtener la fecha actual o la fecha seleccionada
    const today = document.getElementById('agendaDate') ? document.getElementById('agendaDate').value : new Date().toISOString().split('T')[0];
    const reservations = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.RESERVATIONS));
    const users = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.USERS));

    // Filtrar todas las reservas para la fecha seleccionada, sin importar el estado
    const todayReservations = reservations.filter(r => r.date === today);
    
    return `
        <div class="fade-in space-y-6">
            <div class="flex justify-between items-center">
                <h2 class="text-xl font-semibold text-gray-800">Agenda del ${formatDate(today)}</h2>
                <div class="flex space-x-2">
                    <button onclick="navigateToDate(-1)" class="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300">
                        <i class="fas fa-chevron-left"></i>
                    </button>
                    <input type="date" id="agendaDate" value="${today}" onchange="loadAgendaForDate(this.value)"
                           class="px-4 py-2 border border-gray-300 rounded-lg">
                    <button onclick="navigateToDate(1)" class="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300">
                        <i class="fas fa-chevron-right"></i>
                    </button>
                </div>
            </div>
            
            <div class="space-y-4">
                ${todayReservations.length === 0 ? `
                    <div class="bg-white rounded-xl p-12 text-center">
                        <i class="fas fa-calendar-day text-6xl text-gray-300 mb-4"></i>
                        <p class="text-gray-500 text-lg">No hay reservas para hoy</p>
                    </div>
                ` : todayReservations
                    .sort((a, b) => a.time.localeCompare(b.time))
                    .map(r => {
                        const client = users.find(u => u.id === r.clientId);
                        return `
                            <div class="bg-white rounded-xl shadow-sm p-6 flex items-center justify-between card-hover">
                                <div class="flex items-center space-x-4">
                                    <div class="w-16 h-16 bg-gradient-to-br from-purple-500 to-blue-500 rounded-xl flex items-center justify-center text-white">
                                        <span class="text-2xl font-bold">${r.time}</span>
                                    </div>
                                    <div>
                                        <h3 class="font-semibold text-lg text-gray-800">${r.serviceName}</h3>
                                        <p class="text-gray-600">
                                            <i class="fas fa-user mr-2"></i>${client?.name || 'N/A'}
                                        </p>
                                        <p class="text-sm text-gray-500">
                                            <i class="fas fa-phone mr-2"></i>${client?.phone || 'N/A'}
                                        </p>
                                    </div>
                                </div>
                                <div class="flex items-center space-x-3">
                                    ${getStatusBadge(r.status)}
                                    <div class="flex space-x-2">
                                        ${r.status === CONFIG.STATUS.PENDING ? `
                                            <button onclick="confirmReservation('${r.id}')" 
                                                    class="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg">
                                                <i class="fas fa-check mr-2"></i>Confirmar
                                            </button>
                                        ` : ''}
                                        <button onclick="rescheduleReservation('${r.id}')" 
                                                class="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg">
                                            <i class="fas fa-calendar-alt mr-2"></i>Reprogramar
                                        </button>
                                    </div>
                                </div>
                            </div>
                        `;
                    }).join('')}
            </div>
        </div>
    `;
}

// ============================================
// VISTAS - NUEVA RESERVA (CLIENTE)
// ============================================

/**
 * Renderiza el formulario para crear una nueva reserva
 * Incluye selección de servicio, fecha, hora y notas
 * @returns {string} HTML del formulario de nueva reserva
 */
function renderNewReservation() {
    return `
        <div class="fade-in max-w-2xl mx-auto">
            <div class="bg-white rounded-xl shadow-lg p-8">
                <h2 class="text-2xl font-bold text-gray-800 mb-6">Nueva Reserva</h2>
                
                <form id="newReservationForm" class="space-y-6">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Servicio</label>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            ${CONFIG.SERVICES.map(service => `
                                <label class="cursor-pointer">
                                    <input type="radio" name="service" value="${service.id}" required class="sr-only peer">
                                    <div class="p-4 border-2 border-gray-200 rounded-xl peer-checked:border-purple-500 peer-checked:bg-purple-50 hover:border-gray-300 transition-all">
                                        <h4 class="font-semibold text-gray-800">${service.name}</h4>
                                        <p class="text-sm text-gray-600">${service.duration} minutos</p>
                                        <p class="text-lg font-bold text-purple-600 mt-2">$${service.price}</p>
                                    </div>
                                </label>
                            `).join('')}
                        </div>
                    </div>
                    
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-2">Fecha</label>
                            <input type="date" id="reservationDate" required min="${new Date().toISOString().split('T')[0]}"
                                   class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                   onchange="loadAvailableTimes()">
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-2">Hora</label>
                            <select id="reservationTime" required disabled
                                    class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent">
                                <option value="">Selecciona primero una fecha</option>
                            </select>
                        </div>
                    </div>
                    
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Notas adicionales</label>
                        <textarea id="reservationNotes" rows="3"
                                  class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                  placeholder="¿Algún requerimiento especial?"></textarea>
                    </div>
                    
                    <div class="bg-gray-50 rounded-lg p-4">
                        <h4 class="font-semibold text-gray-700 mb-2">Resumen</h4>
                        <div id="reservationSummary" class="text-gray-600">
                            <p>Selecciona un servicio, fecha y hora para ver el resumen.</p>
                        </div>
                    </div>
                    
                    <button type="submit" class="w-full btn-primary text-white py-4 rounded-lg font-semibold text-lg">
                        <i class="fas fa-calendar-check mr-2"></i>Confirmar Reserva
                    </button>
                </form>
            </div>
        </div>
    `;
}

/**
 * Inicializa el formulario de nueva reserva con event listeners
 * Configura validación y actualización del resumen
 */
function initializeReservationForm() {
    const form = document.getElementById('newReservationForm');
    if (form) {
        form.addEventListener('submit', handleNewReservation);
        
        // Actualizar resumen al cambiar selecciones
        form.querySelectorAll('input[name="service"]').forEach(radio => {
            radio.addEventListener('change', updateReservationSummary);
        });
    }
}

/**
 * Carga los horarios disponibles para una fecha seleccionada
 * Filtra los horarios ya ocupados por otras reservas
 */
function loadAvailableTimes() {
    const date = document.getElementById('reservationDate').value;
    const timeSelect = document.getElementById('reservationTime');
    
    if (!date) {
        timeSelect.disabled = true;
        timeSelect.innerHTML = '<option value="">Selecciona primero una fecha</option>';
        return;
    }
    
    // Horarios disponibles: 9:00 - 18:00, cada 30 min
    const times = [];
    for (let hour = 9; hour < 18; hour++) {
        times.push(`${hour.toString().padStart(2, '0')}:00`);
        times.push(`${hour.toString().padStart(2, '0')}:30`);
    }
    
    // Filtrar horarios ya ocupados
    const reservations = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.RESERVATIONS));
    const occupiedTimes = reservations
        .filter(r => r.date === date && r.status !== CONFIG.STATUS.CANCELLED)
        .map(r => r.time);
    
    const availableTimes = times.filter(t => !occupiedTimes.includes(t));
    
    timeSelect.innerHTML = availableTimes.length === 0 
        ? '<option value="">No hay horarios disponibles</option>'
        : `<option value="">Selecciona una hora</option>${availableTimes.map(t => `<option value="${t}">${t}</option>`).join('')}`;
    
    timeSelect.disabled = availableTimes.length === 0;
    timeSelect.addEventListener('change', updateReservationSummary);
}

/**
 * Actualiza el resumen de la reserva en tiempo real
 * Muestra los detalles del servicio, fecha, hora y precio
 */
function updateReservationSummary() {
    const serviceId = document.querySelector('input[name="service"]:checked')?.value;
    const date = document.getElementById('reservationDate').value;
    const time = document.getElementById('reservationTime').value;
    
    if (serviceId && date && time) {
        const service = CONFIG.SERVICES.find(s => s.id === serviceId);
        document.getElementById('reservationSummary').innerHTML = `
            <div class="space-y-2">
                <p><strong>Servicio:</strong> ${service.name}</p>
                <p><strong>Fecha:</strong> ${formatDate(date)}</p>
                <p><strong>Hora:</strong> ${time}</p>
                <p><strong>Duración:</strong> ${service.duration} minutos</p>
                <p class="text-xl font-bold text-purple-600">Total: $${service.price}</p>
            </div>
        `;
    }
}

/**
 * Maneja el envío del formulario de nueva reserva
 * Crea la reserva y guarda en localStorage
 * @param {Event} e - Evento del formulario
 */
function handleNewReservation(e) {
    e.preventDefault();
    
    const serviceId = document.querySelector('input[name="service"]:checked').value;
    const service = CONFIG.SERVICES.find(s => s.id === serviceId);
    const date = document.getElementById('reservationDate').value;
    const time = document.getElementById('reservationTime').value;
    const notes = document.getElementById('reservationNotes').value;
    
    const newReservation = {
        id: 'res_' + Date.now(),
        clientId: currentUser.id,
        serviceId: service.id,
        serviceName: service.name,
        serviceDuration: service.duration,
        servicePrice: service.price,
        date,
        time,
        notes,
        status: CONFIG.STATUS.PENDING,
        createdAt: new Date().toISOString(),
        createdBy: currentUser.id
    };
    
    const reservations = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.RESERVATIONS));
    reservations.push(newReservation);
    localStorage.setItem(CONFIG.STORAGE_KEYS.RESERVATIONS, JSON.stringify(reservations));
    
    // Crear notificación
    addNotification({
        title: 'Nueva reserva',
        message: `${currentUser.name} ha creado una nueva reserva para ${service.name}`,
        type: 'info',
        reservationId: newReservation.id
    });
    
    showNotification('Éxito', 'Reserva creada correctamente', 'success');
    navigateTo('my-reservations');
}

// ============================================
// VISTAS - MIS RESERVAS (CLIENTE)
// ============================================

/**
 * Renderiza la vista de mis reservas para clientes
 * Muestra tarjetas con las reservas activas del usuario
 * @returns {string} HTML de la vista de mis reservas
 */
function renderMyReservations() {
    const reservations = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.RESERVATIONS));
    const myReservations = reservations.filter(r => r.clientId === currentUser.id && r.status !== CONFIG.STATUS.COMPLETED);
    
    return `
        <div class="fade-in space-y-6">
            <div class="flex justify-between items-center">
                <h2 class="text-xl font-semibold text-gray-800">Mis Reservas Activas</h2>
                <button onclick="navigateTo('new-reservation')" class="btn-primary text-white px-6 py-2 rounded-lg">
                    <i class="fas fa-plus mr-2"></i>Nueva Reserva
                </button>
            </div>
            
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                ${myReservations.length === 0 ? `
                    <div class="md:col-span-2 bg-white rounded-xl p-12 text-center">
                        <i class="fas fa-calendar-times text-6xl text-gray-300 mb-4"></i>
                        <p class="text-gray-500 text-lg">No tienes reservas activas</p>
                        <button onclick="navigateTo('new-reservation')" class="mt-4 text-purple-600 hover:text-purple-800">
                            Crear tu primera reserva
                        </button>
                    </div>
                ` : myReservations.map(r => `
                    <div class="bg-white rounded-xl shadow-sm p-6 card-hover">
                        <div class="flex justify-between items-start mb-4">
                            <div class="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-500 rounded-xl flex items-center justify-center text-white">
                                <i class="fas fa-calendar-check text-xl"></i>
                            </div>
                            ${getStatusBadge(r.status)}
                        </div>
                        
                        <h3 class="font-semibold text-lg text-gray-800 mb-2">${r.serviceName}</h3>
                        
                        <div class="space-y-2 text-gray-600 mb-4">
                            <p><i class="fas fa-calendar mr-2 w-5"></i>${formatDate(r.date)}</p>
                            <p><i class="fas fa-clock mr-2 w-5"></i>${r.time}</p>
                            <p><i class="fas fa-hourglass-half mr-2 w-5"></i>${r.serviceDuration} minutos</p>
                            <p class="text-lg font-bold text-purple-600"><i class="fas fa-dollar-sign mr-2 w-5"></i>${r.servicePrice}</p>
                        </div>
                        
                        ${r.notes ? `<p class="text-sm text-gray-500 mb-4 bg-gray-50 p-2 rounded">${r.notes}</p>` : ''}
                        
                        <div class="flex space-x-2">
                            ${r.status === CONFIG.STATUS.PENDING ? `
                                <button onclick="cancelMyReservation('${r.id}')" 
                                        class="flex-1 bg-red-100 text-red-700 py-2 rounded-lg hover:bg-red-200 transition-colors">
                                    <i class="fas fa-times mr-2"></i>Cancelar
                                </button>
                            ` : ''}
                            <button onclick="viewReservation('${r.id}')" 
                                    class="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg hover:bg-gray-200 transition-colors">
                                <i class="fas fa-eye mr-2"></i>Ver
                            </button>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

// ============================================
// VISTAS - HISTORIAL (CLIENTE)
// ============================================

/**
 * Renderiza el historial de reservas completadas del cliente
 * Muestra tabla con servicios finalizados y sus detalles
 * @returns {string} HTML del historial de reservas
 */
function renderHistory() {
    const reservations = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.RESERVATIONS));
    const myReservations = reservations.filter(r => r.clientId === currentUser.id && r.status === CONFIG.STATUS.COMPLETED);
    
    return `
        <div class="fade-in space-y-6">
            <h2 class="text-xl font-semibold text-gray-800">Historial de Reservas</h2>
            
            <div class="bg-white rounded-xl shadow-sm overflow-hidden">
                <div class="overflow-x-auto">
                    <table class="w-full">
                        <thead class="bg-gray-50">
                            <tr>
                                <th class="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Servicio</th>
                                <th class="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Fecha</th>
                                <th class="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Precio</th>
                                <th class="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Estado</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-200">
                            ${myReservations.length === 0 ? `
                                <tr>
                                    <td colspan="4" class="px-6 py-12 text-center text-gray-500">
                                        <i class="fas fa-history text-4xl mb-2"></i>
                                        <p>No hay reservas en tu historial</p>
                                    </td>
                                </tr>
                            ` : myReservations.map(r => `
                                <tr class="hover:bg-gray-50">
                                    <td class="px-6 py-4 text-sm text-gray-900">${r.serviceName}</td>
                                    <td class="px-6 py-4 text-sm text-gray-600">${formatDate(r.date)} ${r.time}</td>
                                    <td class="px-6 py-4 text-sm font-medium text-gray-900">$${r.servicePrice}</td>
                                    <td class="px-6 py-4">${getStatusBadge(r.status)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}

// ============================================
// VISTAS - PENDIENTES (OPERADOR)
// ============================================

/**
 * Renderiza la vista de reservas pendientes para operadores
 * Muestra lista de reservas por confirmar con opciones de gestión
 * @returns {string} HTML de la vista de reservas pendientes
 */
function renderPendingReservations() {
    const reservations = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.RESERVATIONS));
    const users = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.USERS));
    
    const pending = reservations.filter(r => r.status === CONFIG.STATUS.PENDING);
    
    return `
        <div class="fade-in space-y-6">
            <h2 class="text-xl font-semibold text-gray-800">Reservas Pendientes (${pending.length})</h2>
            
            <div class="space-y-4">
                ${pending.length === 0 ? `
                    <div class="bg-white rounded-xl p-12 text-center">
                        <i class="fas fa-check-circle text-6xl text-green-300 mb-4"></i>
                        <p class="text-gray-500 text-lg">No hay reservas pendientes</p>
                    </div>
                ` : pending.map(r => {
                    const client = users.find(u => u.id === r.clientId);
                    return `
                        <div class="bg-white rounded-xl shadow-sm p-6 flex items-center justify-between card-hover">
                            <div class="flex items-center space-x-4">
                                <div class="w-14 h-14 bg-orange-100 rounded-full flex items-center justify-center">
                                    <i class="fas fa-clock text-orange-600 text-2xl"></i>
                                </div>
                                <div>
                                    <h3 class="font-semibold text-lg text-gray-800">${r.serviceName}</h3>
                                    <p class="text-gray-600">
                                        <i class="fas fa-user mr-2"></i>${client?.name || 'N/A'} - ${client?.phone || 'N/A'}
                                    </p>
                                    <p class="text-sm text-gray-500">
                                        <i class="fas fa-calendar mr-2"></i>${formatDate(r.date)} ${r.time}
                                    </p>
                                </div>
                            </div>
                            <div class="flex space-x-2">
                                <button onclick="viewReservation('${r.id}')" 
                                        class="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg">
                                    <i class="fas fa-eye mr-2"></i>Ver
                                </button>
                                <button onclick="confirmReservation('${r.id}')" 
                                        class="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg">
                                    <i class="fas fa-check mr-2"></i>Confirmar
                                </button>
                                <button onclick="rejectReservation('${r.id}')" 
                                        class="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg">
                                    <i class="fas fa-times mr-2"></i>Rechazar
                                </button>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `;
}

// ============================================
// FUNCIONES DE ACCIÓN
// ============================================

/**
 * Muestra el modal con los detalles completos de una reserva
 * @param {string} id - ID de la reserva a visualizar
 */
function viewReservation(id) {
    const reservations = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.RESERVATIONS));
    const users = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.USERS));
    const reservation = reservations.find(r => r.id === id);
    const client = users.find(u => u.id === reservation.clientId);
    
    showModal(`
        <div class="p-6">
            <div class="flex justify-between items-start mb-6">
                <h2 class="text-2xl font-bold text-gray-800">Detalles de la Reserva</h2>
                <button onclick="closeModal()" class="text-gray-400 hover:text-gray-600">
                    <i class="fas fa-times text-xl"></i>
                </button>
            </div>
            
            <div class="space-y-4">
                <div class="bg-gray-50 rounded-lg p-4">
                    <p class="text-sm text-gray-500 mb-1">ID de Reserva</p>
                    <p class="font-mono text-lg">#${reservation.id}</p>
                </div>
                
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <p class="text-sm text-gray-500 mb-1">Estado</p>
                        ${getStatusBadge(reservation.status)}
                    </div>
                    <div>
                        <p class="text-sm text-gray-500 mb-1">Fecha de creación</p>
                        <p class="font-medium">${formatDate(reservation.createdAt)}</p>
                    </div>
                </div>
                
                <div class="border-t pt-4">
                    <h3 class="font-semibold text-gray-800 mb-3">Información del Cliente</h3>
                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <p class="text-sm text-gray-500 mb-1">Nombre</p>
                            <p class="font-medium">${client?.name || 'N/A'}</p>
                        </div>
                        <div>
                            <p class="text-sm text-gray-500 mb-1">Email</p>
                            <p class="font-medium">${client?.email || 'N/A'}</p>
                        </div>
                        <div>
                            <p class="text-sm text-gray-500 mb-1">Teléfono</p>
                            <p class="font-medium">${client?.phone || 'N/A'}</p>
                        </div>
                    </div>
                </div>
                
                <div class="border-t pt-4">
                    <h3 class="font-semibold text-gray-800 mb-3">Detalles del Servicio</h3>
                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <p class="text-sm text-gray-500 mb-1">Servicio</p>
                            <p class="font-medium">${reservation.serviceName}</p>
                        </div>
                        <div>
                            <p class="text-sm text-gray-500 mb-1">Precio</p>
                            <p class="font-medium text-purple-600">$${reservation.servicePrice}</p>
                        </div>
                        <div>
                            <p class="text-sm text-gray-500 mb-1">Fecha</p>
                            <p class="font-medium">${formatDate(reservation.date)}</p>
                        </div>
                        <div>
                            <p class="text-sm text-gray-500 mb-1">Hora</p>
                            <p class="font-medium">${reservation.time}</p>
                        </div>
                        <div>
                            <p class="text-sm text-gray-500 mb-1">Duración</p>
                            <p class="font-medium">${reservation.serviceDuration} minutos</p>
                        </div>
                    </div>
                </div>
                
                ${reservation.notes ? `
                    <div class="border-t pt-4">
                        <h3 class="font-semibold text-gray-800 mb-3">Notas</h3>
                        <p class="text-gray-600 bg-gray-50 p-3 rounded-lg">${reservation.notes}</p>
                    </div>
                ` : ''}
            </div>
            
            <div class="mt-6 flex justify-end space-x-3">
                <button onclick="closeModal()" class="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                    Cerrar
                </button>
                ${canEditReservation(reservation) ? `
                    <button onclick="editReservation('${reservation.id}')" class="px-6 py-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600">
                        <i class="fas fa-edit mr-2"></i>Editar
                    </button>
                ` : ''}
            </div>
        </div>
    `);
}

/**
 * Confirma una reserva cambiando su estado a 'confirmada'
 * @param {string} id - ID de la reserva a confirmar
 */
function confirmReservation(id) {
    updateReservationStatus(id, CONFIG.STATUS.CONFIRMED);
}

/**
 * Rechaza una reserva cambiando su estado a 'cancelada'
 * @param {string} id - ID de la reserva a rechazar
 */
function rejectReservation(id) {
    if (confirm('¿Estás seguro de rechazar esta reserva?')) {
        updateReservationStatus(id, CONFIG.STATUS.CANCELLED);
    }
}

/**
 * Permite al cliente cancelar su propia reserva
 * @param {string} id - ID de la reserva a cancelar
 */
function cancelMyReservation(id) {
    if (confirm('¿Estás seguro de cancelar esta reserva?')) {
        updateReservationStatus(id, CONFIG.STATUS.CANCELLED);
    }
}

/**
 * Actualiza el estado de una reserva existente
 * Guarda los cambios en localStorage y notifica al cliente
 * @param {string} id - ID de la reserva a actualizar
 * @param {string} status - Nuevo estado (pending, confirmed, cancelled, completed)
 */
function updateReservationStatus(id, status) {
    const reservations = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.RESERVATIONS));
    const index = reservations.findIndex(r => r.id === id);
    
    if (index !== -1) {
        reservations[index].status = status;
        reservations[index].updatedAt = new Date().toISOString();
        reservations[index].updatedBy = currentUser.id;
        
        localStorage.setItem(CONFIG.STORAGE_KEYS.RESERVATIONS, JSON.stringify(reservations));
        
        // Notificar al cliente
        const statusMessages = {
            [CONFIG.STATUS.CONFIRMED]: 'confirmada',
            [CONFIG.STATUS.CANCELLED]: 'cancelada',
            [CONFIG.STATUS.COMPLETED]: 'completada'
        };
        
        addNotification({
            userId: reservations[index].clientId,
            title: 'Reserva actualizada',
            message: `Tu reserva ha sido ${statusMessages[status]}`,
            type: status === CONFIG.STATUS.CONFIRMED ? 'success' : 'info',
            reservationId: id
        });
        
        showNotification('Éxito', `Reserva ${statusMessages[status]} correctamente`, 'success');
        
        // Recargar vista actual
        navigateTo(currentView);
    }
}

/**
 * Abre el modal para reprogramar una reserva existente
 * Permite cambiar la fecha y hora de la reserva
 * @param {string} id - ID de la reserva a reprogramar
 */
function rescheduleReservation(id) {
    const reservations = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.RESERVATIONS));
    const reservation = reservations.find(r => r.id === id);
    
    showModal(`
        <div class="p-6">
            <h2 class="text-2xl font-bold text-gray-800 mb-6">Reprogramar Reserva</h2>
            
            <div class="mb-6">
                <p class="text-gray-600">Servicio: <strong>${reservation.serviceName}</strong></p>
                <p class="text-gray-600">Fecha actual: <strong>${formatDate(reservation.date)} ${reservation.time}</strong></p>
            </div>
            
            <div class="space-y-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Nueva Fecha</label>
                    <input type="date" id="newDate" min="${new Date().toISOString().split('T')[0]}"
                           class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                           onchange="loadAvailableTimesForReschedule('${id}', this.value)">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Nueva Hora</label>
                    <select id="newTime" disabled
                            class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500">
                        <option value="">Selecciona primero una fecha</option>
                    </select>
                </div>
            </div>
            
            <div class="mt-6 flex justify-end space-x-3">
                <button onclick="closeModal()" class="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                    Cancelar
                </button>
                <button onclick="saveReschedule('${id}')" class="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700">
                    Guardar Cambios
                </button>
            </div>
        </div>
    `);
}

/**
 * Carga los horarios disponibles para reprogramar una reserva
 * Excluye la reserva actual del filtro de horarios ocupados
 * @param {string} reservationId - ID de la reserva que se está reprogramando
 * @param {string} date - Fecha seleccionada para ver disponibilidad
 */
function loadAvailableTimesForReschedule(reservationId, date) {
    const timeSelect = document.getElementById('newTime');
    
    if (!date) {
        timeSelect.disabled = true;
        timeSelect.innerHTML = '<option value="">Selecciona primero una fecha</option>';
        return;
    }
    
    // Horarios disponibles
    const times = [];
    for (let hour = 9; hour < 18; hour++) {
        times.push(`${hour.toString().padStart(2, '0')}:00`);
        times.push(`${hour.toString().padStart(2, '0')}:30`);
    }
    
    // Filtrar horarios ocupados (excepto la reserva actual)
    const reservations = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.RESERVATIONS));
    const occupiedTimes = reservations
        .filter(r => r.date === date && r.status !== CONFIG.STATUS.CANCELLED && r.id !== reservationId)
        .map(r => r.time);
    
    const availableTimes = times.filter(t => !occupiedTimes.includes(t));
    
    timeSelect.innerHTML = availableTimes.length === 0 
        ? '<option value="">No hay horarios disponibles</option>'
        : `<option value="">Selecciona una hora</option>${availableTimes.map(t => `<option value="${t}">${t}</option>`).join('')}`;
    
    timeSelect.disabled = availableTimes.length === 0;
}

/**
 * Guarda los cambios de reprogramación de una reserva
 * Actualiza fecha y hora, notifica al cliente y recarga la vista
 * @param {string} id - ID de la reserva reprogramada
 */
function saveReschedule(id) {
    const newDate = document.getElementById('newDate').value;
    const newTime = document.getElementById('newTime').value;
    
    if (!newDate || !newTime) {
        showNotification('Error', 'Por favor selecciona fecha y hora', 'error');
        return;
    }
    
    const reservations = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.RESERVATIONS));
    const index = reservations.findIndex(r => r.id === id);
    
    if (index !== -1) {
        reservations[index].date = newDate;
        reservations[index].time = newTime;
        reservations[index].updatedAt = new Date().toISOString();
        reservations[index].updatedBy = currentUser.id;
        
        localStorage.setItem(CONFIG.STORAGE_KEYS.RESERVATIONS, JSON.stringify(reservations));
        
        addNotification({
            userId: reservations[index].clientId,
            title: 'Reserva reprogramada',
            message: `Tu reserva ha sido reprogramada para el ${formatDate(newDate)} a las ${newTime}`,
            type: 'info',
            reservationId: id
        });
        
        showNotification('Éxito', 'Reserva reprogramada correctamente', 'success');
        closeModal();
        navigateTo(currentView);
    }
}

/**
 * Elimina permanentemente una reserva del sistema
 * Solicita confirmación antes de eliminar
 * @param {string} id - ID de la reserva a eliminar
 */
function deleteReservation(id) {
    if (confirm('¿Estás seguro de eliminar esta reserva? Esta acción no se puede deshacer.')) {
        const reservations = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.RESERVATIONS));
        const filtered = reservations.filter(r => r.id !== id);
        localStorage.setItem(CONFIG.STORAGE_KEYS.RESERVATIONS, JSON.stringify(filtered));
        
        showNotification('Éxito', 'Reserva eliminada correctamente', 'success');
        navigateTo(currentView);
    }
}

/**
 * Abre el modal para editar todos los datos de una reserva
 * Permite modificar servicio, fecha, hora y notas
 * @param {string} id - ID de la reserva a editar
 */
function editReservation(id) {
    const reservations = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.RESERVATIONS));
    const reservation = reservations.find(r => r.id === id);
    
    showModal(`
        <div class="p-6">
            <h2 class="text-2xl font-bold text-gray-800 mb-6">Editar Reserva</h2>
            
            <form id="editReservationForm" class="space-y-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Servicio</label>
                    <select id="editService" class="w-full px-4 py-3 border border-gray-300 rounded-lg">
                        ${CONFIG.SERVICES.map(s => `
                            <option value="${s.id}" ${s.id === reservation.serviceId ? 'selected' : ''}>
                                ${s.name} - $${s.price}
                            </option>
                        `).join('')}
                    </select>
                </div>
                
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Fecha</label>
                        <input type="date" id="editDate" value="${reservation.date}" 
                               min="${new Date().toISOString().split('T')[0]}"
                               class="w-full px-4 py-3 border border-gray-300 rounded-lg">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Hora</label>
                        <input type="time" id="editTime" value="${reservation.time}"
                               class="w-full px-4 py-3 border border-gray-300 rounded-lg">
                    </div>
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Notas</label>
                    <textarea id="editNotes" rows="3" class="w-full px-4 py-3 border border-gray-300 rounded-lg">${reservation.notes || ''}</textarea>
                </div>
                
                <div class="flex justify-end space-x-3 mt-6">
                    <button type="button" onclick="closeModal()" class="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                        Cancelar
                    </button>
                    <button type="submit" class="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700">
                        Guardar Cambios
                    </button>
                </div>
            </form>
        </div>
    `);
    
    document.getElementById('editReservationForm').addEventListener('submit', (e) => {
        e.preventDefault();
        
        const serviceId = document.getElementById('editService').value;
        const service = CONFIG.SERVICES.find(s => s.id === serviceId);
        
        reservation.serviceId = serviceId;
        reservation.serviceName = service.name;
        reservation.serviceDuration = service.duration;
        reservation.servicePrice = service.price;
        reservation.date = document.getElementById('editDate').value;
        reservation.time = document.getElementById('editTime').value;
        reservation.notes = document.getElementById('editNotes').value;
        reservation.updatedAt = new Date().toISOString();
        reservation.updatedBy = currentUser.id;
        
        const index = reservations.findIndex(r => r.id === id);
        reservations[index] = reservation;
        
        localStorage.setItem(CONFIG.STORAGE_KEYS.RESERVATIONS, JSON.stringify(reservations));
        
        showNotification('Éxito', 'Reserva actualizada correctamente', 'success');
        closeModal();
        navigateTo(currentView);
    });
}

// ============================================
// GESTIÓN DE USUARIOS (ADMIN)
// ============================================

/**
 * Abre el modal para crear un nuevo usuario
 * Formulario con campos de nombre, email, teléfono, rol y contraseña
 */
function openNewUserModal() {
    showModal(`
        <div class="p-6">
            <h2 class="text-2xl font-bold text-gray-800 mb-6">Nuevo Usuario</h2>
            
            <form id="newUserForm" class="space-y-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Nombre completo</label>
                    <input type="text" id="newUserName" required
                           class="w-full px-4 py-3 border border-gray-300 rounded-lg">
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Email</label>
                    <input type="email" id="newUserEmail" required
                           class="w-full px-4 py-3 border border-gray-300 rounded-lg">
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Teléfono</label>
                    <input type="tel" id="newUserPhone" required
                           class="w-full px-4 py-3 border border-gray-300 rounded-lg">
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Rol</label>
                    <select id="newUserRole" class="w-full px-4 py-3 border border-gray-300 rounded-lg">
                        <option value="${CONFIG.ROLES.CLIENT}">Cliente</option>
                        <option value="${CONFIG.ROLES.OPERATOR}">Operador</option>
                        <option value="${CONFIG.ROLES.ADMIN}">Administrador</option>
                    </select>
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Contraseña</label>
                    <input type="password" id="newUserPassword" required minlength="6"
                           class="w-full px-4 py-3 border border-gray-300 rounded-lg">
                </div>
                
                <div class="flex justify-end space-x-3 mt-6">
                    <button type="button" onclick="closeModal()" class="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                        Cancelar
                    </button>
                    <button type="submit" class="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700">
                        <i class="fas fa-user-plus mr-2"></i>Crear Usuario
                    </button>
                </div>
            </form>
        </div>
    `);
    
    document.getElementById('newUserForm').addEventListener('submit', handleNewUser);
}

/**
 * Procesa el formulario de creación de nuevo usuario
 * Valida email único y guarda el usuario en localStorage
 * @param {Event} e - Evento del formulario
 */
function handleNewUser(e) {
    e.preventDefault();
    
    const users = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.USERS));
    const email = document.getElementById('newUserEmail').value;
    
    if (users.some(u => u.email === email)) {
        showNotification('Error', 'Este email ya está registrado', 'error');
        return;
    }
    
    const newUser = {
        id: 'user_' + Date.now(),
        name: document.getElementById('newUserName').value,
        email: email,
        phone: document.getElementById('newUserPhone').value,
        role: document.getElementById('newUserRole').value,
        password: document.getElementById('newUserPassword').value,
        createdAt: new Date().toISOString(),
        active: true
    };
    
    users.push(newUser);
    localStorage.setItem(CONFIG.STORAGE_KEYS.USERS, JSON.stringify(users));
    
    showNotification('Éxito', 'Usuario creado correctamente', 'success');
    closeModal();
    navigateTo('users');
}

/**
 * Abre el modal para editar un usuario existente
 * Permite modificar nombre, email, teléfono y rol
 * @param {string} id - ID del usuario a editar
 */
function editUser(id) {
    const users = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.USERS));
    const user = users.find(u => u.id === id);
    
    showModal(`
        <div class="p-6">
            <h2 class="text-2xl font-bold text-gray-800 mb-6">Editar Usuario</h2>
            
            <form id="editUserForm" class="space-y-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Nombre</label>
                    <input type="text" id="editUserName" value="${user.name}" required
                           class="w-full px-4 py-3 border border-gray-300 rounded-lg">
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Email</label>
                    <input type="email" id="editUserEmail" value="${user.email}" required
                           class="w-full px-4 py-3 border border-gray-300 rounded-lg">
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Teléfono</label>
                    <input type="tel" id="editUserPhone" value="${user.phone}" required
                           class="w-full px-4 py-3 border border-gray-300 rounded-lg">
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Rol</label>
                    <select id="editUserRole" class="w-full px-4 py-3 border border-gray-300 rounded-lg">
                        <option value="${CONFIG.ROLES.CLIENT}" ${user.role === CONFIG.ROLES.CLIENT ? 'selected' : ''}>Cliente</option>
                        <option value="${CONFIG.ROLES.OPERATOR}" ${user.role === CONFIG.ROLES.OPERATOR ? 'selected' : ''}>Operador</option>
                        <option value="${CONFIG.ROLES.ADMIN}" ${user.role === CONFIG.ROLES.ADMIN ? 'selected' : ''}>Administrador</option>
                    </select>
                </div>
                
                <div class="flex justify-end space-x-3 mt-6">
                    <button type="button" onclick="closeModal()" class="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                        Cancelar
                    </button>
                    <button type="submit" class="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700">
                        Guardar Cambios
                    </button>
                </div>
            </form>
        </div>
    `);
    
    document.getElementById('editUserForm').addEventListener('submit', (e) => {
        e.preventDefault();
        
        user.name = document.getElementById('editUserName').value;
        user.email = document.getElementById('editUserEmail').value;
        user.phone = document.getElementById('editUserPhone').value;
        user.role = document.getElementById('editUserRole').value;
        user.updatedAt = new Date().toISOString();
        
        const index = users.findIndex(u => u.id === id);
        users[index] = user;
        
        localStorage.setItem(CONFIG.STORAGE_KEYS.USERS, JSON.stringify(users));
        
        showNotification('Éxito', 'Usuario actualizado correctamente', 'success');
        closeModal();
        navigateTo('users');
    });
}

/**
 * Activa o desactiva un usuario del sistema
 * Previene la desactivación del último administrador activo
 * @param {string} id - ID del usuario a activar/desactivar
 */
function toggleUserStatus(id) {
    const users = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.USERS));
    const user = users.find(u => u.id === id);
    
    if (user.role === CONFIG.ROLES.ADMIN && user.active) {
        const activeAdmins = users.filter(u => u.role === CONFIG.ROLES.ADMIN && u.active).length;
        if (activeAdmins <= 1) {
            showNotification('Error', 'Debe haber al menos un administrador activo', 'error');
            return;
        }
    }
    
    user.active = !user.active;
    user.updatedAt = new Date().toISOString();
    
    const index = users.findIndex(u => u.id === id);
    users[index] = user;
    
    localStorage.setItem(CONFIG.STORAGE_KEYS.USERS, JSON.stringify(users));
    
    showNotification('Éxito', `Usuario ${user.active ? 'activado' : 'desactivado'} correctamente`, 'success');
    navigateTo('users');
}

/**
 * Elimina permanentemente un usuario del sistema
 * Solicita confirmación antes de eliminar
 * @param {string} id - ID del usuario a eliminar
 */
function deleteUser(id) {
    if (!confirm('¿Estás seguro de eliminar este usuario? Esta acción no se puede deshacer.')) {
        return;
    }
    
    const users = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.USERS));
    const filtered = users.filter(u => u.id !== id);
    
    localStorage.setItem(CONFIG.STORAGE_KEYS.USERS, JSON.stringify(filtered));
    
    showNotification('Éxito', 'Usuario eliminado correctamente', 'success');
    navigateTo('users');
}

// ============================================
// NOTIFICACIONES
// ============================================

/**
 * Agrega una nueva notificación al sistema
 * Guarda en localStorage y limita a 50 notificaciones máximo
 * @param {Object} notification - Objeto con datos de la notificación
 */
function addNotification(notification) {
    const notifications = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.NOTIFICATIONS));
    
    notification.id = 'notif_' + Date.now();
    notification.createdAt = new Date().toISOString();
    notification.read = false;
    
    notifications.unshift(notification);
    
    // Mantener solo las últimas 50 notificaciones
    if (notifications.length > 50) {
        notifications.pop();
    }
    
    localStorage.setItem(CONFIG.STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications));
    updateNotificationBadge();
}

/**
 * Obtiene las notificaciones del usuario actual según su rol
 * @returns {Array} Array de notificaciones filtradas
 */
function getNotifications() {
    // Obtener todas las notificaciones del localStorage
    const notifications = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.NOTIFICATIONS));

    // Verificar si hay usuario actual logueado
    if (!currentUser) {
        return [];
    }

    // Filtrar notificaciones según rol del usuario
    if (currentUser.role === CONFIG.ROLES.CLIENT) {
        // Los clientes solo ven notificaciones generales o específicas para ellos
        return notifications.filter(n => !n.userId || n.userId === currentUser.id);
    }

    // Administradores y operadores ven todas las notificaciones
    return notifications;
}

/**
 * Alterna la visibilidad del panel de notificaciones
 * Abre o cierra el panel y actualiza su contenido cuando se abre
 */
function toggleNotifications() {
    const panel = document.getElementById('notificationsPanel');
    notificationsPanelOpen = !notificationsPanelOpen;

    if (notificationsPanelOpen) {
        // Abrir el panel y renderizar las notificaciones
        panel.classList.add('active');
        renderNotifications();
    } else {
        // Cerrar el panel
        panel.classList.remove('active');
    }
}

/**
 * Renderiza la lista de notificaciones en el panel
 * Muestra estado leído/no leído y permite interactuar con cada notificación
 */
/**
 * Renderiza la lista de notificaciones en el panel
 * Muestra notificaciones con iconos, título, mensaje y fecha
 */
function renderNotifications() {
    const notifications = getNotifications();
    const container = document.getElementById('notificationsList');
    
    if (notifications.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="padding: 2rem;">
                <div class="empty-state-icon" style="width: 60px; height: 60px; font-size: 1.5rem;">
                    <i class="fas fa-bell-slash"></i>
                </div>
                <p style="font-size: 0.9rem;">No tienes notificaciones</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = notifications.map(n => `
        <div class="notification-item ${n.read ? '' : 'unread'}"
             onclick="markNotificationAsRead('${n.id}')">
            <div class="flex items-start gap-3">
                <div class="toast-icon ${n.type}">
                    <i class="fas ${getNotificationIcon(n.type)}"></i>
                </div>
                <div class="flex-1 min-w-0">
                    <p class="font-semibold text-sm text-gray-900 truncate">${n.title}</p>
                    <p class="text-sm text-gray-600 mt-0.5 line-clamp-2">${n.message}</p>
                    <p class="text-xs text-gray-400 mt-1">${formatDate(n.createdAt)}</p>
                </div>
                ${!n.read ? '<div class="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-1.5"></div>' : ''}
            </div>
        </div>
    `).join('');
}

/**
 * Marca una notificación específica como leída
 * @param {string} id - ID de la notificación a marcar como leída
 */
function markNotificationAsRead(id) {
    // Obtener todas las notificaciones del localStorage
    const notifications = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.NOTIFICATIONS));
    const notification = notifications.find(n => n.id === id);

    if (notification) {
        // Marcar la notificación como leída
        notification.read = true;
        notification.readAt = new Date().toISOString();

        // Guardar los cambios en localStorage
        localStorage.setItem(CONFIG.STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications));

        // Actualizar la interfaz: badge y lista de notificaciones
        updateNotificationBadge();
        renderNotifications();

        // Si la notificación tiene un reservationId, abrir la vista de esa reserva
        if (notification.reservationId) {
            viewReservation(notification.reservationId);
        }
    }
}

/**
 * Marca todas las notificaciones del usuario actual como leídas
 * Actualiza el localStorage y la interfaz de usuario
 */
function markAllNotificationsAsRead() {
    // Obtener todas las notificaciones del localStorage
    const notifications = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.NOTIFICATIONS));

    // Marcar todas las notificaciones como leídas
    notifications.forEach(n => {
        if (!n.read) {
            n.read = true;
            n.readAt = new Date().toISOString();
        }
    });

    // Guardar los cambios en localStorage
    localStorage.setItem(CONFIG.STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications));

    // Actualizar la interfaz: badge y lista de notificaciones
    updateNotificationBadge();
    renderNotifications();

    // Mostrar mensaje de éxito
    showToast('Éxito', 'Todas las notificaciones marcadas como leídas', 'success');
}

/**
 * Actualiza el badge del botón de notificaciones con el número de notificaciones no leídas
 * Muestra u oculta el badge según haya notificaciones pendientes
 */
function updateNotificationBadge() {
    // Obtener las notificaciones del usuario actual
    const notifications = getNotifications();

    // Contar las notificaciones no leídas
    const unread = notifications.filter(n => !n.read).length;
    const badge = document.getElementById('notificationBadge');

    if (unread > 0) {
        // Mostrar el badge con el número de notificaciones no leídas
        badge.textContent = unread;
        badge.classList.remove('hidden');
    } else {
        // Ocultar el badge si no hay notificaciones no leídas
        badge.classList.add('hidden');
    }
}

// ============================================
// UTILIDADES Y HELPERS
// ============================================

/**
 * Muestra una notificación toast temporal en la pantalla
 * Se auto-elimina después de 5 segundos
 * @param {string} title - Título de la notificación
 * @param {string} message - Mensaje descriptivo
 * @param {string} type - Tipo: success, error, warning, info
 */
function showNotification(title, message, type = 'info') {
    // Crear notificación toast
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    toast.innerHTML = `
        <div class="toast-icon ${type}">
            <i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : type === 'warning' ? 'fa-exclamation-triangle' : 'fa-info-circle'}"></i>
        </div>
        <div class="toast-content">
            <h4>${title}</h4>
            <p>${message}</p>
        </div>
        <button class="toast-close" onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    document.getElementById('toastContainer').appendChild(toast);
    
    // Remover después de 5 segundos
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        setTimeout(() => toast.remove(), 300);
    }, 5000);
}

/**
 * Alias de showNotification para compatibilidad
 * @param {string} title - Título de la notificación
 * @param {string} message - Mensaje descriptivo
 * @param {string} type - Tipo: success, error, warning, info
 */
function showToast(title, message, type = 'info') {
    showNotification(title, message, type);
}

/**
 * Muestra un modal con contenido personalizado
 * @param {string} content - HTML a mostrar dentro del modal
 */
function showModal(content) {
    const modalOverlay = document.getElementById('modalOverlay');
    const modalContent = document.getElementById('modalContent');
    if (modalOverlay && modalContent) {
        modalContent.innerHTML = content;
        modalOverlay.classList.add('active');
    }
}

/**
 * Cierra el modal activo
 */
function closeModal() {
    const modalOverlay = document.getElementById('modalOverlay');
    if (modalOverlay) {
        modalOverlay.classList.remove('active');
    }
}

/**
 * Cierra el modal cuando se hace clic fuera de su contenido
 * @param {Event} event - Evento de clic
 */
function closeModalOnOverlay(event) {
    if (event.target === event.currentTarget) {
        closeModal();
    }
}

/**
 * Formatea una fecha a formato legible en español
 * @param {string} dateString - Fecha en formato ISO o string
 * @returns {string} Fecha formateada (ej: "15 ene 2024")
 */
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

/**
 * Capitaliza la primera letra de un string
 * @param {string} string - Texto a capitalizar
 * @returns {string} Texto con primera letra mayúscula
 */
function capitalizeFirst(string) {
    return string.charAt(0).toUpperCase() + string.slice(1);
}

/**
 * Genera el HTML de un badge de estado para reservas
 * @param {string} status - Estado de la reserva
 * @returns {string} HTML del badge con estilos correspondientes
 */
function getStatusBadge(status) {
    const classes = {
        [CONFIG.STATUS.PENDING]: 'badge-pending',
        [CONFIG.STATUS.CONFIRMED]: 'badge-confirmed',
        [CONFIG.STATUS.CANCELLED]: 'badge-cancelled',
        [CONFIG.STATUS.COMPLETED]: 'badge-completed'
    };
    
    const labels = {
        [CONFIG.STATUS.PENDING]: 'Pendiente',
        [CONFIG.STATUS.CONFIRMED]: 'Confirmada',
        [CONFIG.STATUS.CANCELLED]: 'Cancelada',
        [CONFIG.STATUS.COMPLETED]: 'Completada'
    };
    
    return `<span class="badge ${classes[status]}">${labels[status]}</span>`;
}

/**
 * Obtiene la clase CSS para el badge de un rol de usuario
 * @param {string} role - Rol del usuario (admin, operator, client)
 * @returns {string} Clases CSS para el badge del rol
 */
function getRoleBadgeClass(role) {
    const classes = {
        [CONFIG.ROLES.ADMIN]: 'bg-purple-100 text-purple-800',
        [CONFIG.ROLES.OPERATOR]: 'bg-blue-100 text-blue-800',
        [CONFIG.ROLES.CLIENT]: 'bg-green-100 text-green-800'
    };
    return classes[role] || 'bg-gray-100 text-gray-800';
}

/**
 * Obtiene el icono Font Awesome para un tipo de notificación
 * @param {string} type - Tipo de notificación
 * @returns {string} Clase del icono Font Awesome
 */
function getNotificationIcon(type) {
    const icons = {
        success: 'fa-check',
        error: 'fa-exclamation',
        info: 'fa-info',
        warning: 'fa-exclamation-triangle'
    };
    return icons[type] || 'fa-info';
}

/**
 * Obtiene la clase CSS de color para el icono de notificación
 * @param {string} type - Tipo de notificación
 * @returns {string} Clase CSS con color de fondo
 */
function getNotificationIconClass(type) {
    const classes = {
        success: 'bg-green-500',
        error: 'bg-red-500',
        info: 'bg-blue-500',
        warning: 'bg-yellow-500'
    };
    return classes[type] || 'bg-gray-500';
}

/**
 * Verifica si el usuario actual puede editar una reserva
 * @param {Object} reservation - Objeto de la reserva a verificar
 * @returns {boolean} true si tiene permisos para editar
 */
function canEditReservation(reservation) {
    if (currentUser.role === CONFIG.ROLES.ADMIN) return true;
    if (currentUser.role === CONFIG.ROLES.OPERATOR) return true;
    if (currentUser.role === CONFIG.ROLES.CLIENT && reservation.clientId === currentUser.id) {
        return reservation.status === CONFIG.STATUS.PENDING;
    }
    return false;
}

/**
 * Verifica si el usuario actual puede cambiar el estado de una reserva
 * @param {Object} reservation - Objeto de la reserva a verificar
 * @returns {boolean} true si tiene permisos para cambiar estado
 */
function canChangeStatus(reservation) {
    if (currentUser.role === CONFIG.ROLES.ADMIN) return true;
    if (currentUser.role === CONFIG.ROLES.OPERATOR) return true;
    if (currentUser.role === CONFIG.ROLES.CLIENT && reservation.clientId === currentUser.id) {
        return reservation.status === CONFIG.STATUS.PENDING;
    }
    return false;
}

/**
 * Verifica si el usuario actual puede eliminar una reserva
 * @param {Object} reservation - Objeto de la reserva a verificar
 * @returns {boolean} true si tiene permisos para eliminar
 */
function canDeleteReservation(reservation) {
    if (currentUser.role === CONFIG.ROLES.ADMIN) return true;
    if (currentUser.role === CONFIG.ROLES.CLIENT && reservation.clientId === currentUser.id) {
        return reservation.status === CONFIG.STATUS.PENDING;
    }
    return false;
}

/**
 * Abre el modal para cambiar el estado de una reserva
 * Muestra opciones disponibles según el estado actual
 * @param {string} id - ID de la reserva a modificar
 */
function changeStatus(id) {
    const reservations = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.RESERVATIONS));
    const reservation = reservations.find(r => r.id === id);
    
    const statuses = [
        { value: CONFIG.STATUS.PENDING, label: 'Pendiente' },
        { value: CONFIG.STATUS.CONFIRMED, label: 'Confirmada' },
        { value: CONFIG.STATUS.CANCELLED, label: 'Cancelada' },
        { value: CONFIG.STATUS.COMPLETED, label: 'Completada' }
    ];
    
    showModal(`
        <div class="p-6">
            <h2 class="text-2xl font-bold text-gray-800 mb-6">Cambiar Estado</h2>
            
            <div class="space-y-3">
                ${statuses.map(s => `
                    <button onclick="updateReservationStatus('${id}', '${s.value}'); closeModal();"
                            class="w-full p-4 border-2 rounded-xl text-left transition-all ${reservation.status === s.value ? 'border-purple-500 bg-purple-50' : 'border-gray-200 hover:border-purple-300'}">
                        <div class="flex items-center justify-between">
                            <span class="font-medium">${s.label}</span>
                            ${reservation.status === s.value ? '<i class="fas fa-check text-purple-600"></i>' : ''}
                        </div>
                    </button>
                `).join('')}
            </div>
            
            <button onclick="closeModal()" class="w-full mt-6 px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                Cancelar
            </button>
        </div>
    `);
}

/**
 * Aplica los filtros seleccionados en la vista de reservas
 * Recarga la tabla con los criterios de búsqueda especificados
 */
function applyFilters() {
    // Esta función recargaría la tabla con filtros aplicados
    showNotification('Info', 'Filtros aplicados', 'info');
    navigateTo('reservations');
}

/**
 * Inicializa los filtros de reservas con event listeners
 * Configura validaciones y comportamientos de los filtros
 */
function initializeReservationFilters() {
    // Inicializar filtros si es necesario
}

/**
 * Inicializa los gráficos del dashboard con Chart.js
 * Crea gráfico de distribución de reservas por estado
 */
function initializeDashboardCharts() {
    // Gráfico de reservas por estado en el dashboard
    const ctx = document.getElementById('dashboardStatusChart');
    if (!ctx) return;
    
    const reservations = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.RESERVATIONS));
    
    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Pendientes', 'Confirmadas', 'Completadas', 'Canceladas'],
            datasets: [{
                data: [
                    reservations.filter(r => r.status === CONFIG.STATUS.PENDING).length,
                    reservations.filter(r => r.status === CONFIG.STATUS.CONFIRMED).length,
                    reservations.filter(r => r.status === CONFIG.STATUS.COMPLETED).length,
                    reservations.filter(r => r.status === CONFIG.STATUS.CANCELLED).length
                ],
                backgroundColor: [
                    '#f59e0b', // Amarillo - Pendientes
                    '#10b981', // Verde - Confirmadas
                    '#3b82f6', // Azul - Completadas
                    '#ef4444'  // Rojo - Canceladas
                ],
                borderWidth: 0,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 15,
                        usePointStyle: true,
                        font: {
                            size: 12
                        }
                    }
                }
            },
            cutout: '65%'
        }
    });
}

/**
 * Inicializa todos los gráficos de estadísticas
 * Crea gráficos de estado, servicios y tendencias mensuales
 */
function initializeStatisticsCharts() {
    const reservations = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.RESERVATIONS));
    
    // Gráfico 1: Reservas por Estado (Doughnut)
    const statusCtx = document.getElementById('statusChart');
    if (statusCtx) {
        new Chart(statusCtx, {
            type: 'doughnut',
            data: {
                labels: ['Pendientes', 'Confirmadas', 'Completadas', 'Canceladas'],
                datasets: [{
                    data: [
                        reservations.filter(r => r.status === CONFIG.STATUS.PENDING).length,
                        reservations.filter(r => r.status === CONFIG.STATUS.CONFIRMED).length,
                        reservations.filter(r => r.status === CONFIG.STATUS.COMPLETED).length,
                        reservations.filter(r => r.status === CONFIG.STATUS.CANCELLED).length
                    ],
                    backgroundColor: [
                        '#fbbf24', // Amarillo suave
                        '#34d399', // Verde suave
                        '#60a5fa', // Azul suave
                        '#f87171'  // Rojo suave
                    ],
                    borderWidth: 2,
                    borderColor: '#ffffff',
                    hoverOffset: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true,
                            pointStyle: 'circle',
                            font: {
                                size: 12,
                                family: "'Inter', sans-serif"
                            }
                        }
                    },
                    title: {
                        display: true,
                        text: 'Distribución por Estado',
                        font: {
                            size: 16,
                            weight: 'bold',
                            family: "'Plus Jakarta Sans', sans-serif"
                        },
                        padding: {
                            top: 10,
                            bottom: 20
                        }
                    }
                },
                cutout: '60%'
            }
        });
    }
    
    // Gráfico 2: Reservas por Servicio (Bar)
    const serviceCtx = document.getElementById('serviceChart');
    if (serviceCtx) {
        const serviceCounts = CONFIG.SERVICES.map(service => ({
            name: service.name,
            count: reservations.filter(r => r.serviceId === service.id).length
        }));
        
        new Chart(serviceCtx, {
            type: 'bar',
            data: {
                labels: serviceCounts.map(s => s.name.split(' ')[0]), // Solo primera palabra
                datasets: [{
                    label: 'Reservas',
                    data: serviceCounts.map(s => s.count),
                    backgroundColor: [
                        'rgba(102, 126, 234, 0.8)',
                        'rgba(118, 75, 162, 0.8)',
                        'rgba(59, 130, 246, 0.8)',
                        'rgba(16, 185, 129, 0.8)',
                        'rgba(245, 158, 11, 0.8)'
                    ],
                    borderColor: [
                        'rgba(102, 126, 234, 1)',
                        'rgba(118, 75, 162, 1)',
                        'rgba(59, 130, 246, 1)',
                        'rgba(16, 185, 129, 1)',
                        'rgba(245, 158, 11, 1)'
                    ],
                    borderWidth: 2,
                    borderRadius: 8,
                    borderSkipped: false
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    title: {
                        display: true,
                        text: 'Reservas por Servicio',
                        font: {
                            size: 16,
                            weight: 'bold',
                            family: "'Plus Jakarta Sans', sans-serif"
                        },
                        padding: {
                            top: 10,
                            bottom: 20
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            stepSize: 1,
                            font: {
                                size: 11
                            }
                        },
                        grid: {
                            color: 'rgba(0, 0, 0, 0.05)'
                        }
                    },
                    x: {
                        ticks: {
                            font: {
                                size: 11
                            }
                        },
                        grid: {
                            display: false
                        }
                    }
                }
            }
        });
    }
    
    // Gráfico 3: Tendencia Mensual (Line)
    const trendCtx = document.getElementById('trendChart');
    if (trendCtx) {
        // Obtener datos de los últimos 6 meses
        const months = [];
        const dataPoints = [];
        const today = new Date();
        
        for (let i = 5; i >= 0; i--) {
            const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
            const monthName = d.toLocaleDateString('es-ES', { month: 'short' });
            months.push(monthName);
            
            const count = reservations.filter(r => {
                const rDate = new Date(r.createdAt);
                return rDate.getMonth() === d.getMonth() && 
                       rDate.getFullYear() === d.getFullYear();
            }).length;
            
            dataPoints.push(count);
        }
        
        new Chart(trendCtx, {
            type: 'line',
            data: {
                labels: months,
                datasets: [{
                    label: 'Reservas Creadas',
                    data: dataPoints,
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    borderWidth: 3,
                    pointBackgroundColor: '#667eea',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 6,
                    pointHoverRadius: 8,
                    fill: true,
                    tension: 0.4 // Curva suave
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    title: {
                        display: true,
                        text: 'Tendencia de Reservas (Últimos 6 meses)',
                        font: {
                            size: 16,
                            weight: 'bold',
                            family: "'Plus Jakarta Sans', sans-serif"
                        },
                        padding: {
                            top: 10,
                            bottom: 20
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(17, 24, 39, 0.9)',
                        titleFont: {
                            size: 13
                        },
                        bodyFont: {
                            size: 13
                        },
                        padding: 12,
                        cornerRadius: 8,
                        displayColors: false,
                        callbacks: {
                            label: function(context) {
                                return context.parsed.y + ' reservas';
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            stepSize: 1,
                            font: {
                                size: 11
                            }
                        },
                        grid: {
                            color: 'rgba(0, 0, 0, 0.05)'
                        }
                    },
                    x: {
                        ticks: {
                            font: {
                                size: 11
                            }
                        },
                        grid: {
                            display: false
                        }
                    }
                }
            }
        });
    }
}

/**
 * Calcula los ingresos totales del mes actual
 * Suma los precios de reservas confirmadas y completadas
 * @returns {number} Total de ingresos en dólares
 */
function getTotalRevenue() {
    const reservations = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.RESERVATIONS));
    const thisMonth = new Date().getMonth();
    const thisYear = new Date().getFullYear();
    
    return reservations
        .filter(r => {
            const date = new Date(r.createdAt);
            return date.getMonth() === thisMonth && date.getFullYear() === thisYear && 
                   (r.status === CONFIG.STATUS.CONFIRMED || r.status === CONFIG.STATUS.COMPLETED);
        })
        .reduce((sum, r) => sum + r.servicePrice, 0);
}

/**
 * Calcula la tasa de confirmación de reservas
 * Porcentaje de reservas confirmadas o completadas sobre el total
 * @returns {number} Porcentaje de tasa de éxito (0-100)
 */
function getConfirmationRate() {
    const reservations = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.RESERVATIONS));
    if (reservations.length === 0) return 0;
    
    const confirmed = reservations.filter(r => r.status === CONFIG.STATUS.CONFIRMED || r.status === CONFIG.STATUS.COMPLETED).length;
    return Math.round((confirmed / reservations.length) * 100);
}

/**
 * Cuenta los clientes únicos activos en el mes actual
 * Clientes que han realizado al menos una reserva este mes
 * @returns {number} Cantidad de clientes activos
 */
function getActiveClients() {
    const reservations = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.RESERVATIONS));
    const thisMonth = new Date().getMonth();
    const thisYear = new Date().getFullYear();
    
    const activeClients = new Set(
        reservations
            .filter(r => {
                const date = new Date(r.createdAt);
                return date.getMonth() === thisMonth && date.getFullYear() === thisYear;
            })
            .map(r => r.clientId)
    );
    
    return activeClients.size;
}

/**
 * Navega a una fecha relativa en la agenda (días atrás/adelante)
 * @param {number} days - Número de días a navegar (positivo o negativo)
 */
function navigateToDate(days) {
    const dateInput = document.getElementById('agendaDate');
    const currentDate = new Date(dateInput.value);
    currentDate.setDate(currentDate.getDate() + days);
    dateInput.value = currentDate.toISOString().split('T')[0];
    loadAgendaForDate(dateInput.value);
}

/**
 * Carga la agenda para una fecha específica
 * Actualiza la vista con las reservas del día seleccionado
 * @param {string} date - Fecha en formato YYYY-MM-DD
 */
function loadAgendaForDate(date) {
    // Recargar la agenda para la fecha seleccionada
    // En una implementación completa, esto actualizaría la vista
    navigateTo('daily-agenda');
}

/**
 * Abre la vista de nueva reserva desde acciones rápidas
 * Redirige a la vista de creación de reservas
 */
function openNewReservationModal() {
    navigateTo('new-reservation');
}

/**
 * Renderiza la vista de configuración del sistema
 * Incluye opciones de exportar, importar y limpiar datos
 * @returns {string} HTML de la vista de configuración
 */
function renderSettings() {
    return `
        <div class="fade-in space-y-6">
            <h2 class="text-xl font-semibold text-gray-800">Configuración del Sistema</h2>
            
            <div class="bg-white rounded-xl shadow-sm p-6 space-y-6">
                <div>
                    <h3 class="font-medium text-gray-800 mb-3">Datos del Sistema</h3>
                    <button onclick="exportData()" class="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg">
                        <i class="fas fa-download mr-2"></i>Exportar Datos (JSON)
                    </button>
                </div>
                
                <div class="border-t pt-6">
                    <h3 class="font-medium text-gray-800 mb-3">Importar Datos</h3>
                    <input type="file" id="importFile" accept=".json" class="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100">
                    <button onclick="importData()" class="mt-3 bg-green-500 hover:bg-green-600 text-white px-6 py-2 rounded-lg">
                        <i class="fas fa-upload mr-2"></i>Importar Datos
                    </button>
                </div>
                
                <div class="border-t pt-6">
                    <h3 class="font-medium text-gray-800 mb-3">Limpiar Datos</h3>
                    <p class="text-sm text-gray-600 mb-3">Esta acción eliminará todos los datos almacenados.</p>
                    <button onclick="clearAllData()" class="bg-red-500 hover:bg-red-600 text-white px-6 py-2 rounded-lg">
                        <i class="fas fa-trash mr-2"></i>Limpiar Todo
                    </button>
                </div>
            </div>
        </div>
    `;
}

/**
 * Exporta todos los datos del sistema a un archivo JSON
 * Incluye usuarios, reservas y notificaciones
 */
function exportData() {
    const data = {
        users: JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.USERS)),
        reservations: JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.RESERVATIONS)),
        notifications: JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.NOTIFICATIONS)),
        exportDate: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reservas-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    
    showNotification('Éxito', 'Datos exportados correctamente', 'success');
}

/**
 * Importa datos desde un archivo JSON
 * Reemplaza los datos existentes con los del archivo seleccionado
 */
function importData() {
    const fileInput = document.getElementById('importFile');
    const file = fileInput.files[0];
    
    if (!file) {
        showNotification('Error', 'Por favor selecciona un archivo', 'error');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = JSON.parse(e.target.result);
            
            if (data.users) localStorage.setItem(CONFIG.STORAGE_KEYS.USERS, JSON.stringify(data.users));
            if (data.reservations) localStorage.setItem(CONFIG.STORAGE_KEYS.RESERVATIONS, JSON.stringify(data.reservations));
            if (data.notifications) localStorage.setItem(CONFIG.STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(data.notifications));
            
            showNotification('Éxito', 'Datos importados correctamente', 'success');
            navigateTo('settings');
        } catch (error) {
            showNotification('Error', 'El archivo no es válido', 'error');
        }
    };
    reader.readAsText(file);
}

/**
 * Elimina todos los datos del sistema y reinicia a valores por defecto
 * Solicita confirmación antes de borrar todo
 */
function clearAllData() {
    if (confirm('¿Estás seguro de eliminar TODOS los datos? Esta acción no se puede deshacer.')) {
        localStorage.removeItem(CONFIG.STORAGE_KEYS.USERS);
        localStorage.removeItem(CONFIG.STORAGE_KEYS.RESERVATIONS);
        localStorage.removeItem(CONFIG.STORAGE_KEYS.NOTIFICATIONS);
        localStorage.removeItem(CONFIG.STORAGE_KEYS.CURRENT_USER);
        
        initializeStorage();
        logout();
        
        showNotification('Éxito', 'Todos los datos han sido eliminados', 'success');
    }
}

// Inicializar badge de notificaciones al cargar
document.addEventListener('DOMContentLoaded', () => {
    updateNotificationBadge();
});
