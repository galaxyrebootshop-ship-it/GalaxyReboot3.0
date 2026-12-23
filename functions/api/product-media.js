// functions/api/product-media.js
// Manages multi-image and chunked video uploads for products (Owner or owning Seller).

import { isOwnerApiAuthorized } from '../_lib/owner-auth.js';
import {
  ensureProductsTableAndColumns,
  MAX_VIDEO_BYTES,
  syncProductMediaStats
} from '../_lib/product-schema.js';
import { getSessionSeller } from '../_lib/seller-auth.js';

const ALLOWED_VIDEO_MIMES = new Set(['video/mp4', 'video/webm', 'video/quicktime', 'video/x-m4v']);
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

async function authorizeProductEditor(request, env, productId) {
  const prod = await env.DB.prepare('SELECT id, seller_id, approved FROM products WHERE id = ?')
    .bind(productId)
    .first();
  if (!prod) return { ok: false, status: 404, error: 'Product not found.' };

  if (await isOwnerApiAuthorized(request, env)) {
    return { ok: true, product: prod, role: 'owner' };
  }

  const seller = await getSessionSeller(request, env);
  if (seller && Number(prod.seller_id) === Number(seller.id)) {
    return { ok: true, product: prod, role: 'seller', seller };
  }

  return { ok: false, status: 401, error: 'Unauthorized to edit media for this product.' };
}

function estimateBase64Bytes(b64) {
  return Math.floor((b64.length * 3) / 4);
}

export async function onRequestGet({ request, env }) {
  try {
    await ensureProductsTableAndColumns(env.DB);
    const url = new URL(request.url);
    const productId = Number(url.searchParams.get('product_id'));
    if (!productId) {
      return Response.json({ ok: false, error: 'Missing product_id.' }, { status: 400 });
    }

    const prod = await env.DB.prepare('SELECT id, seller_id, approved FROM products WHERE id = ?')
      .bind(productId)
      .first();
    if (!prod) {
      return Response.json({ ok: false, error: 'Product not found.' }, { status: 404 });
    }

    if (Number(prod.approved) !== 1) {
      const auth = await authorizeProductEditor(request, env, productId);
      if (!auth.ok) {
        return Response.json({ ok: false, error: 'Media not available.' }, { status: 403 });
      }
    }

    const { results } = await env.DB.prepare(
      'SELECT id, product_id, media_type, mime_type, total_size, chunk_count, sort_order, created_at FROM product_media WHERE product_id = ? ORDER BY sort_order ASC, id ASC'
    )
      .bind(productId)
      .all();

    const media = (results || []).map((row) => ({
      ...row,
      url: `/api/media?id=${row.id}`
    }));

    return Response.json({ ok: true, media });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not load product media.' }, { status: 500 });
  }
}

