// functions/api/media.js
// Streams uploaded product images and Range-enabled videos cleanly from D1 chunks.

import { serveChunkedMediaResponse } from '../_lib/chunk-media.js';
import { isOwnerApiAuthorized } from '../_lib/owner-auth.js';
import { ensureProductsTableAndColumns } from '../_lib/product-schema.js';
import { getSessionSeller } from '../_lib/seller-auth.js';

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

    const isApproved = Number(media.approved) === 1;
    if (!isApproved) {
      const isOwner = await isOwnerApiAuthorized(request, env);
      const seller = !isOwner ? await getSessionSeller(request, env) : null;
      const isOwningSeller = Boolean(seller && Number(seller.id) === Number(media.seller_id));
      if (!isOwner && !isOwningSeller) {
        return new Response('Forbidden', { status: 403 });
      }
    }

    return await serveChunkedMediaResponse({
      request,
      db: env.DB,
      table: 'product_media_chunks',
      fkColumn: 'media_id',
      mediaId: id,
      mimeType: media.mime_type,
      totalSize: media.total_size,
      cacheControl: !isApproved
        ? 'private, no-store'
        : media.media_type === 'image'
          ? 'public, max-age=86400'
          : 'public, max-age=3600'
    });
  } catch (err) {
    return new Response(err.message || 'Media error', { status: 500 });
  }
}
