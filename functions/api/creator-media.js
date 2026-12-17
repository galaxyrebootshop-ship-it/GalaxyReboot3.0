// functions/api/creator-media.js
// Streams uploaded promotional creator videos from D1 chunks with HTTP 206 Range support.

import { serveChunkedMediaResponse } from '../_lib/chunk-media.js';
import { isOwnerApiAuthorized } from '../_lib/owner-auth.js';
import { ensureMarketingAndReferralTables } from '../_lib/promo.js';
import { getSessionCreator } from './creator-portal.js';
import { isMarketingCookieAuthorized } from './marketing.js';

export async function onRequestGet({ request, env }) {
  try {
    await ensureMarketingAndReferralTables(env.DB);
    const url = new URL(request.url);
    const id = Number(url.searchParams.get('id'));
    if (!id) return new Response('Missing video id', { status: 400 });

    const video = await env.DB.prepare(
      'SELECT id, creator_deal_id, mime_type, total_size, has_uploaded_file FROM creator_videos WHERE id = ?'
    )
      .bind(id)
      .first();

    if (!video || Number(video.has_uploaded_file) !== 1) {
      return new Response('Video not found', { status: 404 });
    }

    const creator = await getSessionCreator(request, env.DB);
    const isCreatorOwner = Boolean(creator && Number(creator.id) === Number(video.creator_deal_id));
    const isMkt = await isMarketingCookieAuthorized(request, env);
    const isOwner = await isOwnerApiAuthorized(request, env);

    if (!isCreatorOwner && !isMkt && !isOwner) {
      return new Response('Forbidden', { status: 403 });
    }

    return await serveChunkedMediaResponse({
      request,
      db: env.DB,
      table: 'creator_video_chunks',
      fkColumn: 'video_id',
      mediaId: id,
      mimeType: video.mime_type || 'video/mp4',
      totalSize: video.total_size,
      cacheControl: 'private, max-age=1800'
    });
  } catch (err) {
    return new Response(err.message || 'Video error', { status: 500 });
  }
}
