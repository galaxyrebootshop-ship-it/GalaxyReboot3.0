// functions/admin/_middleware.js
// Protects /admin and /admin/* at the edge so unauthorized visitors cannot load Owner Studio HTML.
import { getAllowedOwnerEmails, getVerifiedOwnerEmail } from '../_lib/owner-auth.js';

function renderGoogleGateHtml(googleClientId) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Galaxy Reboot — Restricted Access</title>
  <link rel="icon" type="image/png" href="../assets/favicon.png" />
  <link rel="stylesheet" href="../styles.css" />
  <script src="https://accounts.google.com/gsi/client" async defer></script>
</head>
<body>
  <div class="ambient-orb orb-1" aria-hidden="true"></div>
  <main style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;">
    <section class="booking-card" style="max-width:420px;width:100%;padding:28px;text-align:center;">
      <h2 style="font-family:var(--font-display);margin-bottom:8px;">Owner Gmail Verification</h2>
      <p style="color:var(--text-secondary);font-size:0.9rem;margin-bottom:20px;">
        This page is restricted. Sign in with the registered Galaxy Reboot Owner Gmail account to continue.
      </p>
      <div id="g_id_onload"
           data-client_id="${googleClientId.replace(/"/g, '&quot;')}"
           data-callback="handleOwnerGoogleLogin"
           data-auto_prompt="false">
      </div>
      <div style="display:flex;justify-content:center;">
        <div class="g_id_signin" data-type="standard" data-size="large" data-theme="outline" data-text="signin_with" data-shape="pill"></div>
      </div>
      <p id="gate-status" style="margin-top:14px;font-size:0.86rem;color:#fca5a5;"></p>
      <a href="../" class="btn btn-ghost btn-sm" style="margin-top:16px;">← Return to Website</a>
    </section>
  </main>
  <script>
    async function handleOwnerGoogleLogin(response) {
      const statusEl = document.getElementById('gate-status');
      statusEl.style.color = '#7dd3fc';
      statusEl.textContent = 'Verifying Owner Gmail...';
      try {
        const res = await fetch('/api/owner-auth', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ credential: response.credential })
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          statusEl.style.color = '#fca5a5';
          statusEl.textContent = data.error || 'Access denied.';
          return;
        }
        window.location.reload();
      } catch {
        statusEl.style.color = '#fca5a5';
        statusEl.textContent = 'Network error while verifying.';
      }
    }
  </script>
</body>
</html>`;
}

function renderLockedHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <title>403 — Restricted</title>
  <link rel="stylesheet" href="../styles.css" />
</head>
<body>
  <main style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;">
    <section class="booking-card" style="max-width:420px;width:100%;padding:28px;text-align:center;">
      <h2 style="font-family:var(--font-display);margin-bottom:8px;">403 • Access Restricted</h2>
      <p style="color:var(--text-secondary);font-size:0.9rem;margin-bottom:18px;">
        Owner Studio is locked to the registered Owner Gmail account via Cloudflare Access.
      </p>
      <a href="../" class="btn btn-ghost btn-sm">← Back to Galaxy Reboot</a>
    </section>
  </main>
</body>
</html>`;
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const pathname = new URL(request.url).pathname.toLowerCase();
  if (pathname === '/admin/manifest.json' || pathname === '/admin/sw.js') {
    return next();
  }

  // Always allow the Owner Studio shell to load when ADMIN_SECRET password login is enabled.
  if (env?.ADMIN_SECRET) {
    return next();
  }

  const allowed = getAllowedOwnerEmails(env);
  if (allowed.length === 0) {
    return next();
  }

  const verifiedEmail = await getVerifiedOwnerEmail(request, env);
  if (verifiedEmail) {
    return next();
  }

  if (env.GOOGLE_CLIENT_ID) {
    return new Response(renderGoogleGateHtml(env.GOOGLE_CLIENT_ID), {
      status: 401,
      headers: {
        'Content-Type': 'text/html; charset=UTF-8',
        'Cache-Control': 'no-store'
      }
    });
  }

  return new Response(renderLockedHtml(), {
    status: 403,
    headers: {
      'Content-Type': 'text/html; charset=UTF-8',
      'Cache-Control': 'no-store'
    }
  });
}
