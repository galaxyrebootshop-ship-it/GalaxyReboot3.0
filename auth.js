// auth.js – Customer Login & Registration for Galaxy Reboot
(() => {
  const form = document.getElementById('login-form');
  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const nameField = document.getElementById('name-field');
  const nameInput = document.getElementById('name');
  const phoneInput = document.getElementById('phone');
  const passwordInput = document.getElementById('password');
  const submitBtn = document.getElementById('auth-submit-btn');
  const statusEl = document.getElementById('auth-status');
  const authPanel = document.getElementById('auth-panel');
  const signedInBox = document.getElementById('already-signed-in');
  const signedInSummary = document.getElementById('signed-in-summary');
  const logoutBtn = document.getElementById('auth-logout-btn');

  let mode = 'login';

  function setMode(nextMode) {
    mode = nextMode;
    const isRegister = mode === 'register';
    tabLogin.classList.toggle('active', !isRegister);
    tabRegister.classList.toggle('active', isRegister);
    nameField.hidden = !isRegister;
    nameInput.required = isRegister;
    passwordInput.autocomplete = isRegister ? 'new-password' : 'current-password';
    submitBtn.textContent = isRegister ? 'Create Account' : 'Log In';
    statusEl.textContent = '';
  }

  tabLogin?.addEventListener('click', () => setMode('login'));
  tabRegister?.addEventListener('click', () => setMode('register'));

  async function checkSession() {
    try {
      const res = await fetch('/api/account', { credentials: 'same-origin' });
      const data = await res.json();
      if (data.ok && data.authenticated && data.user) {
        authPanel.hidden = true;
        signedInBox.hidden = false;
        signedInSummary.textContent = `${data.user.name} (${data.user.phone})`;
      }
    } catch {}
  }

  logoutBtn?.addEventListener('click', async () => {
    await fetch('/api/logout', { method: 'POST', credentials: 'same-origin' });
    signedInBox.hidden = true;
    authPanel.hidden = false;
    statusEl.textContent = 'Logged out.';
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    statusEl.textContent = mode === 'register' ? 'Creating account...' : 'Signing in...';
    submitBtn.disabled = true;

    const endpoint = mode === 'register' ? '/api/register' : '/api/login';
    const payload = {
      name: nameInput.value.trim(),
      phone: phoneInput.value.trim(),
      password: passwordInput.value
    };

    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await resp.json();
      if (resp.ok && result.ok) {
        statusEl.textContent = 'Signed in! Redirecting to store...';
        window.location.href = '/index.html#shop';
      } else {
        statusEl.textContent = result.error || 'Could not sign in.';
      }
    } catch {
      statusEl.textContent = 'Network error. Please try again.';
    } finally {
      submitBtn.disabled = false;
    }
  });

  checkSession();
})();
