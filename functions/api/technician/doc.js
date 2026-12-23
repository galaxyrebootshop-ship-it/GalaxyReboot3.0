// functions/api/technician/doc.js
// Stores and serves technician profile photos, certificates, ID proofs, and Owner-configured toolkit banners in D1.
import { decodeBase64ToBytes } from '../../_lib/chunk-media.js';
import { isOwnerApiAuthorized } from '../../_lib/owner-auth.js';
import { ensureTechnicianTables, getSessionTechnician } from '../../_lib/technician-auth.js';
import { saveToolkitConfig } from '../../_lib/technician-kits.js';

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_DOC_TYPES = new Set(['profile_photo', 'certificate', 'id_proof', 'kit_banner']);

export async function onRequestGet({ request, env }) {
  try {
    await ensureTechnicianTables(env.DB);
    const url = new URL(request.url);
    const id = Number(url.searchParams.get('id'));
    if (!id) return new Response('Missing document id', { status: 400 });

    const doc = await env.DB.prepare(
      'SELECT id, technician_id, doc_type, mime_type, data_base64 FROM technician_docs WHERE id = ?'
    )
      .bind(id)
      .first();
    if (!doc) return new Response('Document not found', { status: 404 });

    const isPublicAsset = doc.doc_type === 'profile_photo' || doc.doc_type === 'kit_banner';
    if (!isPublicAsset) {
      const isOwner = await isOwnerApiAuthorized(request, env);
      const tech = !isOwner ? await getSessionTechnician(request, env) : null;
      const isOwnDoc = Boolean(tech && Number(tech.id) === Number(doc.technician_id));
      if (!isOwner && !isOwnDoc) {
        return new Response('Forbidden', { status: 403 });
      }
    }

    const bytes = decodeBase64ToBytes(doc.data_base64);
    return new Response(bytes, {
      status: 200,
      headers: {
        'Content-Type': doc.mime_type || 'image/jpeg',
        'Content-Length': String(bytes.length),
        'Cache-Control': isPublicAsset ? 'public, max-age=86400' : 'private, no-store'
      }
    });
  } catch (err) {
    return new Response(err.message || 'Document error', { status: 500 });
  }
}

export async function onRequestPost({ request, env }) {
  try {
    await ensureTechnicianTables(env.DB);
    const body = await request.json().catch(() => ({}));
    const docType = ALLOWED_DOC_TYPES.has(body.doc_type) ? body.doc_type : '';
    if (!docType) {
      return Response.json({ ok: false, error: 'Invalid doc_type.' }, { status: 400 });
    }

    const isOwner = await isOwnerApiAuthorized(request, env);
    if (docType === 'kit_banner' && !isOwner) {
      return Response.json({ ok: false, error: 'Owner authorization required for toolkit photo.' }, { status: 401 });
    }

    const tech = await getSessionTechnician(request, env);
    let raw = String(body.data_base64 || body.data_url || '').trim();
    let mime = String(body.mime_type || 'image/jpeg').trim().toLowerCase();
    if (raw.startsWith('data:')) {
      const match = raw.match(/^data:([^;]+);base64,(.+)$/);
      if (!match) return Response.json({ ok: false, error: 'Invalid image data URL.' }, { status: 400 });
      mime = match[1].toLowerCase();
      raw = match[2];
    }
    if (!ALLOWED_IMAGE_MIMES.has(mime)) mime = 'image/jpeg';
    if (!raw || raw.length > 650000) {
      return Response.json({ ok: false, error: 'Compressed image must be under 480 KB.' }, { status: 400 });
    }

    const nowIso = new Date().toISOString();
    const res = await env.DB.prepare(
      'INSERT INTO technician_docs (technician_id, doc_type, mime_type, data_base64, created_at) VALUES (?, ?, ?, ?, ?)'
    )
      .bind(tech?.id || 0, docType, mime, raw, nowIso)
      .run();

    const docId = Number(res.meta?.last_row_id || 0);
    const url = `/api/technician/doc?id=${docId}`;

    if (docType === 'kit_banner' && isOwner) {
      await saveToolkitConfig(env.DB, { image_url: url });
    } else if (tech && docId) {
      const colMap = {
        profile_photo: 'profile_photo_doc_id',
        certificate: 'certificate_doc_id',
        id_proof: 'id_proof_doc_id'
      };
      const col = colMap[docType];
      if (col) {
        await env.DB.prepare(`UPDATE technicians SET ${col} = ? WHERE id = ?`).bind(docId, tech.id).run();
      }
    }

    return Response.json({ ok: true, id: docId, doc_type: docType, url }, { status: 201 });
  } catch (err) {
    return Response.json({ ok: false, error: err.message || 'Could not upload document.' }, { status: 500 });
  }
}
