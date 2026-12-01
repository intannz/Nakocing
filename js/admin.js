const orderStatuses = {
    diproses: { label: 'Diproses', icon: 'ph-clock' },
    siap: { label: 'Siap Disajikan', icon: 'ph-chef-hat' },
    selesai: { label: 'Selesai', icon: 'ph-check-circle' },
    dibatalkan: { label: 'Dibatalkan', icon: 'ph-x-circle' }
};

const paymentStatuses = {
    menunggu_verifikasi: 'Menunggu Verifikasi',
    belum_dibayar: 'Belum Dibayar',
    terverifikasi: 'Terverifikasi'
};

const adminNotificationKey = 'nakocing_admin_notifications';
const knownAdminOrdersKey = 'nakocing_admin_known_orders';

function escapeAdminHTML(value) {
    return String(value || '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

function adminRupiah(value) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0
    }).format(Number(value) || 0);
}

function loadAdminOrders() {
    const storedOrders = localStorage.getItem('nakocing_orders');
    const orders = storedOrders ? JSON.parse(storedOrders) : JSON.parse(JSON.stringify(ordersData));
    if (!storedOrders) {
        localStorage.setItem('nakocing_orders', JSON.stringify(orders));
    }

    let updated = false;
    orders.forEach(order => {
        updated = normalizeOrderPayment(order) || updated;
        if (!order.customerName) {
            order.customerName = 'Pelanggan demo';
            updated = true;
        }
        if (!order.customerPhone) {
            order.customerPhone = '-';
            updated = true;
        }
        if (!order.userId) {
            order.userId = `USR-DEMO-${order.id}`;
            updated = true;
        }
    });
    if (updated) localStorage.setItem('nakocing_orders', JSON.stringify(orders));
    return orders;
}

function saveAdminOrders() {
    localStorage.setItem('nakocing_orders', JSON.stringify(adminOrders));
}

function getAdminNotifications() {
    return JSON.parse(localStorage.getItem(adminNotificationKey) || '[]');
}

function saveAdminNotifications(notifications) {
    localStorage.setItem(adminNotificationKey, JSON.stringify(notifications));
}

function renderAdminNotifications() {
    const notifications = getAdminNotifications();
    const unreadCount = notifications.filter(notification => !notification.read).length;
    const countBadge = document.getElementById('admin-notification-count');
    const toggle = document.getElementById('admin-notification-toggle');
    const list = document.getElementById('admin-notification-list');
    countBadge.hidden = unreadCount === 0;
    countBadge.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
    toggle.setAttribute('aria-label', unreadCount
        ? `Notifikasi pesanan, ${unreadCount} belum dibaca`
        : 'Notifikasi pesanan');

    if (!notifications.length) {
        list.innerHTML = '<p class="admin-notification-empty">Belum ada pesanan baru.</p>';
        return;
    }

    list.innerHTML = notifications.slice(0, 20).map(notification => `
        <button type="button" class="admin-notification-item ${notification.read ? '' : 'unread'}" data-notification-order="${escapeAdminHTML(notification.orderId)}">
            <span class="admin-notification-icon"><i class="ph ph-receipt"></i></span>
            <span class="admin-notification-copy">
                <strong>Pesanan baru #${escapeAdminHTML(notification.orderId)}</strong>
                <small>${escapeAdminHTML(notification.customerName)} · ${adminRupiah(notification.total)}</small>
                <small>${escapeAdminHTML(notification.date)}</small>
            </span>
            ${notification.read ? '' : '<span class="admin-notification-dot" aria-label="Belum dibaca"></span>'}
        </button>
    `).join('');
}

function syncOrdersAndNotifications() {
    const refreshedOrders = loadAdminOrders();
    const knownValue = localStorage.getItem(knownAdminOrdersKey);
    if (knownValue === null) {
        localStorage.setItem(knownAdminOrdersKey, JSON.stringify(refreshedOrders.map(order => order.id)));
    } else {
        const knownIds = new Set(JSON.parse(knownValue));
        const newOrders = refreshedOrders.filter(order => !knownIds.has(order.id));
        if (newOrders.length) {
            const notifications = getAdminNotifications();
            newOrders.forEach(order => {
                notifications.unshift({
                    orderId: order.id,
                    customerName: order.customerName || 'Pelanggan',
                    total: order.total,
                    date: order.date,
                    read: false
                });
                knownIds.add(order.id);
            });
            saveAdminNotifications(notifications.slice(0, 50));
            notifyAdmin(newOrders.length === 1
                ? `Pesanan baru dari ${newOrders[0].customerName || 'pelanggan'}.`
                : `Ada ${newOrders.length} pesanan baru.`);
        }
        refreshedOrders.forEach(order => knownIds.add(order.id));
        localStorage.setItem(knownAdminOrdersKey, JSON.stringify(Array.from(knownIds)));
    }

    adminOrders = refreshedOrders;
    renderAdminDashboard();
    renderAdminNotifications();
}

