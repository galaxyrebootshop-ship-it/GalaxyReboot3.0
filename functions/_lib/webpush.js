// functions/_lib/webpush.js
// Pure Web Crypto RFC 8292 (VAPID) + RFC 8291 (aes128gcm) Web Push sender for Cloudflare Pages Functions.

const textEncoder = new TextEncoder();

export function b64uEncode(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = '';
  for (let i = 0; i < arr.length; i += 1) {
    bin += String.fromCharCode(arr[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function b64uDecode(str) {
  const clean = String(str || '').trim().replace(/-/g, '+').replace(/_/g, '/');
  const padded = clean + '==='.slice((clean.length + 3) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function concatBytes(...arrays) {
  const total = arrays.reduce((sum, a) => sum + a.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

function pad32(bytes) {
  if (bytes.length === 32) return bytes;
  if (bytes.length > 32) return bytes.slice(bytes.length - 32);
  const out = new Uint8Array(32);
  out.set(bytes, 32 - bytes.length);
  return out;
}

async function hmacSha256(keyBytes, dataBytes) {
  const key = await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, dataBytes);
  return new Uint8Array(sig);
}

export async function getOrCreateVapidKeys(db, env) {
  if (env?.VAPID_PUBLIC_KEY && env?.VAPID_PRIVATE_JWK) {
    const privateJwk =
      typeof env.VAPID_PRIVATE_JWK === 'string'
        ? JSON.parse(env.VAPID_PRIVATE_JWK)
        : env.VAPID_PRIVATE_JWK;
    return {
      publicKey: String(env.VAPID_PUBLIC_KEY).trim(),
      privateJwk
    };
  }

  await db
    .prepare('CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)')
    .run();

  const existingPub = await db
    .prepare("SELECT value FROM settings WHERE key = 'vapid_public_key'")
    .first();
  const existingPriv = await db
    .prepare("SELECT value FROM settings WHERE key = 'vapid_private_jwk'")
    .first();

  if (existingPub?.value && existingPriv?.value) {
    return {
      publicKey: existingPub.value,
      privateJwk: JSON.parse(existingPriv.value)
    };
  }

  const keyPair = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify']
  );
  const privateJwk = await crypto.subtle.exportKey('jwk', keyPair.privateKey);
  const xBytes = pad32(b64uDecode(privateJwk.x));
  const yBytes = pad32(b64uDecode(privateJwk.y));
  const uncompressedPub = concatBytes(Uint8Array.of(0x04), xBytes, yBytes);
  const publicKey = b64uEncode(uncompressedPub);

  await db
    .prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('vapid_public_key', ?)")
    .bind(publicKey)
    .run();
  await db
    .prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('vapid_private_jwk', ?)")
    .bind(JSON.stringify(privateJwk))
    .run();

  const finalPub = await db
    .prepare("SELECT value FROM settings WHERE key = 'vapid_public_key'")
    .first();
  const finalPriv = await db
    .prepare("SELECT value FROM settings WHERE key = 'vapid_private_jwk'")
    .first();

  return {
    publicKey: finalPub?.value || publicKey,
    privateJwk: finalPriv?.value ? JSON.parse(finalPriv.value) : privateJwk
  };
}

async function createVapidJwt(endpointUrl, privateJwk, subject = 'mailto:galaxy.reboot.shop@gmail.com') {
  const origin = new URL(endpointUrl).origin;
  const header = b64uEncode(textEncoder.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const payload = b64uEncode(
    textEncoder.encode(
      JSON.stringify({
        aud: origin,
        exp: Math.floor(Date.now() / 1000) + 12 * 3600,
        sub: subject
      })
    )
  );
  const unsigned = `${header}.${payload}`;
  const signingKey = await crypto.subtle.importKey(
    'jwk',
    privateJwk,
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    signingKey,
    textEncoder.encode(unsigned)
  );
  return `${unsigned}.${b64uEncode(new Uint8Array(sig))}`;
}

async function encryptAes128GcmPayload(payloadText, p256dhB64u, authB64u) {
  const uaPublic = b64uDecode(p256dhB64u);
  const authSecret = b64uDecode(authB64u);
  if (uaPublic.length !== 65 || authSecret.length < 16) {
    throw new Error('Invalid Web Push subscription keys.');
  }

  const asPair = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveBits']
  );
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', asPair.publicKey));
  const uaKey = await crypto.subtle.importKey(
    'raw',
    uaPublic,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  );
  const ecdhSecret = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, asPair.privateKey, 256)
  );

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prkKey = await hmacSha256(authSecret, ecdhSecret);
  const keyInfo = concatBytes(textEncoder.encode('WebPush: info\0'), uaPublic, asPublic);
  const ikm = await hmacSha256(prkKey, concatBytes(keyInfo, Uint8Array.of(1)));
  const prk = await hmacSha256(salt, ikm);
  const cek = (
    await hmacSha256(prk, concatBytes(textEncoder.encode('Content-Encoding: aes128gcm\0'), Uint8Array.of(1)))
  ).slice(0, 16);
  const nonce = (
    await hmacSha256(prk, concatBytes(textEncoder.encode('Content-Encoding: nonce\0'), Uint8Array.of(1)))
  ).slice(0, 12);

  const plaintext = concatBytes(textEncoder.encode(payloadText), Uint8Array.of(2));
  const aesKey = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aesKey, plaintext)
  );

  const rsBytes = new Uint8Array(4);
  new DataView(rsBytes.buffer).setUint32(0, 4096, false);
  return concatBytes(salt, rsBytes, Uint8Array.of(asPublic.length), asPublic, ciphertext);
}

export async function sendWebPushToSubscription(sub, payloadObj, vapidKeys, env) {
  const subject = env?.VAPID_SUBJECT || 'mailto:galaxy.reboot.shop@gmail.com';
  const bodyBytes = await encryptAes128GcmPayload(
    JSON.stringify(payloadObj),
    sub.p256dh,
    sub.auth
  );
  const jwt = await createVapidJwt(sub.endpoint, vapidKeys.privateJwk, subject);
  const res = await fetch(sub.endpoint, {
    method: 'POST',
    headers: {
      TTL: '86400',
      Urgency: payloadObj.urgency || 'normal',
      'Content-Type': 'application/octet-stream',
      'Content-Encoding': 'aes128gcm',
      Authorization: `vapid t=${jwt}, k=${vapidKeys.publicKey}`
    },
    body: bodyBytes
  });
  return {
    ok: res.ok,
    status: res.status,
    gone: res.status === 404 || res.status === 410
  };
}
