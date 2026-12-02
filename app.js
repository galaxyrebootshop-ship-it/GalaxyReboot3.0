// Easy-to-edit links for your profiles & Google Maps shop pin
const BUSINESS_CONFIG = {
  name: 'Galaxy Reboot',
  phoneDisplay: '+91 89185 52814',
  phoneRaw: '918918552814',
  email: 'galaxy.reboot.shop@gmail.com',
  shopAddress: 'Galaxy Reboot, Ayespur, Beside Shiv Mandir, P.O- Narayanpur, Haringhata, Nadia, West Bengal - 741249 (Ph: +91 89185 52814)',
  instagramUrl: 'https://www.instagram.com/galaxy_reboot/',
  facebookUrl: 'https://www.facebook.com/profile.php?id=61590360587075',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Kalyani+West+Bengal', // Replace with your exact shop pin URL
  openHourIST: 9,  // 9 am
  closeHourIST: 23 // 11 PM
};

const INSPECTOR_DETAILS = {
  thermal:
    '<strong>Full PC / Laptop Servicing:</strong> Includes full dusting, internal dusting &amp; cleaning, cooling fan lubrication, ports cleaning, internal connectors cleaning, and fresh thermal paste.',
  upgrades:
    '<strong>Parts &amp; Assembly:</strong> Doorstep SSD, RAM, battery &amp; keyboard swaps for laptops—plus CPU, RAM, SMPS &amp; cooling fan changes or full desktop assembly.',
  windows:
    '<strong>Windows OS + Free Software:</strong> Fresh Windows installation &amp; setup (Windows PCs/laptops only, not Mac) at an affordable extra fee—with <strong>MS Office &amp; essential softwares FREE</strong>.',
  pickup:
    '<strong>Chip-Level &amp; ₹0 Visit Policy:</strong> Complex board/IC issues go safely to our specialist lab with upfront quotes. ₹300 visit fee is <strong>100% waived</strong> when you take service.'
};

const SERVICE_CATALOG = {
  laptop: [
    {
      title: 'Full Laptop Service (Dusting, Ports & Thermal Paste)',
      mode: 'doorstep',
      modeLabel: 'Done at Your Home',
      desc: 'Complete internal dusting & cleaning, USB/HDMI/charging ports cleaning, internal connectors cleaning, fan lubrication, and fresh thermal paste change.',
      note: 'Stops overheating & fan noise',
      icon: 'fan'
    },
    {
      title: 'SSD, RAM, Battery & Keyboard Change',
      mode: 'doorstep',
      modeLabel: 'Done at Your Home',
      desc: 'Fast doorstep swaps for slow hard drives (SSD upgrade), RAM modules, weak/swollen batteries, and non-working keyboards.',
      note: 'Same-day upgrade at your table',
      icon: 'chip'
    },
    {
      title: 'Windows OS Install + Free MS Office',
      mode: 'doorstep',
      modeLabel: 'Windows Only (Not Mac)',
      desc: 'Clean Windows reinstallation & driver setup at a budget-friendly extra charge—MS Office &amp; other available essential softwares included FREE.',
      note: 'MS Office & softwares free with OS',
      icon: 'windows'
    },
    {
      title: 'Motherboard / Chip-Level Lab Repair',
      mode: 'pickup',
      modeLabel: 'Safe Pick-Up & Lab',
      desc: 'No power, dead board, display IC, or liquid spill? We safely pick up your laptop for our specialist chip-level technician team with upfront estimate.',
      note: 'Bill approved before repair',
      icon: 'board'
    }
  ],
  desktop: [
    {
      title: 'Full Desktop PC Service & Connectors Cleaning',
      mode: 'doorstep',
      modeLabel: 'Done at Your Home',
      desc: 'Thorough cabinet & internal dusting, motherboard connectors cleaning, ports cleaning, fan lubrication, thermal paste change, and neat airflow routing.',
      note: 'Cooler, quieter desktop',
      icon: 'fan'
    },
    {
      title: 'CPU, RAM, Fan & Part Replacements',
      mode: 'doorstep',
      modeLabel: 'Done at Your Home',
      desc: 'On-site replacement or upgrade for desktop CPUs, RAM, cooling fans, SSD/HDD storage, and SMPS power supplies—tested right in front of you.',
      note: 'Parts swapped on-site',
      icon: 'cpu'
    },
    {
      title: 'Custom Desktop PC Assembly & Windows Setup',
      mode: 'doorstep',
      modeLabel: 'Done at Your Home',
      desc: 'Full desktop assembly from components, clean cable setup, plus optional Windows OS installation with FREE MS Office &amp; essential softwares.',
      note: 'Home, student & office PCs',
      icon: 'desktop'
    },
    {
      title: 'Board / Power Rail Lab Diagnosis',
      mode: 'pickup',
      modeLabel: 'Safe Pick-Up & Lab',
      desc: 'Deep motherboard or root-level hardware fault? Picked up safely for lab repair by our chip-level technicians—you approve the bill first.',
      note: 'Transparent lab billing',
      icon: 'board'
    }
  ],
  windows: [
    {
      title: 'Fresh Windows OS Reinstallation (Windows Only)',
      mode: 'doorstep',
      modeLabel: 'Affordable Add-On',
      desc: 'Slow, corrupted, or virus-hit Windows? Clean Windows OS installation with proper drivers and optimization. Available for Windows laptops & desktops only (not Mac).',
      note: 'Not available for macOS',
      icon: 'windows'
    },
    {
      title: 'MS Office Included FREE with OS Setup',
      mode: 'doorstep',
      modeLabel: 'FREE with OS / Service',
      desc: 'Whenever you get Windows OS installed, Microsoft Office (Word, Excel, PowerPoint) is installed and configured at zero extra software cost.',
      note: '₹0 extra for MS Office',
      icon: 'chip'
    },
    {
      title: 'Essential Softwares Pack (Free of Cost)',
      mode: 'doorstep',
      modeLabel: 'Included Free',
      desc: 'Need everyday utilities, PDF tools, browsers, media players, or available work software? Whatever is available in our toolkit is installed free with your service.',
      note: 'Available softwares included free',
      icon: 'desktop'
    },
    {
      title: 'SSD Upgrade + Windows + Office Combo',
      mode: 'doorstep',
      modeLabel: 'Best Value Combo',
      desc: 'Upgrade an old sluggish PC to a fast SSD and get fresh Windows + FREE MS Office &amp; essential softwares—feels faster than new.',
      note: '10x faster boot & apps',
      icon: 'wrench'
    }
  ],
  printer: [
    {
      title: 'Printer Query & Troubleshooting Support',
      mode: 'pickup',
      modeLabel: 'Secondary • Not Doorstep',
      desc: 'Our main specialty is Laptops &amp; Desktops, so printer service is not done at your home. Share your printer issue via WhatsApp or bring it to our Kalyani shop.',
      note: 'Send photo/video on WhatsApp first',
      icon: 'printer'
    },
    {
      title: 'Workshop Checkup & Common Printer Fix',
      mode: 'pickup',
      modeLabel: 'Workshop / Pick-Up Query',
      desc: 'If you have a paper jam, roller cleaning, ink-tank issue, or setup question, contact us first so we can guide you or arrange workshop service.',
      note: 'Handled by query / appointment',
      icon: 'wrench'
    }
  ]
};

