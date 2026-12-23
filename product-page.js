// product-page.js
// Amazon / Flipkart style dedicated Product Details Page controller.

document.addEventListener('DOMContentLoaded', () => {
  const root = document.getElementById('product-detail-root');
  const bridge = window.GalaxyStoreBridge;
  if (!root || !bridge) return;

  const {
    addToCart,
    requireCustomerAuth,
    formatINR,
    categorySvgMarkup,
    escapeHtml,
    showToast,
    isNearbyPincode,
    openInfoModal,
    fallbackProducts
  } = bridge;

  const params = new URLSearchParams(window.location.search);
  const productId = Number(params.get('id'));

  const loadingEl = document.getElementById('pdp-loading');
  const contentEl = document.getElementById('pdp-content');
  const crumbCatEl = document.getElementById('pdp-crumb-cat');
  const thumbsEl = document.getElementById('pdp-thumbs');
  const mainStageEl = document.getElementById('pdp-main-stage');
  const galleryHintEl = document.getElementById('pdp-gallery-hint');
  const metaTagsEl = document.getElementById('pdp-meta-tags');
  const titleEl = document.getElementById('pdp-title');
  const brandSellerEl = document.getElementById('pdp-brand-seller');
  const ratingPillEl = document.getElementById('pdp-rating-summary-pill');
  const priceEl = document.getElementById('pdp-price');
  const mrpRowEl = document.getElementById('pdp-mrp-row');
  const trustStripEl = document.getElementById('pdp-trust-strip');
  const pinInputEl = document.getElementById('pdp-pin-input');
  const pinBtnEl = document.getElementById('pdp-pin-btn');
  const pinResultEl = document.getElementById('pdp-pin-result');
  const qtyMinusBtn = document.getElementById('pdp-qty-minus');
  const qtyPlusBtn = document.getElementById('pdp-qty-plus');
  const qtyValEl = document.getElementById('pdp-qty-val');
  const specBoxEl = document.getElementById('pdp-spec-box');
  const specChipsEl = document.getElementById('pdp-spec-chips');
  const specInputEl = document.getElementById('pdp-spec-input');
  const addBtn = document.getElementById('pdp-add-btn');
  const buyBtn = document.getElementById('pdp-buy-btn');
  const mobileBarEl = document.getElementById('pdp-mobile-sticky');
  const mobileAddBtn = document.getElementById('pdp-mobile-add');
  const mobileBuyBtn = document.getElementById('pdp-mobile-buy');
  const highlightsBoxEl = document.getElementById('pdp-highlights-box');
  const highlightsListEl = document.getElementById('pdp-highlights-list');
  const descEl = document.getElementById('pdp-description');
  const scoreBigEl = document.getElementById('pdp-score-big');
  const scoreCountEl = document.getElementById('pdp-score-count');
  const ratingBarsEl = document.getElementById('pdp-rating-bars');
  const reviewsListEl = document.getElementById('pdp-reviews-list');
  const reviewForm = document.getElementById('pdp-review-form');
  const relatedSection = document.getElementById('pdp-related-section');
  const relatedGrid = document.getElementById('pdp-related-grid');

  let activeProduct = null;
  let activeMediaList = [];
  let activeMediaIdx = 0;
  let qty = 1;

  function renderMainStage(item) {
    mainStageEl.innerHTML = '';
    if (!item) {
      mainStageEl.innerHTML = `<div class="pdp-svg-fallback">${categorySvgMarkup(activeProduct?.category)}</div>`;
      return;
    }
    if (item.media_type === 'video') {
      const video = document.createElement('video');
      video.src = item.url;
      video.controls = true;
      video.playsInline = true;
      video.autoplay = true;
      video.preload = 'metadata';
      video.className = 'pdp-stage-video';
      mainStageEl.appendChild(video);
      if (galleryHintEl) galleryHintEl.textContent = 'Playing product demo video';
    } else {
      const img = document.createElement('img');
      img.src = item.url;
      img.alt = activeProduct?.name || 'Product Photo';
      img.className = 'pdp-stage-img';
      img.title = 'Click to zoom photo';
      img.addEventListener('click', () => {
        openInfoModal(
          activeProduct?.name || 'Product Photo',
          `<div style="text-align:center;"><img src="${escapeHtml(item.url)}" alt="${escapeHtml(activeProduct?.name || '')}" style="max-width:100%;max-height:70vh;border-radius:12px;object-fit:contain;" /></div>`
        );
      });
      mainStageEl.appendChild(img);
      if (galleryHintEl) galleryHintEl.textContent = 'Tap image to zoom • Switch thumbnails for more views';
    }
  }

  function renderGallery() {
    thumbsEl.innerHTML = '';
    if (!activeMediaList.length) {
      renderMainStage(null);
      if (galleryHintEl) galleryHintEl.textContent = 'Preview illustration (No product photo uploaded yet)';
      return;
    }

    activeMediaList.forEach((m, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pdp-thumb-btn${idx === activeMediaIdx ? ' active' : ''}`;
      btn.setAttribute('aria-label', m.media_type === 'video' ? 'Play product video' : `View photo ${idx + 1}`);

      if (m.media_type === 'video') {
        btn.innerHTML = `<span class="pdp-thumb-video-badge">▶<small>VIDEO</small></span>`;
      } else {
        const img = document.createElement('img');
        img.src = m.url;
        img.alt = `Thumbnail ${idx + 1}`;
        btn.appendChild(img);
      }

      btn.addEventListener('click', () => {
        activeMediaIdx = idx;
        renderGallery();
      });
      thumbsEl.appendChild(btn);
    });

    renderMainStage(activeMediaList[activeMediaIdx]);
  }

  function renderRatings(summary, reviews) {
    const avg = Number(summary?.average || 0);
    const total = Number(summary?.total || 0);
    const counts = summary?.counts || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

    if (ratingPillEl) {
      if (total > 0) {
        ratingPillEl.hidden = false;
        ratingPillEl.innerHTML = `<span class="pdp-star-badge">${avg.toFixed(1)} ★</span><span>${total} Verified Customer ${total === 1 ? 'Review' : 'Reviews'}</span>`;
      } else {
        ratingPillEl.hidden = false;
        ratingPillEl.innerHTML = `<span class="pdp-star-badge" style="background:rgba(56,189,248,0.2);color:#7dd3fc;">New Listing</span><span>Be the first to review</span>`;
      }
    }

    if (scoreBigEl) scoreBigEl.textContent = total > 0 ? `${avg.toFixed(1)} ★` : 'No Ratings';
    if (scoreCountEl) scoreCountEl.textContent = total > 0 ? `Based on ${total} customer review${total === 1 ? '' : 's'}` : 'Share your feedback after trying this product.';

    if (ratingBarsEl) {
      ratingBarsEl.innerHTML = '';
      [5, 4, 3, 2, 1].forEach((star) => {
        const cnt = Number(counts[star] || 0);
        const pct = total ? Math.round((cnt / total) * 100) : 0;
        const row = document.createElement('div');
        row.className = 'pdp-bar-row';
        row.innerHTML = `<span>${star} ★</span><div class="pdp-bar-track"><div class="pdp-bar-fill" style="width:${pct}%"></div></div><span>${cnt}</span>`;
        ratingBarsEl.appendChild(row);
      });
    }

    if (reviewsListEl) {
      reviewsListEl.innerHTML = '';
      if (!reviews || !reviews.length) {
        const empty = document.createElement('div');
        empty.className = 'pdp-empty-reviews';
        empty.textContent = 'No customer reviews yet for this item. Ordered from Galaxy Reboot? Write the first review on the left!';
        reviewsListEl.appendChild(empty);
        return;
      }
      reviews.forEach((r) => {
        const card = document.createElement('article');
        card.className = 'pdp-review-item';

        const top = document.createElement('div');
        top.className = 'pdp-review-head';
        const badge = document.createElement('span');
        badge.className = 'pdp-star-badge';
        badge.textContent = `${r.rating} ★`;
        const h4 = document.createElement('strong');
        h4.textContent = r.title || (Number(r.rating) >= 4 ? 'Recommended' : 'Customer Review');
        top.append(badge, h4);

        const text = document.createElement('p');
        text.className = 'pdp-review-body';
        text.textContent = r.review_text;

        const foot = document.createElement('div');
        foot.className = 'pdp-review-foot';
        const who = document.createElement('span');
        who.textContent = `${r.customer_name} • ${r.created_at}`;
        foot.appendChild(who);
        if (Number(r.verified_purchase) === 1) {
          const vp = document.createElement('span');
          vp.className = 'pdp-verified-tag';
          vp.textContent = '✔ Verified Purchase';
          foot.appendChild(vp);
        }

        card.append(top, text, foot);
        reviewsListEl.appendChild(card);
      });
    }
  }

  function renderRelated(list) {
    if (!relatedSection || !relatedGrid || !list || !list.length) return;
    relatedSection.hidden = false;
    relatedGrid.innerHTML = '';
    list.forEach((p) => {
      const card = document.createElement('article');
      card.className = 'product-card';

      const media = document.createElement('a');
      media.className = 'product-media clickable';
      media.href = `./product.html?id=${p.id}`;
      if (p.image_url) {
        const img = document.createElement('img');
        img.src = p.image_url;
        img.alt = p.name;
        img.loading = 'lazy';
        media.appendChild(img);
      } else {
        media.insertAdjacentHTML('beforeend', categorySvgMarkup(p.category));
      }

      const body = document.createElement('div');
      body.className = 'product-body';
      const cat = document.createElement('div');
      cat.className = 'product-cat';
      cat.textContent = p.category;
      const t = document.createElement('a');
      t.href = `./product.html?id=${p.id}`;
      t.className = 'product-title clickable';
      t.textContent = p.name;
      const pr = document.createElement('div');
      pr.className = 'product-price-row';
      const sp = document.createElement('span');
      sp.className = 'product-price';
      sp.textContent = formatINR(p.price);
      pr.appendChild(sp);
      if (Number(p.mrp) > Number(p.price)) {
        const mrp = document.createElement('span');
        mrp.className = 'product-mrp';
        mrp.textContent = formatINR(p.mrp);
        pr.appendChild(mrp);
      }

      body.append(cat, t, pr);
      card.append(media, body);
      relatedGrid.appendChild(card);
    });
  }

  function renderProductDetails(p, media, seller, summary, reviews, related) {
    activeProduct = p;
    document.title = `${p.name} — Galaxy Reboot Electronics`;

    if (crumbCatEl) {
      crumbCatEl.innerHTML = `<a href="./index.html?category=${encodeURIComponent(p.category)}#shop">${escapeHtml(p.category)}</a>`;
    }

    // Build media list from product_media table + fallback cover image_url
    const collected = [];
    if (Array.isArray(media) && media.length) {
      media.forEach((m) => collected.push(m));
    }
    if (p.image_url && !collected.some((m) => m.media_type === 'image')) {
      collected.unshift({ media_type: 'image', url: p.image_url });
    }
    activeMediaList = collected;
    activeMediaIdx = 0;
    renderGallery();

    metaTagsEl.innerHTML = '';
    const isNew = (p.condition || '').toLowerCase().includes('new');
    const condBadge = `<span class="prod-pill ${isNew ? 'new' : 'refurb'}">${escapeHtml(p.condition || 'Brand New')}</span>`;
    const isCod = Number(p.cod_available ?? 1) === 1;
    const codBadge = `<span class="prod-pill ${isCod ? 'new' : 'prepaid'}">${isCod ? 'Cash on Delivery Available' : 'Prepaid Online Only'}</span>`;
    const isFreeShip = Number(p.free_shipping || 0) === 1;
    const freeShipBadge = isFreeShip ? '<span class="prod-pill new">Free Delivery</span>' : '';
    metaTagsEl.innerHTML = `${condBadge}${codBadge}${freeShipBadge}<span class="prod-pill discount">${escapeHtml(p.category)}</span>`;

    titleEl.textContent = p.name;

    const brandPart = p.brand ? `Brand: <strong>${escapeHtml(p.brand)}</strong> &bull; ` : '';
    const sellerPart =
      p.seller_id && p.seller_name
        ? `Sold by: <strong>${escapeHtml(p.seller_name)}</strong>${seller?.area ? ` (${escapeHtml(seller.area)})` : ''} • Verified Shop Partner`
        : 'Sold & Fulfilled by: <strong>Galaxy Reboot Direct</strong> (Haringhata / Kalyani)';
    brandSellerEl.innerHTML = `${brandPart}${sellerPart}`;

    priceEl.textContent = formatINR(p.price);
    const hasMrp = Number(p.mrp) > Number(p.price);
    if (hasMrp) {
      const pct = Math.round(((p.mrp - p.price) / p.mrp) * 100);
      const saved = Number(p.mrp) - Number(p.price);
      mrpRowEl.innerHTML = `<span class="product-mrp" style="font-size:1.05rem;">M.R.P.: ${formatINR(p.mrp)}</span> <span class="pdp-save-pill">${pct}% OFF (Save ${formatINR(saved)})</span>`;
    } else {
      mrpRowEl.innerHTML = '';
    }

    const stockNum = Number(p.stock) || 0;
    const stockBadge =
      stockNum === 0
        ? '<span class="stock-dot out">Out of Stock</span>'
        : stockNum <= 3
          ? `<span class="stock-dot low">Hurry! Only ${stockNum} left in stock</span>`
          : `<span class="stock-dot in">In Stock (${stockNum} ready to dispatch)</span>`;
    trustStripEl.innerHTML = `
      <div>${stockBadge}</div>
      <div>🛡 <strong>${escapeHtml(p.warranty || 'Warranty Included')}</strong></div>
      <div>🚚 <strong>Pan-India Tracked Delivery</strong> &amp; Local Same-Day Delivery</div>
      <div>🔧 <strong>Optional Doorstep Fitting</strong> in Kalyani, Haringhata &amp; Kolkata</div>
    `;

    qty = stockNum > 0 ? 1 : 0;
    qtyValEl.textContent = String(qty);
    const soldOut = stockNum === 0;
    [addBtn, buyBtn, mobileAddBtn, mobileBuyBtn].forEach((b) => {
      if (!b) return;
      b.disabled = soldOut;
    });
    if (soldOut) {
      if (addBtn) addBtn.textContent = 'Currently Sold Out';
      if (buyBtn) buyBtn.textContent = 'Out of Stock';
      if (mobileAddBtn) mobileAddBtn.textContent = 'Sold Out';
      if (mobileBuyBtn) mobileBuyBtn.textContent = 'Out of Stock';
    }

    let highlights = [];
    try {
      const parsed = JSON.parse(p.highlights_json || '[]');
      if (Array.isArray(parsed)) highlights = parsed;
    } catch {}
    if (highlights.length && highlightsBoxEl && highlightsListEl) {
      highlightsBoxEl.hidden = false;
      highlightsListEl.innerHTML = '';
      highlights.forEach((line) => {
        const li = document.createElement('li');
        li.textContent = line;
        highlightsListEl.appendChild(li);
      });
    } else if (highlightsBoxEl) {
      highlightsBoxEl.hidden = true;
    }

    descEl.textContent = p.description || '';

    // Galaxy Reboot Direct only: show variant/wattage/size request box (never for partner sellers)
    if (specBoxEl) {
      if (p.seller_id) {
        specBoxEl.hidden = true;
        if (specInputEl) specInputEl.value = '';
      } else {
        specBoxEl.hidden = false;
        if (specChipsEl) {
          specChipsEl.innerHTML = '';
          const rawTokens = [];
          const scanText = `${p.name || ''} ${highlights.join(' ')}`;
          const matches = scanText.match(/\b(?:\d+(?:\.\d+)?\s*(?:W|Wh|MHz|Hz|GB|TB|Pin|"|in|V)|Core\s*i[3579]|Ryzen\s*[3579]|OLED|IPS|HD|FHD|QHD)\b(?:\s*\/\s*\b(?:\d+(?:\.\d+)?\s*(?:W|Wh|MHz|Hz|GB|TB|Pin|"|in|V)|Core\s*i[3579]|Ryzen\s*[3579]|OLED|IPS|HD|FHD|QHD)\b)+/gi) || [];
          matches.forEach((group) => {
            group.split('/').forEach((part) => {
              const clean = part.trim();
              if (clean && !rawTokens.includes(clean) && rawTokens.length < 6) rawTokens.push(clean);
            });
          });
          rawTokens.forEach((tok) => {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'btn btn-ghost btn-sm';
            chip.style.cssText = 'padding:4px 9px;font-size:0.75rem;border-color:rgba(56,189,248,0.35);';
            chip.textContent = `Need: ${tok}`;
            chip.addEventListener('click', () => {
              if (!specInputEl) return;
              const cur = specInputEl.value.trim();
              specInputEl.value = cur && !cur.includes(tok) ? `${cur}, ${tok}` : (cur || `Need exact ${tok}`);
              specInputEl.focus();
            });
            specChipsEl.appendChild(chip);
          });
        }
      }
    }

    renderRatings(summary, reviews);
    renderRelated(related);

    loadingEl.hidden = true;
    contentEl.hidden = false;
    if (mobileBarEl) mobileBarEl.hidden = false;
  }

  qtyMinusBtn?.addEventListener('click', () => {
    if (!activeProduct || qty <= 1) return;
    qty -= 1;
    qtyValEl.textContent = String(qty);
  });
  qtyPlusBtn?.addEventListener('click', () => {
    if (!activeProduct) return;
    const maxStock = Number(activeProduct.stock) || 1;
    if (qty >= maxStock) return showToast(`Maximum available stock (${maxStock}) selected.`);
    qty += 1;
    qtyValEl.textContent = String(qty);
  });

  function triggerAdd(openDrawer) {
    if (!activeProduct) return;
    const specNote = !activeProduct.seller_id && specInputEl ? specInputEl.value.trim() : '';
    addToCart({ ...activeProduct, spec_note: specNote }, openDrawer, Math.max(1, qty));
  }
  addBtn?.addEventListener('click', () => triggerAdd(false));
  buyBtn?.addEventListener('click', () => triggerAdd(true));
  mobileAddBtn?.addEventListener('click', () => triggerAdd(false));
  mobileBuyBtn?.addEventListener('click', () => triggerAdd(true));

  async function updatePinCheck() {
    const pin = String(pinInputEl?.value || '').trim();
    if (!/^\d{6}$/.test(pin)) {
      pinResultEl.style.color = '#fca5a5';
      pinResultEl.textContent = 'Enter a valid 6-digit Indian PIN code (e.g. 741249).';
      return;
    }
    pinResultEl.style.color = '#cbd5e1';
    pinResultEl.textContent = `Checking delivery availability for PIN ${pin}...`;
    try {
      const res = await fetch('/api/shipping-quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: activeProduct
            ? [{
                id: activeProduct.id,
                category: activeProduct.category,
                price: activeProduct.price,
                weight_kg: Number(activeProduct.weight_kg || 0),
                free_shipping: Number(activeProduct.free_shipping || 0),
                qty
              }]
            : [],
          pincode: pin,
          deliveryMode: 'Standard Delivery',
          paymentMethod: 'UPI / Instant QR'
        })
      });
      const data = await res.json();
      if (res.ok && data.ok && data.quote) {
        const q = data.quote;
        const stdLabel = q.standardPrepaidTotal === 0 ? 'FREE Standard Delivery' : `Standard Delivery ₹${q.standardPrepaidTotal}`;
        const codPart = Number(activeProduct?.cod_available ?? 1) === 1 ? ` (COD ₹${q.standardCodTotal})` : ' (Prepaid Only)';
        if (q.sameDayEligible) {
          pinResultEl.style.color = '#6ee7b7';
          pinResultEl.textContent = `⚡ Eligible for Same-Day Express (₹${q.sameDayPrepaidTotal}) • ${stdLabel}${codPart}`;
        } else {
          pinResultEl.style.color = '#7dd3fc';
          pinResultEl.textContent = `📦 Delivery to ${pin}: ${stdLabel}${codPart} in 2–5 business days`;
        }
        return;
      }
    } catch {}
    if (isNearbyPincode(pin)) {
      pinResultEl.style.color = '#6ee7b7';
      pinResultEl.textContent = `⚡ PIN ${pin} is eligible for Same-Day Bike Delivery + Optional Doorstep Fitting!`;
    } else {
      pinResultEl.style.color = '#7dd3fc';
      pinResultEl.textContent = `📦 Tracked Pan-India Delivery to ${pin} (2–5 business days).`;
    }
  }
  pinBtnEl?.addEventListener('click', updatePinCheck);
  pinInputEl?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      updatePinCheck();
    }
  });

  reviewForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!activeProduct) return;
    requireCustomerAuth('Please sign in to post a verified product review.', async () => {
      const btn = reviewForm.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      try {
        const res = await fetch('/api/product-reviews', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            product_id: activeProduct.id,
            rating: Number(document.getElementById('pdp-rev-rating').value),
            title: document.getElementById('pdp-rev-title').value.trim(),
            review_text: document.getElementById('pdp-rev-text').value.trim()
          })
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          showToast(data.error || 'Could not submit review.');
          return;
        }
        reviewForm.reset();
        renderRatings(data.ratingSummary, data.reviews);
        showToast(data.verified_purchase ? 'Verified Purchase review published!' : 'Review published!');
      } catch {
        showToast('Network error submitting review.');
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  });

  async function initProductPage() {
    if (!productId) {
      window.location.href = './index.html#shop';
      return;
    }
    try {
      const res = await fetch(`/api/products?id=${productId}`, { credentials: 'same-origin' });
      const data = await res.json();
      if (res.ok && data.ok && data.product) {
        if (typeof bridge.setRazorpayEnabled === 'function') {
          bridge.setRazorpayEnabled(data.razorpayEnabled);
        }
        renderProductDetails(
          data.product,
          data.media || [],
          data.seller || null,
          data.ratingSummary || { average: 0, total: 0, counts: {} },
          data.reviews || [],
          data.relatedProducts || []
        );
        return;
      }
    } catch {}

    // Offline / starter fallback lookup
    const fb = (fallbackProducts || []).find((x) => Number(x.id) === productId);
    if (fb) {
      renderProductDetails(fb, [], null, { average: 0, total: 0, counts: {} }, [], fallbackProducts.filter((x) => x.id !== productId));
      return;
    }

    loadingEl.textContent = 'Product not found or removed. Returning to Electronics Store...';
    setTimeout(() => {
      window.location.href = './index.html#shop';
    }, 1800);
  }

  document.getElementById('pdp-mobile-track-btn')?.addEventListener('click', () => {
    document.getElementById('mobile-drawer')?.classList.remove('open');
    document.getElementById('menu-toggle')?.setAttribute('aria-expanded', 'false');
    document.getElementById('open-track-btn')?.click();
  });

  initProductPage();
});
