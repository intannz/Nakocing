document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('admin-login-form');
    const message = document.getElementById('admin-login-message');
    const passwordInput = document.getElementById('admin-password');
    const passwordToggle = document.getElementById('toggle-admin-password');
    const sessionKey = 'nakocing_admin_session';

    if (sessionStorage.getItem(sessionKey) === 'admin') {
        window.location.replace('admin.html');
        return;
    }

    passwordToggle.addEventListener('click', () => {
        const showPassword = passwordInput.type === 'password';
        passwordInput.type = showPassword ? 'text' : 'password';
        passwordToggle.setAttribute('aria-label', showPassword ? 'Sembunyikan password' : 'Tampilkan password');
        passwordToggle.innerHTML = `<i class="ph ${showPassword ? 'ph-eye-slash' : 'ph-eye'}"></i>`;
    });

    form.addEventListener('submit', event => {
        event.preventDefault();
        const username = document.getElementById('admin-username').value.trim();
        const password = passwordInput.value;
        if (username !== 'admin' || password !== 'admin123') {
            message.textContent = 'Username atau password salah. Silakan coba lagi.';
            message.hidden = false;
            passwordInput.value = '';
            passwordInput.focus();
            return;
        }

        sessionStorage.setItem(sessionKey, 'admin');
        window.location.replace('admin.html');
    });

    form.addEventListener('input', () => {
        message.textContent = '';
        message.hidden = true;
    });
});
