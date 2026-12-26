// Easy-to-edit links for your profiles & Google Maps shop pin
const BUSINESS_CONFIG = {
  name: 'Galaxy Reboot',
  phoneDisplay: '+91 89185 52814',
  phoneRaw: '918918552814',
  email: 'galaxy.reboot.shop@gmail.com',
  shopAddress: 'Galaxy Reboot, Ayespur, Beside Shiv Mandir, P.O- Narayanpur, Haringhata, Nadia, West Bengal - 741249 (Ph: +91 89185 52814)',
  instagramUrl: 'https://www.instagram.com/galaxy_reboot/',
  facebookUrl: 'https://www.facebook.com/profile.php?id=61590360587075',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Ayespur+Narayanpur+Haringhata+Nadia+741249',
  openHourIST: 8.5,  // 8:30 AM
  closeHourIST: 23.5 // 11:30 PM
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
      (item, idx) => `
      <article class="service-card spatial-enter" style="--stagger-i:${Math.min(idx, 8)};">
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

function prefillBooking({ category, service, area, district }) {
  const deviceSelect = document.getElementById('device-type');
  const serviceSelect = document.getElementById('service-needed');
  const areaSelect = document.getElementById('service-area');
  const districtSelect = document.getElementById('booking-district');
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

  if (district && districtSelect) {
    for (const opt of districtSelect.options) {
      if (opt.value.toLowerCase() === district.toLowerCase()) {
        districtSelect.value = opt.value;
        break;
      }
    }
  }

  if (area && areaSelect) {
    let matched = false;
    for (const opt of areaSelect.options) {
      if (opt.value.toLowerCase().includes(area.toLowerCase())) {
        areaSelect.value = opt.value;
        matched = true;
        break;
      }
    }
    if (!matched) {
      areaSelect.value = 'Other West Bengal Area';
    }
  }

  if (service && notesField && (!notesField.value.trim() || notesField.value.startsWith('Interested in:'))) {
    notesField.value = `Interested in: ${service}`;
  }

  const bookingEl = document.getElementById('book');
  if (bookingEl) {
    bookingEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  showToast(area ? `Selected ${area} in booking form!` : 'Selected in booking form below!');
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

  let canvasRafId = null;
  function draw() {
    if (document.visibilityState !== 'visible' || window.scrollY > window.innerHeight * 1.2) {
      canvasRafId = null;
      return;
    }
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
      canvasRafId = requestAnimationFrame(draw);
    }
  }

  function resumeCanvasIfVisible() {
    if (!prefersReduced && !canvasRafId && document.visibilityState === 'visible' && window.scrollY <= window.innerHeight * 1.2) {
      canvasRafId = requestAnimationFrame(draw);
    }
  }
  window.addEventListener('scroll', resumeCanvasIfVisible, { passive: true });
  document.addEventListener('visibilitychange', resumeCanvasIfVisible);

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

// Smooth Numeric Count-Up Helper (respects reduced motion)
function animateNumericValue(el, from, to, { prefix = '', suffix = '', useComma = false, duration = 620 } = {}) {
  if (!el) return;
  const formatVal = (n) => `${prefix}${useComma ? Math.round(n).toLocaleString('en-IN') : Math.round(n)}${suffix}`;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || from === to) {
    el.textContent = formatVal(to);
    return;
  }
  if (el._countRaf) cancelAnimationFrame(el._countRaf);
  const start = performance.now();
  function step(now) {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = formatVal(from + (to - from) * eased);
    if (t < 1) {
      el._countRaf = requestAnimationFrame(step);
    } else {
      el._countRaf = null;
    }
  }
  el._countRaf = requestAnimationFrame(step);
}

function initKpiCountUps() {
  const grid = document.getElementById('kpi-bento-grid');
  if (!grid) return;
  const values = grid.querySelectorAll('.kpi-value[data-count-to]');
  if (!values.length) return;
  let ran = false;

  function trigger() {
    if (ran) return;
    ran = true;
    values.forEach((el) => {
      const target = Number(el.getAttribute('data-count-to') || 0);
      const prefix = el.getAttribute('data-prefix') || '';
      const suffix = el.getAttribute('data-suffix') || '';
      if (target > 0) {
        animateNumericValue(el, 0, target, { prefix, suffix, duration: 780 });
      }
    });
  }

  if (!('IntersectionObserver' in window)) {
    trigger();
    return;
  }
  const obs = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        trigger();
        obs.disconnect();
      }
    },
    { threshold: 0.25 }
  );
  obs.observe(grid);
}

function initNavEnhancements() {
  const progressBar = document.getElementById('nav-scroll-progress');
  const navLinks = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
  const sectionPairs = navLinks
    .map((link) => {
      const id = link.getAttribute('href').slice(1);
      const el = id ? document.getElementById(id) : null;
      return el ? { link, el } : null;
    })
    .filter(Boolean);

  function onScroll() {
    if (progressBar) {
      const doc = document.documentElement;
      const scrollable = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, (window.scrollY / scrollable) * 100));
      progressBar.style.width = `${pct.toFixed(2)}%`;
    }
    if (sectionPairs.length) {
      const marker = window.scrollY + 150;
      const ordered = [...sectionPairs].sort((a, b) => a.el.offsetTop - b.el.offsetTop);
      let activeLink = null;
      for (const pair of ordered) {
        if (pair.el.offsetTop <= marker) {
          activeLink = pair.link;
        }
      }
      sectionPairs.forEach((p) => p.link.classList.toggle('active-section', p.link === activeLink));
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

function initCardSpotlights() {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  document.addEventListener(
    'pointermove',
    (e) => {
      const card = e.target?.closest?.('.kpi-bento-card, .promise-card, .service-card, .product-card');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
      card.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
    },
    { passive: true }
  );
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
        box.classList.remove('inspector-swap');
        void box.offsetWidth;
        box.classList.add('inspector-swap');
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
  const barCooling = document.getElementById('sim-bar-cooling');
  const barAirflow = document.getElementById('sim-bar-airflow');
  const barQuiet = document.getElementById('sim-bar-quiet');
  const barSpeed = document.getElementById('sim-bar-speed');
  const chartTag = document.getElementById('sim-chart-tag');
  const donutProgress = document.getElementById('sim-donut-progress');
  const healthScoreEl = document.getElementById('sim-health-score');
  const healthLabelEl = document.getElementById('sim-health-label');

  if (!card || !buttons.length) return;
  const DONUT_CIRCUMFERENCE = 238.76;
  let currentVals = { temp: 56, fan: 2150, airflow: 98, health: 98 };

  function applyState(state, animate = true) {
    card.setAttribute('data-mode', state);
    buttons.forEach((btn) => {
      const isMatch = btn.getAttribute('data-state') === state;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-pressed', String(isMatch));
    });

    const target =
      state === 'before'
        ? {
            temp: 92,
            fan: 4900,
            airflow: 34,
            health: 41,
            bars: { cooling: 32, airflow: 34, quiet: 26, speed: 44 },
            tag: 'Throttled',
            healthLabel: 'At Risk'
          }
        : {
            temp: 56,
            fan: 2150,
            airflow: 98,
            health: 98,
            bars: { cooling: 94, airflow: 98, quiet: 91, speed: 96 },
            tag: 'Optimal',
            healthLabel: 'Healthy'
          };

    if (animate) {
      animateNumericValue(tempEl, currentVals.temp, target.temp, { suffix: '°C', duration: 540 });
      animateNumericValue(fanEl, currentVals.fan, target.fan, { suffix: ' RPM', useComma: true, duration: 580 });
      animateNumericValue(airflowEl, currentVals.airflow, target.airflow, { suffix: '%', duration: 540 });
      animateNumericValue(healthScoreEl, currentVals.health, target.health, { suffix: '%', duration: 640 });
    } else {
      if (tempEl) tempEl.textContent = `${target.temp}°C`;
      if (fanEl) fanEl.textContent = `${target.fan.toLocaleString('en-IN')} RPM`;
      if (airflowEl) airflowEl.textContent = `${target.airflow}%`;
      if (healthScoreEl) healthScoreEl.textContent = `${target.health}%`;
    }
    currentVals = { temp: target.temp, fan: target.fan, airflow: target.airflow, health: target.health };

    if (barCooling) barCooling.style.height = `${target.bars.cooling}%`;
    if (barAirflow) barAirflow.style.height = `${target.bars.airflow}%`;
    if (barQuiet) barQuiet.style.height = `${target.bars.quiet}%`;
    if (barSpeed) barSpeed.style.height = `${target.bars.speed}%`;
    if (chartTag) chartTag.textContent = target.tag;
    if (healthLabelEl) healthLabelEl.textContent = target.healthLabel;
    if (donutProgress) {
      const offset = DONUT_CIRCUMFERENCE * (1 - target.health / 100);
      donutProgress.style.strokeDashoffset = offset.toFixed(2);
    }

    if (state === 'before') {
      if (statusLabel) {
        statusLabel.textContent = 'DUST CLOGGED • DRY PASTE • THERMAL THROTTLING';
        statusLabel.style.color = '#fca5a5';
      }
      if (dustGroup) dustGroup.style.opacity = '0.92';
      if (pasteGlow) pasteGlow.setAttribute('fill', '#64748b');
      if (fanSpin) fanSpin.setAttribute('dur', '0.9s');
    } else {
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
    btn.addEventListener('click', () => applyState(btn.getAttribute('data-state'), true));
  });

  applyState('after', false);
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
  initKpiCountUps();
  initNavEnhancements();
  initCardSpotlights();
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

  // Service category tab switching (scoped strictly to .service-tabs)
  document.querySelectorAll('.service-tabs .tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.service-tabs .tab-btn').forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      renderServices(btn.getAttribute('data-tab'));
    });
  });

  // Coverage area chip & West Bengal SVG map pin clicks -> prefill booking area & district
  document.querySelectorAll('.area-chip, .wb-map-node').forEach((node) => {
    const handlePick = () => {
      const area = node.getAttribute('data-area');
      const district = node.getAttribute('data-district');
      prefillBooking({ area, district });
    };
    node.addEventListener('click', handlePick);
    if (node.classList.contains('wb-map-node')) {
      node.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handlePick();
        }
      });
    }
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

  async function copyTextWithToast(text, okMsg, fallbackMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(okMsg);
    } catch {
      showToast(fallbackMsg || text);
    }
  }

  // Copy phone number & contact address buttons
  const copyBtn = document.getElementById('copy-phone-btn');
  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      copyTextWithToast('8918552814', 'Phone number 8918552814 copied!', 'Call or WhatsApp: +91 89185 52814');
    });
  }

  const copyContactAddressBtn = document.getElementById('copy-contact-address-btn');
  if (copyContactAddressBtn) {
    copyContactAddressBtn.addEventListener('click', () => {
      copyTextWithToast(BUSINESS_CONFIG.shopAddress, 'Shop address copied!');
    });
  }

  // Booking Form -> Direct Owner Dashboard & Email Handlers
  const form = document.getElementById('booking-form');
  const emailBtn = document.getElementById('send-email-btn');
  const preferredDateEl = document.getElementById('preferred-date');
  if (preferredDateEl) {
    preferredDateEl.min = new Date().toISOString().split('T')[0];
  }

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
        '<strong>How it works:</strong> Pack your powered-off laptop/part snugly in a sturdy box with bubble wrap. Enter your Pin Code above and send this booking on WhatsApp—we will confirm the pickup charge, share a <strong>Prepaid UPI link</strong>, and schedule courier pickup from your home.';
    } else if (val.includes('Same-Day Bike Pickup')) {
      if (courierPincodeWrap) courierPincodeWrap.hidden = false;
      courierGuidanceEl.innerHTML =
        '<strong>How it works:</strong> Keep your laptop powered off inside a <strong>padded laptop bag/backpack</strong> (no box needed). Send this booking on WhatsApp and we will arrange a direct bike pickup after prepaid UPI confirmation.';
    } else {
      if (courierPincodeWrap) courierPincodeWrap.hidden = true;
      courierGuidanceEl.innerHTML =
        '<strong>DTDC Counter Instructions (No Packing Material Needed):</strong><br/>' +
        '1. Power off your device and keep charger/accessories separate.<br/>' +
        '2. Visit your nearest <strong>DTDC branch</strong> and tell the counter:<br/>' +
        '<em>"I want to send a fragile laptop/computer part to Haringhata / Kalyani, Nadia, WB (741249). I don\'t have packing material—please pack it securely in a box with bubble wrap and book it as <strong>Fragile (Prepaid)</strong> to Galaxy Reboot."</em><br/>' +
        '3. Send a photo of the DTDC tracking receipt to <strong>+91 89185 52814</strong> on WhatsApp. After repair, we return it via tracked courier (Prepaid or COD).';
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
    copyAddressBtn.addEventListener('click', () => {
      copyTextWithToast(BUSINESS_CONFIG.shopAddress, 'Shop address copied!');
    });
  }

  let appliedBookingPromo = '';
  const bookingPromoInput = document.getElementById('booking-promo-code');
  const applyBookingPromoBtn = document.getElementById('apply-booking-promo-btn');
  const bookingPromoStatus = document.getElementById('booking-promo-status');

  if (applyBookingPromoBtn && bookingPromoInput && bookingPromoStatus) {
    applyBookingPromoBtn.addEventListener('click', async () => {
      const raw = bookingPromoInput.value.trim();
      if (!raw) {
        appliedBookingPromo = '';
        bookingPromoStatus.className = 'promo-status';
        bookingPromoStatus.textContent = '';
        return;
      }
      bookingPromoStatus.className = 'promo-status';
      bookingPromoStatus.textContent = 'Checking code...';
      try {
        const res = await fetch(`/api/promo?code=${encodeURIComponent(raw)}&track=apply`);
        const data = await res.json();
        if (!res.ok || !data.ok) {
          appliedBookingPromo = '';
          bookingPromoStatus.className = 'promo-status err';
          bookingPromoStatus.textContent = data.error || 'Invalid promo code.';
          return;
        }
        appliedBookingPromo = data.promo.code;
        bookingPromoInput.value = appliedBookingPromo;
        bookingPromoStatus.className = 'promo-status ok';
        bookingPromoStatus.textContent = `✓ ${data.promo.code} applied: ${data.promo.discountText}`;
      } catch {
        bookingPromoStatus.className = 'promo-status err';
        bookingPromoStatus.textContent = 'Could not verify code right now.';
      }
    });
  }

  // Live West Bengal / India PIN-Code Service Coverage Check
  const bookingPinEl = document.getElementById('booking-pincode');
  const bookingDistrictEl = document.getElementById('booking-district');
  const bookingPinStatusEl = document.getElementById('booking-pin-status');
  const RECENT_BOOKINGS_STORAGE_KEY = 'gr_recent_bookings_v1';

  function getSavedRecentBookings() {
    try {
      const arr = JSON.parse(localStorage.getItem(RECENT_BOOKINGS_STORAGE_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  function rememberBookingLocally(entry) {
    if (!entry || !entry.booking_code) return;
    const prev = getSavedRecentBookings().filter((b) => b.booking_code !== entry.booking_code);
    prev.unshift({
      booking_code: entry.booking_code,
      phone: entry.phone || '',
      start_otp: entry.start_otp || '',
      complete_otp: entry.complete_otp || '',
      service_needed: entry.service_needed || '',
      created_at: entry.created_at || new Date().toLocaleDateString('en-IN')
    });
    try {
      localStorage.setItem(RECENT_BOOKINGS_STORAGE_KEY, JSON.stringify(prev.slice(0, 10)));
    } catch {}
  }

  async function checkBookingPinCoverage() {
    if (!bookingPinEl || !bookingPinStatusEl) return;
    const pin = bookingPinEl.value.replace(/\D/g, '').slice(0, 6);
    if (bookingPinEl.value !== pin) bookingPinEl.value = pin;
    if (pin.length < 6) {
      bookingPinStatusEl.hidden = true;
      return;
    }
    const dist = bookingDistrictEl?.value || 'Auto Detect';
    bookingPinStatusEl.hidden = false;
    bookingPinStatusEl.className = 'pin-coverage-banner';
    bookingPinStatusEl.textContent = `Checking live certified technician availability for PIN ${pin}...`;

    try {
      const res = await fetch(
        `/api/service-coverage?pincode=${encodeURIComponent(pin)}&district=${encodeURIComponent(dist)}`
      );
      const data = await res.json();
      if (!data.ok) {
        bookingPinStatusEl.className = 'pin-coverage-banner warn';
        bookingPinStatusEl.textContent = data.error || 'Could not verify PIN code.';
        return;
      }
      if (bookingDistrictEl && data.district && bookingDistrictEl.value === 'Auto Detect') {
        const matchOpt = Array.from(bookingDistrictEl.options).find((o) => o.value === data.district);
        if (matchOpt) bookingDistrictEl.value = data.district;
      }
      const areaEl = document.getElementById('service-area');
      if (areaEl && !data.isCoreHub) {
        areaEl.value = 'Other West Bengal Area';
      }

      bookingPinStatusEl.className = `pin-coverage-banner ${data.doorstepAvailable ? 'ok' : 'warn'}`;
      if (data.doorstepAvailable) {
        bookingPinStatusEl.innerHTML = `<strong>✓ ${escapeHtml(data.message)}</strong><span style="font-size:0.8rem;opacity:0.9;">Verified Dual-OTP doorstep visit available. Technician contact stays masked for privacy.</span>`;
      } else {
        bookingPinStatusEl.innerHTML = `
          <div><strong>${escapeHtml(data.message)}</strong></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" id="btn-switch-courier">Switch to Courier Pick-Up</button>
            <button type="button" class="btn btn-ghost btn-sm" id="btn-join-pin-waitlist">Join Launch Waitlist for PIN ${escapeHtml(pin)}</button>
          </div>
        `;
        document.getElementById('btn-switch-courier')?.addEventListener('click', () => {
          const courierRadio = document.querySelector('input[name="visit-mode"][value="Courier Pickup & Drop"]');
          if (courierRadio) {
            courierRadio.checked = true;
            courierRadio.dispatchEvent(new Event('change'));
          }
          const cp = document.getElementById('courier-pincode');
          if (cp) cp.value = pin;
          showToast('Switched to Courier Pickup & Drop!');
        });
        document.getElementById('btn-join-pin-waitlist')?.addEventListener('click', async () => {
          const phone = document.getElementById('customer-phone')?.value.trim() || '';
          const name = document.getElementById('customer-name')?.value.trim() || '';
          if (phone.replace(/\D/g, '').length < 10) {
            showToast('Enter your 10-digit mobile number above first to join the waitlist.');
            document.getElementById('customer-phone')?.focus();
            return;
          }
          try {
            const wRes = await fetch('/api/service-coverage', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                customer_name: name,
                phone,
                pincode: pin,
                district: data.district,
                service_needed: document.getElementById('service-needed')?.value || ''
              })
            });
            const wData = await wRes.json();
            showToast(wData.message || 'Added to West Bengal expansion waitlist!');
          } catch {
            showToast('Could not save waitlist right now.');
          }
        });
      }
    } catch {
      bookingPinStatusEl.hidden = true;
    }
  }

  bookingPinEl?.addEventListener('input', checkBookingPinCoverage);
  bookingDistrictEl?.addEventListener('change', () => {
    if ((bookingPinEl?.value || '').trim().length === 6) checkBookingPinCoverage();
  });

  function getBookingData() {
    const customerName = document.getElementById('customer-name')?.value.trim() || '';
    const phone = document.getElementById('customer-phone')?.value.trim() || '';
    const customerPincode = (bookingPinEl?.value || '').replace(/\D/g, '').slice(0, 6);
    const district = bookingDistrictEl?.value === 'Auto Detect' ? '' : bookingDistrictEl?.value || '';
    const area = document.getElementById('service-area')?.value || 'Kalyani';
    const deviceType = document.getElementById('device-type')?.value || 'Laptop';
    const serviceNeeded = document.getElementById('service-needed')?.value || 'Full PC/Laptop Service';
    const visitMode =
      document.querySelector('input[name="visit-mode"]:checked')?.value || 'Home Doorstep Visit';
    const paymentMode =
      document.querySelector('input[name="booking-payment-mode"]:checked')?.value || 'Online via Website';
    const preferredDate = document.getElementById('preferred-date')?.value || '';
    const preferredSlot = document.getElementById('preferred-slot')?.value || 'Earliest Available';
    const promoCode = appliedBookingPromo || document.getElementById('booking-promo-code')?.value.trim().toUpperCase() || '';
    const notes = document.getElementById('issue-notes')?.value.trim() || '';

    let courierDetails = '';
    if (visitMode === 'Courier Pickup & Drop') {
      const packChoice = courierPackagingEl?.value || 'Self-Packed';
      const pincode = document.getElementById('courier-pincode')?.value.trim() || customerPincode || 'Not provided';
      const returnPay = document.getElementById('return-payment')?.value || 'Prepaid (UPI)';
      courierDetails =
        `• Courier Option: ${packChoice}\n` +
        `• Pickup Pin Code: ${pincode}\n` +
        `• Return Payment: ${returnPay}\n`;
    }

    return {
      customerName,
      phone,
      customerPincode,
      district,
      area,
      deviceType,
      serviceNeeded,
      visitMode,
      paymentMode,
      preferredDate,
      preferredSlot,
      promoCode,
      courierDetails,
      notes
    };
  }

  function buildBookingSummary(bookingCode = '') {
    const d = getBookingData();
    const slotLine = d.preferredDate
      ? `• Preferred Schedule: ${d.preferredDate} (${d.preferredSlot})\n`
      : `• Preferred Slot: ${d.preferredSlot}\n`;
    const promoLine = d.promoCode ? `• Promo / Creator Code: ${d.promoCode}\n` : '';

    return (
      `Hello Galaxy Reboot! I would like to book a service:\n\n` +
      (bookingCode ? `• Booking Ref: ${bookingCode}\n` : '') +
      `• Name: ${d.customerName || 'Customer'}\n` +
      `• Phone: ${d.phone || 'Not provided'}\n` +
      `• Area: ${d.area}\n` +
      `• Visit Type: ${d.visitMode}\n` +
      slotLine +
      promoLine +
      d.courierDetails +
      `• Device: ${d.deviceType}\n` +
      `• Service Needed: ${d.serviceNeeded}\n` +
      `• Details / Bundle: ${d.notes || 'Please contact me to confirm.'}\n\n` +
      `(Understood: ₹300 inspection charge applies only if no service/repair is done, and is waived if I proceed.)`
    );
  }

  async function saveBookingToServer() {
    const d = getBookingData();
    const res = await fetch('/api/bookings', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(d)
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      const err = new Error(data.error || 'Could not save booking.');
      err.requiresAuth = Boolean(data.requiresAuth);
      throw err;
    }
    return data;
  }

  async function executeBookingSubmit(via) {
    const nameInput = document.getElementById('customer-name');
    const phoneInput = document.getElementById('customer-phone');
    if (!nameInput.value.trim() || phoneInput.value.replace(/\D/g, '').length < 10) {
      showToast('Please enter your name and valid 10-digit mobile number.');
      return;
    }
    const visitMode = document.querySelector('input[name="visit-mode"]:checked')?.value || 'Home Doorstep Visit';
    if (visitMode === 'Courier Pickup & Drop') {
      const packVal = courierPackagingEl?.value || '';
      const pinVal = (document.getElementById('courier-pincode')?.value || bookingPinEl?.value || '').trim();
      if (!packVal.includes('Outside Area') && !/^\d{6}$/.test(pinVal)) {
        showToast('Please enter a valid 6-digit Pickup Pin Code for courier/bike pickup.');
        document.getElementById('courier-pincode')?.focus();
        return;
      }
    }
    try {
      const saved = await saveBookingToServer();
      const bookingCode = saved.booking_code || '';
      const startOtp = saved.start_otp || '';
      const completeOtp = saved.complete_otp || '';
      const phoneVal = phoneInput.value.trim();

      rememberBookingLocally({
        booking_code: bookingCode,
        phone: phoneVal,
        start_otp: startOtp,
        complete_otp: completeOtp,
        service_needed: document.getElementById('service-needed')?.value || '',
        created_at: saved.created_at || ''
      });

      const summary = buildBookingSummary(bookingCode);
      const bookingSuccessBox = document.getElementById('booking-success-box');
      if (bookingSuccessBox) {
        bookingSuccessBox.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <strong style="font-family:var(--font-display);font-size:1.05rem;">Booking Confirmed: ${escapeHtml(bookingCode || 'Saved')}</strong>
            ${bookingCode ? `<button type="button" class="track-copy-btn" data-copy-text="${escapeHtml(bookingCode)}">Copy Booking ID</button>` : ''}
          </div>
          <p style="font-size:0.86rem;color:var(--text-secondary);margin:6px 0 0;">
            Dispatched to <strong>Galaxy Reboot Owner Studio</strong>${saved.nearby_technicians_count ? ` &amp; ${saved.nearby_technicians_count} nearby certified technician(s)` : ''}! Keep these two 4-digit OTPs handy:
          </p>
          ${
            startOtp
              ? `<div class="otp-grid">
                  <div class="otp-pill">
                    <small>1. Start Service OTP (Give on Arrival)</small>
                    <strong>${escapeHtml(startOtp)}</strong>
                  </div>
                  <div class="otp-pill">
                    <small>2. Complete OTP (Give After Work)</small>
                    <strong>${escapeHtml(completeOtp)}</strong>
                  </div>
                </div>`
              : ''
          }
          <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" id="booking-open-tracker-btn">
              Track Technician, Quotes &amp; Pay Online →
            </button>
          </div>
        `;
        bookingSuccessBox.querySelectorAll('[data-copy-text]').forEach((btn) => {
          btn.addEventListener('click', () => copyTextWithToast(btn.dataset.copyText, `Copied ${btn.dataset.copyText}!`));
        });
        document.getElementById('booking-open-tracker-btn')?.addEventListener('click', () => {
          if (typeof window.__openTrackBookingModal === 'function') {
            window.__openTrackBookingModal(bookingCode, phoneVal);
          }
        });
        bookingSuccessBox.hidden = false;
      }
      if (via === 'email') {
        const subject = encodeURIComponent(
          bookingCode ? `Service Booking ${bookingCode} — Galaxy Reboot` : 'Service Booking Request — Galaxy Reboot'
        );
        window.location.href = `mailto:${BUSINESS_CONFIG.email}?subject=${subject}&body=${encodeURIComponent(summary)}`;
      } else {
        showToast(bookingCode ? `Booking ${bookingCode} confirmed! Dual OTPs saved.` : 'Booking sent to Owner Dashboard!');
      }
      loadAccountSession();
      refreshCustomerNotifications({ showSystemAlert: false }).catch(() => {});
    } catch (err) {
      if (err.requiresAuth) {
        requireCustomerAuth('Sign in with your mobile number to confirm your service booking.', () => executeBookingSubmit(via));
        return;
      }
      showToast(err.message || 'Could not submit booking.');
    }
  }

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      executeBookingSubmit('direct');
    });
  }

  if (emailBtn) {
    emailBtn.addEventListener('click', () => {
      executeBookingSubmit('email');
    });
  }
  // Customer Reviews (/api/reviews)
  const REVIEWS_API_URL = '/api/reviews';
  const reviewsGrid = document.getElementById('reviews-grid');
  const reviewsSummary = document.getElementById('reviews-summary');
  const reviewForm = document.getElementById('review-form');
  const reviewSubmitBtn = document.getElementById('review-submit-btn');
  const reviewRatingInput = document.getElementById('review-rating');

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
      const res = await fetch(REVIEWS_API_URL);
      const data = await res.json();
      const list = Array.isArray(data.reviews) ? data.reviews : [];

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

  // 4. Customer review submit
  if (reviewForm) {
    reviewForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('review-name').value.trim();
      const area = document.getElementById('review-area').value;
      const service = document.getElementById('review-service').value;
      const rating = Number(reviewRatingInput.value) || 5;
      const feedback = document.getElementById('review-feedback').value.trim();
      const website = document.getElementById('review-website')?.value || '';

      if (!name || feedback.length < 10) return showToast('Please enter your name and at least 10 characters of feedback.');

      reviewSubmitBtn.disabled = true;
      reviewSubmitBtn.textContent = 'Posting...';
      try {
        const res = await fetch(REVIEWS_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, area, service, rating, feedback, website })
        });
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error(data.error || 'Could not submit review.');

        reviewForm.reset();
        reviewRatingInput.value = '5';
        updateStarUI(5);
        showToast('Thank you! Your review is live.');
        loadReviews();
      } catch (err) {
        showToast(err.message || 'Could not submit review right now.');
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
      category: 'Chargers, Batteries & Power Banks',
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
      category: 'Laptops & Notebooks',
      price: 21499,
      mrp: 29999,
      stock: 2,
      condition: 'Tested Refurbished',
      warranty: '6 Months Galaxy Reboot Warranty',
      image_url: '',
      description: '18-point lab tested, freshly serviced with new thermal paste, Windows 11 + MS Office ready to use.',
      cod_available: 0
    },
    {
      id: 5,
      name: '256GB 2.5" SATA III SSD (For Old Laptops & PCs)',
      category: 'SSDs & Storage',
      price: 1749,
      mrp: 2499,
      stock: 7,
      condition: 'Brand New',
      warranty: '3 Years Brand Warranty',
      image_url: '',
      description: 'Breathe new life into older Intel Core i3/i5/Pentium laptops and desktop PCs with fast SATA SSD speeds.',
      cod_available: 1
    },
    {
      id: 6,
      name: 'Arctic-Grade Thermal Paste + Anti-Static Brush Kit',
      category: 'Cables, Adapters & Accessories',
      price: 499,
      mrp: 799,
      stock: 10,
      condition: 'Brand New',
      warranty: 'Sealed Pack',
      image_url: '',
      description: 'High-conductivity non-conductive thermal compound for CPU/GPU cooling maintenance at home.',
      cod_available: 1
    }
  ];

  const PRODUCTS_PAGE_SIZE = 12;
  let storeProducts = [];
  let razorpayEnabled = false;
  let activeCategory = 'All';
  let activeSort = 'featured';
  const quickFilters = new Set();
  let searchQuery = '';
  let visibleProductsLimit = PRODUCTS_PAGE_SIZE;
  let cart = [];
  try {
    cart = JSON.parse(localStorage.getItem('gr_cart_v1') || '[]');
    if (!Array.isArray(cart)) cart = [];
  } catch {
    cart = [];
  }

  const productsGrid = document.getElementById('products-grid');
  const shopPaginationBar = document.getElementById('shop-pagination-bar');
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
  const stdFeeSubEl = document.getElementById('std-fee-sub');
  const samedayFeeLabelEl = document.getElementById('sameday-fee-label');
  const samedaySubEl = document.getElementById('sameday-sub');
  const cartSubtotalEl = document.getElementById('cart-subtotal');
  const cartShippingEl = document.getElementById('cart-shipping');
  const cartTotalEl = document.getElementById('cart-total');
  const placeOrderBtn = document.getElementById('place-order-btn');
  const orderSuccessBox = document.getElementById('order-success-box');

  function formatINR(amount) {
    return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
  }

  let currentUser = null;
  let accountOrders = [];
  let accountBookings = [];
  let pendingAuthAction = null;
  let sessionLoadPromise = null;
  let cartSyncTimer = null;

  async function requireCustomerAuth(reasonMessage, onAuthenticated) {
    if (sessionLoadPromise) {
      await sessionLoadPromise;
    }
    if (currentUser) {
      onAuthenticated();
      return;
    }
    pendingAuthAction = onAuthenticated;
    if (cartDrawer && !cartDrawer.hidden) {
      closeCart();
    }
    renderAccountAuthModal(reasonMessage);
  }

  function syncCartToServer() {
    if (!currentUser) return;
    clearTimeout(cartSyncTimer);
    cartSyncTimer = setTimeout(async () => {
      try {
        await fetch('/api/cart', {
          method: 'PUT',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: cart.map((c) => ({ id: c.id, qty: c.qty }))
          })
        });
      } catch {}
    }, 250);
  }

  function saveCart() {
    try {
      localStorage.setItem('gr_cart_v1', JSON.stringify(cart));
    } catch {}
    updateCartBadge();
    syncCartToServer();
  }

  function updateCartBadge() {
    const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
    if (cartCountEl) cartCountEl.textContent = String(totalQty);
    if (cartSubtitleEl) {
      cartSubtitleEl.textContent = `${totalQty} item${totalQty === 1 ? '' : 's'} selected`;
    }
  }

  function normalizeCategoryName(cat) {
    if (cat === 'Laptops') return 'Laptops & Notebooks';
    if (cat === 'Accessories') return 'Cables, Adapters & Accessories';
    if (cat === 'Chargers & Batteries') return 'Chargers, Batteries & Power Banks';
    return cat || '';
  }

  function matchesCategory(productCat, selectedCat) {
    if (selectedCat === 'All') return true;
    return normalizeCategoryName(productCat) === normalizeCategoryName(selectedCat);
  }

  function categorySvgMarkup(cat) {
    const label = (cat || '').toLowerCase();
    if (label.includes('mobile') || label.includes('smartphone') || label.includes('tablet') || label.includes('ipad')) {
      return '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="1.6"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/></svg>';
    }
    if (label.includes('watch') || label.includes('wearable')) {
      return '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="1.6"><rect x="6" y="6" width="12" height="12" rx="3"/><path d="M9 6V3h6v3M9 18v3h6v-3M12 9v3l2 1"/></svg>';
    }
    if (label.includes('television') || label.includes('tv') || label.includes('desktop') || label.includes('monitor')) {
      return '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="1.6"><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg>';
    }
    if (label.includes('audio') || label.includes('headphone') || label.includes('speaker')) {
      return '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="1.6"><path d="M4 13a8 8 0 0 1 16 0"/><rect x="2" y="13" width="4" height="7" rx="1.5"/><rect x="18" y="13" width="4" height="7" rx="1.5"/></svg>';
    }
    if (label.includes('camera') || label.includes('cctv')) {
      return '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="1.6"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>';
    }
    if (label.includes('printer') || label.includes('scanner')) {
      return '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="1.6"><path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>';
    }
    if (label.includes('router') || label.includes('wi-fi') || label.includes('network')) {
      return '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="1.6"><path d="M5 12.55a11 11 0 0 1 14.08 0M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01M2 8.82a15 15 0 0 1 20 0"/></svg>';
    }
    if (label.includes('gaming') || label.includes('console')) {
      return '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="1.6"><rect x="2" y="7" width="20" height="10" rx="4"/><path d="M6 12h4M8 10v4M15 11h.01M17 13h.01"/></svg>';
    }
    if (label.includes('refrigerator') || label.includes('washing') || label.includes('conditioner') || label.includes('kitchen') || label.includes('appliance')) {
      return '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="1.6"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M4 10h16M8 6h2M8 14h2"/></svg>';
    }
    if (label.includes('laptop')) {
      return '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="1.6"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M2 20h20"/></svg>';
    }
    if (label.includes('ssd') || label.includes('ram') || label.includes('processor') || label.includes('gpu') || label.includes('motherboard')) {
      return '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="1.6"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/></svg>';
    }
    if (label.includes('charger') || label.includes('batter') || label.includes('power') || label.includes('inverter') || label.includes('ups')) {
      return '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="1.6"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>';
    }
    return '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="1.6"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>';
  }

  function openProductQuickView(p) {
    const stockNum = Number(p.stock) || 0;
    const isCod = Number(p.cod_available ?? 1) === 1;
    const imgMarkup = p.image_url
      ? `<img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}" />`
      : categorySvgMarkup(p.category);

    openInfoModal(
      p.name,
      `<div class="quickview-media">${imgMarkup}</div>
       <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
         <span class="prod-pill ${((p.condition || '').toLowerCase().includes('new')) ? 'new' : 'refurb'}">${escapeHtml(p.condition || 'Brand New')}</span>
         <span class="prod-pill ${isCod ? 'new' : 'prepaid'}">${isCod ? 'COD Available' : 'Prepaid Only'}</span>
         <span class="prod-pill discount">${escapeHtml(p.category)}</span>
         ${p.seller_id && p.seller_name ? `<span class="prod-pill discount">Sold by: ${escapeHtml(p.seller_name)}</span>` : ''}
       </div>
       <p style="color:var(--text-secondary);font-size:0.94rem;line-height:1.55;margin-bottom:8px;">${escapeHtml(p.description)}</p>
       <p style="color:#94a3b8;font-size:0.78rem;line-height:1.45;margin-bottom:12px;padding:7px 10px;border-radius:8px;background:rgba(56,189,248,0.08);border:1px solid rgba(56,189,248,0.2);">Image is for visual reference only — exact appearance or label may vary by model/FRU.</p>
       <div style="font-size:0.86rem;color:var(--text-muted);margin-bottom:12px;">
         Warranty: <strong style="color:var(--text-primary);">${escapeHtml(p.warranty || 'Warranty Included')}</strong> &bull;
         Stock: <strong style="color:${stockNum > 0 ? '#6ee7b7' : '#fca5a5'};">${stockNum > 0 ? `${stockNum} available` : 'Out of Stock'}</strong>
       </div>
       <div style="display:flex;align-items:baseline;gap:10px;margin-bottom:16px;">
         <span style="font-family:var(--font-display);font-size:1.5rem;font-weight:700;">${formatINR(p.price)}</span>
         ${Number(p.mrp) > Number(p.price) ? `<span class="product-mrp">${formatINR(p.mrp)}</span>` : ''}
       </div>
       ${!p.seller_id ? `<div style="margin-bottom:12px;">
         <label for="qv-spec-note" style="display:block;font-size:0.78rem;font-weight:700;color:#7dd3fc;margin-bottom:4px;">Need Exact Wattage / Size / Model? (Galaxy Reboot Direct Only)</label>
         <input type="text" id="qv-spec-note" maxlength="200" placeholder="Optional: e.g. Need exact 85W, 15.6&quot;, 5600MHz, or laptop model..." style="width:100%;padding:8px 10px;border-radius:8px;background:var(--bg-surface);color:var(--text-primary);border:1px solid rgba(56,189,248,0.3);font-size:0.82rem;" />
       </div>` : ''}
       <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
         <button type="button" class="btn btn-ghost btn-sm" id="qv-add-btn" ${stockNum === 0 ? 'disabled' : ''}>${stockNum === 0 ? 'Sold Out' : 'Add to Cart'}</button>
         <button type="button" class="btn btn-primary btn-sm" id="qv-buy-btn" ${stockNum === 0 ? 'disabled' : ''}>Buy Now</button>
       </div>`
    );

    document.getElementById('qv-add-btn')?.addEventListener('click', () => {
      const qvSpec = !p.seller_id ? (document.getElementById('qv-spec-note')?.value.trim() || '') : '';
      if (infoBackdrop) infoBackdrop.hidden = true;
      addToCart({ ...p, spec_note: qvSpec }, false);
    });
    document.getElementById('qv-buy-btn')?.addEventListener('click', () => {
      const qvSpec = !p.seller_id ? (document.getElementById('qv-spec-note')?.value.trim() || '') : '';
      if (infoBackdrop) infoBackdrop.hidden = true;
      addToCart({ ...p, spec_note: qvSpec }, true);
    });
  }

  function renderProducts() {
    if (!productsGrid) return;
    const q = searchQuery.trim().toLowerCase();
    const filtered = storeProducts.filter((p) => {
      const catMatch = matchesCategory(p.category, activeCategory);
      const textMatch =
        !q ||
        String(p.name || '').toLowerCase().includes(q) ||
        String(p.category || '').toLowerCase().includes(q) ||
        String(p.brand || '').toLowerCase().includes(q) ||
        String(p.highlights_json || '').toLowerCase().includes(q) ||
        String(p.description || '').toLowerCase().includes(q);
      if (!catMatch || !textMatch) return false;
      if (quickFilters.has('instock') && Number(p.stock || 0) <= 0) return false;
      if (quickFilters.has('freeship') && Number(p.free_shipping || 0) !== 1) return false;
      if (quickFilters.has('cod') && Number(p.cod_available ?? 1) !== 1) return false;
      if (quickFilters.has('new') && !String(p.condition || '').toLowerCase().includes('new')) return false;
      return true;
    });

    if (activeSort === 'price-asc') {
      filtered.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    } else if (activeSort === 'price-desc') {
      filtered.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    } else if (activeSort === 'rating-desc') {
      filtered.sort((a, b) => Number(b.avg_rating || 0) - Number(a.avg_rating || 0) || Number(b.review_count || 0) - Number(a.review_count || 0));
    } else if (activeSort === 'newest') {
      filtered.sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
    }

    productsGrid.innerHTML = '';
    if (!filtered.length) {
      if (shopPaginationBar) {
        shopPaginationBar.innerHTML = '';
        shopPaginationBar.hidden = true;
      }
      const empty = document.createElement('div');
      empty.className = 'cart-empty-state';
      empty.style.gridColumn = '1 / -1';
      empty.textContent = 'No matching products found. Try another category or keyword.';
      productsGrid.appendChild(empty);
      return;
    }

    const totalFiltered = filtered.length;
    const visibleProducts = filtered.slice(0, visibleProductsLimit);

    visibleProducts.forEach((p, idx) => {
      const card = document.createElement('article');
      card.className = 'product-card spatial-enter';
      card.style.setProperty('--stagger-i', String(Math.min(idx, 10)));

      const productHref = `./product.html?id=${encodeURIComponent(p.id)}`;
      const media = document.createElement('a');
      media.href = productHref;
      media.className = 'product-media clickable';
      media.title = `View ${p.name} — photos, video & specs`;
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

      if (Number(p.has_video) === 1) {
        const vidPill = document.createElement('span');
        vidPill.className = 'prod-pill discount';
        vidPill.textContent = '▶ Video';
        badges.appendChild(vidPill);
      } else if (Number(p.media_count) > 1) {
        const multiPill = document.createElement('span');
        multiPill.className = 'prod-pill discount';
        multiPill.textContent = `${p.media_count} Photos`;
        badges.appendChild(multiPill);
      }

      if (Number(p.cod_available ?? 1) === 0) {
        const prepaidPill = document.createElement('span');
        prepaidPill.className = 'prod-pill prepaid';
        prepaidPill.textContent = 'Prepaid Only';
        badges.appendChild(prepaidPill);
      } else if (Number(p.mrp) > Number(p.price)) {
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
      catEl.textContent = p.seller_id && p.seller_name ? `${p.category} • Sold by ${p.seller_name}` : p.category;

      const titleEl = document.createElement('a');
      titleEl.href = productHref;
      titleEl.className = 'product-title clickable';
      titleEl.textContent = p.name;

      const ratingLine = document.createElement('div');
      ratingLine.className = 'card-rating-line';
      if (Number(p.review_count) > 0) {
        ratingLine.innerHTML = `<span class="pdp-star-badge small">${Number(p.avg_rating || 5).toFixed(1)} ★</span><span class="card-rating-count">(${p.review_count})</span>`;
      } else {
        ratingLine.innerHTML = `<span class="card-view-link">View Full Details, Media &amp; Reviews →</span>`;
      }
      ratingLine.style.cursor = 'pointer';
      ratingLine.addEventListener('click', () => {
        window.location.href = `./product.html?id=${p.id}`;
      });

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
      if (Number(p.free_shipping || 0) === 1) {
        const freeBadge = document.createElement('span');
        freeBadge.className = 'prod-pill new';
        freeBadge.style.fontSize = '0.7rem';
        freeBadge.textContent = 'Free Delivery';
        priceRow.appendChild(freeBadge);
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
      body.append(catEl, titleEl, ratingLine, descEl, metaRow, priceRow, ctaRow);
      card.append(media, body);
      productsGrid.appendChild(card);
    });

    if (shopPaginationBar) {
      shopPaginationBar.innerHTML = '';
      if (totalFiltered > PRODUCTS_PAGE_SIZE || visibleProducts.length < totalFiltered) {
        const countPill = document.createElement('span');
        countPill.className = 'shop-pagination-count';
        countPill.textContent = `Showing ${visibleProducts.length} of ${totalFiltered} products`;
        shopPaginationBar.appendChild(countPill);

        if (visibleProducts.length < totalFiltered) {
          const remaining = totalFiltered - visibleProducts.length;
          const nextBatch = Math.min(PRODUCTS_PAGE_SIZE, remaining);
          const moreBtn = document.createElement('button');
          moreBtn.type = 'button';
          moreBtn.className = 'btn btn-primary btn-sm';
          moreBtn.textContent = `See More (+${nextBatch}) ↓`;
          moreBtn.addEventListener('click', () => {
            visibleProductsLimit += PRODUCTS_PAGE_SIZE;
            renderProducts();
          });
          shopPaginationBar.appendChild(moreBtn);

          if (remaining > PRODUCTS_PAGE_SIZE) {
            const allBtn = document.createElement('button');
            allBtn.type = 'button';
            allBtn.className = 'btn btn-ghost btn-sm';
            allBtn.textContent = `Show All (${totalFiltered})`;
            allBtn.addEventListener('click', () => {
              visibleProductsLimit = totalFiltered;
              renderProducts();
            });
            shopPaginationBar.appendChild(allBtn);
          }
        }

        if (visibleProductsLimit > PRODUCTS_PAGE_SIZE) {
          const lessBtn = document.createElement('button');
          lessBtn.type = 'button';
          lessBtn.className = 'btn btn-ghost btn-sm';
          lessBtn.textContent = 'Show Less ↑';
          lessBtn.addEventListener('click', () => {
            visibleProductsLimit = PRODUCTS_PAGE_SIZE;
            renderProducts();
            document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          });
          shopPaginationBar.appendChild(lessBtn);
        }

        shopPaginationBar.hidden = false;
      } else {
        shopPaginationBar.hidden = true;
      }
    }
  }

  function syncCartWithProducts() {
    if (!storeProducts.length || !cart.length) return;
    const byId = new Map(storeProducts.map((p) => [Number(p.id), p]));
    let changed = false;
    cart = cart
      .map((item) => {
        const prod = byId.get(Number(item.id));
        if (!prod) return item;
        const maxStock = Math.max(0, Number(prod.stock) || 0);
        const nextQty = maxStock > 0 ? Math.min(item.qty, maxStock) : item.qty;
        if (
          item.name !== prod.name ||
          (item.category || '') !== (prod.category || '') ||
          Number(item.weight_kg || 0) !== Number(prod.weight_kg || 0) ||
          Number(item.free_shipping || 0) !== Number(prod.free_shipping || 0) ||
          Number(item.price) !== Number(prod.price) ||
          Number(item.stock) !== maxStock ||
          Number(item.cod_available ?? 1) !== Number(prod.cod_available ?? 1) ||
          nextQty !== item.qty
        ) {
          changed = true;
        }
        return {
          id: prod.id,
          name: prod.name,
          category: prod.category || '',
          weight_kg: Number(prod.weight_kg || 0),
          free_shipping: Number(prod.free_shipping || 0),
          price: Number(prod.price),
          stock: maxStock,
          cod_available: Number(prod.cod_available ?? 1),
          seller_id: prod.seller_id || null,
          spec_note: !prod.seller_id ? String(item.spec_note || '').trim().slice(0, 200) : '',
          qty: nextQty
        };
      })
      .filter((item) => item.name);
    if (changed) {
      try {
        localStorage.setItem('gr_cart_v1', JSON.stringify(cart));
      } catch {}
    }
    updateCartBadge();
    if (cartDrawer && !cartDrawer.hidden) {
      renderCart();
    }
  }

  function addToCart(product, openDrawerAfter, addQty = 1) {
    const existing = cart.find((c) => Number(c.id) === Number(product.id));
    const maxStock = Number(product.stock) || 1;
    const requestedQty = Math.max(1, Number(addQty) || 1);
    const isInHouse = !product.seller_id;
    const nextSpecNote = isInHouse ? String(product.spec_note || '').trim().slice(0, 200) : '';
    if (existing) {
      if (existing.qty >= maxStock) {
        if (nextSpecNote) {
          existing.spec_note = nextSpecNote;
          saveCart();
          renderCart();
        }
        showToast(`Maximum available stock (${maxStock}) reached.`);
        if (openDrawerAfter) openCart();
        return;
      }
      existing.qty = Math.min(maxStock, existing.qty + requestedQty);
      existing.category = product.category || existing.category || '';
      existing.weight_kg = Number(product.weight_kg ?? existing.weight_kg ?? 0);
      existing.free_shipping = Number(product.free_shipping ?? existing.free_shipping ?? 0);
      existing.cod_available = Number(product.cod_available ?? 1);
      existing.seller_id = product.seller_id || null;
      if (nextSpecNote) existing.spec_note = nextSpecNote;
      if (!isInHouse) existing.spec_note = '';
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        category: product.category || '',
        weight_kg: Number(product.weight_kg || 0),
        free_shipping: Number(product.free_shipping || 0),
        price: Number(product.price),
        stock: maxStock,
        cod_available: Number(product.cod_available ?? 1),
        seller_id: product.seller_id || null,
        spec_note: nextSpecNote,
        qty: Math.min(maxStock, requestedQty)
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

  // Local express hyperlocal PINs within 45 km of Pickup Hub 741249 (Haringhata)
  const SAMEDAY_45KM_PINS = new Set([
    '741249','741221','741246','741252','741257','741234','741235','741250','741251','741222','741223','741224','741245','741253','743145','743134','743135','743136',
    '741201','741202','741204','741232','741233','741238','741247','741248','741255','741256','743263','743222','743221','743262','743248','743165','743166','743123','743126','743127','743128','700120','700121','700122','700123','700124','700125','700126','700127','700128','700129','700130','700131',
    '743235','741101','741102','741103','700028','700030','700051','700052','700055','700059','700065','700074','700079','700080','700081','700091','700101','700102','700110','700111','700112','700113','700114','700115','700116','700117','700118','700119','700132','700135','700136','700156','700157'
  ]);

  function isNearbyPincode(pin) {
    return SAMEDAY_45KM_PINS.has(String(pin || '').trim());
  }

  let latestShippingQuote = null;
  let lastQuoteSignature = '';
  let quoteFetchTimer = null;

  function computeLocalInstallFee(subtotal, wantInstall) {
    if (!wantInstall || Number(subtotal) <= 0) return 0;
    const sub = Number(subtotal);
    if (sub < 10000) return 500;
    return Math.min(2500, Math.round((sub * 0.05) / 50) * 50);
  }

  function buildLocalFallbackQuote() {
    const pin = (checkoutPincodeInput?.value || '').trim();
    const pay = document.querySelector('input[name="checkout-payment"]:checked')?.value || 'UPI / Instant QR';
    const mode = getSelectedDeliveryMode();
    const wantInstall = Boolean(document.getElementById('checkout-install')?.checked);
    const hasPin = /^\d{6}$/.test(pin);
    const p3 = Number(pin.slice(0, 3));
    const inWb = !hasPin || (/^7[0-4]\d{4}$/.test(pin) && p3 !== 737 && p3 !== 744);
    const isCod = pay === 'Cash on Delivery (COD)';
    const sub = cart.reduce((s, i) => s + Number(i.price || 0) * Number(i.qty || 1), 0);
    const billable = cart.filter((i) => Number(i.free_shipping || 0) !== 1);
    const allFree = billable.length === 0 && cart.length > 0;
    const codSur = isCod ? Math.round(Math.max(45, sub * 0.03) * 1.18) : 0;
    let totalKg = 0;
    let billUnits = 0;
    for (const i of billable) {
      const cat = i.category || '';
      const defKg = /Desktop|Television|Refrigerator|Washing|Air Conditioner/i.test(cat)
        ? 10
        : /Laptop|Printer|Kitchen|Inverter/i.test(cat)
          ? 3.5
          : /Tablet|Processor|Charger|Router|Camera|Gaming/i.test(cat)
            ? 1.5
            : 0.5;
      const w = Number(i.weight_kg) > 0 ? Number(i.weight_kg) : defKg;
      const q = Math.max(1, Number(i.qty) || 1);
      totalKg += w * q;
      billUnits += q;
    }
    const billedKg = allFree ? 0 : Math.max(0.5, Math.ceil(totalKg * 2) / 2);
    const slabs = allFree ? 0 : Math.max(0, Math.round((billedKg - 0.5) * 2));
    const basePack = allFree ? 0 : (billedKg > 2 ? 60 : billedKg > 0.5 ? 45 : 30) + (billUnits > 2 ? Math.min(30, (billUnits - 2) * 10) : 0);
    const stdPrepaid = allFree ? 0 : ((inWb ? 69 : 109) + slabs * (inWb ? 25 : 35) + basePack);
    const stdTotal = stdPrepaid + codSur;
    const quickEligible = (allFree ? true : billedKg <= 5.0) && hasPin && isNearbyPincode(pin);
    const tierZoneBase = billedKg > 2 ? 159 : billedKg > 0.5 ? 139 : 119;
    const quickPrepaid = (tierZoneBase + slabs * 20) + basePack;
    const quickTotal = quickPrepaid + codSur;
    const useSameDay = mode === 'Same-Day Bike Delivery' && quickEligible;
    return {
      allFreeShipping: allFree,
      packagingFee: basePack,
      codSurcharge: codSur,
      installationFee: computeLocalInstallFee(sub, wantInstall),
      hasValidPin: hasPin,
      inWestBengal: inWb,
      zoneLabel: !hasPin ? 'West Bengal Base' : inWb ? 'West Bengal' : 'All-India',
      standardPrepaidTotal: stdPrepaid,
      standardSelectedTotal: stdTotal,
      sameDayEligible: quickEligible,
      sameDayReason: !allFree && billedKg > 5.0
        ? 'Unavailable for heavy items (> 5 kg) — Standard Delivery selected'
        : !hasPin
          ? 'Enter 6-digit PIN above to check Same-Day availability'
          : quickEligible
            ? `✓ Same-Day Express available for PIN ${pin}`
            : `Same-Day Express not available for PIN ${pin} (over 45 km away)`,
      sameDayTotal: quickTotal,
      activeShippingTotal: useSameDay ? quickTotal : stdTotal
    };
  }

  function applyShippingQuoteToUi(quote) {
    latestShippingQuote = quote;
    const q = quote || buildLocalFallbackQuote();
    const isCod = (document.querySelector('input[name="checkout-payment"]:checked')?.value || '') === 'Cash on Delivery (COD)';
    const sub = cart.reduce((s, i) => s + Number(i.price || 0) * Number(i.qty || 1), 0);
    const previewCodFee = Math.round(Math.max(45, sub * 0.03) * 1.18);

    if (stdFeeLabelEl) {
      stdFeeLabelEl.textContent = q.standardSelectedTotal === 0 ? 'FREE' : formatINR(q.standardSelectedTotal);
    }
    if (stdFeeSubEl) {
      stdFeeSubEl.textContent = q.allFreeShipping && !isCod
        ? 'Free delivery included on items in cart • 2–5 business days'
        : 'Estimated 2–5 business days • Tracked delivery';
    }

    const codNote = document.getElementById('payment-cod-note');
    const installChecked = Boolean(document.getElementById('checkout-install')?.checked);
    if (codNote && !cartHasPrepaidOnly() && !installChecked) {
      codNote.textContent = isCod
        ? `Pay at doorstep (+₹${q.codSurcharge} COD handling fee included)`
        : `Pay at doorstep (+₹${previewCodFee} COD handling fee if chosen)`;
    }

    if (samedayCardEl && samedayRadioEl && samedayPinStatusEl) {
      samedayPinStatusEl.classList.remove('ok', 'no');
      const pin = (checkoutPincodeInput?.value || '').trim();
      if (samedayFeeLabelEl) {
        samedayFeeLabelEl.textContent = q.sameDayEligible ? formatINR(q.sameDayTotal) : (pin.length < 6 ? 'PIN Needed' : 'Unavailable');
      }
      if (samedaySubEl) {
        samedaySubEl.textContent = 'Same-day doorstep delivery for eligible nearby PIN codes (≤ 45 km)';
      }
      if (!q.sameDayEligible) {
        samedayCardEl.classList.add('disabled');
        samedayRadioEl.disabled = true;
        if (pin.length >= 6 || /heavy/i.test(q.sameDayReason || '')) {
          samedayPinStatusEl.classList.add('no');
        }
        samedayPinStatusEl.textContent = q.sameDayReason || 'Enter 6-digit PIN above to check Same-Day availability';
        const stdRadio = standardCardEl?.querySelector('input[type="radio"]');
        if (samedayRadioEl.checked && stdRadio) {
          stdRadio.checked = true;
        }
      } else {
        samedayCardEl.classList.remove('disabled');
        samedayRadioEl.disabled = false;
        samedayPinStatusEl.classList.add('ok');
        samedayPinStatusEl.textContent = q.sameDayReason;
      }
    }
  }

  function scheduleServerShippingQuote() {
    if (!cart.length) return;
    const pin = (checkoutPincodeInput?.value || '').trim();
    const deliveryMode = getSelectedDeliveryMode();
    const paymentMethod = document.querySelector('input[name="checkout-payment"]:checked')?.value || 'UPI / Instant QR';
    const wantInstall = Boolean(document.getElementById('checkout-install')?.checked);
    const sig = JSON.stringify({
      items: cart.map((c) => [c.id, c.qty]),
      pin,
      deliveryMode,
      paymentMethod,
      wantInstall
    });
    if (sig === lastQuoteSignature && latestShippingQuote) return;
    clearTimeout(quoteFetchTimer);
    quoteFetchTimer = setTimeout(async () => {
      try {
        const res = await fetch('/api/shipping-quote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: cart.map((c) => ({
              id: c.id,
              category: c.category || '',
              price: c.price,
              weight_kg: Number(c.weight_kg || 0),
              free_shipping: Number(c.free_shipping || 0),
              qty: c.qty
            })),
            pincode: pin,
            deliveryMode,
            paymentMethod,
            wantInstall
          })
        });
        const data = await res.json();
        if (res.ok && data.ok && data.quote) {
          lastQuoteSignature = sig;
          applyShippingQuoteToUi(data.quote);
          updateTotalsDisplayOnly();
        }
      } catch {}
    }, 120);
  }

  function getSelectedDeliveryMode() {
    return (
      document.querySelector('input[name="checkout-delivery"]:checked')?.value ||
      'Standard Delivery'
    );
  }

  function cartHasPrepaidOnly() {
    return cart.some((item) => Number(item.cod_available ?? 1) === 0);
  }

  function updatePaymentAvailability() {
    const upiRadio = document.querySelector('input[name="checkout-payment"][value="UPI / Instant QR"]');
    const upiNote = document.getElementById('payment-upi-note');
    const cardPill = document.getElementById('payment-card-pill');
    const cardRadio = document.getElementById('payment-card-radio');
    const cardNote = document.getElementById('payment-card-note');
    const codPill = document.getElementById('payment-cod-pill');
    const codRadio = document.getElementById('payment-cod-radio');
    const codNote = document.getElementById('payment-cod-note');
    const installChecked = Boolean(document.getElementById('checkout-install')?.checked);

    if (upiNote) {
      upiNote.textContent = razorpayEnabled
        ? 'Instant UPI via Razorpay • Lowest shipping fee'
        : 'Lowest shipping fee • Instant confirmation / WhatsApp QR';
    }

    if (cardPill && cardRadio && cardNote) {
      cardRadio.disabled = !razorpayEnabled;
      cardPill.classList.toggle('disabled', !razorpayEnabled);
      cardNote.textContent = razorpayEnabled
        ? 'Powered by Razorpay • Visa, Mastercard, RuPay, NetBanking, Wallets'
        : 'Online Checkout';
      if (!razorpayEnabled && cardRadio.checked && upiRadio) {
        upiRadio.checked = true;
      }
    }

    if (codPill && codRadio && codNote) {
      const codBlocked = cartHasPrepaidOnly() || installChecked;
      codRadio.disabled = codBlocked;
      codPill.classList.toggle('disabled', codBlocked);
      codNote.textContent = installChecked
        ? 'Prepaid Only — Required when Doorstep Fitting is selected'
        : codBlocked
          ? 'Unavailable — Prepaid-Only item (e.g. Laptop) in cart'
          : 'Pay when parcel arrives (extra COD handling fee)';
      if (codBlocked && codRadio.checked && upiRadio) {
        upiRadio.checked = true;
      }
    }
  }

  function updateDeliverySegments() {
    updatePaymentAvailability();
    const fallback = buildLocalFallbackQuote();
    applyShippingQuoteToUi(fallback);
    scheduleServerShippingQuote();
  }

  function getShippingFee() {
    const q = latestShippingQuote || buildLocalFallbackQuote();
    return Number(q.activeShippingTotal || 0);
  }

  function updateTotalsDisplayOnly() {
    const subtotal = getCartSubtotal();
    const wantInstall = Boolean(document.getElementById('checkout-install')?.checked);
    const q = latestShippingQuote || buildLocalFallbackQuote();
    const baseShipping = Number(q.activeShippingTotal || 0);
    const discountAmount = appliedPromo ? Math.min(subtotal, Number(appliedPromo.discountAmount) || 0) : 0;
    const shipDiscount = appliedPromo ? Math.min(baseShipping, Number(appliedPromo.shippingDiscount) || 0) : 0;
    const finalShipping = Math.max(0, baseShipping - shipDiscount);
    const installFee = computeLocalInstallFee(subtotal, wantInstall);
    const previewInstall = computeLocalInstallFee(subtotal, true);
    const totalPayable = Math.max(1, subtotal - discountAmount + finalShipping + installFee);

    const installBadgeEl = document.getElementById('install-fee-badge');
    const installRowEl = document.getElementById('cart-install-row');
    const installFeeEl = document.getElementById('cart-install-fee');
    if (installBadgeEl) installBadgeEl.textContent = formatINR(previewInstall || 500);
    if (installRowEl && installFeeEl) {
      installRowEl.hidden = installFee <= 0;
      installFeeEl.textContent = formatINR(installFee);
    }

    if (cartSubtotalEl) cartSubtotalEl.textContent = formatINR(subtotal);
    if (cartDiscountRowEl && cartDiscountEl) {
      cartDiscountRowEl.hidden = discountAmount <= 0;
      cartDiscountEl.textContent = `−${formatINR(discountAmount)}`;
    }
    if (cartShippingEl) cartShippingEl.textContent = finalShipping === 0 ? 'FREE' : formatINR(finalShipping);
    if (cartTotalEl) cartTotalEl.textContent = formatINR(totalPayable);
  }

  let appliedPromo = null;
  const promoCodeInput = document.getElementById('checkout-promo-code');
  const applyPromoBtn = document.getElementById('apply-promo-btn');
  const removePromoBtn = document.getElementById('remove-promo-btn');
  const promoStatusEl = document.getElementById('promo-applied-status');
  const cartDiscountRowEl = document.getElementById('cart-discount-row');
  const cartDiscountEl = document.getElementById('cart-discount');

  function getCartSubtotal() {
    return cart.reduce((sum, item) => sum + Number(item.price) * Number(item.qty), 0);
  }

  async function validateCheckoutPromo(codeStr, silent = false) {
    const code = String(codeStr || '').trim();
    if (!code) {
      appliedPromo = null;
      if (promoStatusEl) {
        promoStatusEl.className = 'promo-status';
        promoStatusEl.textContent = '';
      }
      if (removePromoBtn) removePromoBtn.hidden = true;
      renderCart();
      return;
    }
    const subtotal = getCartSubtotal();
    const baseShip = getShippingFee();
    if (!silent && promoStatusEl) {
      promoStatusEl.className = 'promo-status';
      promoStatusEl.textContent = 'Checking promo code...';
    }
    try {
      const trackParam = silent ? '' : '&track=apply';
      const res = await fetch(
        `/api/promo?code=${encodeURIComponent(code)}&subtotal=${encodeURIComponent(subtotal)}&shipping=${encodeURIComponent(baseShip)}${trackParam}`
      );
      const data = await res.json();
      if (!res.ok || !data.ok) {
        appliedPromo = null;
        if (promoStatusEl) {
          promoStatusEl.className = 'promo-status err';
          promoStatusEl.textContent = data.error || 'Invalid promo code.';
        }
        if (removePromoBtn) removePromoBtn.hidden = true;
        renderCart();
        return;
      }
      appliedPromo = data.promo;
      if (promoCodeInput) promoCodeInput.value = appliedPromo.code;
      if (removePromoBtn) removePromoBtn.hidden = false;
      if (promoStatusEl) {
        promoStatusEl.className = 'promo-status ok';
        promoStatusEl.textContent = `✓ ${appliedPromo.code} applied: ${appliedPromo.discountText}`;
      }
      renderCart();
    } catch {
      if (!silent && promoStatusEl) {
        promoStatusEl.className = 'promo-status err';
        promoStatusEl.textContent = 'Could not verify code right now.';
      }
    }
  }

  applyPromoBtn?.addEventListener('click', () => validateCheckoutPromo(promoCodeInput?.value));
  removePromoBtn?.addEventListener('click', () => {
    if (promoCodeInput) promoCodeInput.value = '';
    validateCheckoutPromo('');
  });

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
    const prodMap = new Map(storeProducts.map((p) => [Number(p.id), p]));
    cart.forEach((item, idx) => {
      if ((!item.name || !Number.isFinite(Number(item.price))) && prodMap.has(Number(item.id))) {
        const prod = prodMap.get(Number(item.id));
        item.name = prod.name;
        item.price = Number(prod.price);
        item.stock = Math.max(0, Number(prod.stock) || 0);
        item.category = prod.category || '';
        item.weight_kg = Number(prod.weight_kg || 0);
        item.free_shipping = Number(prod.free_shipping || 0);
        item.cod_available = Number(prod.cod_available ?? 1);
        item.seller_id = prod.seller_id || null;
      }
      const itemPrice = Number(item.price) || 0;
      const itemName = item.name || `Item #${item.id}`;
      subtotal += itemPrice * Number(item.qty);
      const row = document.createElement('div');
      row.className = 'cart-item-row';

      const info = document.createElement('div');
      const title = document.createElement('div');
      title.style.fontWeight = '700';
      title.style.fontSize = '0.9rem';
      title.textContent = itemName;
      const sub = document.createElement('div');
      sub.style.fontSize = '0.82rem';
      sub.style.color = 'var(--text-muted)';
      sub.textContent = `${formatINR(itemPrice)} × ${item.qty} = ${formatINR(itemPrice * item.qty)}`;
      info.append(title, sub);
      if (!item.seller_id) {
        const specInput = document.createElement('input');
        specInput.type = 'text';
        specInput.maxLength = 200;
        specInput.placeholder = 'Exact size / wattage / model (optional)';
        specInput.value = item.spec_note || '';
        specInput.style.cssText = 'margin-top:6px;width:100%;padding:5px 8px;border-radius:7px;background:rgba(15,23,42,0.7);color:#7dd3fc;border:1px solid rgba(56,189,248,0.28);font-size:0.75rem;';
        specInput.addEventListener('input', () => {
          item.spec_note = specInput.value.trim().slice(0, 200);
          saveCart();
        });
        info.appendChild(specInput);
      }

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

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'cart-remove-btn';
      removeBtn.title = 'Remove item';
      removeBtn.setAttribute('aria-label', `Remove ${item.name}`);
      removeBtn.textContent = '×';
      removeBtn.addEventListener('click', () => {
        cart.splice(idx, 1);
        saveCart();
        renderCart();
      });

      controls.append(minus, qtyText, plus, removeBtn);
      row.append(info, controls);
      cartItemsList.appendChild(row);
    });

    const checkoutSpecWrap = document.getElementById('checkout-spec-wrap');
    if (checkoutSpecWrap) {
      checkoutSpecWrap.hidden = !cart.some((c) => !c.seller_id);
    }

    updateDeliverySegments();
    updateTotalsDisplayOnly();
    updateCartBadge();
    if (appliedPromo && appliedPromo.code && cart.length > 0) {
      const promoCheckSig = `${appliedPromo.code}:${subtotal}:${getShippingFee()}`;
      if (renderCart._lastPromoSig !== promoCheckSig) {
        renderCart._lastPromoSig = promoCheckSig;
        validateCheckoutPromo(appliedPromo.code, true);
      }
    }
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
      updateTotalsDisplayOnly();
    });
  }
  document.querySelectorAll('input[name="checkout-delivery"]').forEach((r) => {
    r.addEventListener('change', () => {
      updateDeliverySegments();
      updateTotalsDisplayOnly();
    });
  });
  document.querySelectorAll('input[name="checkout-payment"]').forEach((r) => {
    r.addEventListener('change', () => {
      updateDeliverySegments();
      updateTotalsDisplayOnly();
    });
  });
  document.getElementById('checkout-install')?.addEventListener('change', () => {
    updateDeliverySegments();
    updateTotalsDisplayOnly();
  });

  const shopSortSelect = document.getElementById('shop-sort');
  if (shopSortSelect) {
    shopSortSelect.addEventListener('change', () => {
      activeSort = shopSortSelect.value || 'featured';
      visibleProductsLimit = PRODUCTS_PAGE_SIZE;
      renderProducts();
    });
  }

  document.querySelectorAll('#shop-quick-filters .quick-filter-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const key = chip.dataset.qfilter;
      if (!key) return;
      if (quickFilters.has(key)) {
        quickFilters.delete(key);
        chip.classList.remove('active');
        chip.setAttribute('aria-pressed', 'false');
      } else {
        quickFilters.add(key);
        chip.classList.add('active');
        chip.setAttribute('aria-pressed', 'true');
      }
      visibleProductsLimit = PRODUCTS_PAGE_SIZE;
      renderProducts();
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (infoBackdrop && !infoBackdrop.hidden) {
        pendingAuthAction = null;
        infoBackdrop.hidden = true;
      } else if (cartDrawer && !cartDrawer.hidden) {
        closeCart();
      }
    }
  });

  const shopCategorySelect = document.getElementById('shop-category-select');
  function applyCategoryFilter(cat, scrollTabIntoView) {
    activeCategory = cat || 'All';
    visibleProductsLimit = PRODUCTS_PAGE_SIZE;
    document.querySelectorAll('#shop-filters .tab-btn').forEach((b) => {
      const match = (b.dataset.category || 'All') === activeCategory;
      b.classList.toggle('active', match);
      if (match && scrollTabIntoView) {
        b.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    });
    if (shopCategorySelect) shopCategorySelect.value = activeCategory;
    renderProducts();
  }

  document.querySelectorAll('#shop-filters .tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyCategoryFilter(btn.dataset.category || 'All', false);
    });
  });

  if (shopCategorySelect) {
    shopCategorySelect.addEventListener('change', () => {
      applyCategoryFilter(shopCategorySelect.value || 'All', true);
    });
  }

  if (shopSearchInput) {
    shopSearchInput.addEventListener('input', () => {
      searchQuery = shopSearchInput.value || '';
      visibleProductsLimit = PRODUCTS_PAGE_SIZE;
      renderProducts();
    });
  }

  async function loadProducts() {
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
    syncCartWithProducts();
    updatePaymentAvailability();
    if (productsGrid) renderProducts();
  }

  function ensureRazorpayLoaded() {
    return new Promise((resolve, reject) => {
      if (window.Razorpay) return resolve();
      const existing = document.querySelector('script[src*="checkout.razorpay.com/v1/checkout.js"]');
      if (existing) {
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => reject(new Error('Could not load Razorpay')), { once: true });
        return;
      }
      const s = document.createElement('script');
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      s.onload = resolve;
      s.onerror = () => reject(new Error('Could not load Razorpay'));
      document.head.appendChild(s);
    });
  }

  const RECENT_ORDERS_STORAGE_KEY = 'gr_recent_orders_v1';

  function getSavedRecentOrders() {
    try {
      const list = JSON.parse(localStorage.getItem(RECENT_ORDERS_STORAGE_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  function rememberOrderLocally(order) {
    if (!order || !order.order_code) return;
    const code = String(order.order_code).trim().toUpperCase();
    const phone = String(order.phone || '').replace(/\D/g, '').slice(-10);
    const list = getSavedRecentOrders().filter((x) => x && x.order_code !== code);
    list.unshift({
      order_code: code,
      phone,
      tracking_id: order.tracking_id || '',
      status: order.status || 'New',
      payment_status: order.payment_status || '',
      total: Number(order.total || 0),
      delivery_mode: order.delivery_mode || '',
      items: Array.isArray(order.items) ? order.items : [],
      spec_notes: order.spec_notes || '',
      created_at: order.created_at || ''
    });
    try {
      localStorage.setItem(RECENT_ORDERS_STORAGE_KEY, JSON.stringify(list.slice(0, 12)));
    } catch {}
  }

  function showOrderConfirmation(order) {
    if (!orderSuccessBox) return;
    cart = [];
    saveCart();
    rememberOrderLocally(order);
    if (cartItemsList) cartItemsList.innerHTML = '';
    if (checkoutForm) checkoutForm.hidden = true;

    appliedPromo = null;
    if (promoCodeInput) promoCodeInput.value = '';
    if (promoStatusEl) promoStatusEl.textContent = '';
    if (removePromoBtn) removePromoBtn.hidden = true;
    const specNoteBox = document.getElementById('checkout-spec-note');
    if (specNoteBox) specNoteBox.value = '';

    orderSuccessBox.innerHTML = '';
    const title = document.createElement('h4');
    title.style.fontFamily = 'var(--font-display)';
    title.style.fontSize = '1.15rem';
    title.textContent = order.status === 'Pending Spec Confirmation'
      ? `Order Received (Pending Spec Check)`
      : `Order Sent to Owner Dashboard!`;

    const idRow = document.createElement('div');
    idRow.className = 'track-id-row';
    idRow.innerHTML = `
      <span class="track-id-pill">Order ID: ${escapeHtml(order.order_code)}</span>
      <button type="button" class="track-copy-btn" id="success-copy-order-btn">Copy ID</button>
    `;
    idRow.querySelector('#success-copy-order-btn')?.addEventListener('click', () => {
      copyTextWithToast(order.order_code, `Order ID ${order.order_code} copied!`);
    });

    const summary = document.createElement('p');
    summary.style.fontSize = '0.9rem';
    summary.style.color = 'var(--text-secondary)';
    summary.textContent = order.status === 'Pending Spec Confirmation'
      ? `Total: ${formatINR(order.total)} • Requested Spec: ${order.spec_notes}. Our owner team received your order notification and will confirm exact availability shortly.`
      : `Total: ${formatINR(order.total)} • Payment: ${order.payment_method} (${order.payment_status}). Your Order ID is saved automatically in Track Order — no need to send on WhatsApp.`;

    const btnRow = document.createElement('div');
    btnRow.style.display = 'flex';
    btnRow.style.flexWrap = 'wrap';
    btnRow.style.gap = '8px';

    const trackBtn = document.createElement('button');
    trackBtn.type = 'button';
    trackBtn.className = 'btn btn-primary btn-sm';
    trackBtn.textContent = 'Track Order Live →';
    trackBtn.addEventListener('click', () => {
      closeCart();
      openTrackOrderModal(order.order_code);
    });
    btnRow.appendChild(trackBtn);

    if ('Notification' in window && Notification.permission !== 'granted') {
      const alertBtn = document.createElement('button');
      alertBtn.type = 'button';
      alertBtn.className = 'btn btn-ghost btn-sm';
      alertBtn.textContent = 'Enable Order Alerts 🔔';
      alertBtn.addEventListener('click', async () => {
        const ok = await ensureCustomerPushSubscribed(true);
        if (ok) {
          alertBtn.remove();
          showToast('Order & dispatch alerts enabled!');
        }
      });
      btnRow.appendChild(alertBtn);
    }

    const doneBtn = document.createElement('button');
    doneBtn.type = 'button';
    doneBtn.className = 'btn btn-ghost btn-sm';
    doneBtn.textContent = 'Continue Shopping';
    doneBtn.addEventListener('click', closeCart);
    btnRow.appendChild(doneBtn);

    orderSuccessBox.append(title, idRow, summary, btnRow);
    orderSuccessBox.hidden = false;
    loadProducts();
    loadAccountSession();
    refreshCustomerNotifications({ showSystemAlert: false }).catch(() => {});
  }

  async function submitFinalOrder(payload) {
    const res = await fetch(ORDERS_API_URL, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      const err = new Error(data.error || 'Order failed');
      err.requiresAuth = Boolean(data.requiresAuth);
      throw err;
    }
    showOrderConfirmation(data.order);
  }

  async function processCheckoutOrder() {
    const customerName = document.getElementById('checkout-name').value.trim();
    const phone = document.getElementById('checkout-phone').value.trim();
    const pincode = document.getElementById('checkout-pincode').value.trim();
    const address = document.getElementById('checkout-address').value.trim();
    const rawNotes = document.getElementById('checkout-notes').value.trim();
    const hasInHouseCart = cart.some((c) => !c.seller_id);
    const specNotes = hasInHouseCart ? (document.getElementById('checkout-spec-note')?.value.trim() || '') : '';
    const wantInstall = Boolean(document.getElementById('checkout-install')?.checked);
    const notes = wantInstall
      ? [rawNotes, 'Doorstep installation requested'].filter(Boolean).join(' • ')
      : rawNotes;
    const deliveryMode = getSelectedDeliveryMode();
    const paymentMethod =
      document.querySelector('input[name="checkout-payment"]:checked')?.value || 'UPI / Instant QR';
    const promoCode = appliedPromo ? appliedPromo.code : (promoCodeInput?.value.trim().toUpperCase() || '');

    if (!customerName || phone.replace(/\D/g, '').length < 10) {
      return showToast('Please enter your name and valid 10-digit phone number.');
    }
    if (!address || !/^\d{6}$/.test(pincode)) {
      return showToast('Please enter full address and a valid 6-digit PIN code.');
    }
    if (deliveryMode === 'Same-Day Bike Delivery' && (latestShippingQuote ? !latestShippingQuote.sameDayEligible : !isNearbyPincode(pincode))) {
      return showToast(latestShippingQuote?.sameDayReason || 'Same-Day delivery is not available for this address or parcel size.');
    }
    if (paymentMethod === 'Cash on Delivery (COD)' && wantInstall) {
      return showToast('Doorstep Fitting orders must be Prepaid (COD is unavailable).');
    }
    if (paymentMethod === 'Cash on Delivery (COD)' && cartHasPrepaidOnly()) {
      return showToast('Cash on Delivery is unavailable for Prepaid-Only items in your cart.');
    }

    const payload = {
      customerName,
      phone,
      pincode,
      address,
      notes,
      specNotes,
      wantInstall,
      deliveryMode,
      paymentMethod,
      promoCode,
      items: cart.map((c) => ({
        id: c.id,
        qty: c.qty,
        spec_note: !c.seller_id ? (c.spec_note || '') : ''
      }))
    };

    function resetPlaceOrderBtn() {
      placeOrderBtn.disabled = false;
      placeOrderBtn.textContent = 'Place Order →';
    }

    placeOrderBtn.disabled = true;
    placeOrderBtn.textContent = 'Processing...';
    try {
      if (paymentMethod !== 'Cash on Delivery (COD)' && razorpayEnabled) {
        await ensureRazorpayLoaded();
        const initRes = await fetch(ORDERS_API_URL, {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, action: 'create_razorpay_order' })
        });
        const initData = await initRes.json();
        if (!initRes.ok || !initData.ok) {
          const err = new Error(initData.error || 'Could not start online checkout');
          err.requiresAuth = Boolean(initData.requiresAuth);
          throw err;
        }

        const rzp = new window.Razorpay({
          key: initData.keyId,
          amount: initData.amount,
          currency: initData.currency,
          name: 'Galaxy Reboot Store',
          description: initData.orderCode
            ? `Order ${initData.orderCode} • PC Parts & Electronics`
            : 'PC Parts & Electronics Order',
          order_id: initData.razorpayOrderId,
          prefill: {
            name: customerName,
            contact: phone.replace(/\D/g, '').slice(-10),
            email: currentUser?.email || ''
          },
          notes: {
            order_code: initData.orderCode || '',
            delivery_mode: deliveryMode
          },
          theme: { color: '#4385c6' },
          modal: {
            ondismiss: () => {
              resetPlaceOrderBtn();
              showToast('Payment window closed. Your cart is still saved.');
            }
          },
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
            } finally {
              resetPlaceOrderBtn();
            }
          }
        });
        rzp.on('payment.failed', (resp) => {
          resetPlaceOrderBtn();
          const reason = resp?.error?.description || resp?.error?.reason || 'Payment was declined.';
          showToast(`Payment failed: ${reason}`);
        });
        rzp.open();
      } else {
        await submitFinalOrder(payload);
        resetPlaceOrderBtn();
      }
    } catch (err) {
      resetPlaceOrderBtn();
      if (err.requiresAuth) {
        requireCustomerAuth('Please sign in with your mobile number to complete your order.', processCheckoutOrder);
        return;
      }
      showToast(err.message || 'Could not place order right now.');
    }
  }

  if (checkoutForm) {
    checkoutForm.addEventListener('submit', (e) => {
      e.preventDefault();
      requireCustomerAuth('Sign in with your mobile number to place your store order.', processCheckoutOrder);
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
      pendingAuthAction = null;
      if (infoBackdrop) infoBackdrop.hidden = true;
    });
  }
  if (infoBackdrop) {
    infoBackdrop.addEventListener('click', (e) => {
      if (e.target === infoBackdrop) {
        pendingAuthAction = null;
        infoBackdrop.hidden = true;
      }
    });
  }

  function getOrderProgressStep(status) {
    const s = String(status || '').toLowerCase();
    if (s === 'cancelled') return -1;
    if (s === 'delivered') return 4;
    if (s === 'shipped') return 3;
    if (s === 'confirmed') return 2;
    return 1;
  }

  function extractShiprocketTrackUrl(trackingId) {
    const raw = String(trackingId || '').trim();
    if (!raw || raw.startsWith('SR-')) return '';
    const awbMatch = raw.match(/^([A-Za-z0-9-]{6,24})/);
    return awbMatch ? `https://shiprocket.co/tracking/${encodeURIComponent(awbMatch[1])}` : '';
  }

  function renderTrackOrderCardHtml(o, highlightCode = '') {
    const step = getOrderProgressStep(o.status);
    const isCancelled = step === -1;
    const isPendingSpec = String(o.status || '').toLowerCase().includes('spec');
    const itemsSummary = (o.items || [])
      .map((it) => `${escapeHtml(it.name)} × ${it.qty}`)
      .join(', ');
    const trackUrl = extractShiprocketTrackUrl(o.tracking_id);
    const isHighlighted = highlightCode && o.order_code === highlightCode;
    const stepsHtml = isCancelled
      ? `<div style="font-size:0.82rem;color:#fca5a5;">This order was cancelled.</div>`
      : `<div class="track-steps">
          <div class="track-step ${step >= 1 ? 'done' : ''}"><div class="track-step-bar"></div><span>${isPendingSpec ? 'Spec Check' : 'Placed'}</span></div>
          <div class="track-step ${step >= 2 ? 'done' : ''}"><div class="track-step-bar"></div><span>Confirmed</span></div>
          <div class="track-step ${step >= 3 ? 'done' : ''}"><div class="track-step-bar"></div><span>Shipped</span></div>
          <div class="track-step ${step >= 4 ? 'done' : ''}"><div class="track-step-bar"></div><span>Delivered</span></div>
        </div>`;

    return `
      <article class="track-order-card" style="${isHighlighted ? 'border-color:rgba(56,189,248,0.65);box-shadow:0 0 0 2px rgba(56,189,248,0.16);' : ''}">
        <div class="track-order-top">
          <div class="track-id-row">
            <span class="track-id-pill">ID: ${escapeHtml(o.order_code)}</span>
            <button type="button" class="track-copy-btn" data-copy-val="${escapeHtml(o.order_code)}">Copy ID</button>
          </div>
          <span class="track-status-pill ${isCancelled ? 'cancelled' : isPendingSpec ? 'pending' : ''}">${escapeHtml(o.status || 'New')}</span>
        </div>
        ${stepsHtml}
        <div style="font-size:0.84rem;color:var(--text-secondary);">
          <strong>${formatINR(o.total || 0)}</strong> • ${escapeHtml(o.payment_status || '')}${o.delivery_mode ? ` • ${escapeHtml(o.delivery_mode)}` : ''}${o.created_at ? ` • ${escapeHtml(o.created_at)}` : ''}
        </div>
        ${itemsSummary ? `<div style="font-size:0.82rem;color:var(--text-muted);">${itemsSummary}</div>` : ''}
        ${o.spec_notes ? `<div style="font-size:0.8rem;color:#7dd3fc;">Requested Spec: ${escapeHtml(o.spec_notes)}</div>` : ''}
        <div class="track-courier-box">
          ${o.tracking_id
            ? `<div><span style="color:var(--text-muted);">Courier Tracking ID:</span> <strong style="color:#6ee7b7;">${escapeHtml(o.tracking_id)}</strong></div>
               <div style="display:flex;gap:6px;flex-wrap:wrap;">
                 <button type="button" class="track-copy-btn" data-copy-val="${escapeHtml(o.tracking_id)}">Copy Tracking ID</button>
                 ${trackUrl ? `<a href="${trackUrl}" target="_blank" rel="noopener" class="track-copy-btn" style="text-decoration:none;color:#7dd3fc;">Track Courier ↗</a>` : ''}
               </div>`
            : `<div style="color:var(--text-muted);">Courier Tracking ID: <strong style="color:var(--text-secondary);">Will appear automatically once dispatched</strong></div>`
          }
        </div>
      </article>
    `;
  }

  function wireCopyButtons(rootEl) {
    if (!rootEl) return;
    rootEl.querySelectorAll('[data-copy-val]').forEach((btn) => {
      btn.addEventListener('click', () => {
        copyTextWithToast(btn.dataset.copyVal, `Copied ${btn.dataset.copyVal}!`);
      });
    });
  }

  async function fetchFreshTrackedOrders(highlightCode = '') {
    const mergedMap = new Map();
    const recentLocal = getSavedRecentOrders();

    // 1. If signed in, pull live orders directly from /api/orders?mine=1
    if (currentUser) {
      try {
        const res = await fetch(`${ORDERS_API_URL}?mine=1`, { credentials: 'same-origin' });
        const data = await res.json();
        if (res.ok && data.ok && Array.isArray(data.orders)) {
          data.orders.forEach((o) => {
            mergedMap.set(o.order_code, o);
            rememberOrderLocally(o);
          });
        }
      } catch {}
    }

    // 2. Refresh any locally remembered orders not already loaded
    for (const saved of recentLocal.slice(0, 5)) {
      if (!saved?.order_code || mergedMap.has(saved.order_code)) continue;
      mergedMap.set(saved.order_code, saved);
      if (saved.phone) {
        try {
          const res = await fetch(
            `${ORDERS_API_URL}?order_code=${encodeURIComponent(saved.order_code)}&phone=${encodeURIComponent(saved.phone)}`,
            { credentials: 'same-origin' }
          );
          const data = await res.json();
          if (res.ok && data.ok && data.order) {
            mergedMap.set(data.order.order_code, data.order);
            rememberOrderLocally(data.order);
          }
        } catch {}
      }
    }

    const list = Array.from(mergedMap.values());
    if (highlightCode) {
      list.sort((a, b) => (a.order_code === highlightCode ? -1 : b.order_code === highlightCode ? 1 : 0));
    }
    return list;
  }

  async function openTrackOrderModal(highlightCode = '') {
    const savedLocal = getSavedRecentOrders();
    const initialList = currentUser && accountOrders.length ? accountOrders : savedLocal;
    const hasInitial = initialList.length > 0;

    openInfoModal(
      'Track Your Order & Service',
      `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
        <span style="font-size:0.84rem;color:var(--text-secondary);">Your Order IDs &amp; Tracking IDs stay saved right here automatically.</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" id="switch-track-service-btn">Track Doorstep Service &amp; OTPs</button>
          <button type="button" class="btn btn-ghost btn-sm" id="track-refresh-btn">Refresh Live</button>
        </div>
      </div>
      <div id="track-saved-list">${hasInitial ? initialList.map((o) => renderTrackOrderCardHtml(o, highlightCode)).join('') : '<p style="font-size:0.86rem;color:var(--text-muted);margin-bottom:12px;">Loading your orders...</p>'}</div>
      <details id="track-manual-details" ${hasInitial ? '' : 'open'} style="margin-top:8px;border-top:1px solid var(--border-subtle);padding-top:12px;">
        <summary style="cursor:pointer;font-weight:700;font-size:0.88rem;color:var(--brand-cyan);margin-bottom:10px;">Look up another order by ID &amp; Mobile</summary>
        <form id="track-order-form" style="display:flex;flex-direction:column;gap:12px;margin-top:10px;">
          <div class="field"><label for="track-code">Order ID</label><input id="track-code" type="text" value="${escapeHtml(highlightCode || savedLocal[0]?.order_code || '')}" placeholder="e.g. GR-123456" required /></div>
          <div class="field"><label for="track-phone">10-Digit Mobile Number</label><input id="track-phone" type="tel" value="${escapeHtml(currentUser?.phone || savedLocal[0]?.phone || '')}" placeholder="Mobile used at checkout" required /></div>
          <button type="submit" class="btn btn-primary btn-sm">Check Order Status</button>
        </form>
        <div id="track-result" style="margin-top:12px;"></div>
      </details>`
    );

    const savedListEl = document.getElementById('track-saved-list');
    wireCopyButtons(savedListEl);

    async function refreshList() {
      const fresh = await fetchFreshTrackedOrders(highlightCode);
      if (!savedListEl) return;
      if (fresh.length) {
        savedListEl.innerHTML = fresh.map((o) => renderTrackOrderCardHtml(o, highlightCode)).join('');
        wireCopyButtons(savedListEl);
      } else {
        savedListEl.innerHTML = '<p style="font-size:0.86rem;color:var(--text-muted);margin-bottom:10px;">No saved orders on this device yet. Look up any order below or sign in to view your history.</p>';
        const det = document.getElementById('track-manual-details');
        if (det) det.open = true;
      }
    }

    document.getElementById('track-refresh-btn')?.addEventListener('click', () => {
      showToast('Refreshing live order status...');
      refreshList();
    });
    document.getElementById('switch-track-service-btn')?.addEventListener('click', () => {
      openTrackBookingModal();
    });
    refreshList();

    const trackForm = document.getElementById('track-order-form');
    const trackResult = document.getElementById('track-result');
    if (trackForm && trackResult) {
      trackForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const code = document.getElementById('track-code').value.trim().toUpperCase();
        const phone = document.getElementById('track-phone').value.trim();
        trackResult.textContent = 'Checking live status...';
        try {
          const res = await fetch(
            `${ORDERS_API_URL}?order_code=${encodeURIComponent(code)}&phone=${encodeURIComponent(phone)}`,
            { credentials: 'same-origin' }
          );
          const data = await res.json();
          if (!data.ok || !data.order) {
            trackResult.textContent = data.error || 'Order not found.';
            return;
          }
          rememberOrderLocally({ ...data.order, phone });
          trackResult.innerHTML = renderTrackOrderCardHtml(data.order, data.order.order_code);
          wireCopyButtons(trackResult);
          refreshList();
        } catch {
          trackResult.textContent = 'Unable to check order right now.';
        }
      });
    }
  }

  if (openTrackBtn) {
    openTrackBtn.addEventListener('click', () => openTrackOrderModal());
  }

  async function launchBookingRazorpay(payload, onVerified) {
    if (typeof window.Razorpay === 'undefined') {
      showToast('Razorpay Checkout is loading. Please try again in 2 seconds.');
      return;
    }
    const options = {
      key: payload.key_id,
      amount: payload.amount,
      currency: payload.currency || 'INR',
      name: 'Galaxy Reboot',
      description: payload.description || 'Doorstep PC Service Payment',
      order_id: payload.order_id,
      prefill: {
        contact: payload.phone || ''
      },
      theme: { color: '#38bdf8' },
      handler: async (resp) => {
        try {
          await onVerified(resp);
        } catch (err) {
          showToast(err.message || 'Payment verification failed.');
        }
      }
    };
    const rzp = new window.Razorpay(options);
    rzp.open();
  }

  async function openTrackBookingModal(initialCode = '', initialPhone = '') {
    let saved = [];
    try {
      saved = JSON.parse(localStorage.getItem('gr_recent_bookings_v1') || '[]');
      if (!Array.isArray(saved)) saved = [];
    } catch {
      saved = [];
    }
    const defaultCode = initialCode || saved[0]?.booking_code || '';
    const defaultPhone = initialPhone || currentUser?.phone || saved[0]?.phone || '';

    const savedChips = saved.length
      ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
          ${saved
            .slice(0, 5)
            .map(
              (b) =>
                `<button type="button" class="track-copy-btn" data-quick-booking="${escapeHtml(b.booking_code)}" data-quick-phone="${escapeHtml(b.phone || '')}">${escapeHtml(b.booking_code)}</button>`
            )
            .join('')}
        </div>`
      : '';

    openInfoModal(
      'Track Doorstep Service & Dual OTPs',
      `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
        <span style="font-size:0.83rem;color:var(--text-secondary);">View your Start/Completion OTPs, verified technician photo (number masked), part quotes &amp; online pay.</span>
        <button type="button" class="btn btn-ghost btn-sm" id="switch-back-orders-btn">← Store Orders</button>
      </div>
      ${savedChips}
      <form id="track-booking-form" style="display:grid;grid-template-columns:1fr 1fr auto;gap:8px;align-items:end;margin-bottom:14px;">
        <div class="field"><label for="tb-code">Booking ID</label><input id="tb-code" type="text" value="${escapeHtml(defaultCode)}" placeholder="e.g. GRB-123456" required /></div>
        <div class="field"><label for="tb-phone">Mobile Number</label><input id="tb-phone" type="tel" value="${escapeHtml(defaultPhone)}" placeholder="10-digit mobile" required /></div>
        <button type="submit" class="btn btn-primary btn-sm">Track</button>
      </form>
      <div id="track-booking-result"></div>`
    );

    document.getElementById('switch-back-orders-btn')?.addEventListener('click', () => openTrackOrderModal());

    const resultEl = document.getElementById('track-booking-result');
    const codeInput = document.getElementById('tb-code');
    const phoneInput = document.getElementById('tb-phone');

    async function loadBookingView(code, phone) {
      if (!code || !resultEl) return;
      resultEl.innerHTML = '<p style="font-size:0.85rem;color:var(--text-muted);">Loading live service tracker...</p>';
      try {
        const res = await fetch(
          `/api/booking-payment?booking_code=${encodeURIComponent(code)}&phone=${encodeURIComponent(phone)}`,
          { credentials: 'same-origin' }
        );
        const data = await res.json();
        if (!res.ok || !data.ok) {
          resultEl.innerHTML = `<p style="color:#fca5a5;font-size:0.86rem;">${escapeHtml(data.error || 'Booking not found.')}</p>`;
          return;
        }
        const b = data.booking;
        const tech = data.technician;
        const quotes = data.quotes || [];

        const techHtml = tech
          ? `<div class="tech-masked-card">
              <img class="tech-masked-avatar" src="${escapeHtml(tech.profile_photo_url)}" alt="${escapeHtml(tech.full_name)}" />
              <div style="flex:1;min-width:0;">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <strong>${escapeHtml(tech.full_name)}</strong>
                  <span class="badge-soft" style="color:#6ee7b7;font-size:0.7rem;">✓ Verified Certified</span>
                </div>
                <div style="font-size:0.8rem;color:var(--text-secondary);">${escapeHtml(tech.qualification)}${tech.experience_years ? ` • ${tech.experience_years} yrs exp` : ''}</div>
                <div style="font-size:0.75rem;color:var(--text-muted);margin-top:3px;">🔒 Direct phone hidden for privacy • Support Desk: <a href="tel:+918918552814" style="color:var(--brand-cyan);">+91 89185 52814</a></div>
              </div>
            </div>`
          : `<div class="pin-coverage-banner" style="margin-bottom:10px;">Assigning a nearby verified Galaxy Reboot technician for PIN <strong>${escapeHtml(b.customer_pincode || b.area)}</strong>...</div>`;

        const payAmount = b.service_amount > 0 ? b.service_amount : b.inspection_fee;
        const canPayMain = b.payment_status !== 'Online Paid' && b.status !== 'Cancelled';

        const quotesHtml = quotes.length
          ? `<div style="margin-top:12px;">
              <strong style="font-size:0.88rem;color:#fcd34d;">Extra Issue / Replacement Part Quotes</strong>
              ${quotes
                .map(
                  (q) => `<div class="quote-box">
                    <div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;">
                      <strong>${escapeHtml(q.part_name)} (${escapeHtml(q.quote_code)})</strong>
                      <span class="badge-soft">${escapeHtml(q.status)}</span>
                    </div>
                    <div style="font-size:0.82rem;color:var(--text-secondary);">
                      Part ₹${q.part_price} + Fitting ₹${q.labor_price} = <strong>₹${q.total_amount}</strong>
                      ${q.advance_paid > 0 ? ` • Paid ₹${q.advance_paid} • Balance Due ₹${q.remaining_due}` : ''}
                      ${q.follow_up_date ? ` • Visit: ${escapeHtml(q.follow_up_date)}` : ''}
                    </div>
                    ${q.issue_note ? `<div style="font-size:0.78rem;color:var(--text-muted);">${escapeHtml(q.issue_note)}</div>` : ''}
                    ${
                      q.status !== 'Declined'
                        ? `<div class="otp-grid">
                            <div class="otp-pill"><small>Day-2 Start OTP</small><strong>${escapeHtml(q.follow_up_start_otp)}</strong></div>
                            <div class="otp-pill"><small>Day-2 Complete OTP</small><strong>${escapeHtml(q.follow_up_complete_otp)}</strong></div>
                          </div>`
                        : ''
                    }
                    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;">
                      ${
                        q.remaining_due > 0 && q.status !== 'Declined'
                          ? `${
                              q.part_price > 0 && q.advance_paid === 0
                                ? `<button type="button" class="btn btn-primary btn-sm" data-pay-quote="${q.id}" data-pay-type="part_advance">Approve &amp; Pay Part Advance (₹${q.part_price})</button>`
                                : ''
                            }
                             <button type="button" class="btn btn-primary btn-sm" data-pay-quote="${q.id}" data-pay-type="full">Pay Online (₹${q.remaining_due})</button>`
                          : ''
                      }
                      ${
                        q.status === 'Pending Approval'
                          ? `<button type="button" class="btn btn-ghost btn-sm" data-approve-cod="${q.id}">Approve (Pay on Replacement Day)</button>
                             <button type="button" class="btn btn-ghost btn-sm" data-decline-quote="${q.id}">Decline</button>`
                          : ''
                      }
                    </div>
                  </div>`
                )
                .join('')}
            </div>`
          : '';

        resultEl.innerHTML = `
          <article class="track-order-card">
            <div class="track-order-top">
              <strong>${escapeHtml(b.booking_code)} • ${escapeHtml(b.dispatch_status)}</strong>
              <span class="badge-soft">${escapeHtml(b.payment_status)}</span>
            </div>
            <div style="font-size:0.84rem;color:var(--text-secondary);margin-top:4px;">
              ${escapeHtml(b.device_type)} — ${escapeHtml(b.service_needed)}<br/>
              Location: ${escapeHtml(b.area)}${b.customer_pincode ? ` (PIN ${escapeHtml(b.customer_pincode)})` : ''} • Slot: ${escapeHtml(b.preferred_slot || 'Earliest')}
            </div>
            ${techHtml}
            <div class="otp-grid">
              <div class="otp-pill">
                <small>Start Service OTP ${b.start_verified ? '✓ Verified' : '(Give on Arrival)'}</small>
                <strong>${escapeHtml(b.start_otp || '----')}</strong>
              </div>
              <div class="otp-pill">
                <small>Complete OTP ${b.status === 'Completed' ? '✓ Verified' : '(Give After Checking PC)'}</small>
                <strong>${escapeHtml(b.complete_otp || '----')}</strong>
              </div>
            </div>
            ${
              canPayMain
                ? `<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                    <button type="button" class="btn btn-primary btn-sm" id="tb-pay-online-btn">
                      Pay ₹${payAmount.toLocaleString('en-IN')} Online via Razorpay →
                    </button>
                    <span style="font-size:0.76rem;color:var(--text-muted);">${b.service_amount > 0 ? 'Final service bill' : '₹300 refundable/waived booking deposit'}</span>
                  </div>`
                : ''
            }
            ${quotesHtml}
            <div class="masked-chat-box">
              <strong style="font-size:0.84rem;">📍 Masked Location &amp; Direction Chat (No Phone Numbers Shared)</strong>
              <div class="masked-chat-list" id="tb-chat-list">Loading messages...</div>
              <form id="tb-chat-form" style="display:flex;gap:6px;">
                <input type="text" id="tb-chat-input" placeholder="Share landmark, gate color, or Google Maps link..." style="flex:1;" />
                <button type="submit" class="btn btn-primary btn-sm">Send</button>
              </form>
            </div>
          </article>
        `;

        // Pay Main Booking Online
        document.getElementById('tb-pay-online-btn')?.addEventListener('click', async () => {
          try {
            const ordRes = await fetch('/api/booking-payment', {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'create_razorpay_order', booking_code: b.booking_code, phone })
            });
            const ord = await ordRes.json();
            if (!ordRes.ok || !ord.ok) throw new Error(ord.error || 'Could not start online checkout.');
            launchBookingRazorpay(
              { ...ord, phone, description: `Galaxy Reboot Service ${b.booking_code}` },
              async (resp) => {
                const verRes = await fetch('/api/booking-payment', {
                  method: 'POST',
                  credentials: 'same-origin',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    action: 'verify_razorpay_payment',
                    booking_code: b.booking_code,
                    phone,
                    ...resp
                  })
                });
                const ver = await verRes.json();
                if (!verRes.ok || !ver.ok) throw new Error(ver.error || 'Verification failed.');
                showToast('Service payment confirmed online!');
                loadBookingView(b.booking_code, phone);
              }
            );
          } catch (err) {
            showToast(err.message);
          }
        });

        // Quote actions
        resultEl.querySelectorAll('[data-pay-quote]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const quoteId = Number(btn.dataset.payQuote);
            const payType = btn.dataset.payType || 'full';
            try {
              const ordRes = await fetch('/api/booking-payment', {
                method: 'POST',
                credentials: 'same-origin',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  action: 'create_quote_razorpay',
                  booking_code: b.booking_code,
                  phone,
                  quote_id: quoteId,
                  pay_type: payType
                })
              });
              const ord = await ordRes.json();
              if (!ordRes.ok || !ord.ok) throw new Error(ord.error || 'Could not start checkout.');
              launchBookingRazorpay(
                { ...ord, phone, description: `Galaxy Reboot Part Replacement ${b.booking_code}` },
                async (resp) => {
                  const verRes = await fetch('/api/booking-payment', {
                    method: 'POST',
                    credentials: 'same-origin',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      action: 'verify_quote_razorpay',
                      booking_code: b.booking_code,
                      phone,
                      quote_id: quoteId,
                      paid_amount: ord.payable_amount,
                      ...resp
                    })
                  });
                  const ver = await verRes.json();
                  if (!verRes.ok || !ver.ok) throw new Error(ver.error || 'Verification failed.');
                  showToast('Part quote payment confirmed!');
                  loadBookingView(b.booking_code, phone);
                }
              );
            } catch (err) {
              showToast(err.message);
            }
          });
        });

        resultEl.querySelectorAll('[data-approve-cod]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            await fetch('/api/booking-payment', {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: 'approve_quote_cod',
                booking_code: b.booking_code,
                phone,
                quote_id: Number(btn.dataset.approveCod)
              })
            });
            showToast('Approved! Pay on replacement visit.');
            loadBookingView(b.booking_code, phone);
          });
        });

        resultEl.querySelectorAll('[data-decline-quote]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            await fetch('/api/booking-payment', {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: 'decline_quote',
                booking_code: b.booking_code,
                phone,
                quote_id: Number(btn.dataset.declineQuote)
              })
            });
            showToast('Quote declined.');
            loadBookingView(b.booking_code, phone);
          });
        });

        // Masked Chat Loader
        async function loadMaskedChat() {
          const listEl = document.getElementById('tb-chat-list');
          if (!listEl) return;
          try {
            const mRes = await fetch(
              `/api/booking-messages?booking_code=${encodeURIComponent(b.booking_code)}&phone=${encodeURIComponent(phone)}`,
              { credentials: 'same-origin' }
            );
            const mData = await mRes.json();
            const msgs = mData.messages || [];
            if (!msgs.length) {
              listEl.innerHTML = '<span style="color:var(--text-muted);">No messages yet. Share your landmark here if the technician needs help finding your door.</span>';
              return;
            }
            listEl.innerHTML = msgs
              .map(
                (m) =>
                  `<div class="masked-msg ${m.sender_role === 'customer' ? 'self' : ''}"><strong>${escapeHtml(m.sender_name)}:</strong> ${escapeHtml(m.message)}</div>`
              )
              .join('');
            listEl.scrollTop = listEl.scrollHeight;
          } catch {}
        }
        loadMaskedChat();

        document.getElementById('tb-chat-form')?.addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const inp = document.getElementById('tb-chat-input');
          const msg = inp?.value.trim() || '';
          if (!msg) return;
          inp.value = '';
          await fetch('/api/booking-messages', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ booking_code: b.booking_code, phone, message: msg })
          });
          loadMaskedChat();
        });
      } catch {
        resultEl.innerHTML = '<p style="color:#fca5a5;font-size:0.86rem;">Unable to load service booking right now.</p>';
      }
    }

    document.querySelectorAll('[data-quick-booking]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (codeInput) codeInput.value = btn.dataset.quickBooking;
        if (phoneInput && btn.dataset.quickPhone) phoneInput.value = btn.dataset.quickPhone;
        loadBookingView(btn.dataset.quickBooking, phoneInput?.value.trim() || btn.dataset.quickPhone || '');
      });
    });

    document.getElementById('track-booking-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      loadBookingView(codeInput.value.trim().toUpperCase(), phoneInput.value.trim());
    });

    if (defaultCode && (defaultPhone || currentUser)) {
      loadBookingView(defaultCode, defaultPhone);
    }
  }

  window.__openTrackBookingModal = openTrackBookingModal;
  document.getElementById('open-track-booking-btn')?.addEventListener('click', () => openTrackBookingModal());
  document.getElementById('mobile-track-btn')?.addEventListener('click', () => {
    if (mobileDrawer) mobileDrawer.classList.remove('open');
    if (menuToggle) menuToggle.setAttribute('aria-expanded', 'false');
    openTrackOrderModal();
  });

  const POLICY_DOCS = {
    shipping: {
      title: 'Shipping & COD Policy',
      body: `<p><strong>Dispatch Time:</strong> In-stock items ship within 24–48 business hours via our tracked courier partner or Same-Day Bike Delivery (nearby West Bengal zones).</p>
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
             <p style="margin-top:10px;">We never sell or share customer details with third parties other than authorized courier/logistics partners and payment processors needed to complete your order.</p>`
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

  const openAccountBtn = document.getElementById('open-account-btn');
  const accountBtnLabel = document.getElementById('account-btn-label');

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function updateAuthGateNotices() {
    const bookingNotice = document.getElementById('booking-auth-notice');
    const checkoutNotice = document.getElementById('checkout-auth-notice');

    if (bookingNotice) {
      bookingNotice.classList.toggle('verified', Boolean(currentUser));
      bookingNotice.innerHTML = currentUser
        ? `<span><strong>✓ Signed in as ${escapeHtml(currentUser.name)}</strong> (${escapeHtml(currentUser.phone)}) — saved to your account</span>`
        : `<span><strong>Quick Booking:</strong> Book directly as a guest or sign in to track in your account.</span><button type="button" class="btn btn-ghost btn-sm" id="booking-signin-shortcut">Sign In</button>`;
      document.getElementById('booking-signin-shortcut')?.addEventListener('click', () => {
        renderAccountAuthModal('Sign in to save bookings to your account history.');
      });
    }

    if (checkoutNotice) {
      checkoutNotice.classList.toggle('verified', Boolean(currentUser));
      checkoutNotice.innerHTML = currentUser
        ? `<span><strong>✓ Signed in as ${escapeHtml(currentUser.name)}</strong> (${escapeHtml(currentUser.phone)})</span>`
        : `<span>Sign in with your mobile number to complete this order.</span><button type="button" class="btn btn-ghost btn-sm" id="checkout-signin-shortcut">Sign In</button>`;
      document.getElementById('checkout-signin-shortcut')?.addEventListener('click', () => {
        closeCart();
        renderAccountAuthModal('Sign in with your mobile number to complete your order.');
      });
    }
  }

  function applyUserToCheckout(user) {
    if (!user) return;
    const nameEl = document.getElementById('checkout-name');
    const phoneEl = document.getElementById('checkout-phone');
    const addrEl = document.getElementById('checkout-address');
    const pinEl = document.getElementById('checkout-pincode');
    if (nameEl && !nameEl.value.trim()) nameEl.value = user.name || '';
    if (phoneEl && !phoneEl.value.trim()) phoneEl.value = user.phone || '';
    if (addrEl && !addrEl.value.trim()) addrEl.value = user.default_address || '';
    if (pinEl && !pinEl.value.trim()) pinEl.value = user.default_pincode || '';

    const bookNameEl = document.getElementById('customer-name');
    const bookPhoneEl = document.getElementById('customer-phone');
    if (bookNameEl && !bookNameEl.value.trim()) bookNameEl.value = user.name || '';
    if (bookPhoneEl && !bookPhoneEl.value.trim()) bookPhoneEl.value = user.phone || '';
  }

  function mergeServerCart(serverItems) {
    if (!Array.isArray(serverItems) || !serverItems.length) {
      if (cart.length) syncCartToServer();
      return;
    }
    const map = new Map();
    cart.forEach((item) => map.set(Number(item.id), { ...item }));
    serverItems.forEach((sItem) => {
      const id = Number(sItem.id);
      const qty = Math.max(1, Number(sItem.qty) || 1);
      if (map.has(id)) {
        const existing = map.get(id);
        existing.qty = Math.max(existing.qty, qty);
      } else {
        map.set(id, { id, qty });
      }
    });
    cart = Array.from(map.values());
    try {
      localStorage.setItem('gr_cart_v1', JSON.stringify(cart));
    } catch {}
    syncCartWithProducts();
    updateCartBadge();
    if (cartDrawer && !cartDrawer.hidden) {
      renderCart();
    }
    syncCartToServer();
  }

  async function loadAccountSession() {
    const run = (async () => {
      try {
        const res = await fetch('/api/account', { credentials: 'same-origin' });
        const data = await res.json();
        if (data.ok && data.authenticated && data.user) {
          currentUser = data.user;
          accountOrders = Array.isArray(data.orders) ? data.orders : [];
          accountBookings = Array.isArray(data.bookings) ? data.bookings : [];
          const firstName = String(currentUser.name || 'Account').trim().split(/\s+/)[0];
          if (accountBtnLabel) accountBtnLabel.textContent = `Hi, ${firstName}`;
          applyUserToCheckout(currentUser);
          mergeServerCart(data.cart);
        } else {
          currentUser = null;
          accountOrders = [];
          accountBookings = [];
          if (accountBtnLabel) accountBtnLabel.textContent = 'Sign In';
        }
      } catch {}
      updateAuthGateNotices();
    })();
    sessionLoadPromise = run;
    return run;
  }

  function renderAccountAuthModal(noticeMessage = '') {
    const noticeHtml = noticeMessage
      ? `<div class="auth-modal-notice">${escapeHtml(noticeMessage)}</div>`
      : '';
    openInfoModal(
      'Customer Sign In',
      `${noticeHtml}
      <div class="auth-modal-tabs" role="tablist">
        <button type="button" class="auth-modal-tab active" id="modal-tab-login" role="tab" aria-selected="true">Log In</button>
        <button type="button" class="auth-modal-tab" id="modal-tab-register" role="tab" aria-selected="false">Create Account</button>
      </div>
      <form id="modal-auth-form" class="auth-modal-form">
        <div class="field" id="modal-name-wrap" hidden>
          <label for="modal-auth-name">Full Name</label>
          <input id="modal-auth-name" type="text" autocomplete="name" placeholder="Your full name" />
        </div>
        <div class="field" id="modal-email-wrap" hidden>
          <label for="modal-auth-email">Email (Optional — for OTP &amp; updates)</label>
          <input id="modal-auth-email" type="email" autocomplete="email" placeholder="you@example.com" />
        </div>
        <div class="field">
          <label for="modal-auth-phone">10-Digit Mobile Number</label>
          <input id="modal-auth-phone" type="tel" autocomplete="tel" placeholder="e.g. 9876543210" required />
        </div>
        <div class="field">
          <label for="modal-auth-password">Password</label>
          <div class="password-field-wrap">
            <input id="modal-auth-password" type="password" minlength="6" autocomplete="current-password" placeholder="At least 6 characters" required />
            <button type="button" class="password-toggle-btn" id="modal-toggle-password" aria-label="Show password" aria-pressed="false" title="Show password">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            </button>
          </div>
        </div>
        <div class="field" id="modal-otp-wrap" hidden>
          <label for="modal-auth-otp">6-Digit 2FA OTP Code</label>
          <input id="modal-auth-otp" type="text" maxlength="6" inputmode="numeric" autocomplete="one-time-code" placeholder="Enter 6-digit OTP" />
          <div style="display:flex;gap:8px;margin-top:8px;">
            <button type="button" class="btn btn-ghost btn-sm" id="modal-resend-otp" style="flex:1;">Resend OTP</button>
            <button type="button" class="btn btn-ghost btn-sm" id="modal-cancel-otp">Change Number</button>
          </div>
        </div>
        <button type="submit" class="btn btn-primary btn-sm" id="modal-auth-submit" style="width:100%;margin-top:4px;">Log In →</button>
        <button type="button" class="policy-link" id="modal-forgot-btn" style="align-self:flex-end;">Forgot Password?</button>
      </form>
      <form id="modal-forgot-form" class="auth-modal-form" hidden>
        <div class="field">
          <label for="modal-fp-phone">Registered 10-Digit Mobile Number</label>
          <input id="modal-fp-phone" type="tel" autocomplete="tel" placeholder="e.g. 9876543210" required />
        </div>
        <div id="modal-fp-step2" hidden style="display:flex;flex-direction:column;gap:10px;">
          <div class="field">
            <label for="modal-fp-otp">6-Digit Reset OTP</label>
            <input id="modal-fp-otp" type="text" maxlength="6" inputmode="numeric" placeholder="Enter 6-digit OTP" />
          </div>
          <div class="field">
            <label for="modal-fp-pass">New Password (Min 6 chars)</label>
            <input id="modal-fp-pass" type="password" minlength="6" autocomplete="new-password" placeholder="New password" />
          </div>
        </div>
        <button type="submit" class="btn btn-primary btn-sm" id="modal-fp-submit" style="width:100%;">Send Reset OTP →</button>
        <button type="button" class="btn btn-ghost btn-sm" id="modal-fp-back">← Back to Login</button>
      </form>
      <div id="modal-auth-status" style="margin-top:10px;font-size:0.88rem;color:#fca5a5;"></div>`
    );

    let mode = 'login';
    let awaitingOtp = false;
    const tabLogin = document.getElementById('modal-tab-login');
    const tabRegister = document.getElementById('modal-tab-register');
    const nameWrap = document.getElementById('modal-name-wrap');
    const nameInput = document.getElementById('modal-auth-name');
    const emailWrap = document.getElementById('modal-email-wrap');
    const emailInput = document.getElementById('modal-auth-email');
    const phoneInput = document.getElementById('modal-auth-phone');
    const passwordInput = document.getElementById('modal-auth-password');
    const togglePassBtn = document.getElementById('modal-toggle-password');
    const otpWrap = document.getElementById('modal-otp-wrap');
    const otpInput = document.getElementById('modal-auth-otp');
    const resendOtpBtn = document.getElementById('modal-resend-otp');
    const cancelOtpBtn = document.getElementById('modal-cancel-otp');
    const submitBtn = document.getElementById('modal-auth-submit');
    const form = document.getElementById('modal-auth-form');
    const statusEl = document.getElementById('modal-auth-status');
    const forgotBtn = document.getElementById('modal-forgot-btn');
    const forgotForm = document.getElementById('modal-forgot-form');
    const fpPhone = document.getElementById('modal-fp-phone');
    const fpStep2 = document.getElementById('modal-fp-step2');
    const fpOtp = document.getElementById('modal-fp-otp');
    const fpPass = document.getElementById('modal-fp-pass');
    const fpSubmit = document.getElementById('modal-fp-submit');
    const fpBack = document.getElementById('modal-fp-back');
    let fpAwaitingOtp = false;

    forgotBtn?.addEventListener('click', () => {
      if (form) form.hidden = true;
      if (forgotForm) forgotForm.hidden = false;
      fpAwaitingOtp = false;
      if (fpStep2) fpStep2.hidden = true;
      if (fpSubmit) fpSubmit.textContent = 'Send Reset OTP →';
      if (phoneInput?.value && fpPhone) fpPhone.value = phoneInput.value;
      statusEl.textContent = '';
    });

    fpBack?.addEventListener('click', () => {
      if (forgotForm) forgotForm.hidden = true;
      if (form) form.hidden = false;
      statusEl.textContent = '';
    });

    forgotForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (fpSubmit) fpSubmit.disabled = true;
      statusEl.style.color = '#7dd3fc';
      statusEl.textContent = fpAwaitingOtp ? 'Updating password...' : 'Sending reset OTP...';
      try {
        const payload = { phone: fpPhone.value.trim() };
        if (fpAwaitingOtp) {
          payload.otp = fpOtp.value.trim();
          payload.new_password = fpPass.value;
        }
        const res = await fetch('/api/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          statusEl.style.color = '#fca5a5';
          statusEl.textContent = data.error || 'Could not reset password.';
          return;
        }
        if (data.requiresOtp) {
          fpAwaitingOtp = true;
          if (fpStep2) fpStep2.hidden = false;
          if (fpOtp) fpOtp.required = true;
          if (fpPass) fpPass.required = true;
          if (fpSubmit) fpSubmit.textContent = 'Verify OTP & Update Password →';
          statusEl.style.color = '#6ee7b7';
          statusEl.textContent = data.message || 'Enter the 6-digit reset OTP.';
          return;
        }
        statusEl.style.color = '#6ee7b7';
        statusEl.textContent = data.message || 'Password updated! Please log in.';
        if (forgotForm) forgotForm.hidden = true;
        if (form) form.hidden = false;
      } catch {
        statusEl.style.color = '#fca5a5';
        statusEl.textContent = 'Network error. Please try again.';
      } finally {
        if (fpSubmit) fpSubmit.disabled = false;
      }
    });

    function resetOtpStep() {
      awaitingOtp = false;
      if (otpWrap) otpWrap.hidden = true;
      if (otpInput) {
        otpInput.required = false;
        otpInput.value = '';
      }
      if (phoneInput) phoneInput.readOnly = false;
      if (passwordInput) passwordInput.readOnly = false;
      submitBtn.textContent = mode === 'register' ? 'Create Account →' : 'Log In →';
    }

    function switchMode(next) {
      mode = next;
      const isReg = mode === 'register';
      tabLogin.classList.toggle('active', !isReg);
      tabRegister.classList.toggle('active', isReg);
      tabLogin.setAttribute('aria-selected', String(!isReg));
      tabRegister.setAttribute('aria-selected', String(isReg));
      nameWrap.hidden = !isReg;
      nameInput.required = isReg;
      if (emailWrap) emailWrap.hidden = !isReg;
      passwordInput.autocomplete = isReg ? 'new-password' : 'current-password';
      resetOtpStep();
      statusEl.textContent = '';
    }

    tabLogin?.addEventListener('click', () => switchMode('login'));
    tabRegister?.addEventListener('click', () => switchMode('register'));
    togglePassBtn?.addEventListener('click', () => {
      if (!passwordInput) return;
      const show = passwordInput.type === 'password';
      passwordInput.type = show ? 'text' : 'password';
      togglePassBtn.classList.toggle('visible', show);
      togglePassBtn.setAttribute('aria-pressed', String(show));
      togglePassBtn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      togglePassBtn.title = show ? 'Hide password' : 'Show password';
    });
    cancelOtpBtn?.addEventListener('click', () => {
      resetOtpStep();
      statusEl.textContent = '';
    });

    resendOtpBtn?.addEventListener('click', async () => {
      resendOtpBtn.disabled = true;
      statusEl.style.color = '#7dd3fc';
      statusEl.textContent = 'Sending new OTP...';
      try {
        const res = await fetch('/api/otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: phoneInput.value.trim(),
            email: emailInput?.value.trim() || '',
            purpose: mode
          })
        });
        const data = await res.json();
        statusEl.style.color = res.ok && data.ok ? '#6ee7b7' : '#fca5a5';
        statusEl.textContent = res.ok && data.ok ? data.message : (data.error || 'Could not resend OTP.');
      } catch {
        statusEl.style.color = '#fca5a5';
        statusEl.textContent = 'Network error. Please try again.';
      } finally {
        resendOtpBtn.disabled = false;
      }
    });

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      submitBtn.disabled = true;
      statusEl.style.color = '#7dd3fc';
      statusEl.textContent = awaitingOtp
        ? 'Verifying OTP...'
        : (mode === 'register' ? 'Creating account...' : 'Signing in...');
      try {
        const payload = {
          name: nameInput.value.trim(),
          email: emailInput?.value.trim() || '',
          phone: phoneInput.value.trim(),
          password: passwordInput.value
        };
        if (awaitingOtp && otpInput) {
          payload.otp = otpInput.value.trim();
        }
        const res = await fetch(mode === 'register' ? '/api/register' : '/api/login', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (res.ok && data.ok && data.requiresOtp) {
          awaitingOtp = true;
          if (otpWrap) otpWrap.hidden = false;
          if (otpInput) {
            otpInput.required = true;
            otpInput.focus();
          }
          phoneInput.readOnly = true;
          passwordInput.readOnly = true;
          submitBtn.textContent = 'Verify OTP & Continue →';
          statusEl.style.color = '#6ee7b7';
          statusEl.textContent = data.message || 'Enter the 6-digit OTP sent to you.';
          return;
        }
        if (!res.ok || !data.ok) {
          statusEl.style.color = '#fca5a5';
          statusEl.textContent = data.error || 'Authentication failed.';
          return;
        }
        await loadAccountSession();
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          ensureCustomerPushSubscribed(false).catch(() => {});
        }
        if (pendingAuthAction) {
          const resumeFn = pendingAuthAction;
          pendingAuthAction = null;
          if (infoBackdrop) infoBackdrop.hidden = true;
          showToast(`Welcome, ${currentUser?.name || 'Customer'}!`);
          resumeFn();
          return;
        }
        renderAccountDashboardModal();
      } catch {
        statusEl.style.color = '#fca5a5';
        statusEl.textContent = 'Network error. Please try again.';
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  function renderAccountDashboardModal() {
    if (!currentUser) {
      renderAccountAuthModal();
      return;
    }

    const totalCartQty = cart.reduce((sum, item) => sum + item.qty, 0);
    const ordersHtml = accountOrders.length
      ? accountOrders
          .map((o) => {
            const itemsSummary = (o.items || [])
              .map((it) => `${escapeHtml(it.name)} × ${it.qty}`)
              .join(', ');
            return `<div class="courier-guide-box" style="margin-bottom:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <div class="track-id-row">
                  <strong>${escapeHtml(o.order_code)}</strong>
                  <button type="button" class="track-copy-btn" data-copy-val="${escapeHtml(o.order_code)}">Copy ID</button>
                  <button type="button" class="track-copy-btn" data-track-order="${escapeHtml(o.order_code)}">Track →</button>
                </div>
                <span>${escapeHtml(o.status)} • ${escapeHtml(o.payment_status)}</span>
              </div>
              <div style="font-size:0.85rem;margin-top:4px;opacity:0.85;">${escapeHtml(o.created_at)} • Total: <strong>${formatINR(o.total)}</strong>${o.promo_code ? ` • Promo: ${escapeHtml(o.promo_code)}` : ''}</div>
              ${itemsSummary ? `<div style="font-size:0.85rem;margin-top:4px;">${itemsSummary}</div>` : ''}
              ${o.tracking_id ? `<div style="font-size:0.82rem;margin-top:6px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;"><span>Tracking ID: <strong>${escapeHtml(o.tracking_id)}</strong></span><button type="button" class="track-copy-btn" data-copy-val="${escapeHtml(o.tracking_id)}">Copy Tracking</button></div>` : ''}
            </div>`;
          })
          .join('')
      : '<p style="opacity:0.8;">No past orders yet.</p>';

    const bookingsHtml = accountBookings.length
      ? accountBookings
          .map((b) => `<div class="courier-guide-box" style="margin-bottom:10px;">
              <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                <strong>${escapeHtml(b.booking_code)}</strong>
                <span>${escapeHtml(b.status)} • ${escapeHtml(b.visit_mode)}</span>
              </div>
              <div style="font-size:0.85rem;margin-top:4px;opacity:0.85;">${escapeHtml(b.device_type)} — ${escapeHtml(b.service_needed)}</div>
              <div style="font-size:0.8rem;margin-top:4px;opacity:0.78;">${escapeHtml(b.area)} • ${escapeHtml(b.created_at)}${b.promo_code ? ` • Code: ${escapeHtml(b.promo_code)}` : ''}</div>
            </div>`)
          .join('')
      : '<p style="opacity:0.8;">No service bookings yet.</p>';

    openInfoModal(
      `Account • ${escapeHtml(currentUser.name)}`,
      `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
        <div>
          <div style="font-weight:600;">${escapeHtml(currentUser.name)}</div>
          <div style="font-size:0.88rem;opacity:0.8;">Mobile: ${escapeHtml(currentUser.phone)}</div>
        </div>
        <div style="display:flex;gap:8px;">
          <button type="button" class="btn btn-primary btn-sm" id="account-open-cart">Cart (${totalCartQty})</button>
          <button type="button" class="btn btn-ghost btn-sm" id="account-logout-btn">Log Out</button>
        </div>
      </div>

      <form id="account-profile-form" style="display:flex;flex-direction:column;gap:10px;margin-bottom:18px;">
        <div class="field">
          <label for="acc-address">Saved Delivery Address</label>
          <textarea id="acc-address" rows="2" placeholder="House/Flat no., street, landmark, city...">${escapeHtml(currentUser.default_address)}</textarea>
        </div>
        <div class="form-grid two-col">
          <div class="field">
            <label for="acc-pincode">Saved PIN Code</label>
            <input id="acc-pincode" type="text" maxlength="6" value="${escapeHtml(currentUser.default_pincode)}" placeholder="e.g. 741249" />
          </div>
          <div class="field" style="display:flex;align-items:flex-end;">
            <button type="submit" class="btn btn-primary btn-sm" style="width:100%;">Save Details</button>
          </div>
        </div>
        <div id="acc-profile-status" style="font-size:0.85rem;"></div>
      </form>

      <h4 style="margin-bottom:10px;">Your Order History (${accountOrders.length})</h4>
      <div style="max-height:200px;overflow-y:auto;margin-bottom:16px;">${ordersHtml}</div>
      <h4 style="margin-bottom:10px;">Your Service Bookings (${accountBookings.length})</h4>
      <div style="max-height:180px;overflow-y:auto;">${bookingsHtml}</div>`
    );

    wireCopyButtons(infoBody);
    infoBody?.querySelectorAll('[data-track-order]').forEach((btn) => {
      btn.addEventListener('click', () => openTrackOrderModal(btn.dataset.trackOrder));
    });

    document.getElementById('account-open-cart')?.addEventListener('click', () => {
      if (infoBackdrop) infoBackdrop.hidden = true;
      openCartBtn?.click();
    });

    document.getElementById('account-logout-btn')?.addEventListener('click', async () => {
      await fetch('/api/logout', { method: 'POST', credentials: 'same-origin' });
      currentUser = null;
      accountOrders = [];
      accountBookings = [];
      if (accountBtnLabel) accountBtnLabel.textContent = 'Sign In';
      updateAuthGateNotices();
      renderAccountAuthModal();
    });

    document.getElementById('account-profile-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const statusEl = document.getElementById('acc-profile-status');
      statusEl.textContent = 'Saving...';
      try {
        const res = await fetch('/api/account', {
          method: 'PUT',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            default_address: document.getElementById('acc-address').value.trim(),
            default_pincode: document.getElementById('acc-pincode').value.trim()
          })
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          statusEl.textContent = data.error || 'Could not save details.';
          return;
        }
        currentUser = data.user;
        applyUserToCheckout(currentUser);
        statusEl.textContent = 'Saved!';
      } catch {
        statusEl.textContent = 'Network error while saving.';
      }
    });
  }

  openAccountBtn?.addEventListener('click', async () => {
    if (currentUser) {
      await loadAccountSession();
      renderAccountDashboardModal();
    } else {
      renderAccountAuthModal();
    }
  });

  window.GalaxyStoreBridge = {
    addToCart,
    requireCustomerAuth,
    formatINR,
    categorySvgMarkup,
    escapeHtml,
    showToast,
    isNearbyPincode,
    openInfoModal,
    setRazorpayEnabled(val) {
      razorpayEnabled = Boolean(val);
      updatePaymentAvailability();
    },
    fallbackProducts: FALLBACK_PRODUCTS
  };

  // Apply URL ?category= filter when linked from a product page breadcrumb
  const initialCatParam = new URLSearchParams(window.location.search).get('category');
  if (initialCatParam && productsGrid) {
    applyCategoryFilter(initialCatParam, true);
  }

  // Auto-capture Creator Referral / Promo Code from ?ref=CODE or saved session
  (async function initReferralAutoApply() {
    const urlParams = new URLSearchParams(window.location.search);
    const paramRef = (urlParams.get('ref') || urlParams.get('promo') || '').trim().toUpperCase().slice(0, 30);
    if (paramRef) {
      try {
        localStorage.setItem('gr_active_ref', paramRef);
      } catch {}
    }
    let activeRef = paramRef;
    if (!activeRef) {
      try {
        activeRef = localStorage.getItem('gr_active_ref') || '';
      } catch {}
    }
    if (!activeRef) return;

    const visitKey = `gr_visit_tracked_${activeRef}`;
    const shouldTrackVisit = paramRef && !sessionStorage.getItem(visitKey);
    try {
      const url = `/api/promo?code=${encodeURIComponent(activeRef)}${shouldTrackVisit ? '&track=visit' : ''}`;
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok || !data.ok || !data.promo) return;
      if (shouldTrackVisit) sessionStorage.setItem(visitKey, '1');

      if (promoCodeInput) promoCodeInput.value = data.promo.code;
      if (bookingPromoInput) {
        bookingPromoInput.value = data.promo.code;
        appliedBookingPromo = data.promo.code;
        if (bookingPromoStatus) {
          bookingPromoStatus.className = 'promo-status ok';
          bookingPromoStatus.textContent = `✓ ${data.promo.code} applied: ${data.promo.discountText}`;
        }
      }
      if (cart.length > 0) {
        validateCheckoutPromo(data.promo.code, true);
      } else if (promoStatusEl) {
        promoStatusEl.className = 'promo-status ok';
        promoStatusEl.textContent = `✓ ${data.promo.code} ready: ${data.promo.discountText}`;
      }
      if (paramRef) {
        showToast(`Referral offer ${data.promo.code} applied (${data.promo.discountText})!`);
      }
    } catch {}
  })();

  updateCartBadge();
  loadProducts();
  loadAccountSession();

  // Customer Notifications, Web Push & Periodic Punch-Line Alerts
  const notifBtn = document.getElementById('open-notif-btn');
  const notifBadge = document.getElementById('notif-badge');
  let cachedNotifications = [];

  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; i += 1) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  function getReadNotifIds() {
    try {
      const arr = JSON.parse(localStorage.getItem('gr_read_notif_ids_v1') || '[]');
      return new Set(Array.isArray(arr) ? arr.map(Number) : []);
    } catch {
      return new Set();
    }
  }

  function markNotifIdsReadLocally(ids) {
    const set = getReadNotifIds();
    ids.forEach((id) => set.add(Number(id)));
    const trimmed = Array.from(set).slice(-120);
    try {
      localStorage.setItem('gr_read_notif_ids_v1', JSON.stringify(trimmed));
    } catch {}
  }

  async function ensureCustomerPushSubscribed(interactive = false) {
    if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) {
      if (interactive) showToast('Push notifications are not supported in this browser.');
      return false;
    }
    let perm = Notification.permission;
    if (perm === 'default' && interactive) {
      perm = await Notification.requestPermission();
    }
    if (perm !== 'granted') {
      if (interactive) showToast('Please allow notifications in your browser settings.');
      return false;
    }
    try {
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        const keyRes = await fetch('/api/notifications?action=vapid_key');
        const keyData = await keyRes.json();
        if (!keyRes.ok || !keyData.ok || !keyData.publicKey) return false;
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(keyData.publicKey)
        });
      }
      await fetch('/api/notifications', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'subscribe',
          audience: 'customer',
          phone: currentUser?.phone || '',
          subscription: sub.toJSON()
        })
      });
      return true;
    } catch {
      return false;
    }
  }

  function updateNotifBadge() {
    if (!notifBadge) return;
    const readSet = getReadNotifIds();
    const unread = cachedNotifications.filter((n) => !n.is_read && !readSet.has(Number(n.id))).length;
    notifBadge.textContent = unread > 9 ? '9+' : String(unread);
    notifBadge.hidden = unread === 0;
  }

  async function refreshCustomerNotifications({ showSystemAlert = true } = {}) {
    try {
      const recentCodes = getSavedRecentOrders().map((o) => o.order_code).filter(Boolean).slice(0, 8);
      const query = recentCodes.length ? `?orders=${encodeURIComponent(recentCodes.join(','))}` : '';
      const res = await fetch(`/api/notifications${query}`, { credentials: 'same-origin' });
      const data = await res.json();
      if (!res.ok || !data.ok || !Array.isArray(data.notifications)) return;

      cachedNotifications = data.notifications;
      updateNotifBadge();

      if (cachedNotifications.length > 0) {
        const newest = cachedNotifications[0];
        const lastSeenKey = 'gr_last_seen_notif_id_v1';
        const prevSeen = Number(localStorage.getItem(lastSeenKey) || 0);
        if (prevSeen && newest.id > prevSeen && showSystemAlert) {
          showToast(`${newest.title}: ${newest.body}`);
          if ('Notification' in window && Notification.permission === 'granted' && 'serviceWorker' in navigator) {
            navigator.serviceWorker.ready
              .then((reg) =>
                reg.showNotification(newest.title, {
                  body: newest.body,
                  icon: './assets/icon-192.png',
                  badge: './assets/favicon.png',
                  tag: newest.order_code ? `gr-${newest.order_code}` : `gr-notif-${newest.id}`,
                  data: { url: newest.link_url || './' }
                })
              )
              .catch(() => {});
          }
        }
        try {
          localStorage.setItem(lastSeenKey, String(newest.id));
        } catch {}
      }
    } catch {}
  }

  function formatNotifTime(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return '';
    }
  }

  function openNotificationsModal() {
    const readSet = getReadNotifIds();
    const pushSupported = 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;
    const permGranted = pushSupported && Notification.permission === 'granted';

    const bannerHtml = pushSupported
      ? permGranted
        ? `<div class="auth-gate-banner verified" style="margin-top:0;margin-bottom:12px;">
             <span><strong>✓ Live Order &amp; Offer Alerts Active</strong> — you'll get order status updates and special deals directly.</span>
           </div>`
        : `<div class="auth-gate-banner" style="margin-top:0;margin-bottom:12px;">
             <span><strong>Get Instant Alerts:</strong> Turn on notifications for order updates &amp; flash punch-line deals!</span>
             <button type="button" class="btn btn-primary btn-sm" id="enable-cust-push-btn">Enable Alerts 🔔</button>
           </div>`
      : '';

    const itemsHtml = cachedNotifications.length
      ? cachedNotifications
          .map((n) => {
            const unread = !n.is_read && !readSet.has(Number(n.id));
            let promoCode = '';
            try {
              promoCode = JSON.parse(n.meta_json || '{}').promo_code || '';
            } catch {}
            return `<article class="notif-card ${unread ? 'unread' : ''}">
              <div class="notif-card-head">
                <span class="notif-card-title">${escapeHtml(n.title)}</span>
                <span class="notif-card-time">${escapeHtml(formatNotifTime(n.created_at))}</span>
              </div>
              <div class="notif-card-body">${escapeHtml(n.body)}</div>
              <div class="notif-card-actions">
                ${n.order_code && String(n.order_code).startsWith('GR-') ? `<button type="button" class="track-copy-btn" data-notif-track="${escapeHtml(n.order_code)}">Track ${escapeHtml(n.order_code)} →</button>` : ''}
                ${promoCode ? `<button type="button" class="track-copy-btn" data-notif-promo="${escapeHtml(promoCode)}">Apply ${escapeHtml(promoCode)}</button>` : ''}
                ${n.link_url && !String(n.order_code || '').startsWith('GR-') ? `<a href="${escapeHtml(n.link_url)}" class="track-copy-btn" style="text-decoration:none;" data-notif-close="1">Open →</a>` : ''}
              </div>
            </article>`;
          })
          .join('')
      : '<p style="opacity:0.8;">No notifications yet. Place an order or turn on alerts to get live updates &amp; offers!</p>';

    openInfoModal(
      'Notifications & Offers',
      `${bannerHtml}
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
        <span style="font-size:0.82rem;color:var(--text-muted);">Order updates &amp; Galaxy Reboot alerts</span>
        <button type="button" class="btn btn-ghost btn-sm" id="mark-all-notifs-read">Mark All Read</button>
      </div>
      <div class="notif-list">${itemsHtml}</div>`
    );

    document.getElementById('enable-cust-push-btn')?.addEventListener('click', async () => {
      const ok = await ensureCustomerPushSubscribed(true);
      if (ok) {
        showToast('Live alerts enabled!');
        openNotificationsModal();
      }
    });

    document.getElementById('mark-all-notifs-read')?.addEventListener('click', async () => {
      markNotifIdsReadLocally(cachedNotifications.map((n) => n.id));
      updateNotifBadge();
      fetch('/api/notifications', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'mark_read', scope: 'customer' })
      }).catch(() => {});
      infoBody?.querySelectorAll('.notif-card.unread').forEach((c) => c.classList.remove('unread'));
      showToast('All notifications marked read.');
    });

    infoBody?.querySelectorAll('[data-notif-track]').forEach((btn) => {
      btn.addEventListener('click', () => openTrackOrderModal(btn.dataset.notifTrack));
    });
    infoBody?.querySelectorAll('[data-notif-promo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const code = btn.dataset.notifPromo;
        if (promoCodeInput) promoCodeInput.value = code;
        if (bookingPromoInput) bookingPromoInput.value = code;
        copyTextWithToast(code, `Promo code ${code} copied & ready!`);
      });
    });
    infoBody?.querySelectorAll('[data-notif-close]').forEach((link) => {
      link.addEventListener('click', () => {
        if (infoBackdrop) infoBackdrop.hidden = true;
      });
    });

    markNotifIdsReadLocally(cachedNotifications.map((n) => n.id));
    updateNotifBadge();
  }

  notifBtn?.addEventListener('click', async () => {
    await refreshCustomerNotifications({ showSystemAlert: false });
    openNotificationsModal();
  });

  // Auto-open Track Order if launched from notification ?track=GR-...
  const trackDeepLink = (new URLSearchParams(window.location.search).get('track') || '').trim().toUpperCase();
  if (trackDeepLink) {
    setTimeout(() => openTrackOrderModal(trackDeepLink), 350);
  }

  // PWA Install Prompt
  let deferredPrompt = null;
  const installBtn = document.getElementById('install-app-btn');
  const mobileInstallBtn = document.getElementById('mobile-install-btn');
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (installBtn) installBtn.classList.add('visible');
  });

  async function triggerAppInstall() {
    if (mobileDrawer) mobileDrawer.classList.remove('open');
    if (menuToggle) menuToggle.setAttribute('aria-expanded', 'false');
    if (!deferredPrompt) {
      const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
      showToast(
        isIos
          ? 'On iPhone/iPad: tap Share (↑) → "Add to Home Screen".'
          : 'Tap browser menu (⋮) → "Install app" or "Add to Home screen"!'
      );
      return;
    }
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    if (installBtn) installBtn.classList.remove('visible');
  }

  if (installBtn) installBtn.addEventListener('click', triggerAppInstall);
  if (mobileInstallBtn) mobileInstallBtn.addEventListener('click', triggerAppInstall);

  // Register Service Worker & start notification sync
  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    navigator.serviceWorker
      .register('./sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        reg.update().catch(() => {});
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          ensureCustomerPushSubscribed(false).catch(() => {});
        }
      })
      .catch(() => {});
  }

  refreshCustomerNotifications({ showSystemAlert: false });
  setInterval(() => {
    if (document.visibilityState === 'visible') {
      refreshCustomerNotifications({ showSystemAlert: true });
    }
  }, 35000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      refreshCustomerNotifications({ showSystemAlert: true });
    }
  });
});
