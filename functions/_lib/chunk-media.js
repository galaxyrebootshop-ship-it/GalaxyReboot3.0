// functions/_lib/chunk-media.js
// Shared Range-enabled streaming helper for chunked binary media stored in D1.

export const CHUNK_RAW_BYTES = 262144; // 256 KB raw per chunk row

export function decodeBase64ToBytes(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function arrayBufferToBase64Web(uint8) {
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < uint8.length; i += step) {
    binary += String.fromCharCode.apply(null, uint8.subarray(i, i + step));
  }
  return btoa(binary);
}

export async function serveChunkedMediaResponse({
  request,
  db,
  table,
  fkColumn,
  mediaId,
  mimeType,
  totalSize,
  cacheControl = 'public, max-age=3600'
}) {
  const size = Number(totalSize) || 0;
  const rangeHeader = request.headers.get('Range');

  if (rangeHeader && size > 0) {
    const match = rangeHeader.match(/bytes=(\d+)-(\d*)/);
    if (!match) {
      return new Response('Invalid Range', { status: 416 });
    }
    const start = Math.min(size - 1, Number(match[1]) || 0);
    const maxWindow = 2 * 1024 * 1024;
    const requestedEnd = match[2] ? Number(match[2]) : start + maxWindow - 1;
    const end = Math.min(size - 1, requestedEnd, start + maxWindow - 1);

    const firstChunk = Math.floor(start / CHUNK_RAW_BYTES);
    const lastChunk = Math.floor(end / CHUNK_RAW_BYTES);

    const { results } = await db
      .prepare(
        `SELECT chunk_index, data_base64 FROM ${table} WHERE ${fkColumn} = ? AND chunk_index BETWEEN ? AND ? ORDER BY chunk_index ASC`
      )
      .bind(mediaId, firstChunk, lastChunk)
      .all();

    const outLen = end - start + 1;
    const out = new Uint8Array(outLen);
    for (const row of results || []) {
      const chunkBytes = decodeBase64ToBytes(row.data_base64);
      const chunkGlobalStart = Number(row.chunk_index) * CHUNK_RAW_BYTES;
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
        'Content-Type': mimeType || 'application/octet-stream',
        'Content-Range': `bytes ${start}-${end}/${size}`,
        'Content-Length': String(outLen),
        'Accept-Ranges': 'bytes',
        'Cache-Control': cacheControl
      }
    });
  }

  const { results } = await db
    .prepare(`SELECT chunk_index, data_base64 FROM ${table} WHERE ${fkColumn} = ? ORDER BY chunk_index ASC`)
    .bind(mediaId)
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
      'Content-Type': mimeType || 'application/octet-stream',
      'Content-Length': String(fullSize),
      'Accept-Ranges': 'bytes',
      'Cache-Control': cacheControl
    }
  });
}
