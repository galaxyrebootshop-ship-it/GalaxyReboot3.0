// functions/api/media.js
// Streams uploaded product images and Range-enabled videos cleanly from D1 chunks.

import { isOwnerApiAuthorized } from '../_lib/owner-auth.js';
import { ensureProductsTableAndColumns, MEDIA_CHUNK_RAW_BYTES } from '../_lib/product-schema.js';
import { getSessionSeller } from '../_lib/seller-auth.js';

function decodeBase64ToBytes(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function onRequestGet({ request, env }) {
  try {
    await ensureProductsTableAndColumns(env.DB);
    const url = new URL(request.url);
    const id = Number(url.searchParams.get('id'));
    if (!id) {
      return new Response('Missing media id', { status: 400 });
    }

    const media = await env.DB.prepare(
      `SELECT m.id, m.product_id, m.media_type, m.mime_type, m.total_size, m.chunk_count,
              p.approved, p.seller_id
       FROM product_media m
       JOIN products p ON p.id = m.product_id
       WHERE m.id = ?`
    )
      .bind(id)
      .first();

    if (!media) {
      return new Response('Media not found', { status: 404 });
    }

    if (Number(media.approved) !== 1) {
      const isOwner = await isOwnerApiAuthorized(request, env);
      const seller = !isOwner ? await getSessionSeller(request, env) : null;
      const isOwningSeller = Boolean(seller && Number(seller.id) === Number(media.seller_id));
      if (!isOwner && !isOwningSeller) {
        return new Response('Forbidden', { status: 403 });
      }
    }

    const totalSize = Number(media.total_size) || 0;
    const rangeHeader = request.headers.get('Range');

    if (rangeHeader && totalSize > 0) {
      const match = rangeHeader.match(/bytes=(\d+)-(\d*)/);
      if (!match) {
        return new Response('Invalid Range', { status: 416 });
      }
      const start = Math.min(totalSize - 1, Number(match[1]) || 0);
      const maxWindow = 2 * 1024 * 1024; // Serve up to 2 MB per range window so memory stays small
      const requestedEnd = match[2] ? Number(match[2]) : start + maxWindow - 1;
      const end = Math.min(totalSize - 1, requestedEnd, start + maxWindow - 1);

      const firstChunk = Math.floor(start / MEDIA_CHUNK_RAW_BYTES);
      const lastChunk = Math.floor(end / MEDIA_CHUNK_RAW_BYTES);

      const { results } = await env.DB.prepare(
        'SELECT chunk_index, data_base64 FROM product_media_chunks WHERE media_id = ? AND chunk_index BETWEEN ? AND ? ORDER BY chunk_index ASC'
      )
        .bind(id, firstChunk, lastChunk)
        .all();

      const outLen = end - start + 1;
      const out = new Uint8Array(outLen);
      for (const row of results || []) {
        const chunkBytes = decodeBase64ToBytes(row.data_base64);
        const chunkGlobalStart = Number(row.chunk_index) * MEDIA_CHUNK_RAW_BYTES;
        const copyStart = Math.max(start, chunkGlobalStart);
        const copyEnd = Math.min(end, chunkGlobalStart + chunkBytes.length - 1);
        if (copyEnd >= copyStart) {
          const slice = chunkBytes.subarray(
            copyStart - chunkGlobalStart,
            copyEnd - chunkGlobalStart + 1
          );
          out.set(slice, copyStart - start);
        }
      }

      return new Response(out, {
        status: 206,
        headers: {
          'Content-Type': media.mime_type || 'application/octet-stream',
          'Content-Range': `bytes ${start}-${end}/${totalSize}`,
          'Content-Length': String(outLen),
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'public, max-age=3600'
        }
      });
    }

    // Non-range response (for images or small videos <= 4 MB)
    const { results } = await env.DB.prepare(
      'SELECT chunk_index, data_base64 FROM product_media_chunks WHERE media_id = ? ORDER BY chunk_index ASC'
    )
      .bind(id)
      .all();

    const parts = (results || []).map((r) => decodeBase64ToBytes(r.data_base64));
    const fullSize = parts.reduce((sum, p) => sum + p.length, 0);
    const full = new Uint8Array(fullSize);
    let offset = 0;
    for (const part of parts) {
      full.set(part, offset);
      offset += part.length;
    }

    return new Response(full, {
      status: 200,
      headers: {
        'Content-Type': media.mime_type || 'application/octet-stream',
        'Content-Length': String(fullSize),
        'Accept-Ranges': 'bytes',
        'Cache-Control': media.media_type === 'image' ? 'public, max-age=86400' : 'public, max-age=3600'
      }
    });
  } catch (err) {
    return new Response(err.message || 'Media error', { status: 500 });
  }
}