function markAdminNotificationsRead(orderId = null) {
    const notifications = getAdminNotifications().map(notification => {
        if (orderId === null || notification.orderId === orderId) {
            return { ...notification, read: true };
        }
        return notification;
    });
    saveAdminNotifications(notifications);
    renderAdminNotifications();
}

function positionAdminNotificationPanel() {
    const notificationPanel = document.getElementById('admin-notification-panel');
    const notificationToggle = document.getElementById('admin-notification-toggle');
    if (!window.matchMedia('(max-width: 480px)').matches) {
        notificationPanel.style.top = '';
        notificationPanel.style.right = '';
        return;
    }

    const toggleRect = notificationToggle.getBoundingClientRect();
    const panelHeight = Math.min(notificationPanel.scrollHeight, window.innerHeight - 32);
    const top = Math.max(16, Math.min(toggleRect.bottom + 8, window.innerHeight - panelHeight - 16));
    notificationPanel.style.top = `${top}px`;
    notificationPanel.style.right = '16px';
}

function buildCustomerList() {
    const storedUsers = JSON.parse(localStorage.getItem('nakocing_users') || '[]');
    const allUsers = [...usersData, ...storedUsers];
    const customerMap = new Map();
    allUsers.forEach(user => {
        customerMap.set(user.id, { ...user, orderCount: 0, spend: 0, lastOrder: null });
    });

    adminOrders.forEach(order => {
        const id = order.userId || `USR-DEMO-${order.id}`;
        const customer = customerMap.get(id) || {
            id,
            name: order.customerName || 'Pelanggan demo',
            phone: order.customerPhone || '-',
            orderCount: 0,
            spend: 0,
            lastOrder: null
        };
        customer.orderCount += 1;
        customer.spend += Number(order.total) || 0;
        if (!customer.lastOrder || String(order.date).localeCompare(String(customer.lastOrder.date)) > 0) {
            customer.lastOrder = order;
        }
        customerMap.set(id, customer);
    });

    return Array.from(customerMap.values())
        .filter(customer => customer.orderCount > 0 || !customer.phone)
        .sort((first, second) => second.orderCount - first.orderCount);
}

function paymentBadge(order) {
    const status = order.paymentStatus || 'menunggu_verifikasi';
    const label = order.paymentStatusLabel || paymentStatuses[status] || 'Menunggu Verifikasi';
    const method = order.paymentMethod === 'cash' ? 'Tunai' : 'QRIS';
    return `<span class="admin-payment-badge ${escapeAdminHTML(status)}">${escapeAdminHTML(label)}</span><small class="admin-payment-method">${method}</small>`;
}

function orderBadge(order) {
    const status = orderStatuses[order.status] ? order.status : 'diproses';
    return `<span class="admin-status-badge ${status}"><i class="ph ${orderStatuses[status].icon}"></i>${orderStatuses[status].label}</span>`;
}

function renderAdminDashboard() {
    const customers = buildCustomerList();
    const activeOrders = adminOrders.filter(order => ['diproses', 'siap'].includes(order.status));
    const unpaidOrders = adminOrders.filter(order =>
        order.paymentStatus !== 'terverifikasi' && order.status !== 'dibatalkan'
    );
    document.getElementById('stat-orders').textContent = adminOrders.length;
    document.getElementById('stat-active').textContent = activeOrders.length;
    document.getElementById('stat-payments').textContent = unpaidOrders.length;
    document.getElementById('stat-customers').textContent = customers.length;
    document.getElementById('pending-count').textContent = unpaidOrders.length;

    renderPendingPayments(unpaidOrders);
    renderRecentOrders();
    renderOrdersTable();
    renderCustomersTable(customers);
}

