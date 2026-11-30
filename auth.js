// auth.js – runs in the browser
const form = document.getElementById('login-form');

form.addEventListener('submit', async e => {
  e.preventDefault();

  const payload = {
    name:     document.getElementById('name').value.trim(),
    phone:    document.getElementById('phone').value.trim(),
    password: document.getElementById('password').value
  };

  const resp = await fetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const result = await resp.json();
  if (resp.ok) alert('✅ Logged in');
  else alert('❌ ' + (result.error ?? 'unknown error'));
});