export async function onRequestPost({ request, env }) {
  try {
    await ensureProductsTableAndColumns(env.DB);
    const body = await request.json().catch(() => ({}));
    const action = String(body.action || 'add_image');

    if (action === 'add_image') {
      const productId = Number(body.product_id);
      const auth = await authorizeProductEditor(request, env, productId);
      if (!auth.ok) return Response.json({ ok: false, error: auth.error }, { status: auth.status });

      let raw = String(body.data_base64 || body.data_url || '').trim();
      let mime = String(body.mime_type || 'image/jpeg').trim().toLowerCase();
      if (raw.startsWith('data:')) {
        const match = raw.match(/^data:([^;]+);base64,(.+)$/);
        if (!match) return Response.json({ ok: false, error: 'Invalid image payload.' }, { status: 400 });
        mime = match[1].toLowerCase();
        raw = match[2];
      }
      if (!ALLOWED_IMAGE_MIMES.has(mime)) mime = 'image/jpeg';
      if (!raw || raw.length > 650000) {
        return Response.json({ ok: false, error: 'Compressed image must be under 480 KB.' }, { status: 400 });
      }

      const existingCount = await env.DB.prepare(
        "SELECT COUNT(*) AS cnt FROM product_media WHERE product_id = ? AND media_type = 'image'"
      )
        .bind(productId)
        .first();
      if (Number(existingCount?.cnt || 0) >= 8) {
        return Response.json({ ok: false, error: 'Maximum 8 images per product allowed.' }, { status: 400 });
      }

      const totalSize = estimateBase64Bytes(raw);
      const sortOrder = Number(body.sort_order) || 0;
      const now = new Date().toISOString();

      const inserted = await env.DB.prepare(
        `INSERT INTO product_media (product_id, media_type, mime_type, total_size, chunk_count, sort_order, created_at)
         VALUES (?, 'image', ?, ?, 1, ?, ?)`
      )
        .bind(productId, mime, totalSize, sortOrder, now)
        .run();

      const mediaId = inserted.meta?.last_row_id;
      await env.DB.prepare(
        'INSERT INTO product_media_chunks (media_id, chunk_index, data_base64) VALUES (?, 0, ?)'
      )
        .bind(mediaId, raw)
        .run();

      await syncProductMediaStats(env.DB, productId);
      return Response.json({ ok: true, id: mediaId, url: `/api/media?id=${mediaId}` }, { status: 201 });
    }

    if (action === 'init_video') {
      const productId = Number(body.product_id);
      const auth = await authorizeProductEditor(request, env, productId);
      if (!auth.ok) return Response.json({ ok: false, error: auth.error }, { status: auth.status });

      const mime = String(body.mime_type || 'video/mp4').trim().toLowerCase();
      if (!ALLOWED_VIDEO_MIMES.has(mime)) {
        return Response.json(
          { ok: false, error: 'Only MP4, WebM, or MOV product videos are supported.' },
          { status: 400 }
        );
      }
      const totalSize = Math.round(Number(body.total_size) || 0);
      if (totalSize <= 0 || totalSize > MAX_VIDEO_BYTES) {
        return Response.json(
          { ok: false, error: 'Video must be between 1 KB and 12 MB.' },
          { status: 400 }
        );
      }

      const sortOrder = Number(body.sort_order) || 99;
      const now = new Date().toISOString();
      const inserted = await env.DB.prepare(
        `INSERT INTO product_media (product_id, media_type, mime_type, total_size, chunk_count, sort_order, created_at)
         VALUES (?, 'video', ?, ?, 0, ?, ?)`
      )
        .bind(productId, mime, totalSize, sortOrder, now)
        .run();

      const mediaId = inserted.meta?.last_row_id;
      return Response.json({ ok: true, media_id: mediaId, url: `/api/media?id=${mediaId}` }, { status: 201 });
    }

    if (action === 'upload_chunk') {
      const mediaId = Number(body.media_id);
      const chunkIndex = Number(body.chunk_index);
      const dataBase64 = String(body.data_base64 || '').trim();
      if (!mediaId || chunkIndex < 0 || !dataBase64 || dataBase64.length > 500000) {
        return Response.json({ ok: false, error: 'Invalid video chunk.' }, { status: 400 });
      }

      const mediaRow = await env.DB.prepare('SELECT id, product_id, total_size FROM product_media WHERE id = ?')
        .bind(mediaId)
        .first();
      if (!mediaRow) return Response.json({ ok: false, error: 'Media record not found.' }, { status: 404 });
      const maxChunks = Math.max(1, Math.ceil((Number(mediaRow.total_size) || MAX_VIDEO_BYTES) / 262144) + 2);
      if (!Number.isInteger(chunkIndex) || chunkIndex >= maxChunks) {
        return Response.json({ ok: false, error: 'Chunk index out of range.' }, { status: 400 });
      }

      const auth = await authorizeProductEditor(request, env, mediaRow.product_id);
      if (!auth.ok) return Response.json({ ok: false, error: auth.error }, { status: auth.status });

      await env.DB.prepare(
        'INSERT OR REPLACE INTO product_media_chunks (media_id, chunk_index, data_base64) VALUES (?, ?, ?)'
      )
        .bind(mediaId, chunkIndex, dataBase64)
        .run();

      await env.DB.prepare(
        'UPDATE product_media SET chunk_count = MAX(chunk_count, ?) WHERE id = ?'
      )
        .bind(chunkIndex + 1, mediaId)
        .run();

      return Response.json({ ok: true, chunk_index: chunkIndex });
    }

    if (action === 'finalize') {
      const productId = Number(body.product_id);
      const auth = await authorizeProductEditor(request, env, productId);
      if (!auth.ok) return Response.json({ ok: false, error: auth.error }, { status: auth.status });

      if (Array.isArray(body.order)) {
        for (let i = 0; i < body.order.length; i += 1) {
          const mid = Number(body.order[i]);
          if (mid) {
            await env.DB.prepare('UPDATE product_media SET sort_order = ? WHERE id = ? AND product_id = ?')
              .bind(i, mid, productId)
              .run();
          }
        }
      }

      const stats = await syncProductMediaStats(env.DB, productId);
      return Response.json({ ok: true, ...stats });
    }

    return Response.json({ ok: false, error: 'Unknown media action.' }, { status: 400 });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Media upload failed.' }, { status: 500 });
  }
}

export async function onRequestDelete({ request, env }) {
  try {
    await ensureProductsTableAndColumns(env.DB);
    const url = new URL(request.url);
    const mediaId = Number(url.searchParams.get('media_id'));
    if (!mediaId) {
      return Response.json({ ok: false, error: 'Missing media_id.' }, { status: 400 });
    }

    const mediaRow = await env.DB.prepare('SELECT id, product_id FROM product_media WHERE id = ?')
      .bind(mediaId)
      .first();
    if (!mediaRow) {
      return Response.json({ ok: false, error: 'Media item not found.' }, { status: 404 });
    }

    const auth = await authorizeProductEditor(request, env, mediaRow.product_id);
    if (!auth.ok) return Response.json({ ok: false, error: auth.error }, { status: auth.status });

    await env.DB.prepare('DELETE FROM product_media_chunks WHERE media_id = ?').bind(mediaId).run();
    await env.DB.prepare('DELETE FROM product_media WHERE id = ?').bind(mediaId).run();
    const stats = await syncProductMediaStats(env.DB, mediaRow.product_id);

    return Response.json({ ok: true, ...stats });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not remove media.' }, { status: 500 });
  }
}