const ICONS = {
  fan: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12c-1.5-2.5-1-6 1.5-7.5S19 5 18 8c-.6 1.8-2.6 2.8-6 4Z"/><path d="M12 12c2.5-1.5 6-1 7.5 1.5S19 19 16 18c-1.8-.6-2.8-2.6-4-6Z"/><path d="M12 12c1.5 2.5 1 6-1.5 7.5S5 19 6 16c.6-1.8 2.6-2.8 6-4Z"/><path d="M12 12c-2.5 1.5-6 1-7.5-1.5S5 5 8 6c1.8.6 2.8 2.6 4 6Z"/><circle cx="12" cy="12" r="1.5"/></svg>',
  chip: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/></svg>',
  windows: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/></svg>',
  board: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 7h4v4H7z"/><path d="M15 7h2v6h-2z"/><path d="M7 15h6v2H7z"/></svg>',
  cpu: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 9h6v6H9z"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/></svg>',
  desktop: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>',
  printer: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
  wrench: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>'
};

// 1. Live IST Open Status
function updateLiveStatus() {
  const pill = document.getElementById('live-status-pill');
  const textEl = document.getElementById('live-status-text');
  if (!pill || !textEl) return;

  try {
    const now = new Date();
    const istParts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      minute: 'numeric',
      hour12: false
    }).formatToParts(now);

    const hour = Number(istParts.find((p) => p.type === 'hour')?.value || 12);
    const minute = Number(istParts.find((p) => p.type === 'minute')?.value || 0);
    const decimalHour = hour + minute / 60;

    const isOpen =
      decimalHour >= BUSINESS_CONFIG.openHourIST &&
      decimalHour <= BUSINESS_CONFIG.closeHourIST;

    if (isOpen) {
      pill.classList.remove('after-hours');
      textEl.textContent = 'Open Now • Daily 8:30 AM – 11:30 PM (IST)';
    } else {
      pill.classList.add('after-hours');
      textEl.textContent = 'After Hours • Book Now for 8:30 AM Morning Slot';
    }
  } catch {
    textEl.textContent = 'Open Daily • 8:30 AM – 11:30 PM';
  }
}

// 2. Render Service Tabs
function renderServices(category) {
  const grid = document.getElementById('services-grid');
  if (!grid) return;

  const items = SERVICE_CATALOG[category] || SERVICE_CATALOG.laptop;
  grid.innerHTML = items
    .map(
      (item) => `
      <article class="service-card">
        <div>
          <div class="service-card-top">
            <div class="service-icon-box">${ICONS[item.icon] || ICONS.wrench}</div>
            <span class="mode-pill ${item.mode === 'doorstep' ? 'doorstep' : 'pickup'}">
              ${item.modeLabel}
            </span>
          </div>
          <h4 style="margin-top: 16px;">${item.title}</h4>
          <p>${item.desc}</p>
        </div>
        <div class="service-card-footer">
          <span class="service-note">${item.note}</span>
          <button
            type="button"
            class="btn btn-ghost btn-sm book-service-btn"
            data-category="${category}"
            data-service="${item.title}"
          >
            Book →
          </button>
        </div>
      </article>
    `
    )
    .join('');

  grid.querySelectorAll('.book-service-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-category');
      const svc = btn.getAttribute('data-service');
      prefillBooking({ category: cat, service: svc });
    });
  });
}

function prefillBooking({ category, service, area }) {
  const deviceSelect = document.getElementById('device-type');
  const serviceSelect = document.getElementById('service-needed');
  const areaSelect = document.getElementById('service-area');
  const notesField = document.getElementById('issue-notes');

  if (category && deviceSelect) {
    const mapCat = {
      laptop: 'Laptop',
      desktop: 'Desktop PC',
      windows: 'Laptop / Desktop (Windows OS)',
      printer: 'Printer (Query / Workshop)'
    };
    deviceSelect.value = mapCat[category] || 'Laptop';
  }

  if (service && serviceSelect) {
    const lower = service.toLowerCase();
    if (lower.includes('thermal') || lower.includes('dusting') || lower.includes('connectors')) {
      serviceSelect.value = 'Full PC/Laptop Service (Dusting, Ports, Connectors, Thermal Paste)';
    } else if (lower.includes('windows') || lower.includes('office') || lower.includes('software')) {
      serviceSelect.value = 'Windows OS Install + FREE MS Office & Software (Windows Only)';
    } else if (lower.includes('ssd') || lower.includes('ram') || lower.includes('cpu') || lower.includes('battery') || lower.includes('assembly')) {
      serviceSelect.value = 'Parts Upgrade / Replacement / PC Assembly';
    } else if (lower.includes('chip') || lower.includes('board')) {
      serviceSelect.value = 'Chip-Level / Motherboard Lab Repair (Pick-Up)';
    } else if (lower.includes('printer')) {
      serviceSelect.value = 'Printer Query (Workshop / Consultation)';
    }
  }

  if (area && areaSelect) {
    for (const opt of areaSelect.options) {
      if (opt.value.toLowerCase().includes(area.toLowerCase())) {
        areaSelect.value = opt.value;
        break;
      }
    }
  }

  if (service && notesField && (!notesField.value.trim() || notesField.value.startsWith('Interested in:'))) {
    notesField.value = `Interested in: ${service}`;
  }

  const bookingEl = document.getElementById('book');
  if (bookingEl) {
    bookingEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  showToast('Selected in booking form below!');
}

// 3. Toast Helper
let toastTimer;
function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}

