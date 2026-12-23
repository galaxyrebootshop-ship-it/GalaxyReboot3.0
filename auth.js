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

  const forgotBtn = document.getElementById('forgot-pass-btn');
  const forgotForm = document.getElementById('forgot-form');
  const fpPhone = document.getElementById('fp-phone');
  const fpStep2 = document.getElementById('fp-step2');
  const fpOtp = document.getElementById('fp-otp');
  const fpNewPass = document.getElementById('fp-new-pass');
  const fpSubmitBtn = document.getElementById('fp-submit-btn');
  const fpBackBtn = document.getElementById('fp-back-btn');
  let fpAwaitingOtp = false;

  forgotBtn?.addEventListener('click', () => {
    form.hidden = true;
    forgotForm.hidden = false;
    fpAwaitingOtp = false;
    fpStep2.hidden = true;
    fpSubmitBtn.textContent = 'Send Reset OTP';
    if (phoneInput?.value && fpPhone) fpPhone.value = phoneInput.value;
    statusEl.textContent = '';
  });

  fpBackBtn?.addEventListener('click', () => {
    forgotForm.hidden = true;
    form.hidden = false;
    statusEl.textContent = '';
  });

  forgotForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    fpSubmitBtn.disabled = true;
    statusEl.textContent = fpAwaitingOtp ? 'Updating password...' : 'Sending reset OTP...';
    try {
      const payload = { phone: fpPhone.value.trim() };
      if (fpAwaitingOtp) {
        payload.otp = fpOtp.value.trim();
        payload.new_password = fpNewPass.value;
      }
      const res = await fetch('/api/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        statusEl.textContent = data.error || 'Could not reset password.';
        return;
      }
      if (data.requiresOtp) {
        fpAwaitingOtp = true;
        fpStep2.hidden = false;
        fpOtp.required = true;
        fpNewPass.required = true;
        fpSubmitBtn.textContent = 'Verify OTP & Update Password';
        statusEl.textContent = data.message || 'Enter the 6-digit reset OTP.';
        return;
      }
      statusEl.textContent = data.message || 'Password updated! Please log in.';
      forgotForm.hidden = true;
      form.hidden = false;
    } catch {
      statusEl.textContent = 'Network error. Please try again.';
    } finally {
      fpSubmitBtn.disabled = false;
    }
  });

  checkSession();
})();