function renderPendingPayments(orders) {
    const container = document.getElementById('pending-payments');
    if (orders.length === 0) {
        container.innerHTML = '<p class="admin-empty">Tidak ada pembayaran yang menunggu verifikasi.</p>';
        return;
    }
    container.innerHTML = orders.slice(0, 4).map(order => `
        <article class="admin-pending-item">
            <span class="admin-pending-icon"><i class="ph ${order.paymentMethod === 'cash' ? 'ph-money' : 'ph-qr-code'}"></i></span>
            <div class="admin-pending-info">
                <strong>#${escapeAdminHTML(order.id)} · ${escapeAdminHTML(order.customerName)}</strong>
                <small>${escapeAdminHTML(order.table)} · ${order.paymentMethod === 'cash' ? 'Tunai' : 'QRIS'} · ${escapeAdminHTML(order.paymentStatusLabel)}</small>
            </div>
            <strong class="admin-pending-total">${adminRupiah(order.total)}</strong>
            <button type="button" class="admin-verify-button" data-verify-payment="${escapeAdminHTML(order.id)}">Verifikasi</button>
        </article>
    `).join('');
}

function renderRecentOrders() {
    const body = document.getElementById('recent-orders');
    const recent = [...adminOrders].slice(0, 5);
    if (recent.length === 0) {
        body.innerHTML = '<tr><td colspan="5" class="admin-empty">Belum ada pesanan.</td></tr>';
        return;
    }
    body.innerHTML = recent.map(order => `
        <tr>
            <td><strong>#${escapeAdminHTML(order.id)}</strong><small>${escapeAdminHTML(order.date)}</small></td>
            <td>${escapeAdminHTML(order.customerName)}</td>
            <td>${escapeAdminHTML(order.table)}</td>
            <td><strong>${adminRupiah(order.total)}</strong></td>
            <td>${orderBadge(order)}</td>
        </tr>
    `).join('');
}

function renderOrdersTable() {
    const body = document.getElementById('orders-table-body');
    const query = document.getElementById('order-search').value.trim().toLowerCase();
    const statusFilter = document.getElementById('order-filter').value;
    const filtered = adminOrders.filter(order => {
        const searchable = `${order.id} ${order.customerName} ${order.customerPhone} ${order.table}`.toLowerCase();
        return searchable.includes(query) && (statusFilter === 'semua' || order.status === statusFilter);
    });
    if (filtered.length === 0) {
        body.innerHTML = '<tr><td colspan="6" class="admin-empty">Tidak ada pesanan yang cocok.</td></tr>';
        return;
    }

    body.innerHTML = filtered.map(order => {
        const items = (order.items || []).map(item => `${item.qty}x ${escapeAdminHTML(item.name)}`).join(', ');
        const paymentAction = order.paymentStatus === 'terverifikasi'
            ? '<span class="admin-verified-label"><i class="ph ph-check-circle"></i> Sudah diverifikasi</span>'
            : order.status === 'dibatalkan'
                ? '<span class="admin-cancelled-label"><i class="ph ph-x-circle"></i> Pesanan dibatalkan</span>'
                : `<button type="button" class="admin-verify-button" data-verify-payment="${escapeAdminHTML(order.id)}"><i class="ph ph-check"></i> Verifikasi bayar</button>`;
        const cancellationDisabled = order.paymentStatus === 'terverifikasi' ? 'disabled' : '';
        return `
            <tr>
                <td><strong>#${escapeAdminHTML(order.id)}</strong><small>${escapeAdminHTML(order.date)}</small></td>
                <td><strong>${escapeAdminHTML(order.customerName)}</strong><small>${escapeAdminHTML(order.customerPhone)}</small></td>
                <td><span>${escapeAdminHTML(order.table)}</span><small>${items || `${order.itemCount || 0} item`}</small></td>
                <td><strong>${adminRupiah(order.total)}</strong></td>
                <td>${paymentBadge(order)}${paymentAction}</td>
                <td>
                    <label class="sr-only" for="status-${escapeAdminHTML(order.id)}">Status pesanan ${escapeAdminHTML(order.id)}</label>
                    <select class="admin-select admin-status-select" id="status-${escapeAdminHTML(order.id)}" data-order-status="${escapeAdminHTML(order.id)}">
                        ${Object.entries(orderStatuses).map(([value, status]) => `<option value="${value}" ${order.status === value ? 'selected' : ''} ${value === 'dibatalkan' ? cancellationDisabled : ''}>${status.label}</option>`).join('')}
                    </select>
                </td>
            </tr>`;
    }).join('');
}

