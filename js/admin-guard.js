const adminSessionKey = 'nakocing_admin_session';

if (sessionStorage.getItem(adminSessionKey) !== 'admin') {
    window.location.replace('admin-login.html');
} else {
    document.documentElement.classList.remove('admin-auth-check');
}
