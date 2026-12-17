// media-uploader.js
// Shared multi-image (up to 8) + chunked video (up to 12 MB) uploader for Owner Studio and Seller Studio.

(function () {
  const MAX_IMAGES = 8;
  const MAX_VIDEO_BYTES = 12 * 1024 * 1024;
  const CHUNK_RAW_BYTES = 262144; // 256 KB per chunk

  function compressImageToDataUrl(file, maxSide = 900, quality = 0.8) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error(`Could not read "${file.name}".`));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error(`Unsupported image format: "${file.name}".`));
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxSide || h > maxSide) {
            if (w >= h) {
              h = Math.round((h * maxSide) / w);
              w = maxSide;
            } else {
              w = Math.round((w * maxSide) / h);
              h = maxSide;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function arrayBufferToBase64(uint8) {
    let binary = '';
    const step = 0x8000;
    for (let i = 0; i < uint8.length; i += step) {
      binary += String.fromCharCode.apply(null, uint8.subarray(i, i + step));
    }
    return btoa(binary);
  }

  function inferVideoMime(file) {
    const t = String(file.type || '').toLowerCase();
    if (t === 'video/mp4' || t === 'video/webm' || t === 'video/quicktime' || t === 'video/x-m4v') {
      return t;
    }
    const name = String(file.name || '').toLowerCase();
    if (name.endsWith('.webm')) return 'video/webm';
    if (name.endsWith('.mov')) return 'video/quicktime';
    return 'video/mp4';
  }

  function createUploader(opts) {
    const {
      imageInputEl,
      videoInputEl,
      imageZoneEl,
      galleryGridEl,
      videoPreviewWrapEl,
      progressEl,
      onToast
    } = opts;

    let images = []; // { kind: 'existing'|'new', id?, url?, dataUrl?, kb? }
    let video = null; // { kind: 'existing'|'new', id?, url?, file?, objectUrl?, sizeBytes?, mimeType? }
    let deletedIds = new Set();

    function notify(msg) {
      if (typeof onToast === 'function') onToast(msg);
    }

    function setProgress(msg) {
      if (!progressEl) return;
      if (msg) {
        progressEl.textContent = msg;
        progressEl.classList.remove('hidden');
      } else {
        progressEl.textContent = '';
        progressEl.classList.add('hidden');
      }
    }

    function renderGallery() {
      if (galleryGridEl) {
        galleryGridEl.innerHTML = '';
        if (images.length) {
          galleryGridEl.classList.remove('hidden');
          images.forEach((imgItem, idx) => {
            const tile = document.createElement('div');
            tile.style.cssText =
              'position:relative;border-radius:10px;border:1px solid rgba(96,165,250,0.28);background:rgba(15,23,42,0.7);padding:6px;display:flex;flex-direction:column;gap:6px;';

            const img = document.createElement('img');
            img.src = imgItem.kind === 'new' ? imgItem.dataUrl : imgItem.url;
            img.alt = `Photo ${idx + 1}`;
            img.style.cssText = 'width:100%;height:88px;object-fit:cover;border-radius:7px;';

            const topTag = document.createElement('span');
            topTag.textContent = idx === 0 ? 'Cover #1' : `#${idx + 1}${imgItem.kb ? ` (${imgItem.kb}KB)` : ''}`;
            topTag.style.cssText = `font-size:0.7rem;font-weight:700;padding:2px 6px;border-radius:999px;text-align:center;background:${
              idx === 0 ? 'rgba(56,189,248,0.22)' : 'rgba(255,255,255,0.08)'
            };color:${idx === 0 ? '#7dd3fc' : '#cbd5e1'};`;

            const controls = document.createElement('div');
            controls.style.cssText = 'display:flex;gap:4px;justify-content:space-between;';

            if (idx > 0) {
              const coverBtn = document.createElement('button');
              coverBtn.type = 'button';
              coverBtn.className = 'btn btn-ghost btn-sm';
              coverBtn.style.cssText = 'padding:3px 6px;font-size:0.7rem;flex:1;';
              coverBtn.textContent = 'Set #1';
              coverBtn.addEventListener('click', () => {
                const [picked] = images.splice(idx, 1);
                images.unshift(picked);
                renderGallery();
              });
              controls.appendChild(coverBtn);
            }

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'review-delete-btn';
            delBtn.style.cssText = 'padding:3px 7px;font-size:0.7rem;flex:1;';
            delBtn.textContent = 'Remove';
            delBtn.addEventListener('click', () => {
              if (imgItem.kind === 'existing' && imgItem.id) {
                deletedIds.add(imgItem.id);
              }
              images.splice(idx, 1);
              renderGallery();
            });
            controls.appendChild(delBtn);

            tile.append(img, topTag, controls);
            galleryGridEl.appendChild(tile);
          });
        } else {
          galleryGridEl.classList.add('hidden');
        }
      }

      if (videoPreviewWrapEl) {
        videoPreviewWrapEl.innerHTML = '';
        if (video) {
          videoPreviewWrapEl.classList.remove('hidden');
          const box = document.createElement('div');
          box.style.cssText =
            'display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:10px;border-radius:10px;border:1px solid rgba(56,189,248,0.28);background:rgba(15,23,42,0.7);';

          const vid = document.createElement('video');
          vid.src = video.kind === 'existing' ? video.url : video.objectUrl;
          vid.controls = true;
          vid.muted = true;
          vid.playsInline = true;
          vid.style.cssText = 'width:160px;max-height:110px;border-radius:8px;background:#000;';

          const info = document.createElement('div');
          info.style.cssText = 'flex:1;min-width:150px;';
          const mb = video.sizeBytes ? (video.sizeBytes / (1024 * 1024)).toFixed(2) : '';
          info.innerHTML = `<div style="font-weight:700;font-size:0.86rem;">Product Demo Video Ready</div><div style="font-size:0.78rem;color:#94a3b8;margin-top:3px;">${
            mb ? `${mb} MB • ` : ''
          }${video.kind === 'existing' ? 'Saved on server' : 'Will upload when saved'}</div>`;

          const rmBtn = document.createElement('button');
          rmBtn.type = 'button';
          rmBtn.className = 'review-delete-btn';
          rmBtn.textContent = 'Remove Video';
          rmBtn.addEventListener('click', () => {
            if (video.kind === 'existing' && video.id) deletedIds.add(video.id);
            if (video.objectUrl) URL.revokeObjectURL(video.objectUrl);
            video = null;
            if (videoInputEl) videoInputEl.value = '';
            renderGallery();
          });

          box.append(vid, info, rmBtn);
          videoPreviewWrapEl.appendChild(box);
        } else {
          videoPreviewWrapEl.classList.add('hidden');
        }
      }
    }

    async function addImageFiles(fileList) {
      const files = Array.from(fileList || []).filter((f) => f && String(f.type || '').startsWith('image/'));
      if (!files.length) return;
      for (const file of files) {
        if (images.length >= MAX_IMAGES) {
          notify(`Maximum ${MAX_IMAGES} product images allowed.`);
          break;
        }
        try {
          const dataUrl = await compressImageToDataUrl(file);
          const kb = Math.round((dataUrl.length * 3) / 4 / 1024);
          images.push({ kind: 'new', dataUrl, kb });
        } catch (err) {
          notify(err.message);
        }
      }
      if (imageInputEl) imageInputEl.value = '';
      renderGallery();
    }

    function setVideoFile(file) {
      if (!file) return;
      if (file.size > MAX_VIDEO_BYTES) {
        notify('Product video must be 12 MB or smaller (try a 15–45 sec clip).');
        if (videoInputEl) videoInputEl.value = '';
        return;
      }
      if (video && video.kind === 'existing' && video.id) {
        deletedIds.add(video.id);
      }
      if (video && video.objectUrl) {
        URL.revokeObjectURL(video.objectUrl);
      }
      video = {
        kind: 'new',
        file,
        objectUrl: URL.createObjectURL(file),
        sizeBytes: file.size,
        mimeType: inferVideoMime(file)
      };
      renderGallery();
    }

    if (imageInputEl) {
      imageInputEl.addEventListener('change', () => addImageFiles(imageInputEl.files));
    }

    if (imageZoneEl) {
      imageZoneEl.addEventListener('dragover', (e) => {
        e.preventDefault();
        imageZoneEl.style.borderColor = '#60a5fa';
      });
      imageZoneEl.addEventListener('dragleave', () => {
        imageZoneEl.style.borderColor = 'rgba(96,165,250,0.4)';
      });
      imageZoneEl.addEventListener('drop', (e) => {
        e.preventDefault();
        imageZoneEl.style.borderColor = 'rgba(96,165,250,0.4)';
        if (e.dataTransfer?.files) addImageFiles(e.dataTransfer.files);
      });
    }

    if (videoInputEl) {
      videoInputEl.addEventListener('change', () => {
        const f = videoInputEl.files && videoInputEl.files[0];
        if (f) setVideoFile(f);
      });
    }

    return {
      reset() {
        if (video && video.objectUrl) URL.revokeObjectURL(video.objectUrl);
        images = [];
        video = null;
        deletedIds = new Set();
        if (imageInputEl) imageInputEl.value = '';
        if (videoInputEl) videoInputEl.value = '';
        setProgress('');
        renderGallery();
      },

      async loadExisting(productId, coverFallbackUrl, headers = {}) {
        this.reset();
        try {
          const res = await fetch(`/api/product-media?product_id=${productId}`, {
            credentials: 'same-origin',
            headers
          });
          const data = await res.json();
          if (res.ok && data.ok && Array.isArray(data.media) && data.media.length) {
            images = data.media
              .filter((m) => m.media_type === 'image')
              .map((m) => ({ kind: 'existing', id: m.id, url: m.url }));
            const vid = data.media.find((m) => m.media_type === 'video');
            if (vid) {
              video = { kind: 'existing', id: vid.id, url: vid.url, sizeBytes: vid.total_size };
            }
            if (!images.length && coverFallbackUrl) {
              images = coverFallbackUrl.startsWith('data:image/')
                ? [{ kind: 'new', dataUrl: coverFallbackUrl, kb: 0 }]
                : [{ kind: 'legacy_url', url: coverFallbackUrl }];
            }
            renderGallery();
            return;
          }
        } catch {}
        if (coverFallbackUrl) {
          images = coverFallbackUrl.startsWith('data:image/')
            ? [{ kind: 'new', dataUrl: coverFallbackUrl, kb: 0 }]
            : [{ kind: 'legacy_url', url: coverFallbackUrl }];
          renderGallery();
        }
      },

      getCoverImageUrl() {
        const first = images[0];
        if (!first) return '';
        return first.kind === 'new' ? first.dataUrl : first.url;
      },

      async syncToServer(productId, headers = {}) {
        const authHeaders = { 'Content-Type': 'application/json', ...headers };

        for (const mediaId of deletedIds) {
          await fetch(`/api/product-media?media_id=${mediaId}`, {
            method: 'DELETE',
            credentials: 'same-origin',
            headers: authHeaders
          });
        }
        deletedIds.clear();

        const orderedIds = [];
        for (let i = 0; i < images.length; i += 1) {
          const item = images[i];
          if (item.kind === 'existing') {
            orderedIds.push(item.id);
          } else if (item.kind === 'new') {
            setProgress(`Uploading photo ${i + 1} of ${images.length}...`);
            const res = await fetch('/api/product-media', {
              method: 'POST',
              credentials: 'same-origin',
              headers: authHeaders,
              body: JSON.stringify({
                action: 'add_image',
                product_id: productId,
                data_url: item.dataUrl,
                sort_order: i
              })
            });
            const data = await res.json();
            if (!res.ok || !data.ok) {
              throw new Error(data.error || `Photo ${i + 1} upload failed.`);
            }
            orderedIds.push(data.id);
          }
        }

        if (video) {
          if (video.kind === 'existing') {
            orderedIds.push(video.id);
          } else if (video.kind === 'new' && video.file) {
            setProgress('Preparing video upload...');
            const initRes = await fetch('/api/product-media', {
              method: 'POST',
              credentials: 'same-origin',
              headers: authHeaders,
              body: JSON.stringify({
                action: 'init_video',
                product_id: productId,
                mime_type: video.mimeType,
                total_size: video.file.size,
                sort_order: orderedIds.length
              })
            });
            const initData = await initRes.json();
            if (!initRes.ok || !initData.ok) {
              throw new Error(initData.error || 'Could not start video upload.');
            }
            const mediaId = initData.media_id;
            const buf = new Uint8Array(await video.file.arrayBuffer());
            const totalChunks = Math.ceil(buf.length / CHUNK_RAW_BYTES);

            for (let c = 0; c < totalChunks; c += 1) {
              const slice = buf.subarray(c * CHUNK_RAW_BYTES, (c + 1) * CHUNK_RAW_BYTES);
              const pct = Math.round(((c + 1) / totalChunks) * 100);
              setProgress(`Uploading video: ${pct}% (${c + 1}/${totalChunks})...`);
              const chunkRes = await fetch('/api/product-media', {
                method: 'POST',
                credentials: 'same-origin',
                headers: authHeaders,
                body: JSON.stringify({
                  action: 'upload_chunk',
                  media_id: mediaId,
                  chunk_index: c,
                  data_base64: arrayBufferToBase64(slice)
                })
              });
              const chunkData = await chunkRes.json();
              if (!chunkRes.ok || !chunkData.ok) {
                throw new Error(chunkData.error || `Video chunk ${c + 1} failed.`);
              }
            }
            orderedIds.push(mediaId);
          }
        }

        setProgress('Finalizing media gallery...');
        await fetch('/api/product-media', {
          method: 'POST',
          credentials: 'same-origin',
          headers: authHeaders,
          body: JSON.stringify({
            action: 'finalize',
            product_id: productId,
            order: orderedIds
          })
        });
        setProgress('');
      }
    };
  }

  window.GalaxyMediaUploader = { create: createUploader };
})();