function renderCustomersTable(customers) {
    const body = document.getElementById('customers-table-body');
    document.getElementById('customer-list-title').textContent = `Daftar pelanggan (${customers.length})`;
    if (customers.length === 0) {
        body.innerHTML = '<tr><td colspan="5" class="admin-empty">Belum ada data pelanggan.</td></tr>';
        return;
    }
    body.innerHTML = customers.map(customer => `
        <tr>
            <td><span class="admin-customer-avatar"><i class="ph ph-user"></i></span><strong>${escapeAdminHTML(customer.name)}</strong></td>
            <td>${escapeAdminHTML(customer.phone || '-')}</td>
            <td>${customer.orderCount}</td>
            <td><strong>${adminRupiah(customer.spend)}</strong></td>
            <td>${customer.lastOrder ? `#${escapeAdminHTML(customer.lastOrder.id)} · ${escapeAdminHTML(customer.lastOrder.date)}` : '-'}</td>
        </tr>
    `).join('');
}

function notifyAdmin(message) {
    const toast = document.getElementById('admin-toast');
    toast.textContent = message;
    toast.classList.add('visible');
    window.setTimeout(() => toast.classList.remove('visible'), 2600);
}

function verifyPayment(orderId) {
    const order = adminOrders.find(item => item.id === orderId);
    if (!order || order.paymentStatus === 'terverifikasi' || order.status === 'dibatalkan') return;
    const confirmed = window.confirm(`Konfirmasi pembayaran ${order.paymentMethod === 'cash' ? 'tunai' : 'QRIS'} untuk pesanan ${order.id} sebesar ${adminRupiah(order.total)}?`);
    if (!confirmed) return;
    order.paymentStatus = 'terverifikasi';
    order.paymentStatusLabel = paymentStatuses.terverifikasi;
    order.paymentVerifiedAt = new Date().toISOString();
    order.paymentVerifiedBy = 'Kasir NakoCing';
    saveAdminOrders();
    renderAdminDashboard();
    notifyAdmin(`Pembayaran ${order.id} berhasil diverifikasi.`);
}

function setAdminView(viewName) {
    document.querySelectorAll('.admin-view').forEach(section => {
        section.classList.toggle('active', section.id === `admin-${viewName}`);
    });
    document.querySelectorAll('.admin-nav-link').forEach(button => {
        button.classList.toggle('active', button.dataset.adminView === viewName);
    });
    const titles = {
        overview: 'Ringkasan',
        orders: 'Kelola Pesanan',
        customers: 'Data Pelanggan'
    };
    document.getElementById('admin-page-title').textContent = titles[viewName] || titles.overview;
}

async function loadAdminFooter() {
    const response = await fetch('../components/admin-footer.html');
    if (!response.ok) {
        throw new Error(`Gagal memuat footer admin: HTTP ${response.status}`);
    }
    document.getElementById('admin-footer-container').innerHTML = await response.text();
}

let adminOrders = loadAdminOrders();

document.addEventListener('DOMContentLoaded', () => {
    syncOrdersAndNotifications();
    loadAdminFooter().catch(error => console.error('Gagal memuat footer admin:', error));
    const adminShell = document.querySelector('.admin-shell');
    const sidebarToggle = document.getElementById('sidebar-toggle');
    const profile = document.getElementById('admin-profile');
    const profileToggle = document.getElementById('profile-menu-toggle');
    const profileMenu = document.getElementById('admin-profile-menu');
    const logoutLink = document.getElementById('admin-logout');
    const notifications = document.getElementById('admin-notifications');
    const notificationToggle = document.getElementById('admin-notification-toggle');
    const notificationPanel = document.getElementById('admin-notification-panel');
    const markNotificationsRead = document.getElementById('mark-notifications-read');

    const sidebarCollapsed = localStorage.getItem('nakocing_admin_sidebar_collapsed') === 'true';
    adminShell.classList.toggle('sidebar-collapsed', sidebarCollapsed);
    const updateSidebarToggle = collapsed => {
        const label = collapsed ? 'Lebarkan sidebar' : 'Ciutkan sidebar';
        sidebarToggle.setAttribute('aria-label', label);
        sidebarToggle.title = label;
        sidebarToggle.innerHTML = `<i class="ph ${collapsed ? 'ph-caret-double-right' : 'ph-caret-double-left'}"></i>`;
    };
    updateSidebarToggle(sidebarCollapsed);

    sidebarToggle.addEventListener('click', () => {
        const collapsed = adminShell.classList.toggle('sidebar-collapsed');
        localStorage.setItem('nakocing_admin_sidebar_collapsed', String(collapsed));
        updateSidebarToggle(collapsed);
    });

    profileToggle.addEventListener('click', () => {
        const expanded = profileToggle.getAttribute('aria-expanded') === 'true';
        profileToggle.setAttribute('aria-expanded', String(!expanded));
        profileMenu.hidden = expanded;
        profile.classList.toggle('open', !expanded);
    });

    logoutLink.addEventListener('click', event => {
        event.preventDefault();
        sessionStorage.removeItem('nakocing_admin_session');
        window.location.replace(logoutLink.href);
    });

    notificationToggle.addEventListener('click', () => {
        const expanded = notificationToggle.getAttribute('aria-expanded') === 'true';
        notificationToggle.setAttribute('aria-expanded', String(!expanded));
        notificationPanel.hidden = expanded;
        if (!expanded) positionAdminNotificationPanel();
    });
    markNotificationsRead.addEventListener('click', () => markAdminNotificationsRead());

    document.addEventListener('click', event => {
        if (!profile.contains(event.target)) {
            profileToggle.setAttribute('aria-expanded', 'false');
            profileMenu.hidden = true;
            profile.classList.remove('open');
        }
        if (!notifications.contains(event.target)) {
            notificationToggle.setAttribute('aria-expanded', 'false');
            notificationPanel.hidden = true;
        }
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            profileToggle.setAttribute('aria-expanded', 'false');
            profileMenu.hidden = true;
            profile.classList.remove('open');
            notificationToggle.setAttribute('aria-expanded', 'false');
            notificationPanel.hidden = true;
        }
    });

    window.addEventListener('storage', event => {
        if (event.key === 'nakocing_orders') syncOrdersAndNotifications();
    });
    window.addEventListener('focus', syncOrdersAndNotifications);
    window.addEventListener('resize', () => {
        if (notificationToggle.getAttribute('aria-expanded') === 'true') positionAdminNotificationPanel();
    });

    document.querySelectorAll('[data-admin-view], [data-open-view]').forEach(button => {
        button.addEventListener('click', () => setAdminView(button.dataset.adminView || button.dataset.openView));
    });
    document.getElementById('order-search').addEventListener('input', renderOrdersTable);
    document.getElementById('order-filter').addEventListener('change', renderOrdersTable);
    document.getElementById('orders-table-body').addEventListener('change', event => {
        const orderId = event.target.dataset.orderStatus;
        if (!orderId) return;
        const order = adminOrders.find(item => item.id === orderId);
        const nextStatus = event.target.value;
        if (!order || !orderStatuses[nextStatus]) return;
        if (nextStatus === 'dibatalkan' && order.paymentStatus === 'terverifikasi') {
            event.target.value = order.status;
            notifyAdmin('Pesanan yang pembayarannya sudah diverifikasi tidak dapat dibatalkan.');
            return;
        }
        if (nextStatus === 'dibatalkan' && !window.confirm(`Batalkan pesanan ${orderId}?`)) {
            event.target.value = order.status;
            return;
        }
        order.status = nextStatus;
        order.statusLabel = orderStatuses[nextStatus].label;
        order.icon = orderStatuses[nextStatus].icon;
        saveAdminOrders();
        renderAdminDashboard();
        notifyAdmin(`Status pesanan ${orderId} diperbarui.`);
    });
    document.addEventListener('click', event => {
        const notificationButton = event.target.closest('[data-notification-order]');
        if (notificationButton) {
            const orderId = notificationButton.dataset.notificationOrder;
            markAdminNotificationsRead(orderId);
            notificationToggle.setAttribute('aria-expanded', 'false');
            notificationPanel.hidden = true;
            document.getElementById('order-search').value = orderId;
            renderOrdersTable();
            setAdminView('orders');
        }

        const verifyButton = event.target.closest('[data-verify-payment]');
        if (verifyButton) verifyPayment(verifyButton.dataset.verifyPayment);
    });
});
