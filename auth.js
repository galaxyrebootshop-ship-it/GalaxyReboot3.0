// auth.js – Customer Login, Registration & 2FA OTP for Galaxy Reboot
(() => {
  const form = document.getElementById('login-form');
  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const nameField = document.getElementById('name-field');
  const nameInput = document.getElementById('name');
  const emailField = document.getElementById('email-field');
  const emailInput = document.getElementById('email');
  const phoneInput = document.getElementById('phone');
  const passwordInput = document.getElementById('password');
  const togglePasswordBtn = document.getElementById('toggle-password-btn');
  const otpField = document.getElementById('otp-field');
  const otpInput = document.getElementById('otp');
  const resendOtpBtn = document.getElementById('resend-otp-btn');
  const cancelOtpBtn = document.getElementById('cancel-otp-btn');
  const submitBtn = document.getElementById('auth-submit-btn');
  const statusEl = document.getElementById('auth-status');
  const authPanel = document.getElementById('auth-panel');
  const signedInBox = document.getElementById('already-signed-in');
  const signedInSummary = document.getElementById('signed-in-summary');
  const logoutBtn = document.getElementById('auth-logout-btn');

  let mode = 'login';
  let awaitingOtp = false;

  function resetOtpStep() {
    awaitingOtp = false;
    if (otpField) otpField.hidden = true;
    if (otpInput) {
      otpInput.required = false;
      otpInput.value = '';
    }
    phoneInput.readOnly = false;
    passwordInput.readOnly = false;
    submitBtn.textContent = mode === 'register' ? 'Create Account' : 'Log In';
  }

  function setMode(nextMode) {
    mode = nextMode;
    const isRegister = mode === 'register';
    tabLogin.classList.toggle('active', !isRegister);
    tabRegister.classList.toggle('active', isRegister);
    nameField.hidden = !isRegister;
    nameInput.required = isRegister;
    if (emailField) emailField.hidden = !isRegister;
    passwordInput.autocomplete = isRegister ? 'new-password' : 'current-password';
    resetOtpStep();
    statusEl.textContent = '';
  }

  tabLogin?.addEventListener('click', () => setMode('login'));
  tabRegister?.addEventListener('click', () => setMode('register'));
  togglePasswordBtn?.addEventListener('click', () => {
    const show = passwordInput.type === 'password';
    passwordInput.type = show ? 'text' : 'password';
    togglePasswordBtn.classList.toggle('visible', show);
    togglePasswordBtn.setAttribute('aria-pressed', String(show));
    togglePasswordBtn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    togglePasswordBtn.title = show ? 'Hide password' : 'Show password';
  });
  cancelOtpBtn?.addEventListener('click', () => {
    resetOtpStep();
    statusEl.textContent = '';
  });

  resendOtpBtn?.addEventListener('click', async () => {
    resendOtpBtn.disabled = true;
    statusEl.textContent = 'Sending new OTP...';
    try {
      const res = await fetch('/api/otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: phoneInput.value.trim(),
          email: emailInput?.value.trim() || '',
          purpose: mode
        })
      });
      const data = await res.json();
      statusEl.textContent = res.ok && data.ok ? data.message : (data.error || 'Could not resend OTP.');
    } catch {
      statusEl.textContent = 'Network error. Please try again.';
    } finally {
      resendOtpBtn.disabled = false;
    }
  });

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
    statusEl.textContent = awaitingOtp
      ? 'Verifying OTP...'
      : (mode === 'register' ? 'Creating account...' : 'Signing in...');
    submitBtn.disabled = true;

    const endpoint = mode === 'register' ? '/api/register' : '/api/login';
    const payload = {
      name: nameInput.value.trim(),
      email: emailInput?.value.trim() || '',
      phone: phoneInput.value.trim(),
      password: passwordInput.value
    };
    if (awaitingOtp && otpInput) {
      payload.otp = otpInput.value.trim();
    }

    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await resp.json();
      if (resp.ok && result.ok && result.requiresOtp) {
        awaitingOtp = true;
        if (otpField) otpField.hidden = false;
        if (otpInput) {
          otpInput.required = true;
          otpInput.focus();
        }
        phoneInput.readOnly = true;
        passwordInput.readOnly = true;
        submitBtn.textContent = 'Verify OTP & Continue';
        statusEl.textContent = result.message || 'Enter the 6-digit OTP sent to you.';
        return;
      }

      if (resp.ok && result.ok) {
        statusEl.textContent = 'Signed in! Redirecting...';
        const nextUrl = new URLSearchParams(window.location.search).get('next') || '';
        const safeNext = nextUrl.startsWith('/') && !nextUrl.startsWith('//') ? nextUrl : './index.html#shop';
        window.location.href = safeNext;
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