// 4. Galaxy-Circuit Interactive Canvas Background
function initGalaxyCanvas() {
  const canvas = document.getElementById('galaxy-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = 0;
  let height = 0;
  let particles = [];
  const mouse = { x: -9999, y: -9999 };

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    const count = Math.min(68, Math.max(28, Math.floor((width * height) / 26000)));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: Math.random() * 1.8 + 0.8
    }));
  }

  window.addEventListener('resize', resize);
  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });

  resize();

  function draw() {
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (!prefersReduced) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(125, 211, 252, 0.58)';
      ctx.fill();

      for (let j = i + 1; j < particles.length; j++) {
        const q = particles[j];
        const dx = p.x - q.x;
        const dy = p.y - q.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 135) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = `rgba(67, 133, 198, ${(1 - dist / 135) * 0.22})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      const mdx = p.x - mouse.x;
      const mdy = p.y - mouse.y;
      const mdist = Math.hypot(mdx, mdy);
      if (mdist < 160) {
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(mouse.x, mouse.y);
        ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - mdist / 160) * 0.35})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    if (!prefersReduced) {
      requestAnimationFrame(draw);
    }
  }

  draw();
}

// 5. Scroll Reveal Observer
function initRevealObserver() {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('in-view'));
    return;
  }

  function revealVisibleOrAbove() {
    const vh = window.innerHeight || 800;
    els.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.95) {
        el.classList.add('in-view');
      }
    });
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08 }
  );
  els.forEach((el) => observer.observe(el));

  window.addEventListener('hashchange', () => setTimeout(revealVisibleOrAbove, 60));
  window.addEventListener('scroll', revealVisibleOrAbove, { passive: true });
  revealVisibleOrAbove();
}

// 6. Interactive Hero Console Inspector
function initHeroInspector() {
  const items = document.querySelectorAll('.diag-item[data-inspect]');
  const box = document.getElementById('inspector-detail-box');
  if (!items.length || !box) return;

  items.forEach((item) => {
    item.addEventListener('click', () => {
      items.forEach((i) => i.classList.remove('active'));
      item.classList.add('active');
      const key = item.getAttribute('data-inspect');
      if (INSPECTOR_DETAILS[key]) {
        box.innerHTML = INSPECTOR_DETAILS[key];
      }
    });
  });
}

// 7. Interactive Before/After Full PC Service Simulator
function initServiceSimulator() {
  const card = document.getElementById('simulator-card');
  const buttons = document.querySelectorAll('.sim-btn[data-state]');
  const tempEl = document.getElementById('sim-temp');
  const fanEl = document.getElementById('sim-fan');
  const airflowEl = document.getElementById('sim-airflow');
  const statusLabel = document.getElementById('sim-status-label');
  const dustGroup = document.getElementById('sim-dust-layer');
  const pasteGlow = document.getElementById('sim-paste-glow');
  const fanSpin = document.getElementById('sim-fan-spin');

  if (!card || !buttons.length) return;

  function applyState(state) {
    card.setAttribute('data-mode', state);
    buttons.forEach((btn) => {
      const isMatch = btn.getAttribute('data-state') === state;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-pressed', String(isMatch));
    });

    if (state === 'before') {
      if (tempEl) tempEl.textContent = '92°C';
      if (fanEl) fanEl.textContent = '4,900 RPM';
      if (airflowEl) airflowEl.textContent = '34%';
      if (statusLabel) {
        statusLabel.textContent = 'DUST CLOGGED • DRY PASTE • THERMAL THROTTLING';
        statusLabel.style.color = '#fca5a5';
      }
      if (dustGroup) dustGroup.style.opacity = '0.92';
      if (pasteGlow) pasteGlow.setAttribute('fill', '#64748b');
      if (fanSpin) fanSpin.setAttribute('dur', '0.9s');
    } else {
      if (tempEl) tempEl.textContent = '56°C';
      if (fanEl) fanEl.textContent = '2,150 RPM';
      if (airflowEl) airflowEl.textContent = '98%';
      if (statusLabel) {
        statusLabel.textContent = 'CLEAN PORTS & CONNECTORS • FRESH THERMAL PASTE';
        statusLabel.style.color = '#6ee7b7';
      }
      if (dustGroup) dustGroup.style.opacity = '0.05';
      if (pasteGlow) pasteGlow.setAttribute('fill', '#38bdf8');
      if (fanSpin) fanSpin.setAttribute('dur', '4.2s');
    }
  }

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => applyState(btn.getAttribute('data-state')));
  });

  applyState('after');
}

// 8. Interactive Custom Service Bundle Builder
function initBundleBuilder() {
  const tiles = document.querySelectorAll('.bundle-tile');
  const bonusBanner = document.getElementById('bundle-bonus-banner');
  const summaryText = document.getElementById('bundle-summary-text');
  const applyBtn = document.getElementById('apply-bundle-btn');
  if (!tiles.length || !summaryText) return;

  function getSelected() {
    return Array.from(tiles)
      .filter((t) => t.classList.contains('selected'))
      .map((t) => ({
        id: t.getAttribute('data-bundle-id'),
        label: t.getAttribute('data-bundle-label')
      }));
  }

  function updateSummary() {
    const selected = getSelected();
    const hasWindows = selected.some((s) => s.id === 'windows-os');
    const hasPrinter = selected.some((s) => s.id === 'printer-query');

    if (bonusBanner) {
      bonusBanner.classList.toggle('visible', hasWindows);
    }

    if (!selected.length) {
      summaryText.textContent = 'Tap 1 or more services above to build your custom plan.';
      return;
    }

    const labels = selected.map((s) => s.label).join(' + ');
    let note = 'Visit fee: ₹0 (waived with service)';
    if (hasPrinter && selected.length === 1) {
      note = 'Printer queries are handled via WhatsApp / Kalyani workshop (not doorstep)';
    } else if (hasWindows) {
      note = 'Includes FREE MS Office + essential softwares with Windows OS install';
    }
    summaryText.innerHTML = `<strong>Selected:</strong> ${labels} &bull; <span style="color:#6ee7b7;">${note}</span>`;
  }

  tiles.forEach((tile) => {
    tile.addEventListener('click', () => {
      const selected = tile.classList.toggle('selected');
      tile.setAttribute('aria-pressed', String(selected));
      const checkEl = tile.querySelector('.bundle-check');
      if (checkEl) checkEl.textContent = selected ? '✓' : '';
      updateSummary();
    });
  });

  if (applyBtn) {
    applyBtn.addEventListener('click', () => {
      const selected = getSelected();
      if (!selected.length) {
        showToast('Tap at least one service tile first!');
        return;
      }
      const notesField = document.getElementById('issue-notes');
      const serviceSelect = document.getElementById('service-needed');
      const labels = selected.map((s) => s.label);
      const hasWindows = selected.some((s) => s.id === 'windows-os');
      const extra = hasWindows ? ' (with FREE MS Office & essential softwares)' : '';

      if (notesField) {
        notesField.value = `Interested in: ${labels.join(', ')}${extra}`;
      }
      if (serviceSelect) {
        if (hasWindows) {
          serviceSelect.value = 'Windows OS Install + FREE MS Office & Software (Windows Only)';
        } else if (selected.some((s) => s.id === 'full-service')) {
          serviceSelect.value = 'Full PC/Laptop Service (Dusting, Ports, Connectors, Thermal Paste)';
        } else if (selected.some((s) => s.id === 'parts-upgrade')) {
          serviceSelect.value = 'Parts Upgrade / Replacement / PC Assembly';
        } else if (selected.some((s) => s.id === 'chip-level')) {
          serviceSelect.value = 'Chip-Level / Motherboard Lab Repair (Pick-Up)';
        } else if (selected.some((s) => s.id === 'printer-query')) {
          serviceSelect.value = 'Printer Query (Workshop / Consultation)';
        }
      }

      document.getElementById('booking-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      showToast('Custom bundle added to your booking form!');
    });
  }

  updateSummary();
}

// 9. Initialize All Interactions
document.addEventListener('DOMContentLoaded', () => {
  updateLiveStatus();
  setInterval(updateLiveStatus, 60000);

  initGalaxyCanvas();
  initRevealObserver();
  initHeroInspector();
  initServiceSimulator();
  initBundleBuilder();
  renderServices('laptop');

  // Populate configurable social/map links
  const igLink = document.getElementById('social-instagram');
  const fbLink = document.getElementById('social-facebook');
  const mapLink = document.getElementById('shop-maps-link');
  if (igLink) igLink.href = BUSINESS_CONFIG.instagramUrl;
  if (fbLink) fbLink.href = BUSINESS_CONFIG.facebookUrl;
  if (mapLink) mapLink.href = BUSINESS_CONFIG.mapsUrl;

  // Navbar scroll effect & mobile menu
  const navbar = document.getElementById('navbar');
  window.addEventListener('scroll', () => {
    if (navbar) {
      navbar.classList.toggle('scrolled', window.scrollY > 24);
    }
  });

  const menuToggle = document.getElementById('menu-toggle');
  const mobileDrawer = document.getElementById('mobile-drawer');
  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener('click', () => {
      const open = mobileDrawer.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(open));
    });
    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileDrawer.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Service category tab switching
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      renderServices(btn.getAttribute('data-tab'));
    });
  });

  // Coverage area chip click -> prefill booking area
  document.querySelectorAll('.area-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const area = chip.getAttribute('data-area');
      prefillBooking({ area });
    });
  });

  // FAQ accordion
  document.querySelectorAll('.faq-item').forEach((item) => {
    const trigger = item.querySelector('.faq-trigger');
    const body = item.querySelector('.faq-body');
    if (!trigger || !body) return;
    trigger.setAttribute('aria-expanded', 'false');

    trigger.addEventListener('click', () => {
      const isOpen = item.classList.toggle('open');
      trigger.setAttribute('aria-expanded', String(isOpen));
      body.style.maxHeight = isOpen ? `${body.scrollHeight}px` : '0px';
    });
  });

  // Copy phone number button
  const copyBtn = document.getElementById('copy-phone-btn');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText('8918552814');
        showToast('Phone number 8918552814 copied!');
      } catch {
        showToast('Call or WhatsApp: +91 89185 52814');
      }
    });
  }

  // Booking Form -> WhatsApp & Email Handlers
  const form = document.getElementById('booking-form');
  const emailBtn = document.getElementById('send-email-btn');

   // Courier Pickup & Drop Panel Logic
  const courierPanel = document.getElementById('courier-panel');
  const courierPackagingEl = document.getElementById('courier-packaging');
  const courierGuidanceEl = document.getElementById('courier-guidance');
  const courierPincodeWrap = document.getElementById('courier-pincode-wrap');
  const shopAddressPreview = document.getElementById('shop-address-preview');
  const copyAddressBtn = document.getElementById('copy-shop-address-btn');

  if (shopAddressPreview) {
    shopAddressPreview.textContent = BUSINESS_CONFIG.shopAddress;
  }

  function updateCourierGuidance() {
    if (!courierPackagingEl || !courierGuidanceEl) return;
    const val = courierPackagingEl.value;

    if (val.startsWith('Self-Packed')) {
      if (courierPincodeWrap) courierPincodeWrap.hidden = false;
      courierGuidanceEl.innerHTML =
        '<strong>How it works:</strong> Pack your powered-off laptop/part snugly in a sturdy box with bubble wrap. Enter your Pin Code above and send this booking on WhatsApp—we will check the Shiprocket rate, share a <strong>Prepaid UPI link</strong>, and schedule pickup from your home.';
    } else if (val.includes('Same-Day Bike Pickup')) {
      if (courierPincodeWrap) courierPincodeWrap.hidden = false;
      courierGuidanceEl.innerHTML =
        '<strong>How it works:</strong> Keep your laptop powered off inside a <strong>padded laptop bag/backpack</strong> (no box needed). Send this booking on WhatsApp and we will arrange a direct bike pickup after prepaid UPI confirmation.<br/><br/>' +
        '<em>Prefer booking bike delivery yourself?</em> Copy our shop address below and book via <a href="https://quick.shiprocket.in/" target="_blank" rel="noopener">Shiprocket Quick →</a>, then share the tracking link on WhatsApp.';
    } else {
      if (courierPincodeWrap) courierPincodeWrap.hidden = true;
      courierGuidanceEl.innerHTML =
        '<strong>DTDC Counter Instructions (No Packing Material Needed):</strong><br/>' +
        '1. Power off your device and keep charger/accessories separate.<br/>' +
        '2. Visit your nearest <strong>DTDC branch</strong> and tell the counter:<br/>' +
        '<em>"I want to send a fragile laptop/computer part to Haringhata / Kalyani, Nadia, WB (741249). I don\'t have packing material—please pack it securely in a box with bubble wrap and book it as <strong>Fragile (Prepaid)</strong> to Galaxy Reboot."</em><br/>' +
        '3. Send a photo of the DTDC tracking receipt to <strong>+91 89185 52814</strong> on WhatsApp. After repair, we return it via Shiprocket (Prepaid or COD).';
    }
  }

  document.querySelectorAll('input[name="visit-mode"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      const isCourier = radio.checked && radio.value === 'Courier Pickup & Drop';
      if (courierPanel) courierPanel.hidden = !isCourier;
    });
  });

  if (courierPackagingEl) {
    courierPackagingEl.addEventListener('change', updateCourierGuidance);
    updateCourierGuidance();
  }

  if (copyAddressBtn) {
    copyAddressBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(BUSINESS_CONFIG.shopAddress);
        showToast('Shop address copied!');
      } catch {
        showToast(BUSINESS_CONFIG.shopAddress);
      }
    });
  }

  function buildBookingSummary() {
    const name = document.getElementById('customer-name')?.value.trim() || 'Customer';
    const phone = document.getElementById('customer-phone')?.value.trim() || 'Not provided';
    const area = document.getElementById('service-area')?.value || 'Kalyani / Kolkata';
    const device = document.getElementById('device-type')?.value || 'Laptop';
    const service = document.getElementById('service-needed')?.value || 'Full PC/Laptop Service';
    const visitMode =
      document.querySelector('input[name="visit-mode"]:checked')?.value || 'Home Doorstep Visit';
    const notes = document.getElementById('issue-notes')?.value.trim() || 'Please contact me to confirm.';

    let courierDetails = '';
    if (visitMode === 'Courier Pickup & Drop') {
      const packChoice = courierPackagingEl?.value || 'Self-Packed';
      const pincode = document.getElementById('courier-pincode')?.value.trim() || 'Not provided';
      const returnPay = document.getElementById('return-payment')?.value || 'Prepaid (UPI)';
      courierDetails =
        `• Courier Option: ${packChoice}\n` +
        `• Pickup Pin Code: ${pincode}\n` +
        `• Return Payment: ${returnPay}\n`;
    }

    return (
      `Hello Galaxy Reboot! I would like to book a service:\n\n` +
      `• Name: ${name}\n` +
      `• Phone: ${phone}\n` +
      `• Area: ${area}\n` +
      `• Visit Type: ${visitMode}\n` +
      courierDetails +
      `• Device: ${device}\n` +
      `• Service Needed: ${service}\n` +
      `• Details / Bundle: ${notes}\n\n` +
      `(Understood: ₹300 inspection charge applies only if no service/repair is done, and is waived if I proceed.)`
    );
  }

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const nameInput = document.getElementById('customer-name');
      const phoneInput = document.getElementById('customer-phone');
      if (!nameInput.value.trim() || !phoneInput.value.trim()) {
        showToast('Please enter your name and mobile number.');
        return;
      }
      const message = encodeURIComponent(buildBookingSummary());
      window.open(`https://wa.me/${BUSINESS_CONFIG.phoneRaw}?text=${message}`, '_blank', 'noopener');
      showToast('Opening WhatsApp with your booking details...');
    });
  }

  if (emailBtn) {
    emailBtn.addEventListener('click', () => {
      const subject = encodeURIComponent('Service Booking Request — Galaxy Reboot');
      const body = encodeURIComponent(buildBookingSummary());
      window.location.href = `mailto:${BUSINESS_CONFIG.email}?subject=${subject}&body=${body}`;
    });
  }
    // Customer Reviews & Owner Controls (/api/reviews)
  const REVIEWS_API_URL = '/api/reviews';
  const reviewsGrid = document.getElementById('reviews-grid');
  const reviewsSummary = document.getElementById('reviews-summary');
  const reviewForm = document.getElementById('review-form');
  const reviewSubmitBtn = document.getElementById('review-submit-btn');
  const reviewRatingInput = document.getElementById('review-rating');
  const adminBtn = document.getElementById('reviews-admin-btn');
  let adminKey = sessionStorage.getItem('gr_admin_key') || '';

  // 1. Star rating selector
  function updateStarUI(val) {
    document.querySelectorAll('#star-picker .star-btn').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.value) <= val);
    });
  }
  document.querySelectorAll('#star-picker .star-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = Number(btn.dataset.value);
      reviewRatingInput.value = String(val);
      updateStarUI(val);
    });
  });

  // 2. Load & render reviews safely
  async function loadReviews() {
    if (!reviewsGrid) return;
    try {
      const res = await fetch(REVIEWS_API_URL, {
        headers: adminKey ? { 'x-admin-key': adminKey } : {}
      });
      const data = await res.json();
      const list = Array.isArray(data.reviews) ? data.reviews : [];

      if (adminBtn) adminBtn.textContent = data.isAdmin ? 'Exit Owner Mode' : 'Owner Login';
      if (adminKey && !data.isAdmin) {
        adminKey = '';
        sessionStorage.removeItem('gr_admin_key');
        showToast('Invalid owner password.');
      }

      reviewsGrid.innerHTML = '';
      if (!list.length) {
        if (reviewsSummary) reviewsSummary.textContent = 'Be the first to leave a review!';
        return;
      }

      const avg = (list.reduce((s, r) => s + r.rating, 0) / list.length).toFixed(1);
      if (reviewsSummary) {
        reviewsSummary.textContent = `★ ${avg} / 5.0 average from ${list.length} review${list.length > 1 ? 's' : ''}`;
      }

      list.forEach((rev) => {
        const card = document.createElement('article');
        card.className = 'review-card';

        const top = document.createElement('div');
        top.className = 'review-card-top';
        const stars = document.createElement('div');
        stars.className = 'review-stars';
        stars.textContent = '★'.repeat(rev.rating) + '☆'.repeat(5 - rev.rating);
        top.appendChild(stars);

        if (data.isAdmin) {
          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'review-delete-btn';
          delBtn.textContent = 'Delete';
          delBtn.addEventListener('click', () => deleteReview(rev.id));
          top.appendChild(delBtn);
        }

        const quote = document.createElement('p');
        quote.className = 'review-quote';
        quote.textContent = `"${rev.feedback}"`;

        const author = document.createElement('div');
        author.className = 'review-author';
        author.textContent = `${rev.name} • ${rev.area}`;

        const meta = document.createElement('div');
        meta.className = 'review-meta';
        meta.textContent = `${rev.service} • ${rev.date}`;

        card.append(top, quote, author, meta);
        reviewsGrid.appendChild(card);
      });
    } catch {
      if (reviewsSummary) reviewsSummary.textContent = 'Reviews unavailable offline';
    }
  }

  // 3. Owner delete
  async function deleteReview(id) {
    if (!adminKey || !confirm('Delete this review permanently?')) return;
    const res = await fetch(`${REVIEWS_API_URL}?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { 'x-admin-key': adminKey }
    });
    const data = await res.json();
    if (!data.ok) return showToast(data.error || 'Could not delete review.');
    showToast('Review deleted.');
    loadReviews();
  }

  if (adminBtn) {
    adminBtn.addEventListener('click', () => {
      if (adminKey) {
        adminKey = '';
        sessionStorage.removeItem('gr_admin_key');
        adminBtn.textContent = 'Owner Login';
        return loadReviews();
      }
      const entered = window.prompt('Enter your Owner Admin Password:');
      if (!entered) return;
      adminKey = entered;
      sessionStorage.setItem('gr_admin_key', adminKey);
      loadReviews();
    });
  }

  // 4. Customer review submit
  if (reviewForm) {
    reviewForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('review-name').value.trim();
      const area = document.getElementById('review-area').value;
      const service = document.getElementById('review-service').value;
      const rating = Number(reviewRatingInput.value) || 5;
      const feedback = document.getElementById('review-feedback').value.trim();

      if (!name || !feedback) return showToast('Please enter your name and feedback.');

      reviewSubmitBtn.disabled = true;
      reviewSubmitBtn.textContent = 'Posting...';
      try {
        const res = await fetch(REVIEWS_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, area, service, rating, feedback })
        });
        const data = await res.json();
        if (!data.ok) throw new Error(data.error);

        reviewForm.reset();
        reviewRatingInput.value = '5';
        updateStarUI(5);
        showToast('Thank you! Your review is live.');
        loadReviews();
      } catch {
        showToast('Could not submit review right now.');
      } finally {
        reviewSubmitBtn.disabled = false;
        reviewSubmitBtn.textContent = 'Post Review';
      }
    });
  }

  loadReviews();

  // =========================================================
  // Galaxy Reboot Store, Cart Drawer, Checkout & Policies
  // =========================================================
  const PRODUCTS_API_URL = '/api/products';
  const ORDERS_API_URL = '/api/orders';
  const FALLBACK_PRODUCTS = [
    {
      id: 1,
      name: '512GB NVMe M.2 Gen3 SSD (High-Speed)',
      category: 'SSDs & Storage',
      price: 3199,
      mrp: 4299,
      stock: 6,
      condition: 'Brand New',
      warranty: '3 Years Brand Warranty',
      image_url: '',
      description: 'Up to 5x faster boot and app loading vs SATA HDD. Free doorstep fitting available in Kalyani & nearby areas.'
    },
    {
      id: 2,
      name: '8GB DDR4 3200MHz Laptop SO-DIMM RAM',
      category: 'RAM & Memory',
      price: 1699,
      mrp: 2499,
      stock: 8,
      condition: 'Brand New',
      warranty: '3 Years Brand Warranty',
      image_url: '',
      description: 'Instant multitasking boost for Windows 10/11 laptops. Checked for compatibility before dispatch.'
    },
    {
      id: 3,
      name: '65W USB-C / Pin Laptop Fast Adapter',
      category: 'Chargers & Batteries',
      price: 1199,
      mrp: 1699,
      stock: 5,
      condition: 'Brand New',
      warranty: '1 Year Replacement Warranty',
      image_url: '',
      description: 'Original-grade surge-protected 65W adapter with power cord for HP, Dell, Lenovo, Asus, and Acer.'
    },
    {
      id: 4,
      name: 'Dell Latitude / ThinkPad Business Laptop (i5 8th Gen, 16GB/512GB)',
      category: 'Laptops',
      price: 21499,
      mrp: 29999,
      stock: 2,
      condition: 'Tested Refurbished',
      warranty: '6 Months Galaxy Reboot Warranty',
      image_url: '',
      description: '18-point lab tested, freshly serviced with new thermal paste, Windows 11 + MS Office ready to use.'
    }
  ];

  let storeProducts = [];
  let razorpayEnabled = false;
  let activeCategory = 'All';
  let searchQuery = '';
  let cart = [];
  try {
    cart = JSON.parse(localStorage.getItem('gr_cart_v1') || '[]');
    if (!Array.isArray(cart)) cart = [];
  } catch {
    cart = [];
  }

  const productsGrid = document.getElementById('products-grid');
  const shopSearchInput = document.getElementById('shop-search');
  const cartCountEl = document.getElementById('cart-count');
  const cartSubtitleEl = document.getElementById('cart-subtitle');
  const cartDrawer = document.getElementById('cart-drawer');
  const cartBackdrop = document.getElementById('cart-backdrop');
  const openCartBtn = document.getElementById('open-cart-btn');
  const closeCartBtn = document.getElementById('close-cart-btn');
  const cartItemsList = document.getElementById('cart-items-list');
  const checkoutForm = document.getElementById('checkout-form');
  const checkoutPincodeInput = document.getElementById('checkout-pincode');
  const standardCardEl = document.getElementById('standard-card');
  const samedayCardEl = document.getElementById('sameday-card');
  const samedayRadioEl = document.getElementById('sameday-radio');
  const samedayPinStatusEl = document.getElementById('sameday-pin-status');
  const stdFeeLabelEl = document.getElementById('std-fee-label');
  const cartSubtotalEl = document.getElementById('cart-subtotal');
  const cartShippingEl = document.getElementById('cart-shipping');
  const cartTotalEl = document.getElementById('cart-total');
  const placeOrderBtn = document.getElementById('place-order-btn');
  const orderSuccessBox = document.getElementById('order-success-box');

  function formatINR(amount) {
    return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
  }

  function saveCart() {
    try {
      localStorage.setItem('gr_cart_v1', JSON.stringify(cart));
    } catch {}
    updateCartBadge();
  }

  function updateCartBadge() {
    const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
    if (cartCountEl) cartCountEl.textContent = String(totalQty);
    if (cartSubtitleEl) {
      cartSubtitleEl.textContent = `${totalQty} item${totalQty === 1 ? '' : 's'} selected`;
    }
  }

  function categorySvgMarkup(cat) {
    const label = (cat || '').toLowerCase();
    if (label.includes('laptop')) {
      return '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="1.6"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M2 20h20"/></svg>';
    }
    if (label.includes('ssd') || label.includes('ram')) {
      return '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="1.6"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/></svg>';
    }
    if (label.includes('charger') || label.includes('batter')) {
      return '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="1.6"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>';
    }
    return '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="1.6"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>';
  }

  function renderProducts() {
    if (!productsGrid) return;
    const q = searchQuery.trim().toLowerCase();
    const filtered = storeProducts.filter((p) => {
      const catMatch = activeCategory === 'All' || p.category === activeCategory;
      const textMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return catMatch && textMatch;
    });

    productsGrid.innerHTML = '';
    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'cart-empty-state';
      empty.style.gridColumn = '1 / -1';
      empty.textContent = 'No matching products found. Try another category or keyword.';
      productsGrid.appendChild(empty);
      return;
    }

    filtered.forEach((p) => {
      const card = document.createElement('article');
      card.className = 'product-card';

      const media = document.createElement('div');
      media.className = 'product-media';
      if (p.image_url) {
        const img = document.createElement('img');
        img.src = p.image_url;
        img.alt = p.name;
        img.loading = 'lazy';
        img.onerror = () => {
          img.remove();
          media.insertAdjacentHTML('beforeend', categorySvgMarkup(p.category));
        };
        media.appendChild(img);
      } else {
        media.insertAdjacentHTML('beforeend', categorySvgMarkup(p.category));
      }

      const badges = document.createElement('div');
      badges.className = 'product-badges-top';
      const condPill = document.createElement('span');
      const isNew = (p.condition || '').toLowerCase().includes('new');
      condPill.className = `prod-pill ${isNew ? 'new' : 'refurb'}`;
      condPill.textContent = p.condition || 'Brand New';
      badges.appendChild(condPill);

      if (Number(p.mrp) > Number(p.price)) {
        const pct = Math.round(((p.mrp - p.price) / p.mrp) * 100);
        const discPill = document.createElement('span');
        discPill.className = 'prod-pill discount';
        discPill.textContent = `${pct}% OFF`;
        badges.appendChild(discPill);
      }
      media.appendChild(badges);

      const body = document.createElement('div');
      body.className = 'product-body';

      const catEl = document.createElement('div');
      catEl.className = 'product-cat';
      catEl.textContent = p.category;

      const titleEl = document.createElement('h3');
      titleEl.className = 'product-title';
      titleEl.textContent = p.name;

      const descEl = document.createElement('p');
      descEl.className = 'product-desc';
      descEl.textContent = p.description;

      const metaRow = document.createElement('div');
      metaRow.className = 'product-meta-row';
      const warrantyEl = document.createElement('span');
      warrantyEl.textContent = p.warranty || 'Warranty Included';
      const stockEl = document.createElement('span');
      const stockNum = Number(p.stock) || 0;
      stockEl.className = `stock-dot ${stockNum === 0 ? 'out' : stockNum <= 2 ? 'low' : 'in'}`;
      stockEl.textContent = stockNum === 0 ? 'Out of Stock' : stockNum <= 2 ? `Only ${stockNum} left` : 'In Stock';
      metaRow.append(warrantyEl, stockEl);

      const priceRow = document.createElement('div');
      priceRow.className = 'product-price-row';
      const priceEl = document.createElement('span');
      priceEl.className = 'product-price';
      priceEl.textContent = formatINR(p.price);
      priceRow.appendChild(priceEl);
      if (Number(p.mrp) > Number(p.price)) {
        const mrpEl = document.createElement('span');
        mrpEl.className = 'product-mrp';
        mrpEl.textContent = formatINR(p.mrp);
        priceRow.appendChild(mrpEl);
      }

      const ctaRow = document.createElement('div');
      ctaRow.className = 'product-cta-row';

      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'btn btn-ghost btn-sm';
      addBtn.textContent = stockNum === 0 ? 'Sold Out' : 'Add to Cart';
      addBtn.disabled = stockNum === 0;
      addBtn.addEventListener('click', () => addToCart(p, false));

      const buyBtn = document.createElement('button');
      buyBtn.type = 'button';
      buyBtn.className = 'btn btn-primary btn-sm';
      buyBtn.textContent = 'Buy Now';
      buyBtn.disabled = stockNum === 0;
      buyBtn.addEventListener('click', () => addToCart(p, true));

      ctaRow.append(addBtn, buyBtn);
      body.append(catEl, titleEl, descEl, metaRow, priceRow, ctaRow);
      card.append(media, body);
      productsGrid.appendChild(card);
    });
  }

  function addToCart(product, openDrawerAfter) {
    const existing = cart.find((c) => Number(c.id) === Number(product.id));
    const maxStock = Number(product.stock) || 1;
    if (existing) {
      if (existing.qty >= maxStock) {
        showToast(`Maximum available stock (${maxStock}) reached.`);
        if (openDrawerAfter) openCart();
        return;
      }
      existing.qty += 1;
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        price: Number(product.price),
        stock: maxStock,
        qty: 1
      });
    }
    saveCart();
    renderCart();
    if (openDrawerAfter) {
      openCart();
    } else {
      showToast(`${product.name} added to cart!`);
    }
  }

  function isNearbyPincode(pin) {
    return /^7(412|431|432|00)\d{2}$/.test(String(pin || '').trim());
  }

  function getSelectedDeliveryMode() {
    return (
      document.querySelector('input[name="checkout-delivery"]:checked')?.value ||
      'Shiprocket Standard Delivery'
    );
  }

  function updateDeliverySegments() {
    const pin = (checkoutPincodeInput?.value || '').trim();
    const pay =
      document.querySelector('input[name="checkout-payment"]:checked')?.value ||
      'UPI / Instant QR';
    const stdFee = pay === 'Cash on Delivery (COD)' ? 119 : 69;
    if (stdFeeLabelEl) stdFeeLabelEl.textContent = formatINR(stdFee);

    if (!samedayCardEl || !samedayRadioEl || !samedayPinStatusEl) return;

    samedayPinStatusEl.classList.remove('ok', 'no');
    if (pin.length < 6) {
      samedayCardEl.classList.remove('disabled');
      samedayRadioEl.disabled = false;
      samedayPinStatusEl.textContent = 'Enter 6-digit PIN above to check eligibility';
      return;
    }

    if (isNearbyPincode(pin)) {
      samedayCardEl.classList.remove('disabled');
      samedayRadioEl.disabled = false;
      samedayPinStatusEl.classList.add('ok');
      samedayPinStatusEl.textContent = `✓ Instant Same-Day Express available for PIN ${pin}!`;
    } else {
      samedayCardEl.classList.add('disabled');
      samedayRadioEl.disabled = true;
      samedayPinStatusEl.classList.add('no');
      samedayPinStatusEl.textContent = `Not available for PIN ${pin} — Standard Delivery selected`;
      const stdRadio = standardCardEl?.querySelector('input[type="radio"]');
      if (samedayRadioEl.checked && stdRadio) {
        stdRadio.checked = true;
      }
    }
  }

  function getShippingFee() {
    const mode = getSelectedDeliveryMode();
    const pay = document.querySelector('input[name="checkout-payment"]:checked')?.value || 'UPI / Instant QR';
    if (mode === 'Same-Day Bike Delivery') return 99;
    if (pay === 'Cash on Delivery (COD)') return 119;
    return 69;
  }

  function renderCart() {
    if (!cartItemsList) return;
    if (orderSuccessBox) orderSuccessBox.hidden = true;
    cartItemsList.innerHTML = '';

    if (cart.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'cart-empty-state';
      empty.textContent = 'Your cart is empty. Add any SSD, RAM, laptop, or accessory from the Store!';
      cartItemsList.appendChild(empty);
      if (checkoutForm) checkoutForm.hidden = true;
      updateCartBadge();
      return;
    }

    if (checkoutForm) checkoutForm.hidden = false;

    let subtotal = 0;
    cart.forEach((item, idx) => {
      subtotal += Number(item.price) * Number(item.qty);
      const row = document.createElement('div');
      row.className = 'cart-item-row';

      const info = document.createElement('div');
      const title = document.createElement('div');
      title.style.fontWeight = '700';
      title.style.fontSize = '0.9rem';
      title.textContent = item.name;
      const sub = document.createElement('div');
      sub.style.fontSize = '0.82rem';
      sub.style.color = 'var(--text-muted)';
      sub.textContent = `${formatINR(item.price)} × ${item.qty} = ${formatINR(item.price * item.qty)}`;
      info.append(title, sub);

      const controls = document.createElement('div');
      controls.className = 'cart-qty-controls';
      const minus = document.createElement('button');
      minus.type = 'button';
      minus.className = 'qty-btn';
      minus.textContent = '−';
      minus.addEventListener('click', () => {
        if (item.qty > 1) item.qty -= 1;
        else cart.splice(idx, 1);
        saveCart();
        renderCart();
      });

      const qtyText = document.createElement('span');
      qtyText.style.minWidth = '18px';
      qtyText.style.textAlign = 'center';
      qtyText.textContent = String(item.qty);

      const plus = document.createElement('button');
      plus.type = 'button';
      plus.className = 'qty-btn';
      plus.textContent = '+';
      plus.addEventListener('click', () => {
        if (item.qty < (item.stock || 10)) {
          item.qty += 1;
          saveCart();
          renderCart();
        } else {
          showToast('No more stock available for this item.');
        }
      });

      controls.append(minus, qtyText, plus);
      row.append(info, controls);
      cartItemsList.appendChild(row);
    });

    updateDeliverySegments();
    const shipping = getShippingFee();
    if (cartSubtotalEl) cartSubtotalEl.textContent = formatINR(subtotal);
    if (cartShippingEl) cartShippingEl.textContent = formatINR(shipping);
    if (cartTotalEl) cartTotalEl.textContent = formatINR(subtotal + shipping);
    updateCartBadge();
  }

  function openCart() {
    renderCart();
    if (cartBackdrop) cartBackdrop.hidden = false;
    if (cartDrawer) cartDrawer.hidden = false;
  }

  function closeCart() {
    if (cartBackdrop) cartBackdrop.hidden = true;
    if (cartDrawer) cartDrawer.hidden = true;
  }

  if (openCartBtn) openCartBtn.addEventListener('click', openCart);
  if (closeCartBtn) closeCartBtn.addEventListener('click', closeCart);
  if (cartBackdrop) cartBackdrop.addEventListener('click', closeCart);

  if (checkoutPincodeInput) {
    checkoutPincodeInput.addEventListener('input', () => {
      updateDeliverySegments();
      renderCart();
    });
  }
  document.querySelectorAll('input[name="checkout-delivery"]').forEach((r) => {
    r.addEventListener('change', renderCart);
  });
  document.querySelectorAll('input[name="checkout-payment"]').forEach((r) => {
    r.addEventListener('change', renderCart);
  });

  document.querySelectorAll('#shop-filters .tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#shop-filters .tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.dataset.category || 'All';
      renderProducts();
    });
  });

  if (shopSearchInput) {
    shopSearchInput.addEventListener('input', () => {
      searchQuery = shopSearchInput.value || '';
      renderProducts();
    });
  }

  async function loadProducts() {
    if (!productsGrid) return;
    try {
      const res = await fetch(PRODUCTS_API_URL);
      const data = await res.json();
      if (data.ok && Array.isArray(data.products)) {
        storeProducts = data.products;
        razorpayEnabled = Boolean(data.razorpayEnabled);
      } else {
        storeProducts = FALLBACK_PRODUCTS;
      }
    } catch {
      storeProducts = FALLBACK_PRODUCTS;
    }
    renderProducts();
  }

  function ensureRazorpayLoaded() {
    return new Promise((resolve, reject) => {
      if (window.Razorpay) return resolve();
      const s = document.createElement('script');
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      s.onload = resolve;
      s.onerror = () => reject(new Error('Could not load Razorpay'));
      document.head.appendChild(s);
    });
  }

  function showOrderConfirmation(order) {
    if (!orderSuccessBox) return;
    cart = [];
    saveCart();
    if (cartItemsList) cartItemsList.innerHTML = '';
    if (checkoutForm) checkoutForm.hidden = true;

    const itemLines = (order.items || [])
      .map((i) => `${i.name} × ${i.qty} (${formatINR(i.lineTotal)})`)
      .join('\n• ');

    const waMsg = encodeURIComponent(
      `Hello Galaxy Reboot! I placed an order:\n\n` +
        `• Order ID: ${order.order_code}\n` +
        `• Name: ${order.customer_name}\n` +
        `• Phone: ${order.phone}\n` +
        `• Delivery: ${order.delivery_mode}\n` +
        `• Payment: ${order.payment_method} (${order.payment_status})\n` +
        `• Items:\n• ${itemLines}\n` +
        `• Total: ${formatINR(order.total)}`
    );

    orderSuccessBox.innerHTML = '';
    const title = document.createElement('h4');
    title.style.fontFamily = 'var(--font-display)';
    title.style.fontSize = '1.15rem';
    title.textContent = `Order Confirmed: ${order.order_code}`;

    const summary = document.createElement('p');
    summary.style.fontSize = '0.9rem';
    summary.style.color = 'var(--text-secondary)';
    summary.textContent = `Total: ${formatINR(order.total)} • Payment: ${order.payment_method} (${order.payment_status}). Save your Order ID to track delivery anytime.`;

    const waBtn = document.createElement('a');
    waBtn.href = `https://wa.me/${BUSINESS_CONFIG.phoneRaw}?text=${waMsg}`;
    waBtn.target = '_blank';
    waBtn.rel = 'noopener';
    waBtn.className = 'btn btn-whatsapp btn-sm';
    waBtn.textContent =
      order.payment_status === 'Paid (Online)'
        ? 'Get Receipt on WhatsApp →'
        : 'Confirm & Get UPI / Dispatch Link on WhatsApp →';

    const doneBtn = document.createElement('button');
    doneBtn.type = 'button';
    doneBtn.className = 'btn btn-ghost btn-sm';
    doneBtn.textContent = 'Continue Shopping';
    doneBtn.addEventListener('click', closeCart);

    orderSuccessBox.append(title, summary, waBtn, doneBtn);
    orderSuccessBox.hidden = false;
    loadProducts();
  }

  async function submitFinalOrder(payload) {
    const res = await fetch(ORDERS_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Order failed');
    showOrderConfirmation(data.order);
  }

  if (checkoutForm) {
    checkoutForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const customerName = document.getElementById('checkout-name').value.trim();
      const phone = document.getElementById('checkout-phone').value.trim();
      const pincode = document.getElementById('checkout-pincode').value.trim();
      const address = document.getElementById('checkout-address').value.trim();
      const notes = document.getElementById('checkout-notes').value.trim();
      const deliveryMode = getSelectedDeliveryMode();
      const paymentMethod =
        document.querySelector('input[name="checkout-payment"]:checked')?.value || 'UPI / Instant QR';

      if (!customerName || phone.replace(/\D/g, '').length < 10) {
        return showToast('Please enter your name and valid 10-digit phone number.');
      }
      if (!address || !/^\d{6}$/.test(pincode)) {
        return showToast('Please enter full address and a valid 6-digit PIN code.');
      }
      if (deliveryMode === 'Same-Day Bike Delivery' && !isNearbyPincode(pincode)) {
        return showToast('Same-Day Bike Delivery is only available for nearby Nadia/Kolkata PINs.');
      }

      const payload = {
        customerName,
        phone,
        pincode,
        address,
        notes,
        deliveryMode,
        paymentMethod,
        items: cart.map((c) => ({ id: c.id, qty: c.qty }))
      };

      placeOrderBtn.disabled = true;
      placeOrderBtn.textContent = 'Processing...';
      try {
        if (paymentMethod !== 'Cash on Delivery (COD)' && razorpayEnabled) {
          await ensureRazorpayLoaded();
          const initRes = await fetch(ORDERS_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...payload, action: 'create_razorpay_order' })
          });
          const initData = await initRes.json();
          if (!initData.ok) throw new Error(initData.error || 'Could not start online checkout');

          const rzp = new window.Razorpay({
            key: initData.keyId,
            amount: initData.amount,
            currency: initData.currency,
            name: 'Galaxy Reboot Store',
            description: 'PC Parts & Electronics Order',
            order_id: initData.razorpayOrderId,
            prefill: { name: customerName, contact: phone },
            theme: { color: '#4385c6' },
            handler: async (response) => {
              try {
                await submitFinalOrder({
                  ...payload,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature
                });
              } catch (err) {
                showToast(err.message || 'Payment verification failed.');
              }
            }
          });
          rzp.open();
        } else {
          await submitFinalOrder(payload);
        }
      } catch (err) {
        showToast(err.message || 'Could not place order right now.');
      } finally {
        placeOrderBtn.disabled = false;
        placeOrderBtn.textContent = 'Place Order →';
      }
    });
  }

  // Order Tracking & Store Policy Modal
  const infoBackdrop = document.getElementById('info-modal-backdrop');
  const infoTitle = document.getElementById('info-modal-title');
  const infoBody = document.getElementById('info-modal-body');
  const closeInfoModal = document.getElementById('close-info-modal');
  const openTrackBtn = document.getElementById('open-track-btn');

  function openInfoModal(title, htmlContent) {
    if (!infoBackdrop || !infoTitle || !infoBody) return;
    infoTitle.textContent = title;
    infoBody.innerHTML = htmlContent;
    infoBackdrop.hidden = false;
  }

  if (closeInfoModal) {
    closeInfoModal.addEventListener('click', () => {
      if (infoBackdrop) infoBackdrop.hidden = true;
    });
  }
  if (infoBackdrop) {
    infoBackdrop.addEventListener('click', (e) => {
      if (e.target === infoBackdrop) infoBackdrop.hidden = true;
    });
  }

  if (openTrackBtn) {
    openTrackBtn.addEventListener('click', () => {
      openInfoModal(
        'Track Your Store Order',
        `<form id="track-order-form" style="display:flex;flex-direction:column;gap:12px;">
          <div class="field"><label for="track-code">Order ID</label><input id="track-code" type="text" placeholder="e.g. GR-123456" required /></div>
          <div class="field"><label for="track-phone">10-Digit Mobile Number</label><input id="track-phone" type="tel" placeholder="Mobile used at checkout" required /></div>
          <button type="submit" class="btn btn-primary btn-sm">Check Order Status</button>
        </form>
        <div id="track-result" style="margin-top:14px;"></div>`
      );
      const trackForm = document.getElementById('track-order-form');
      const trackResult = document.getElementById('track-result');
      if (trackForm && trackResult) {
        trackForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const code = document.getElementById('track-code').value.trim();
          const phone = document.getElementById('track-phone').value.trim();
          trackResult.textContent = 'Checking...';
          try {
            const res = await fetch(
              `${ORDERS_API_URL}?order_code=${encodeURIComponent(code)}&phone=${encodeURIComponent(phone)}`
            );
            const data = await res.json();
            if (!data.ok) {
              trackResult.textContent = data.error || 'Order not found.';
              return;
            }
            const o = data.order;
            trackResult.innerHTML = '';
            const box = document.createElement('div');
            box.className = 'courier-guide-box';
            box.textContent = `Order ${o.order_code} • Status: ${o.status} • Payment: ${o.payment_status} • Total: ${formatINR(o.total)}${o.tracking_id ? ` • Tracking ID: ${o.tracking_id}` : ''}`;
            trackResult.appendChild(box);
          } catch {
            trackResult.textContent = 'Unable to check order right now.';
          }
        });
      }
    });
  }

  const POLICY_DOCS = {
    shipping: {
      title: 'Shipping & COD Policy',
      body: `<p><strong>Dispatch Time:</strong> In-stock items ship within 24–48 business hours via Shiprocket or Same-Day Bike Delivery (Kalyani / Kolkata nearby).</p>
             <p style="margin-top:10px;"><strong>Shipping & COD:</strong> Prepaid orders enjoy lower shipping fees. Cash on Delivery (COD) is available on eligible pin codes with an additional COD handling fee.</p>
             <p style="margin-top:10px;"><strong>Service Pickups:</strong> For repair courier pickups sent to our shop, pickup shipping is prepaid prior to dispatch.</p>`
    },
    refund: {
      title: 'Return, Replacement & Warranty Policy',
      body: `<p><strong>7-Day DOA Replacement:</strong> Physical damage or Dead-On-Arrival parts reported within 48 hours of delivery with an unboxing video qualify for free replacement or full refund.</p>
             <p style="margin-top:10px;"><strong>Warranty:</strong> Brand-new sealed parts carry official manufacturer warranty. Tested refurbished laptops/parts carry the Galaxy Reboot warranty shown on the product card.</p>
             <p style="margin-top:10px;"><strong>Cancellations:</strong> Orders can be cancelled before dispatch by contacting +91 89185 52814 or galaxy.reboot.shop@gmail.com.</p>`
    },
    privacy: {
      title: 'Privacy Policy',
      body: `<p>Galaxy Reboot collects only the name, phone number, delivery address, and device details needed to fulfill your repair booking or store order.</p>
             <p style="margin-top:10px;">We never sell or share customer details with third parties other than authorized logistics partners (Shiprocket / DTDC) and payment processors needed to complete your order.</p>`
    },
    terms: {
      title: 'Terms & Conditions',
      body: `<p>Operated by <strong>Galaxy Reboot</strong> (${BUSINESS_CONFIG.shopAddress}).</p>
             <p style="margin-top:10px;">Doorstep ₹300 inspection charge is waived whenever you proceed with a paid service. Store product prices are listed in INR and stock is confirmed upon order placement.</p>`
    }
  };

  document.querySelectorAll('.policy-link[data-policy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const doc = POLICY_DOCS[btn.dataset.policy];
      if (doc) openInfoModal(doc.title, doc.body);
    });
  });

  updateCartBadge();
  loadProducts();

  // PWA Install Prompt
  let deferredPrompt = null;
  const installBtn = document.getElementById('install-app-btn');
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (installBtn) installBtn.classList.add('visible');
  });

  if (installBtn) {
    installBtn.addEventListener('click', async () => {
      if (!deferredPrompt) {
        showToast('Use your browser menu → "Add to Home screen" to install!');
        return;
      }
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      installBtn.classList.remove('visible');
    });
  }

  // Register Service Worker
  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
});
