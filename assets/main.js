/* NEGO Technologies — site script (v3, multi-page).
   Every page reads /content/site.json (edited in the Pages CMS admin, see .pages.yml)
   and fills only the parts that exist on that page. Empty sections stay hidden. */
{
const SLIDE_SECONDS = 6;
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rich = v => esc(v).replace(/\*([^*]+)\*/g, '<em>$1</em>');      // *word* → gold italic
const src = p => { p = String(p || ''); return /^(https?:)?\//.test(p) ? p : '/' + p; };
const slug = t => String(t).toLowerCase().normalize('NFKD').replace(/&/g,'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';
const list = v => Array.isArray(v) ? v.filter(Boolean) : [];
const get = (o, path) => path.split('.').reduce((a, k) => a == null ? a : a[k], o);
const LANG = window.LANG || 'en';
const LANG_BASE = LANG === 'en' ? '' : '/' + LANG;
const LANG_PAGES = window.LANG_PAGES || [];
// t('Text {x}', {x}) → translated UI text for this page's language (falls back to English)
const t = (s, vars) => { let out = (window.I18N || {})[s] || s; if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m); return out; };
// Point site links at this language's version when that page exists in it
const localise = (root=document) => { if (!LANG_BASE) return; $$('a[href^="/"]:not([hreflang])', root).forEach(a => {
  const u = new URL(a.getAttribute('href'), location.origin);
  if (u.pathname.startsWith(LANG_BASE + '/') || !LANG_PAGES.includes(u.pathname)) return;
  a.setAttribute('href', LANG_BASE + u.pathname + u.search + u.hash); }); };
// Overlay a translation file on the English data: text comes from the overlay, prices and numbers from site.json
function mergeLang(base, over){
  if (Array.isArray(base) && Array.isArray(over)) {
    const key = ['icon', 'image'].find(k => over.length && over.every(o => o && typeof o === 'object' && o[k]));
    return base.map((b, i) => { const o = key ? over.find(x => x[key] === (b || {})[key]) : over[i]; return o === undefined ? b : mergeLang(b, o); });
  }
  if (base && over && typeof base === 'object' && typeof over === 'object' && !Array.isArray(base)) {
    const out = {...base}; for (const k in over) out[k] = k in base ? mergeLang(base[k], over[k]) : over[k]; return out;
  }
  if (typeof over === 'string') return over.trim() ? over : base;
  return base;
}
// Number part of 'Up to 5', 'Hadi 5', 'Jusqu’à 5 s'…
const bare = v => String(v ?? '').replace(/^(up to|hadi|jusqu[’']à)\s*/i, '').replace(/\s*(sec\.?|sekunde|s)$/i, '');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let WA = '255717460096';
const wa = text => 'https://wa.me/' + WA + (text ? '?text=' + encodeURIComponent(text) : '');
const tsh = n => LANG === 'fr' ? Number(n).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ') + ' TSh' : 'TSh ' + Number(n).toLocaleString('en');
const html = (sel, markup) => { const el = $(sel); if (el) el.innerHTML = markup; return el; };
const hide = (sel, h) => { const el = $(sel); if (el) el.hidden = h; };

const ICONS = {
  camera: '<path d="M4 7h4l2-3h4l2 3h4a1 1 0 0 1 1 1v11H3V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="3.5"/>',
  code: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 8h20m-13 3-3 3 3 3m6-6 3 3-3 3"/>',
  marketing: '<path d="m3 10 5-1 12-5v15L8 14l-5-1Zm5 4 2 6H7l-2-6M17 6v11"/>',
  training: '<path d="m2 9 10-5 10 5-10 5Zm4 3v4c3 4 9 4 12 0v-4m4-3v7"/>',
  studio: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12c6 3 12 3 18 0m-9 0v3"/>',
  team: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.2A5 5 0 0 1 21 19"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z"/>',
  chat: '<path d="M4 5h16v11H9l-5 4Z"/><path d="M8 10h8M8 13h5"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  insta: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/>',
  ai: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8Z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z"/>',
  social: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/>',
  post: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 13h8M8 17h5"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
  slides: '<rect x="6" y="5" width="12" height="14" rx="2"/><path d="M3 7v10M21 7v10"/>',
  reel: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M3 8h18M8 3l2 5M14 3l2 5M10.5 12.5v5l4-2.5Z"/>',
  story: '<circle cx="12" cy="12" r="8.5" stroke-dasharray="3 2.2"/><circle cx="12" cy="12" r="4.5"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.3-4.3"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
  chart: '<path d="M4 20V4M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
  meet: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.6-4.5L4 8"/><path d="M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5L20 16"/><path d="M20 20v-4h-4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16Z"/><path d="m13.5 6.5 4 4"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.5-.8 1.5-1.6 0-1.3-1-1.6-1-2.6 0-.9.8-1.6 1.7-1.6H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3Z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16.5 9.5"/>',
  cart: '<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 1.9-1.5L21 8H6.2"/><circle cx="10" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/>',
  device: '<rect x="2" y="4" width="14" height="11" rx="1.5"/><path d="M6 19h6M9 15v4"/><rect x="16" y="8" width="6" height="12" rx="1.5"/>',
  folder: '<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  wa: '<path d="M4 20l1.3-4A8 8 0 1 1 8 19Z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-2Z"/>'
};
const icon = n => '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[n] || ICONS.studio) + '</svg>';

function artHTML(p, eager, extra){
  const x = extra ? ' ' + extra : '';
  if (p.style === 'wedding-title') return '<span class="art wedding'+x+'" role="img" aria-label="Wedding film title design reading Our day"><span class="framing"></span><span><small>WEDDING TITLE STUDY</small><strong>Our <em>day.</em></strong></span><span class="play">▷</span></span>';
  if (p.style === 'web-mock') return '<span class="art web'+x+'" role="img" aria-label="'+esc(p.title)+' website concept"><span class="mock"><small>'+esc(String(p.title).toUpperCase())+'</small><strong>New<br><em>Form.</em></strong><i></i></span></span>';
  return '<span class="art photo'+x+'"><img src="'+esc(src(p.image))+'" alt="'+esc(p.alt || p.title)+'" loading="'+(eager?'eager':'lazy')+'" decoding="async"></span>';
}

/* ---------- Menu ---------- */
const menuBtn = $('.menu-btn'), nav = $('#site-nav');
function setMenu(open){ menuBtn.setAttribute('aria-expanded', open); nav.classList.toggle('open', open); document.documentElement.classList.toggle('menu-open', open); if (!open) nav.scrollTop = 0; }
menuBtn.onclick = () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { setMenu(false); setDrop(false); } });

/* Services dropdown */
const dropBtn = $('.menu-toggle'), drop = $('.has-menu');
function setDrop(open){ if (!dropBtn) return; dropBtn.setAttribute('aria-expanded', open); drop.classList.toggle('open', open); }
if (dropBtn) {
  const hoverMode = matchMedia('(hover: hover) and (min-width: 1281px)').matches;
  // With a mouse the menu is already open from hovering, so a click keeps it open; keyboard and touch toggle it.
  dropBtn.onclick = e => { e.stopPropagation(); if (hoverMode && e.detail > 0) setDrop(true); else setDrop(dropBtn.getAttribute('aria-expanded') !== 'true'); };
  document.addEventListener('click', e => { if (!drop.contains(e.target)) setDrop(false); });
  if (hoverMode) {
    let t; drop.addEventListener('mouseenter', () => { clearTimeout(t); setDrop(true); });
    drop.addEventListener('mouseleave', () => { t = setTimeout(() => setDrop(false), 180); });
  }
}

/* ---------- Modal ---------- */
const modal = $('#modal'), box = $('#body');
function show(markup, cls){ modal.className = cls || ''; box.onclick = null; box.innerHTML = markup; localise(box); if (!modal.open) modal.showModal(); }
$('.close').onclick = () => modal.close();
modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });

/* ---------- Booking → WhatsApp ---------- */
function bookingMessage(service, d){
  const lines = [t('Hi NEGO Technologies, I would like to book: {service}', {service}), '', t('Name: {v}', {v: d.name.trim()})];
  if (d.day) lines.push(t('Preferred date: {v}', {v: d.day}));
  if (d.location && d.location.trim()) lines.push(t('Location: {v}', {v: d.location.trim()}));
  lines.push('', d.brief.trim());
  return wa(lines.join('\n'));
}
function sent(url){
  show('<h2 id="dialog-title">'+t('Almost done')+'</h2><p>'+t('WhatsApp has opened with your request. Press <strong>Send</strong> there and we will reply to confirm the details.')+'</p><a class="pill" href="'+esc(url)+'" target="_blank" rel="noopener">'+t('Open WhatsApp again ↗')+'</a>');
}
const today = () => { const t = new Date(); t.setMinutes(t.getMinutes() - t.getTimezoneOffset()); return t.toISOString().slice(0,10); };
function openBooking(service){
  show('<h2 id="dialog-title">'+esc(service)+'</h2>'+
    '<p class="note">'+t('Fill this in and WhatsApp will open with your request ready to send.')+'</p>'+
    '<form><label>'+t('Your name')+'<input name="name" autocomplete="name" maxlength="120" required></label>'+
    '<label>'+t('Preferred date (optional)')+'<input name="day" type="date" min="'+today()+'"></label>'+
    '<label>'+t('Location (optional)')+'<input name="location" maxlength="180" placeholder="'+esc(t('Town, venue or online'))+'"></label>'+
    '<label>'+t('Tell us about your project')+'<textarea name="brief" maxlength="1500" required></textarea></label>'+
    '<button class="pill" type="submit">'+t('Continue to WhatsApp ↗')+'</button></form>');
  const form = box.querySelector('form');
  form.onsubmit = e => { e.preventDefault(); const url = bookingMessage(service, Object.fromEntries(new FormData(form))); window.open(url, '_blank', 'noopener'); sent(url); };
  box.querySelector('input').focus();
}

/* ---------- Render ---------- */
let DATA = {};
function render(data){
  DATA = data;
  const c = data.contact || {};
  WA = String(c.whatsapp || WA).replace(/\D/g, '');
  const ig = String(c.instagram || '').replace(/^@/, '');
  const services = list(data.services);
  const projects = list(data.projects);
  projects.forEach((p, i, all) => { let id = slug(p.title); if (all.slice(0, i).some(q => q.id === id)) id += '-' + i; p.id = id; });

  // Simple bindings
  $$('[data-text]').forEach(el => { const v = get(data, el.dataset.text); if (v) el.textContent = v; });
  $$('[data-rich]').forEach(el => { const v = get(data, el.dataset.rich); if (v) el.innerHTML = rich(v); });
  $$('[data-wa]').forEach(el => el.href = wa(el.dataset.wa));
  $$('[data-ig]').forEach(el => { if (!ig) { el.hidden = true; return; } el.href = 'https://www.instagram.com/'+ig+'/'; el.querySelector('span').textContent = '@'+ig; });

  // Stats
  const stats = list(data.stats).filter(s => s.number);
  hide('#stats', !stats.length);
  html('#stats-list', stats.map(s => '<li><strong>'+esc(s.number)+'</strong><span>'+esc(s.label)+'</span></li>').join(''));

  // Intro (home + about)
  const intro = data.intro || {};
  const img = $('#intro-img');
  if (img && intro.image) { img.src = src(intro.image); img.alt = intro.alt || ''; }
  const badge = $('#intro-badge');
  if (badge) { badge.hidden = !intro.badge; badge.textContent = intro.badge || ''; }
  html('#why', list(data.why).filter(w => w.title).map(w => '<li class="reveal"><span class="why-ico">'+icon(w.icon)+'</span><span><strong>'+esc(w.title)+'</strong><span>'+esc(w.text)+'</span></span></li>').join(''));

  // Services: home cards
  const svcHref = s => s.link || (s.icon === 'training' ? '/training/' : '/services/#'+slug(s.name));
  html('#svc-grid', services.map(s => '<a class="svc-card reveal" href="'+esc(svcHref(s))+'">'+
    '<span class="service-symbol">'+icon(s.icon)+'</span><h3>'+esc(s.name)+'</h3><p>'+esc(s.description)+'</p><span class="text-link">'+t('Learn more →')+'</span></a>').join(''));

  // Services: detail blocks (services page, training page)
  const detail = $('#svc-detail');
  if (detail) {
    const only = detail.dataset.only;
    const shown = services.filter(s => only ? only.split(',').includes(s.icon) : true);
    detail.innerHTML = shown.map((s, i) => {
      const pts = list(s.points).map(p => typeof p === 'string' ? p : p.text).filter(Boolean);
      const pic = s.image ? '<figure class="svc-pic"><img src="'+esc(src(s.image))+'" alt="'+esc(s.name)+'" loading="lazy"></figure>'
                          : '<figure class="svc-pic plain"><span class="service-symbol big">'+icon(s.icon)+'</span></figure>';
      return '<article class="svc-row reveal'+(i % 2 ? ' flip' : '')+'" id="'+slug(s.name)+'">'+pic+
        '<div><h2>'+esc(s.name)+'</h2><p class="lead">'+esc(s.description)+'</p>'+(s.details ? '<p>'+esc(s.details)+'</p>' : '')+
        (pts.length ? '<ul class="ticks">'+pts.map(p => '<li>'+esc(p)+'</li>').join('')+'</ul>' : '')+
        (s.link ? '<a class="pill" href="'+esc(s.link)+'">'+esc(s.button || t('Learn more'))+' →</a>' : '<button class="pill request" data-service="'+esc(s.name)+'">'+esc(s.button || t('Book this service'))+' →</button>')+'</div></article>';
    }).join('');
    detail.querySelectorAll('.request').forEach(b => b.onclick = () => openBooking(b.dataset.service));
    if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t) setTimeout(() => t.scrollIntoView(), 60); }
  }

  // Books
  const shelf = $('.catalogue-grid');
  if (shelf) {
    shelf.innerHTML = list(data.books).map(b => {
      const free = !Number(b.price);
      const action = free
        ? (b.file ? '<a class="pill small" href="'+esc(src(b.file))+'" download>'+t('Download (PDF) ↓')+'</a>' : '')
        : '<a class="pill small" target="_blank" rel="noopener" href="'+esc(wa(t('Hi, I would like to order "{title}" for {price}. Please send me the payment details.', {title: b.title, price: tsh(b.price)})))+'">'+t('Order on WhatsApp')+'</a>';
      const cover = b.cover ? '<img src="'+esc(src(b.cover))+'" alt="" loading="lazy">' : esc(b.title);
      return '<article class="entry reveal"><span class="book-cover" aria-hidden="true">'+cover+'</span><h3>'+esc(b.title)+'</h3>'+
        (b.description ? '<p class="desc">'+esc(b.description)+'</p>' : '')+'<p class="price">'+(free ? t('Free PDF') : esc(tsh(b.price)))+'</p>'+action+'</article>';
    }).join('');
  }

  // Showreel
  const r = data.showreel || {};
  const yt = String(r.youtube || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
  hide('#showreel', !(r.video || yt));
  if (r.video) html('#reel-frame', '<video controls playsinline preload="metadata"'+(r.poster ? ' poster="'+esc(src(r.poster))+'"' : '')+'><source src="'+esc(src(r.video))+'" type="video/mp4"></video>');
  else if (yt) html('#reel-frame', '<iframe src="https://www.youtube-nocookie.com/embed/'+yt[1]+'?rel=0" title="'+esc(r.title || 'Showreel')+'" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>');

  // Work grid (home: limit, work page: all)
  const grid = $('#work-grid');
  if (grid) {
    const limit = +grid.dataset.limit || 0;
    const items = limit ? projects.filter(p => p.style === 'photo' && p.image).slice(0, limit) : projects;
    grid.innerHTML = items.map(p => '<button type="button" class="project reveal" data-id="'+p.id+'">'+artHTML(p)+
      '<span class="caption"><span><strong>'+esc(p.title)+'</strong><small>'+esc([p.category, p.kind].filter(Boolean).join(' · '))+'</small>'+
      (p.result ? '<span class="result">'+esc(p.result)+'</span>' : '')+'</span><b aria-hidden="true">↗</b></span></button>').join('');
    grid.querySelectorAll('.project').forEach(b => b.onclick = () => openProject(projects.find(p => p.id === b.dataset.id), services));
  }

  renderGallery(data.gallery || {});

  // Packages
  const pk = data.packages || {}, pkItems = list(pk.items).filter(p => p.name);
  hide('#packages', !pkItems.length);
  html('#package-grid', pkItems.map(p =>
    '<article class="package reveal'+(p.highlight ? ' hot' : '')+'">'+(p.highlight ? '<span class="tag">'+t('Most popular')+'</span>' : '')+
    (p.service ? '<span class="svc">'+esc(p.service)+'</span>' : '')+'<h3>'+esc(p.name)+'</h3>'+
    (Number(p.price) ? '<p class="from">'+t('Starting from')+'</p><p class="amount">'+esc(tsh(p.price))+'</p>' : '<p class="from">'+t('Price on request')+'</p>')+
    '<ul>'+list(p.features).map(f => '<li>'+esc(typeof f === 'string' ? f : f.text)+'</li>').join('')+'</ul>'+
    '<a class="pill" target="_blank" rel="noopener" href="'+esc(wa(t('Hi NEGO Technologies, I am interested in the "{name}" package.', {name: p.name + (p.service ? ' (' + p.service + ')' : '')})))+'">'+t('Choose this package')+'</a></article>').join(''));

  // Process
  const steps = list((data.process || {}).steps).filter(s => s.title);
  hide('#process', !steps.length);
  html('#steps', steps.map(s => '<li class="reveal"><h3>'+esc(s.title)+'</h3><p>'+esc(s.text)+'</p></li>').join(''));

  // Testimonials
  const qs = list(data.testimonials).filter(q => q.quote);
  hide('#testimonials', !qs.length);
  html('#quote-grid', qs.map(q => {
    const pic = q.photo ? '<img src="'+esc(src(q.photo))+'" alt="" loading="lazy">' : '<span class="ini" aria-hidden="true">'+esc(String(q.name || '?').trim().charAt(0).toUpperCase())+'</span>';
    return '<figure class="quote reveal"><blockquote>'+esc(q.quote)+'</blockquote><figcaption class="who">'+pic+'<span><strong>'+esc(q.name)+'</strong><span>'+esc(q.role)+'</span></span></figcaption></figure>';
  }).join(''));

  // About page
  const a = data.about || {};
  const at = $('#about-text'); if (at) at.textContent = a.text || '';
  html('#facts', list(a.facts).map(f => '<li><strong>'+esc(f.big)+'</strong><span>'+esc(f.text)+'</span></li>').join(''));
  const team = list(data.team).filter(t => t.name);
  hide('#team-wrap', !team.length);
  html('#team-grid', team.map(t => '<article class="member reveal">'+(t.photo ? '<img src="'+esc(src(t.photo))+'" alt="'+esc(t.name)+'" loading="lazy">' : '')+
    '<div><strong>'+esc(t.name)+'</strong><span>'+esc(t.role)+'</span>'+(t.bio ? '<p>'+esc(t.bio)+'</p>' : '')+'</div></article>').join(''));

  // FAQ
  const faq = list(data.faq).filter(f => f.q);
  hide('#faq', !faq.length);
  html('#faq-list', faq.map(f => '<details class="reveal"><summary>'+esc(f.q)+'</summary><p>'+esc(f.a)+'</p></details>').join(''));

  // Contact details (contact page cards + footer list)
  const rows = [['wa', 'WhatsApp', c.whatsapp, wa()]];
  if (c.email) rows.push(['mail', t('Email'), c.email, 'mailto:'+c.email]);
  if (ig) rows.push(['insta', 'Instagram', '@'+ig, 'https://www.instagram.com/'+ig+'/']);
  if (c.location) rows.push(['pin', t('Location'), c.location]);
  if (c.hours) rows.push(['clock', t('Hours'), c.hours]);
  if (c.payments) rows.push(['card', t('Payments'), c.payments]);
  const link = (v, href) => href ? '<a href="'+esc(href)+'"'+(href.startsWith('http') ? ' target="_blank" rel="noopener"' : '')+'>'+esc(v)+'</a>' : '<b>'+esc(v)+'</b>';
  html('#contact-cards', rows.map(([ic, k, v, href]) => '<div class="c-card reveal"><span class="why-ico">'+icon(ic)+'</span><span><small>'+esc(k)+'</small>'+link(v, href)+'</span></div>').join(''));
  html('#foot-contact', rows.map(([, k, v, href]) => '<li>'+link(v, href)+'</li>').join(''));
  html('#foot-services', services.map(s => '<li><a href="'+esc(svcHref(s))+'">'+esc(s.name)+'</a></li>').join(''));

  // Contact page booking form
  const form = $('#book-form');
  if (form) {
    const sel = $('#book-service');
    // Start on "Choose a service"; a link like /contact/?service=Photography&package=Elite arrives pre-filled.
    const q = new URLSearchParams(location.search), qs = (q.get('service') || '').trim(), qp = (q.get('package') || '').trim();
    const ql = qs.toLowerCase(), match = qs && services.find(s => s.name.toLowerCase().includes(ql) || svcHref(s).toLowerCase().includes(ql));
    const picked = match ? (qp ? match.name + ' – ' + qp : match.name) : '';
    sel.innerHTML = '<option value="" disabled'+(picked ? '' : ' selected')+'>'+t('Choose a service')+'</option>' +
      (picked && qp ? '<option selected>'+esc(picked)+'</option>' : '') +
      services.map(s => '<option'+(picked === s.name ? ' selected' : '')+'>'+esc(s.name)+'</option>').join('') + '<option>'+t('Something else')+'</option>';
    form.querySelector('[type=date]').min = today();
    form.onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(new FormData(form)); const url = bookingMessage(d.service, d); window.open(url, '_blank', 'noopener'); sent(url); };
  }

  renderSocial(data.social);
  renderWeb(data.web, projects);
  renderAI(data.ai);
  renderCT(data.ct);
  renderDM(data.dm);
  renderGD(data.gd);
  renderPhoto(data.photo);
  renderEvent(data.events);
  renderCarousel(projects, services);
  localise();
  watchReveals();
}

/* ---------- Social media packages page ---------- */
function renderSocial(sm){
  const gridEl = $('#sm-grid');
  if (!gridEl || !sm) return;
  const pkgs = list(sm.packages).filter(p => p.name);
  const keys = pkgs.map(p => p.name.toLowerCase());
  let bill = 'monthly';
  const mix = p => [[t('Posters'), +p.posters || 0, 'a'], [t('Carousels'), +p.carousels || 0, 'b'], [t('Reels'), +p.reels || 0, 'c']];
  const plats = n => t(+n === 1 ? '{n} platform' : '{n} platforms', {n: esc(n)});
  const total = p => mix(p).reduce((n, m) => n + m[1], 0);
  function cards(){
    gridEl.innerHTML = pkgs.map(p => {
      const full = p.monthly * 12, save = full - p.yearly;
      const price = bill === 'monthly'
        ? '<p class="amount">'+esc(tsh(p.monthly))+'<small>'+t('/ month')+'</small></p><p class="sub">'+t('{price} a year if paid yearly', {price: esc(tsh(p.yearly))})+'</p>'
        : '<p class="amount">'+esc(tsh(p.yearly))+'<small>'+t('/ year')+'</small></p><p class="sub">'+t('{avg} a month on average · you save {save}', {avg: esc(tsh(Math.round(p.yearly/12))), save: esc(tsh(save))})+'</p>';
      const count = total(p);
      const bar = mix(p).map(([k, n, c]) => n ? '<i class="seg '+c+'" style="flex:'+n+'" title="'+n+' '+k+'"></i>' : '').join('');
      const legend = mix(p).map(([k, n, c]) => '<span><b class="dot '+c+'"></b>'+n+' '+k.toLowerCase()+'</span>').join('') + '<span><b class="dot d"></b>'+esc(p.stories)+' '+t('story frames')+'</span>';
      return '<article class="sm-card reveal'+(p.highlight ? ' hot' : '')+'">'+(p.highlight ? '<span class="tag">'+t('Most popular')+'</span>' : '')+
        '<div class="sm-top"><h3>'+esc(p.name)+'</h3><span class="plat">'+icon('social')+plats(p.platforms)+'</span></div>'+
        price+'<p class="tagline">'+esc(p.tagline)+'</p>'+
        '<div class="mixbox"><p><strong>'+count+'</strong> '+t('posts a month')+'</p><div class="bar">'+bar+'</div><div class="legend">'+legend+'</div></div>'+
        '<ul class="ticks">'+list(p.highlights).map(h => '<li>'+esc(typeof h === 'string' ? h : h.text)+'</li>').join('')+'</ul>'+
        '<a class="pill" href="#sm-start" data-pick="'+esc(p.name)+'">'+t('Choose {name}', {name: esc(p.name)})+'</a></article>';
    }).join('');
    gridEl.querySelectorAll('[data-pick]').forEach(a => a.onclick = () => { $('#sm-package').value = a.dataset.pick; $('#sm-form [name=billing]').value = bill; syncPlatforms(); });
    watchReveals();
  }
  $$('.billing button').forEach(b => b.onclick = () => {
    bill = b.dataset.bill; $$('.billing button').forEach(x => x.setAttribute('aria-pressed', x === b)); cards();
    gridEl.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
  });
  cards();
  const dn = $('#sm-discount'); if (dn) dn.textContent = sm.discountNote ? '¹ ' + sm.discountNote : '';
  const an = $('#sm-ads'); if (an) an.textContent = sm.adsNote || '';

  // Compare table + mobile tabs
  const table = $('#sm-table'), tabs = $('#sm-tabs');
  const rows = list(sm.compare).filter(r => r.label);
  $('#sm-compare-note').textContent = sm.compareNote || '';
  table.innerHTML = '<thead><tr><th scope="col"><span class="sr">'+t('Service')+'</span></th>'+pkgs.map((p,i) => '<th scope="col" class="c'+i+(p.highlight ? ' hot' : '')+'">'+esc(p.name)+'<small>'+t('{price} / month', {price: esc(tsh(p.monthly))})+'</small></th>').join('')+'</tr></thead><tbody>'+
    rows.map(r => '<tr><th scope="row"><span class="lbl"><span class="why-ico sm">'+icon(r.icon)+'</span>'+esc(r.label)+'</span></th>'+keys.map((k,i) => {
      const v = r[k] ?? ''; const no = ['not included', t('Not included').toLowerCase()].includes(String(v).toLowerCase());
      return '<td class="c'+i+(no ? ' no' : '')+'">'+(no ? '<span class="x" aria-hidden="true">—</span> ' : '')+esc(v)+'</td>'; }).join('')+'</tr>').join('')+'</tbody>';
  const startIdx = Math.max(0, pkgs.findIndex(p => p.highlight));
  table.dataset.active = startIdx;
  tabs.innerHTML = pkgs.map((p,i) => '<button type="button" role="tab" aria-selected="'+(i===startIdx)+'" data-i="'+i+'">'+esc(p.name)+'</button>').join('');
  tabs.querySelectorAll('button').forEach(b => b.onclick = () => { table.dataset.active = b.dataset.i; tabs.querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', x === b)); });

  // Counting infographic (uses the highlighted package as the example)
  const ex = pkgs[startIdx];
  $('#sm-count-text').textContent = sm.countText || '';
  $('#sm-count-text2').textContent = sm.countText2 || '';
  if (ex) {
    const tile = (n, c, label, ic) => '<div class="tile-row"><div class="tiles">'+Array.from({length:+n||0}, () => '<i class="tile '+c+'">'+icon(ic)+'</i>').join('')+'</div><span><b>'+esc(n)+'</b> '+label+'</span></div>';
    $('#sm-count-graphic').innerHTML = '<p class="ex">'+esc(ex.name)+'</p>'+
      tile(ex.posters, 'a', t('posters'), 'image') + tile(ex.carousels, 'b', t('carousels'), 'slides') + tile(ex.reels, 'c', t('Reels'), 'reel') +
      '<div class="sum"><b>= '+total(ex)+'</b> '+t('posts')+' <span>+ '+esc(ex.stories)+' '+t('Story frames')+'</span></div>';
  }

  // Includes, steps, add-ons, notes
  html('#sm-includes', list(sm.includes).map(x => '<li class="reveal"><span class="why-ico">'+icon(x.icon)+'</span><strong>'+esc(x.title)+'</strong><span>'+esc(x.text)+'</span></li>').join(''));
  $('#sm-steps-intro').textContent = sm.stepsIntro || '';
  html('#sm-steps', list(sm.steps).map((x,i) => '<li class="reveal"><span class="num">'+String(i+1).padStart(2,'0')+'</span><h3>'+esc(x.title)+'</h3><p>'+esc(x.text)+'</p></li>').join(''));
  html('#sm-addons', '<thead><tr><th scope="col">'+t('Service')+'</th><th scope="col">'+t('Unit')+'</th><th scope="col">'+t('From')+'</th></tr></thead><tbody>'+
    list(sm.addons).map(a => '<tr><td>'+esc(a.name)+'</td><td>'+esc(a.unit)+'</td><td class="num" data-from="'+esc(t('From'))+'">'+esc(tsh(a.price))+'</td></tr>').join('')+'</tbody>');
  html('#sm-notes', list(sm.notes).map(n => '<li>'+esc(typeof n === 'string' ? n : n.text)+'</li>').join(''));

  // Start form → WhatsApp
  const form = $('#sm-form'), sel = $('#sm-package'), err = $('#sm-error');
  sel.innerHTML = pkgs.map(p => '<option value="'+esc(p.name)+'">'+esc(p.name)+' ('+plats(p.platforms)+')</option>').join('');
  sel.value = ex ? ex.name : sel.value;
  form.querySelector('[type=date]').min = today();
  const limit = () => +(pkgs.find(p => p.name === sel.value) || {}).platforms || 1;
  function syncPlatforms(){
    const n = limit(), boxes = $$('[name=platforms]', form), on = boxes.filter(b => b.checked);
    $('#sm-plat-legend').textContent = t('Platforms (choose {n})', {n});
    boxes.forEach(b => b.disabled = !b.checked && on.length >= n);
    err.textContent = '';
  }
  sel.onchange = syncPlatforms;
  form.addEventListener('change', e => { if (e.target.name === 'platforms') syncPlatforms(); });
  syncPlatforms();
  form.onsubmit = e => {
    e.preventDefault();
    const fd = new FormData(form), chosen = fd.getAll('platforms');
    if (!chosen.length) { err.textContent = t('Choose at least one platform.'); return; }
    const p = pkgs.find(x => x.name === fd.get('package'));
    const yearly = fd.get('billing') === 'yearly';
    const lines = [t('Hi NEGO Technologies, I would like to start social media management.'), '',
      t('Business: {v}', {v: fd.get('business').trim()}),
      t('Package: {v}', {v: p.name + ' (' + (yearly ? t('{price} per year', {price: tsh(p.yearly)}) : t('{price} per month', {price: tsh(p.monthly)})) + ')'}),
      t('Platforms: {v}', {v: chosen.join(', ')})];
    if (fd.get('start')) lines.push(t('Preferred start date: {v}', {v: fd.get('start')}));
    const url = wa(lines.join('\n'));
    window.open(url, '_blank', 'noopener'); sent(url);
  };
}

/* ---------- Shared: comparison table with mobile tabs ---------- */
function compareTable(table, tabs, pkgs, rows, sub){
  const keys = pkgs.map(p => p.name.toLowerCase());
  table.innerHTML = '<thead><tr><th scope="col"><span class="sr">'+t('Feature')+'</span></th>'+pkgs.map((p,i) => '<th scope="col" class="c'+i+(p.highlight ? ' hot' : '')+'">'+esc(p.name)+'<small>'+esc(sub(p))+'</small></th>').join('')+'</tr></thead><tbody>'+
    rows.map(r => '<tr><th scope="row"><span class="lbl"><span class="why-ico sm">'+icon(r.icon)+'</span>'+esc(r.label)+'</span></th>'+keys.map((k,i) => {
      const v = String(r[k] ?? ''); const lv = v.toLowerCase(); const no = ['not included', 'none', t('Not included').toLowerCase(), t('None').toLowerCase()].includes(lv); const yes = ['yes', t('Yes').toLowerCase()].includes(lv);
      return '<td class="c'+i+(no ? ' no' : '')+'">'+(no ? '<span class="x" aria-hidden="true">—</span> ' : '')+(yes ? '<span class="yes">'+icon('check')+'</span>' : '')+esc(v)+'</td>'; }).join('')+'</tr>').join('')+'</tbody>';
  const start = Math.max(0, pkgs.findIndex(p => p.highlight));
  table.dataset.active = start;
  tabs.innerHTML = pkgs.map((p,i) => '<button type="button" role="tab" aria-selected="'+(i===start)+'" data-i="'+i+'">'+esc(p.name)+'</button>').join('');
  tabs.querySelectorAll('button').forEach(b => b.onclick = () => { table.dataset.active = b.dataset.i; tabs.querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', x === b)); });
  return start;
}

/* ---------- Websites packages page ---------- */
function renderWeb(wb, projects){
  const gridEl = $('#wb-grid');
  if (!gridEl || !wb) return;
  const pkgs = list(wb.packages).filter(p => p.name);
  const one = wb.onePage;
  const pick = name => { $('#wb-package').value = name; };
  if (one && one.name) {
    html('#wb-one', '<div><span class="tag-soft">'+t('Just need one page?')+'</span><h3>'+esc(one.name)+' <span>'+t('from {price}', {price: esc(tsh(one.price))})+'</span></h3><p>'+esc(one.text)+'</p></div>'+
      '<div class="one-side"><span class="mini">'+icon('clock')+esc(one.days)+'</span><a class="pill" href="#wb-start" data-pick="'+esc(one.name)+'">'+t('Choose {name}', {name: esc(one.name.toLowerCase())})+'</a></div>');
  }
  gridEl.innerHTML = pkgs.map(p =>
    '<article class="sm-card reveal'+(p.highlight ? ' hot' : '')+'">'+(p.highlight ? '<span class="tag">'+t('Most popular')+'</span>' : '')+
    '<div class="sm-top"><h3>'+esc(p.name)+'</h3><span class="plat">'+icon('code')+esc(p.type)+'</span></div>'+
    '<p class="amount"><small class="pre">'+t('from')+'</small>'+esc(tsh(p.price))+'</p><p class="sub">'+t('One-time build price')+'</p>'+
    '<p class="tagline">'+esc(p.tagline)+'</p>'+
    '<div class="kpis"><span>'+icon('post')+'<b>'+esc(bare(p.pages))+'</b>'+t('pages')+'</span><span>'+icon('clock')+'<b>'+esc(p.days)+'</b>'+t('working days')+'</span><span>'+icon('check')+'<b>'+esc(p.support)+'</b>'+t('days support')+'</span></div>'+
    '<ul class="ticks">'+list(p.highlights).map(h => '<li>'+esc(typeof h === 'string' ? h : h.text)+'</li>').join('')+'</ul>'+
    '<a class="pill" href="#wb-start" data-pick="'+esc(p.name)+'">'+t('Choose {name}', {name: esc(p.name)})+'</a></article>').join('');
  $$('#wb-packages [data-pick]').forEach(a => a.onclick = () => pick(a.dataset.pick));
  const pn = $('#wb-price-note'); if (pn) pn.textContent = wb.priceNote || '';

  // Proof: a real website project from the portfolio
  const proof = projects.find(p => /web/i.test(p.category || '') && ['Client project', t('Client project')].includes(p.kind) && p.image);
  if (proof) {
    $('#wb-proof').hidden = false;
    const card = $('#wb-proof-card');
    card.href = proof.link || '/work/';
    if (!proof.link) card.removeAttribute('target');
    card.innerHTML = '<img src="'+esc(src(proof.image))+'" alt="'+esc(proof.alt || proof.title)+'" loading="lazy"><div><span class="tag-soft">'+t('Our work')+'</span><h3>'+esc(proof.title)+'</h3>'+
      (proof.result ? '<span class="result">'+esc(proof.result)+'</span>' : '')+'<p>'+esc(proof.description)+'</p><span class="text-link">'+esc(proof.linkLabel || t('See the project'))+' ↗</span></div>';
  }

  $('#wb-compare-note').textContent = wb.compareNote || '';
  compareTable($('#wb-table'), $('#wb-tabs'), pkgs, list(wb.compare).filter(r => r.label), p => t('from {price}', {price: tsh(p.price)}));

  html('#wb-includes', list(wb.includes).map(x => '<li class="reveal"><span class="why-ico">'+icon(x.icon)+'</span><strong>'+esc(x.title)+'</strong><span>'+esc(x.text)+'</span></li>').join(''));
  $('#wb-handover').textContent = wb.handover || '';
  $('#wb-handover2').textContent = wb.handover2 || '';
  $('#wb-cost-intro').textContent = wb.costIntro || '';

  const years = list(wb.firstYear).filter(y => y.name);
  const max = Math.max(1, ...years.map(y => +y.total || 0));
  html('#wb-year', years.map(y => '<div class="ybar"><span class="yname">'+esc(y.name)+'</span><span class="ytrack"><i style="width:'+Math.max(6, Math.round((+y.total||0)/max*100))+'%"></i></span><b>'+esc(tsh(y.total))+'</b></div>').join(''));
  $('#wb-year-note').textContent = wb.firstYearNote || '';
  const pays = list(wb.payments).filter(x => x.percent);
  html('#wb-pay', pays.map((x,i) => '<i class="p'+i+'" style="flex:'+(+x.percent)+'">'+esc(x.percent)+'%</i>').join(''));
  html('#wb-pay-steps', pays.map((x,i) => '<li><b class="dot p'+i+'"></b><strong>'+esc(x.percent)+'%</strong> '+esc(x.label)+'</li>').join(''));
  $('#wb-pay-note').textContent = wb.paymentNote || '';

  html('#wb-addons', '<thead><tr><th scope="col">'+t('Service')+'</th><th scope="col">'+t('Unit')+'</th><th scope="col">'+t('From')+'</th></tr></thead><tbody>'+
    list(wb.addons).map(a => '<tr><td>'+esc(a.name)+'</td><td>'+esc(a.unit)+'</td><td class="num" data-from="'+esc(t('From'))+'">'+esc(tsh(a.price))+'</td></tr>').join('')+'</tbody>');
  html('#wb-notes', list(wb.notes).map(n => '<li>'+esc(typeof n === 'string' ? n : n.text)+'</li>').join(''));

  const form = $('#wb-form'), sel = $('#wb-package');
  const all = (one && one.name ? [{name: one.name, price: one.price}] : []).concat(pkgs);
  sel.innerHTML = all.map(p => '<option value="'+esc(p.name)+'">'+esc(p.name)+(p.type ? ' · '+esc(p.type) : '')+' ('+t('from {price}', {price: esc(tsh(p.price))})+')</option>').join('') + '<option value="Not sure yet">'+t('Not sure yet')+'</option>';
  const hot = pkgs.find(p => p.highlight); if (hot) sel.value = hot.name;
  form.querySelector('[type=date]').min = today();
  form.onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    const lines = [t('Hi NEGO Technologies, I would like a quote for a website.'), '',
      t('Business: {v}', {v: d.business.trim()}), t('Type of business: {v}', {v: d.type.trim()}), t('Package: {v}', {v: d.package})];
    if (d.pages.trim()) lines.push(t('Pages: {v}', {v: d.pages.trim()}));
    if (d.launch) lines.push(t('Preferred launch date: {v}', {v: d.launch}));
    lines.push(t('Domain: {v}', {v: d.domain}));
    if (d.notes.trim()) lines.push('', d.notes.trim());
    const url = wa(lines.join('\n'));
    window.open(url, '_blank', 'noopener'); sent(url);
  };
}

/* ---------- Graphic design page ---------- */
function renderGD(gd){
  const gridEl = $('#gd-grid');
  if (!gridEl || !gd) return;
  const fi = $('#gd-feat-img'), ci = $('#gd-car-img');
  if (gd.featureImage) { fi.src = src(gd.featureImage); ci.src = src(gd.featureImage); }
  fi.alt = ci.alt = gd.featureAlt || '';
  $('#gd-feat-title').textContent = gd.featureTitle || '';
  $('#gd-feat-text').textContent = gd.featureText || '';
  const logos = list(gd.logos).filter(p => p.name);
  $('#gd-logo-intro').textContent = gd.logoIntro || '';
  gridEl.innerHTML = logos.map(p =>
    '<article class="sm-card reveal'+(p.highlight ? ' hot' : '')+'">'+(p.highlight ? '<span class="tag">'+t('Most popular')+'</span>' : '')+
    '<div class="sm-top"><h3>'+esc(p.name)+'</h3><span class="plat">'+icon('palette')+t('Logo')+'</span></div>'+
    '<p class="amount">'+esc(tsh(p.price))+'</p><p class="sub">'+t('One-time fee')+'</p>'+
    '<p class="tagline">'+esc(p.tagline)+'</p>'+
    '<ul class="ticks">'+list(p.highlights).map(h => '<li>'+esc(typeof h === 'string' ? h : h.text)+'</li>').join('')+'</ul>'+
    '<p class="gd-days">'+icon('calendar')+esc(p.days)+' '+t('working days')+'</p>'+
    '<a class="pill" href="#gd-start" data-pick="'+esc(t('Logo'))+' · '+esc(p.name)+'">'+t('Choose {name}', {name: esc(p.name)})+'</a></article>').join('');
  compareTable($('#gd-table'), $('#gd-tabs'), logos, list(gd.logoCompare).filter(r => r.label), p => tsh(p.price));

  $('#gd-print-intro').textContent = gd.printIntro || '';
  const print = list(gd.print).filter(x => x.name);
  html('#gd-print-grid', print.map(x => '<article class="gd-pcard reveal"><span class="why-ico">'+icon(x.icon)+'</span><h3>'+esc(x.name)+'</h3><p>'+esc(x.text)+'</p>'+
    '<ul>'+list(x.items).map(i => '<li><span>'+esc(i.label)+'</span><b>'+esc(tsh(i.price))+'</b></li>').join('')+'</ul>'+
    '<a class="text-link" href="#gd-start" data-pick="'+esc(x.name)+'">'+t('Order {name} →', {name: esc(x.name.toLowerCase())})+'</a></article>').join(''));

  $('#gd-car-intro').textContent = gd.carIntro || '';
  const car = list(gd.car).filter(c => c.label);
  html('#gd-car-list', car.map(c => '<div class="gd-crow"><span><b>'+esc(c.label)+'</b><small>'+esc(c.note || '')+'</small></span><strong><small>'+t('from')+'</small>'+esc(tsh(c.price))+'</strong></div>').join(''));
  $('#gd-car-note').textContent = gd.carNote || '';
  html('#gd-steps', list(gd.steps).map((x,i) => '<li class="reveal"><span class="num">'+String(i+1).padStart(2,'0')+'</span><h3>'+esc(x.title)+'</h3><p>'+esc(x.text)+'</p></li>').join(''));
  html('#gd-notes', list(gd.notes).map(n => '<li>'+esc(typeof n === 'string' ? n : n.text)+'</li>').join(''));

  const form = $('#gd-form'), item = $('#gd-item');
  const LOGO = t('Logo'), CAR = t('Car branding');
  const opts = logos.map(p => [LOGO+' · '+p.name, LOGO+' · '+p.name+' ('+tsh(p.price)+')', 'logo'])
    .concat(print.map(x => [x.name, x.name, 'print']))
    .concat(car.map(c => [CAR+' · '+c.label, CAR+' · '+c.label+' ('+t('from {price}', {price: tsh(c.price)})+')', 'car']))
    .concat([[t('Something else'), t('Something else'), 'other']]);
  item.innerHTML = opts.map(([v, label, g]) => '<option value="'+esc(v)+'" data-g="'+g+'">'+esc(label)+'</option>').join('');
  const sync = () => { const g = item.options[item.selectedIndex].dataset.g; $$('[data-gd]', form).forEach(l => l.hidden = l.dataset.gd !== g); };
  item.onchange = sync;
  $$('#main [data-pick]').forEach(a => a.addEventListener('click', () => { item.value = a.dataset.pick; sync(); }));
  $$('#gd-car-list .gd-crow').forEach((r,i) => { r.tabIndex = 0; r.onclick = () => { item.value = CAR+' · '+car[i].label; sync(); $('#gd-start').scrollIntoView({behavior:'smooth'}); }; });
  item.value = LOGO+' · ' + (logos[1] ? logos[1].name : ''); sync();
  form.querySelector('[type=date]').min = today();
  form.onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form)), g = item.options[item.selectedIndex].dataset.g;
    const lines = [t('Hi NEGO Technologies, I would like a graphic design quote.'), '', t('Name / business: {v}', {v: d.business.trim()}), t('I need: {v}', {v: item.options[item.selectedIndex].text})];
    if (g === 'car') lines.push(t('Vehicle: {v}', {v: d.vehicle}));
    if (g === 'print') lines.push(t('Printing: {v}', {v: d.printing}));
    if (d.date) lines.push(t('Needed by: {v}', {v: d.date}));
    if (d.notes.trim()) lines.push('', d.notes.trim());
    const url = wa(lines.join('\n'));
    window.open(url, '_blank', 'noopener'); sent(url);
  };
}

/* ---------- Digital marketing course page ---------- */
function renderDM(dm){
  const how = $('#dm-how');
  if (!how || !dm) return;
  const fee = '<b>'+t('{n} days', {n: esc(dm.days)})+'</b><span>'+t('{price} for the whole course', {price: esc(tsh(dm.price))})+'</span>';
  html('#dm-price', fee);
  html('#dm-mini', fee);
  $('#dm-how-intro').textContent = dm.howIntro || '';
  html('#dm-how', list(dm.how).map((x,i) => '<li class="reveal"><span class="num">'+String(i+1).padStart(2,'0')+'</span><span class="why-ico">'+icon(x.icon)+'</span><h3>'+esc(x.title)+'</h3><p>'+esc(x.text)+'</p></li>').join(''));

  // Example: numbers worked out from spend, inquiries and orders
  const spend = +dm.exSpend || 0, inq = +dm.exInquiries || 0, ord = +dm.exOrders || 0;
  const conv = inq ? Math.round(ord / inq * 100) : 0, cpo = ord ? Math.round(spend / ord) : 0;
  $('#dm-ex-title').textContent = dm.exampleTitle || '';
  $('#dm-ex-text').textContent = dm.exampleText || '';
  $('#dm-ex-calc').innerHTML = t('{inq} people ask and {ord} pay for an order, so <b>{conv}%</b> of those who asked bought. With {spend} spent on the ad, the ad cost per order is <b>{cpo}</b>.', {inq: esc(inq), ord: esc(ord), conv, spend: esc(tsh(spend)), cpo: esc(tsh(cpo))});
  $('#dm-ex-note').textContent = dm.exampleNote || '';
  $('#dm-ex-disc').textContent = dm.exampleDisclaimer || '';
  html('#dm-funnel',
    '<div class="fn spend"><span>'+t('Ad spend')+'</span><b>'+esc(tsh(spend))+'</b></div>'+
    '<div class="fn f1" style="--w:100%"><span>'+t('Inquiries')+'</span><b>'+esc(inq)+'</b></div>'+
    '<div class="fn f2" style="--w:'+Math.max(28, inq ? ord / inq * 100 : 0)+'%"><span>'+t('Paid orders')+'</span><b>'+esc(ord)+'</b></div>'+
    '<div class="fn-res"><div><b>'+conv+'%</b><span>'+t('of inquiries bought')+'</span></div><div><b>'+esc(tsh(cpo))+'</b><span>'+t('ad cost per order')+'</span></div></div>');

  $('#dm-sched-intro').textContent = dm.scheduleIntro || '';
  html('#dm-days', list(dm.schedule).map((x,i) => '<li class="reveal"><div class="day"><small>'+t('Day')+'</small><b>'+String(i+1).padStart(2,'0')+'</b></div><span class="why-ico">'+icon(x.icon)+'</span><div class="dtxt"><h3>'+esc(x.lesson)+'</h3><p>'+esc(x.task)+'</p></div></li>').join(''));
  html('#dm-benefits', list(dm.benefits).map(x => '<li class="reveal"><span class="why-ico">'+icon(x.icon)+'</span><strong>'+esc(x.title)+'</strong><span>'+esc(x.text)+'</span></li>').join(''));
  $('#dm-fee').textContent = dm.feeNote || '';

  const form = $('#dm-form');
  form.querySelector('[type=date]').min = today();
  form.onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    const lines = [t('Hi NEGO Technologies, I would like to register for the {n}-day digital marketing course ({price}).', {n: dm.days, price: tsh(dm.price)}), '',
      t('Name: {v}', {v: d.name.trim()})];
    if (d.business.trim()) lines.push(t('Business: {v}', {v: d.business.trim()}));
    lines.push(t('What I sell: {v}', {v: d.product.trim()}));
    if (d.page.trim()) lines.push(t('Page: {v}', {v: d.page.trim()}));
    if (d.start) lines.push(t('Preferred start date: {v}', {v: d.start}));
    if (d.notes.trim()) lines.push('', d.notes.trim());
    const url = wa(lines.join('\n'));
    window.open(url, '_blank', 'noopener'); sent(url);
  };
}

/* ---------- Computer training page ---------- */
function renderCT(ct){
  const gridEl = $('#ct-grid');
  if (!gridEl || !ct) return;
  const pkgs = list(ct.packages).filter(p => p.name);
  const mods = list(ct.modules).filter(m => m.name);
  const inPkg = (p, m) => m.group === 'office' || /full|kamili|compl[eè]t/i.test(p.name);
  gridEl.innerHTML = pkgs.map(p => {
    const got = mods.filter(m => inPkg(p, m));
    return '<article class="sm-card reveal'+(p.highlight ? ' hot' : '')+'">'+(p.highlight ? '<span class="tag">'+t('Most complete')+'</span>' : '')+
      '<div class="sm-top"><h3>'+esc(p.name)+'</h3><span class="plat">'+icon('user')+t('1 student')+'</span></div>'+
      '<p class="amount">'+esc(tsh(p.price))+'</p><p class="sub">'+t('Course fee')+'</p>'+
      '<p class="tagline">'+esc(p.tagline)+'</p>'+
      '<div class="kpis"><span>'+icon('training')+'<b>'+got.length+'</b>'+t('topics')+'</span><span>'+icon('user')+'<b>1:1</b>'+t('with a trainer')+'</span></div>'+
      '<ul class="ticks">'+mods.map(m => inPkg(p, m) ? '<li>'+esc(m.name)+'</li>' : '<li class="off">'+esc(m.name)+'</li>').join('')+'</ul>'+
      '<a class="pill" href="#ct-start" data-pick="'+esc(p.name)+'">'+t('Choose {name}', {name: esc(p.name)})+'</a></article>';
  }).join('');
  const rows = mods.map(m => { const r = {icon: m.icon, label: m.name}; pkgs.forEach(p => r[p.name.toLowerCase()] = inPkg(p, m) ? t('Yes') : t('Not included')); return r; });
  compareTable($('#ct-table'), $('#ct-tabs'), pkgs, rows, p => tsh(p.price));
  html('#ct-mods', mods.map(m => '<article class="mod reveal"><span class="why-ico">'+icon(m.icon)+'</span><div><h3>'+esc(m.name)+'</h3><span class="mod-tag'+(m.group === 'office' ? '' : ' full')+'">'+(m.group === 'office' ? t('Both packages') : t('Full Package'))+'</span><p>'+esc(m.text)+'</p></div></article>').join(''));
  html('#ct-method', list(ct.method).map((x,i) => '<li class="reveal"><span class="num">'+String(i+1).padStart(2,'0')+'</span><h3>'+esc(x.title)+'</h3><p>'+esc(x.text)+'</p></li>').join(''));
  $('#ct-ex-title').textContent = ct.exampleTitle || '';
  $('#ct-ex-text').textContent = ct.exampleText || '';
  html('#ct-flow', list(ct.exampleSteps).map(x => '<li><span class="why-ico">'+icon(x.icon)+'</span><b>'+esc(x.app)+'</b><small>'+esc(x.text)+'</small></li>').join(''));
  $('#ct-reg-note').textContent = ct.registerNote || '';

  const form = $('#ct-form'), sel = $('#ct-package');
  sel.innerHTML = pkgs.map(p => '<option value="'+esc(p.name)+'">'+esc(p.name)+' ('+esc(tsh(p.price))+')</option>').join('') + '<option value="Not sure yet">'+t('Not sure yet')+'</option>';
  $$('#main [data-pick]').forEach(a => a.addEventListener('click', () => { sel.value = a.dataset.pick; }));
  form.querySelector('[type=date]').min = today();
  form.onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    const p = pkgs.find(x => x.name === d.package);
    const lines = [t('Hi NEGO Technologies, I would like to register for computer training.'), '',
      t('Name: {v}', {v: d.name.trim()}), t('Package: {v}', {v: d.package + (p ? ' (' + tsh(p.price) + ')' : '')}),
      t('Time that suits me: {v}', {v: d.time}), t('Level: {v}', {v: d.level}), t('Computer: {v}', {v: d.pc})];
    if (d.start) lines.push(t('Preferred start date: {v}', {v: d.start}));
    if (d.notes.trim()) lines.push('', d.notes.trim());
    const url = wa(lines.join('\n'));
    window.open(url, '_blank', 'noopener'); sent(url);
  };
}

/* ---------- AI content and training page ---------- */
function renderAI(ai){
  const gridEl = $('#ai-grid');
  if (!gridEl || !ai) return;
  const vids = list(ai.videos).filter(p => p.name);
  $('#ai-video-intro').textContent = ai.videoIntro || '';
  gridEl.innerHTML = vids.map(p =>
    '<article class="sm-card reveal'+(p.highlight ? ' hot' : '')+'">'+(p.highlight ? '<span class="tag">'+t('Most popular')+'</span>' : '')+
    '<div class="sm-top"><h3>'+esc(p.name)+'</h3><span class="plat">'+icon('reel')+t('1 video')+'</span></div>'+
    '<p class="amount"><small class="pre">'+t('from')+'</small>'+esc(tsh(p.price))+'</p><p class="sub">'+t('Per video')+'</p>'+
    '<p class="tagline">'+esc(p.tagline)+'</p>'+
    '<div class="kpis"><span>'+icon('clock')+'<b>'+esc(bare(p.length))+'</b>'+t('seconds')+'</span><span>'+icon('slides')+'<b>'+esc(bare(p.scenes))+'</b>'+t('scenes')+'</span><span>'+icon('calendar')+'<b>'+esc(p.days)+'</b>'+t('working days')+'</span></div>'+
    '<ul class="ticks">'+list(p.highlights).map(h => '<li>'+esc(typeof h === 'string' ? h : h.text)+'</li>').join('')+'</ul>'+
    '<a class="pill" href="#ai-start" data-pick="video|'+esc(p.name)+'">'+t('Choose {name}', {name: esc(p.name)})+'</a></article>').join('');
  compareTable($('#ai-table'), $('#ai-tabs'), vids, list(ai.videoCompare).filter(r => r.label), p => t('from {price}', {price: tsh(p.price)}));

  html('#ai-long', list(ai.longVideos).map(v => '<div class="long-row"><span><b>'+esc(v.length)+'</b><small>'+esc(v.scenes)+'</small></span><strong>'+esc(tsh(v.price))+'</strong></div>').join(''));
  $('#ai-long-note').textContent = ai.longNote || '';
  $('#ai-ex-title').textContent = ai.exampleTitle || '';
  html('#ai-ex-flow', list(ai.exampleSteps).map((x,i) => '<li><span>'+(i+1)+'</span>'+esc(typeof x === 'string' ? x : x.text)+'</li>').join(''));
  $('#ai-ex-price').innerHTML = ai.examplePrice ? '<b>'+esc(tsh(ai.examplePrice))+'</b> '+t('Elite package') : '';
  $('#ai-ex-text').textContent = ai.exampleText || '';
  $('#ai-formats').textContent = ai.formats || '';

  const cont = list(ai.content).filter(p => p.name);
  $('#ai-content-intro').textContent = ai.contentIntro || '';
  compareTable($('#ai-ctable'), $('#ai-ctabs'), cont, list(ai.contentCompare).filter(r => r.label), p => t('from {price} / month', {price: tsh(p.price)}));
  $('#ai-content-note').textContent = ai.contentNote || '';

  html('#ai-addons', '<thead><tr><th scope="col">'+t('Service')+'</th><th scope="col">'+t('Unit')+'</th><th scope="col">'+t('From')+'</th></tr></thead><tbody>'+
    list(ai.addons).map(a => '<tr><td>'+esc(a.name)+'</td><td>'+esc(a.unit)+'</td><td class="num" data-from="'+esc(t('From'))+'">'+esc(tsh(a.price))+'</td></tr>').join('')+'</tbody>');
  html('#ai-notes', list(ai.notes).map(n => '<li>'+esc(typeof n === 'string' ? n : n.text)+'</li>').join(''));
  html('#ai-steps', list(ai.steps).map((x,i) => '<li class="reveal"><span class="num">'+String(i+1).padStart(2,'0')+'</span><h3>'+esc(x.title)+'</h3><p>'+esc(x.text)+'</p></li>').join(''));

  // Training: fees (formatted) + course info, one table
  const levels = list(ai.levels).filter(l => l.name);
  const lv = levels.map((l,i) => ({name: l.name, highlight: i === 1}));
  const fees = list(ai.fees).filter(f => f.label);
  const rows = fees.map(f => { const r = {icon: 'card', label: f.label}; lv.forEach(l => { const k = l.name.toLowerCase(); r[k] = tsh(f[k]); }); return r; })
    .concat(list(ai.trainingInfo).filter(r => r.label));
  $('#ai-training-intro').textContent = ai.trainingIntro || '';
  compareTable($('#ai-ttable'), $('#ai-ttabs'), lv, rows, p => { const l = levels.find(x => x.name === p.name); return l ? l.title : ''; });
  html('#ai-levels', levels.map((l,i) => '<article class="lvl reveal'+(i === 1 ? ' hot' : '')+'"><span class="tag-soft">'+esc(l.name)+'</span><h3>'+esc(l.title)+'</h3><p>'+esc(l.text)+'</p><p class="res">'+icon('check')+esc(l.result)+'</p>'+
    '<a class="text-link" href="#ai-start" data-pick="training|'+esc(l.name)+'">'+t('Register for {name} →', {name: esc(l.name)})+'</a></article>').join(''));
  html('#ai-tnotes', list(ai.trainingNotes).map(n => '<li>'+esc(typeof n === 'string' ? n : n.text)+'</li>').join(''));

  // Form
  const form = $('#ai-form'), svc = $('#ai-service'), pkg = $('#ai-package'), cls = $('#ai-class');
  cls.innerHTML = fees.map(f => '<option>'+esc(f.label)+'</option>').join('');
  const options = {
    video: vids.map(p => [p.name, p.name+' · '+p.length+' ('+t('from {price}', {price: tsh(p.price)})+')']).concat(list(ai.longVideos).map(v => [t('Longer video')+' '+v.length, t('Longer video')+' · '+v.length+' ('+t('from {price}', {price: tsh(v.price)})+')'])),
    content: cont.map(p => [p.name, p.name+' ('+t('from {price} / month', {price: tsh(p.price)})+')']),
    training: levels.map(l => [l.name, l.name+' · '+l.title]),
    extra: list(ai.addons).map(a => [a.name, a.name+' ('+t('from {price}', {price: tsh(a.price)})+')'])
  };
  function sync(keep){
    const k = svc.value;
    pkg.innerHTML = options[k].map(([v,t]) => '<option value="'+esc(v)+'">'+esc(t)+'</option>').join('') + '<option value="Not sure yet">'+t('Not sure yet')+'</option>';
    if (keep) pkg.value = keep; else if (k !== 'extra') pkg.selectedIndex = Math.min(1, options[k].length - 1);
    $$('[data-for]', form).forEach(l => l.hidden = !l.dataset.for.split(' ').includes(k));
  }
  svc.onchange = () => sync();
  sync();
  $$('#main [data-pick]').forEach(a => a.addEventListener('click', () => { const [k, n] = a.dataset.pick.split('|'); svc.value = k; sync(n); }));
  form.querySelector('[type=date]').min = today();
  form.onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form)), k = d.service;
    const label = svc.options[svc.selectedIndex].text;
    const lines = [t('Hi NEGO Technologies, I am interested in {v}.', {v: label.toLowerCase()}), '',
      t('Name / business: {v}', {v: d.business.trim()}), t('Package: {v}', {v: pkg.options[pkg.selectedIndex].text})];
    if (k === 'video') lines.push(t('Video size: {v}', {v: d.size}));
    if (k === 'video' || k === 'content') lines.push(t('Language: {v}', {v: d.lang}));
    if (k === 'training') lines.push(t('Class type: {v}', {v: d.class}), t('Participants: {v}', {v: d.people}));
    if (d.date) lines.push(t('Preferred date: {v}', {v: d.date}));
    if (d.notes.trim()) lines.push('', d.notes.trim());
    const url = wa(lines.join('\n'));
    window.open(url, '_blank', 'noopener'); sent(url);
  };
}

/* ---------- Photography and videography page ---------- */
function renderPhoto(ph){
  const corpGrid = $('#ph-corp-grid');
  if (!ph || !$('#ph-form')) return;
  const kpi = (ic, b, lab) => '<span>'+icon(ic)+'<b>'+esc(b)+'</b>'+esc(lab)+'</span>';
  const card = (p, inner) => '<article class="sm-card reveal'+(p.highlight ? ' hot' : '')+'">'+(p.highlight ? '<span class="tag">'+t('Most popular')+'</span>' : '')+inner+'</article>';
  const notes = (sel, arr) => html(sel, list(arr).map(n => '<li>'+esc(typeof n === 'string' ? n : n.text)+'</li>').join(''));
  const choose = (cat, name, cover) => { $('#ph-cat').value = cat; $('#ph-package').value = name; if (cover) $('#ph-cover').value = cover; syncCat(); };

  // Corporate: price and items follow the coverage switch
  const corp = ph.corporate || {}, cpk = list(corp.packages).filter(p => p.name);
  const coverName = {photos: t('Photos only'), video: t('Video only'), both: t('Photos and video')};
  let cover = 'both';
  function corpCards(){
    corpGrid.innerHTML = cpk.map(p => {
      const items = list(p.items).filter(i => i.kind === 'any' || cover === 'both' || (cover === 'photos' ? i.kind === 'photo' : i.kind === 'video'));
      return card(p, '<div class="sm-top"><h3>'+esc(p.name)+'</h3><span class="plat">'+icon('clock')+t('Up to {n} hours', {n: esc(bare(p.hours))})+'</span></div>'+
        '<p class="amount"><small class="pre">'+t('{cover}, from', {cover: esc(coverName[cover])})+'</small>'+esc(tsh(p[cover]))+'</p><p class="sub">'+t('One-day event in Dar es Salaam')+'</p>'+
        '<p class="tagline">'+esc(p.tagline)+'</p>'+
        '<div class="kpis">'+kpi('clock', bare(p.hours), t('hours'))+(cover !== 'video' ? kpi('image', p.edited, t('edited photos')) : kpi('reel', '1', t('highlight video')))+kpi('calendar', p.days, t('days to deliver'))+'</div>'+
        '<ul class="ticks">'+items.map(i => '<li>'+esc(i.text)+'</li>').join('')+'</ul>'+
        '<a class="pill" href="#ph-start" data-cat="corporate" data-pick="'+esc(p.name)+'">'+t('Choose {name}', {name: esc(p.name)})+'</a>');
    }).join('');
    corpGrid.querySelectorAll('[data-pick]').forEach(a => a.onclick = () => choose('corporate', a.dataset.pick, cover));
    watchReveals();
  }
  if (corpGrid) {
  $$('[data-cover]').forEach(b => b.onclick = () => {
    cover = b.dataset.cover; $$('[data-cover]').forEach(x => x.setAttribute('aria-pressed', x === b)); corpCards();
    corpGrid.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
  });
  corpCards();
  notes('#ph-corp-notes', corp.notes);
  compareTable($('#ph-corp-table'), $('#ph-corp-tabs'), cpk, list(corp.compare).filter(r => r.label), p => t('Up to {n} hours', {n: bare(p.hours)}));
  }

  // Hub: one card per type of event
  const evs = DATA.events || {}, por0 = ph.portrait || {};
  const minOf = arr => { const v = arr.map(Number).filter(n => n > 0); return v.length ? Math.min(...v) : 0; };
  const hub = [
    {name: t('Corporate events'), href: '/photography/corporate/', img: corp.image || '/uploads/ahava-school.webp', from: minOf(cpk.map(p => p.photos)), sub: t('Conferences, trainings, launches'), ic: 'team'},
    {name: (evs.wedding || {}).label || 'Weddings', href: '/photography/weddings/', img: (evs.wedding || {}).image, from: minOf(list((evs.wedding || {}).packages).map(p => p.price)), sub: t('Photos, film, prints and albums'), ic: 'camera'},
    {name: (evs.sendoff || {}).label || 'Send-off', href: '/photography/send-off/', img: (evs.sendoff || {}).image, from: minOf(list((evs.sendoff || {}).packages).map(p => p.price)), sub: t('Photos, film, prints and albums'), ic: 'camera'},
    {name: t('Portraits & family'), href: '/photography/portraits/', img: por0.image, from: minOf(list(por0.packages).map(p => p.price)), sub: t('Personal, graduation and family'), ic: 'user'}];
  const bundle = (evs.bundle || {}).discount;
  html('#ph-hub-grid', hub.map(h => '<a class="event-link hub reveal'+(h.img ? '' : ' noimg')+'" href="'+h.href+'">'+(h.img ? '<img src="'+esc(src(h.img))+'" alt="" loading="lazy">' : '<span class="hub-ico">'+icon(h.ic)+'</span>')+
    '<span class="ev-shade"></span><span class="ev-copy"><small>'+esc(h.sub)+'</small><strong>'+esc(h.name)+'</strong>'+(h.from ? '<span>'+t('from {price}', {price: esc(tsh(h.from))})+'</span>' : '')+'<b class="text-link">'+t('See packages →')+'</b></span></a>').join('') +
    (bundle ? '<p class="bundle-chip reveal">'+icon('star')+t('Wedding and send-off together: save {n}%', {n: esc(bundle)})+'</p>' : ''));

  // Portraits
  const por = ph.portrait || {};
  html('#ph-por-grid', list(por.packages).filter(p => p.name).map(p =>
    '<article class="por-card reveal"><h3>'+esc(p.name)+'</h3><p class="amount">'+esc(tsh(p.price))+'</p>'+
    '<ul><li>'+icon('clock')+esc(p.duration)+'</li><li>'+icon('team')+t(String(p.people) === '1' ? '{n} person' : '{n} people', {n: esc(p.people)})+'</li><li>'+icon('image')+t('{n} edited photos', {n: esc(p.edited)})+'</li><li>'+icon('user')+t(+p.outfits === 1 ? '{n} outfit' : '{n} outfits', {n: esc(p.outfits)})+'</li></ul>'+
    '<a class="pill small" href="#ph-start" data-pick="'+esc(p.name)+'">'+t('Choose')+'</a></article>').join(''));
  $$('#ph-por-grid [data-pick]').forEach(a => a.onclick = () => choose('portrait', a.dataset.pick));
  notes('#ph-por-notes', por.notes);

  // Extras + cost example
  const ei = $('#ph-extras-intro'); if (ei) ei.textContent = ph.extrasIntro || '';
  html('#ph-extras-table', '<thead><tr><th scope="col">'+t('Service')+'</th><th scope="col">'+t('Unit')+'</th><th scope="col">'+t('From')+'</th></tr></thead><tbody>'+
    list(ph.extras).map(a => '<tr><td>'+esc(a.name)+'</td><td>'+esc(a.unit)+'</td><td class="num" data-from="'+esc(t('From'))+'">'+esc(tsh(a.price))+'</td></tr>').join('')+'</tbody>');
  const en = $('#ph-extras-note'); if (en) en.textContent = ph.extrasNote || '';
  const ex = ph.example;
  if (ex && ex.base && $('#ph-example')) {
    const total = (+ex.base.price || 0) + (+(ex.add || {}).price || 0), dep = Math.round(total * (+ex.deposit || 50) / 100);
    html('#ph-example', '<p class="ex">'+esc(ex.title)+'</p>'+
      '<div class="eq"><span><small>'+esc(ex.base.label)+'</small><b>'+esc(tsh(ex.base.price))+'</b></span><i>+</i>'+
      (ex.add ? '<span><small>'+esc(ex.add.label)+'</small><b>'+esc(tsh(ex.add.price))+'</b></span><i>=</i>' : '')+
      '<span class="tot"><small>'+t('Total from')+'</small><b>'+esc(tsh(total))+'</b></span></div>'+
      '<div class="pay-bar"><i class="p0" style="flex:1">'+t('Deposit {n}%', {n: esc(ex.deposit)})+'</i><i class="p1" style="flex:1">'+t('Balance')+'</i></div>'+
      '<div class="split"><span><b>'+esc(tsh(dep))+'</b> '+t('to confirm the date')+'</span><span><b>'+esc(tsh(total - dep))+'</b> '+t('before final files')+'</span></div>');
  }
  html('#ph-terms', list(ph.terms).map(x => '<li class="reveal"><span class="why-ico">'+icon(x.icon)+'</span><span><strong>'+esc(x.title)+'</strong><span>'+esc(x.text)+'</span></span></li>').join(''));

  // Quote form
  const form = $('#ph-form');
  function syncCat(){ $('#ph-cover-label').hidden = $('#ph-cat').value !== 'corporate'; }
  if (corpGrid) $('#ph-cat').value = 'corporate'; else if ($('#ph-por-grid')) $('#ph-cat').value = 'portrait';
  $('#ph-cat').onchange = syncCat; syncCat();
  form.querySelector('[type=date]').min = today();
  form.onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    const cat = {corporate: t('Corporate event'), wedding: t('Wedding or celebration'), portrait: t('Portrait, graduation or family')}[d.category];
    const lines = [t('Hi NEGO Technologies, I would like a quote for photography and video.'), '', t('Event: {v}', {v: cat}), t('Package: {v}', {v: d.package})];
    if (d.category === 'corporate') lines.push(t('Coverage: {v}', {v: coverName[d.coverage]}));
    if (d.date) lines.push(t('Date: {v}', {v: d.date}));
    if (d.venue.trim()) lines.push(t('Venue: {v}', {v: d.venue.trim()}));
    if (d.notes.trim()) lines.push('', d.notes.trim());
    const url = wa(lines.join('\n'));
    window.open(url, '_blank', 'noopener'); sent(url);
  };
}

/* ---------- Wedding and send-off pages ---------- */
function renderEvent(evs){
  const main = $('.event-page');
  if (!main || !evs) return;
  const key = main.dataset.event, other = main.dataset.other;
  const ev = evs[key] || {}, ov = evs[other] || {};
  const pkgs = list(ev.packages).filter(p => p.name);
  const kpi = (ic, b, lab) => '<span>'+icon(ic)+'<b>'+esc(b)+'</b>'+esc(lab)+'</span>';
  html('#ev-grid', pkgs.map(p => '<article class="sm-card reveal'+(p.highlight ? ' hot' : '')+'">'+(p.highlight ? '<span class="tag">'+t('Most popular')+'</span>' : '')+
    '<div class="sm-top"><h3>'+esc(p.name)+'</h3><span class="plat">'+icon('team')+t('Photo + video')+'</span></div>'+
    '<p class="amount"><small class="pre">'+t('from')+'</small>'+esc(tsh(p.price))+'</p><p class="sub">'+t('{label}, one event', {label: esc(ev.label)})+'</p>'+
    '<div class="kpis">'+kpi('clock', p.hours, t('hours'))+kpi('image', p.photos, t('photos'))+kpi('reel', p.film, t('highlight film'))+'</div>'+
    '<ul class="ticks">'+list(p.items).map(i => '<li>'+esc(typeof i === 'string' ? i : i.text)+'</li>').join('')+'</ul>'+
    '<a class="pill" href="#ev-start" data-pick="'+esc(p.name)+'">'+t('Choose {name}', {name: esc(p.name)})+'</a></article>').join(''));
  $$('#ev-grid [data-pick]').forEach(a => a.onclick = () => { $('#ev-which').value = key; $('#ev-package').value = a.dataset.pick; syncDates(); });
  compareTable($('#ev-table'), $('#ev-tabs'), pkgs, list(ev.compare).filter(r => r.label), p => t('from {price}', {price: tsh(p.price)}));
  html('#ev-notes', list(ev.notes).map(n => '<li>'+esc(typeof n === 'string' ? n : n.text)+'</li>').join(''));

  // Print sizes drawn to scale (A2 = full height)
  const pr = evs.prints || {}, dims = {A4: [21, 29.7], A3: [29.7, 42], A2: [42, 59.4]};
  html('#ev-prints', list(pr.sizes).map(z => { const d = dims[z.name] || [21, 29.7];
    return '<figure class="print"><span class="sheet" style="width:'+(d[0]/59.4*150).toFixed(1)+'px;height:'+(d[1]/59.4*150).toFixed(1)+'px"><b>'+esc(z.name)+'</b></span><figcaption>'+esc(z.size)+'</figcaption></figure>'; }).join(''));

  // Bundle: wedding + send-off at the same level
  const b = evs.bundle || {}, wp = list((evs.wedding || {}).packages), sp = list((evs.sendoff || {}).packages);
  const disc = +b.discount || 0, dep = +b.deposit || 50;
  html('#ev-bundle-grid', wp.map(w => { const so = sp.find(x => x.name === w.name); if (!so) return '';
    const total = (+w.price) + (+so.price), off = Math.round(total * disc / 100), price = total - off;
    return '<article class="bundle reveal'+(w.highlight ? ' hot' : '')+'"><h3>'+esc(w.name)+'</h3>'+
      '<div class="b-row"><span>'+t('Wedding')+'</span><b>'+esc(tsh(w.price))+'</b></div><div class="b-row"><span>'+t('Send-off')+'</span><b>'+esc(tsh(so.price))+'</b></div>'+
      '<div class="b-row strike"><span>'+t('Total')+'</span><b>'+esc(tsh(total))+'</b></div><div class="b-row save"><span>'+t('{n}% off', {n: disc})+'</span><b>− '+esc(tsh(off))+'</b></div>'+
      '<div class="b-total"><span>'+t('Both events')+'</span><b>'+esc(tsh(price))+'</b></div>'+
      '<p class="b-dep">'+t('{n}% deposit: {price}', {n: dep, price: esc(tsh(Math.round(price * dep / 100)))})+'</p>'+
      '<a class="pill" href="#ev-start" data-both="'+esc(w.name)+'">'+t('Book both')+'</a></article>'; }).join(''));
  $$('[data-both]').forEach(a => a.onclick = () => { $('#ev-which').value = 'both'; $('#ev-package').value = a.dataset.both; syncDates(); });
  html('#ev-terms', list(evs.terms).map(x => '<li class="reveal"><span class="why-ico">'+icon(x.icon)+'</span><span><strong>'+esc(x.title)+'</strong><span>'+esc(x.text)+'</span></span></li>').join(''));

  // Form
  const form = $('#ev-form'), which = $('#ev-which');
  which.value = key;
  const label = {wedding: t('Wedding'), sendoff: t('Send-off'), both: t('Wedding and send-off')};
  function syncDates(){
    const v = which.value;
    $('#ev-date1').firstChild.textContent = v === 'sendoff' ? t('Send-off date') : t('Wedding date');
    $('#ev-date2').hidden = v !== 'both';
  }
  which.onchange = syncDates; syncDates();
  $$('[type=date]', form).forEach(i => i.min = today());
  form.onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    const lines = [t('Hi NEGO Technologies, I would like to check your availability.'), '', t('Event: {v}', {v: label[d.event]}), t('Package: {v}', {v: d.package}), t('Names: {v}', {v: d.names.trim()})];
    if (d.date1) lines.push((d.event === 'sendoff' ? t('Send-off date') : t('Wedding date')) + ': ' + d.date1);
    if (d.event === 'both' && d.date2) lines.push(t('Send-off date') + ': ' + d.date2);
    if (d.venues.trim()) lines.push(t('Venues: {v}', {v: d.venues.trim()}));
    if (d.notes.trim()) lines.push('', d.notes.trim());
    const url = wa(lines.join('\n'));
    window.open(url, '_blank', 'noopener'); sent(url);
  };
}

/* ---------- Project modal ---------- */
function openProject(p, services){
  if (!p) return;
  const shots = list(p.images).map(i => typeof i === 'string' ? i : i.image).filter(Boolean);
  show('<h2 id="dialog-title">'+esc(p.title)+'</h2>'+(p.result ? '<span class="result">'+esc(p.result)+'</span>' : '')+'<p>'+esc(p.description)+'</p>'+artHTML(p, true)+
    (shots.length ? '<div class="shots">'+shots.map(s => '<img src="'+esc(src(s))+'" alt="'+esc(p.title)+'" loading="lazy">').join('')+'</div>' : '')+'<div class="actions"></div>');
  box.querySelector('.art')?.classList.add('motion');
  box.querySelector('.play')?.remove();
  const actions = box.querySelector('.actions');
  if (p.link) actions.insertAdjacentHTML('beforeend','<a class="pill" href="'+esc(p.link)+'" target="_blank" rel="noopener">'+esc(p.linkLabel || t('Open project'))+' ↗</a>');
  const book = document.createElement('button');
  book.type = 'button'; book.className = 'pill';
  book.textContent = t('Request something similar');
  book.onclick = () => openBooking(services.some(s => s.name === p.service) ? p.service : (p.category || p.title));
  actions.append(book);
}

/* ---------- Gallery + lightbox ---------- */
function renderGallery(g){
  const items = list(g.items).filter(i => i.image);
  hide('#gallery', !items.length);
  const grid = $('#gallery-grid');
  if (!items.length || !grid) return;
  const cats = [...new Set(items.map(i => i.category).filter(Boolean))];
  const filter = $('#gallery-filter');
  filter.innerHTML = cats.length > 1 ? [t('All'), ...cats].map((cat,i) => '<button type="button" aria-pressed="'+(i===0)+'" data-cat="'+esc(i ? cat : '')+'">'+esc(cat)+'</button>').join('') : '';
  const draw = cat => {
    const shown = items.filter(i => !cat || i.category === cat);
    grid.innerHTML = shown.map((i,n) => '<button type="button" data-n="'+n+'" aria-label="'+esc(t('Open photo: {v}', {v: i.alt || i.category || t('photo')}))+'"><img src="'+esc(src(i.image))+'" alt="'+esc(i.alt || '')+'" loading="lazy" decoding="async"></button>').join('');
    grid.querySelectorAll('button').forEach(b => b.onclick = () => openLightbox(shown, +b.dataset.n));
  };
  filter.querySelectorAll('button').forEach(b => b.onclick = () => {
    filter.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    draw(b.dataset.cat);
  });
  draw('');
}
function openLightbox(items, n){
  const at = i => { n = (i + items.length) % items.length; const it = items[n];
    show('<img src="'+esc(src(it.image))+'" alt="'+esc(it.alt || '')+'"><p>'+esc(it.alt || it.category || '')+' · '+(n+1)+' / '+items.length+'</p>', 'lightbox');
    box.onclick = e => { if (e.target.tagName === 'IMG') at(n+1); }; };
  at(n);
  const keys = e => { if (!modal.open) return document.removeEventListener('keydown', keys);
    if (e.key === 'ArrowRight') at(n+1); if (e.key === 'ArrowLeft') at(n-1); };
  document.addEventListener('keydown', keys);
}

/* ---------- Featured carousel (home) ---------- */
function renderCarousel(projects, services){
  const carousel = $('#featured');
  if (!carousel) return;
  const featured = projects.filter(p => p.featured !== false);
  const slidesEl = $('.slides', carousel);
  if (!featured.length) { carousel.hidden = true; return; }
  slidesEl.innerHTML = featured.map((p,i) =>
    '<div class="slide'+(i===0?' active':'')+'"'+(i?' inert':'')+' role="group" aria-roledescription="slide" aria-label="'+esc(t('{n} of {total}', {n: i+1, total: featured.length}))+'">'+
    artHTML(p, true, 'featured-pos')+
    '<p class="kicker">'+esc(t('Featured {kind}', {kind: String(p.kind || t('project')).toLowerCase()}))+'</p><h2>'+esc(p.title)+'</h2><p class="cat">'+esc(p.category)+'</p>'+
    '<button type="button" class="pill" data-open="'+p.id+'">'+t('View project ↓')+'</button></div>').join('');
  slidesEl.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openProject(projects.find(p => p.id === b.dataset.open), services));

  const slides = [...slidesEl.children], count = $('.slide-count'), toggle = $('.toggle'), controls = $('.slide-controls');
  count.textContent = '1 / ' + slides.length;
  if (slides.length < 2) { controls.hidden = true; return; }
  let current = 0, timer;
  function go(step){
    slides[current].inert = true; slides[current].classList.remove('active');
    current = (current + step + slides.length) % slides.length;
    slides[current].inert = false; slides[current].classList.add('active');
    count.textContent = (current+1) + ' / ' + slides.length;
  }
  function schedule(){
    clearInterval(timer);
    toggle.textContent = state.paused ? t('Play') : t('Pause');
    carousel.classList.toggle('motion-paused', state.paused || document.hidden);
    if (!state.paused && !document.hidden) timer = setInterval(() => go(1), SLIDE_SECONDS*1000);
  }
  carousel.querySelectorAll('[data-step]').forEach(b => b.onclick = () => { go(+b.dataset.step); schedule(); });
  toggle.onclick = () => { state.paused = !state.paused; schedule(); syncVideo(); };
  carousel.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { go(-1); schedule(); }
    if (e.key === 'ArrowRight') { go(1); schedule(); }
  });
  document.addEventListener('visibilitychange', schedule);
  schedule();
}

/* ---------- Reveal on scroll ---------- */
const revealObserver = 'IntersectionObserver' in window
  ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revealObserver.unobserve(e.target); } }), {rootMargin:'0px 0px -8% 0px'})
  : null;
function watchReveals(){
  $$('.reveal:not(.in)').forEach(el => revealObserver ? revealObserver.observe(el) : el.classList.add('in'));
}

/* ---------- Earth video + floating WhatsApp ---------- */
const state = { paused: reduced.matches };
const video = $('#hero-earth'), float = $('.wa-float');
let videoVisible = false;
function syncVideo(){
  if (!video) return;
  if (!videoVisible || document.hidden || reduced.matches || state.paused) { video.pause(); return; }
  video.play().catch(() => {});
}
if (video) { const videoObserver = new IntersectionObserver(([en]) => { videoVisible = en.isIntersecting; syncVideo(); }); videoObserver.observe(video); }
const mastObserver = new IntersectionObserver(([en]) => float.classList.toggle('away', en.isIntersecting), {threshold:0.15});
mastObserver.observe($('.mast'));
reduced.addEventListener('change', syncVideo);
document.addEventListener('visibilitychange', syncVideo);

$('#year').textContent = new Date().getFullYear();
watchReveals();

const getJSON = url => fetch(url, {cache: 'no-cache'}).then(r => { if (!r.ok) throw Error(r.status); return r.json(); });
getJSON('/content/site.json')
  .then(base => LANG === 'en' ? base : getJSON('/content/site.' + LANG + '.json').then(over => mergeLang(base, over)).catch(() => base))
  .then(render)
  .catch(() => $$('.reveal').forEach(el => el.classList.add('in')));
}

document.querySelectorAll('.sub-toggle').forEach(b => b.addEventListener('click', e => {
  e.preventDefault(); e.stopPropagation();
  const it = b.closest('.mm-item'); const o = !it.classList.contains('open');
  it.classList.toggle('open', o); b.setAttribute('aria-expanded', o);
}));

// ---- Season's greetings: petals + message + Santa hat on the logo, until 15 January 2027 ----
(() => {
  const t = s => (window.I18N || {})[s] || s;
  const now = Date.now();
  if (now < Date.parse('2026-12-01T00:00:00+03:00') || now >= Date.parse('2027-01-16T00:00:00+03:00')) return;
  document.documentElement.classList.add('xmas');
  const hat = '<svg class="xmas-hat" viewBox="0 0 64 56" aria-hidden="true"><path d="M6 44C11 24 27 6 49 7c8 .5 11 8 7 15-5-5-13-4-17 3L33 44z" fill="#d7263d"/><path d="M20 22c6-8 15-13 26-13" fill="none" stroke="#ff5c6c" stroke-width="3" stroke-linecap="round" opacity=".55"/><rect x="2" y="40" width="38" height="12" rx="6" fill="#fff"/><circle cx="56" cy="22" r="7" fill="#fff"/></svg>';
  document.querySelectorAll('.brand-mark').forEach(m => m.insertAdjacentHTML('afterend', hat));
  let seen = false;
  try { seen = sessionStorage.getItem('nego-xmas') === '1'; sessionStorage.setItem('nego-xmas', '1'); } catch (e) {}
  if (seen) return;
  const card = document.createElement('div');
  card.className = 'xmas-card'; card.setAttribute('role', 'status');
  card.innerHTML = '<button type="button" class="xmas-x" aria-label="'+t('Close')+'">×</button>' +
    '<p class="xmas-t">'+t('Merry Christmas & Happy New Year 2027!')+'</p>' +
    '<p class="xmas-s">'+t('Thank you for being with us this year. From all of us at NEGO Technologies.')+'</p>';
  document.body.appendChild(card);
  requestAnimationFrame(() => card.classList.add('show'));
  const close = () => { card.classList.remove('show'); setTimeout(() => card.remove(), 500); };
  card.querySelector('.xmas-x').addEventListener('click', close);
  setTimeout(close, 9000);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // falling petals and confetti, drawn on one canvas for about 7 seconds
  const cv = document.createElement('canvas'); cv.className = 'xmas-fx'; cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2);
  const size = () => { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  size(); addEventListener('resize', size);
  const cols = ['#d7263d', '#f8c777', '#ffffff', '#1f9d55', '#91c7ff', '#ff8fa3', '#235ac3'];
  const n = innerWidth < 600 ? 70 : 140, P = [];
  for (let i = 0; i < n; i++) P.push({
    x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.9,
    s: 5 + Math.random() * 8, vy: 1.2 + Math.random() * 2.2, vx: -0.6 + Math.random() * 1.2,
    r: Math.random() * 6.28, vr: -0.08 + Math.random() * 0.16, sw: Math.random() * 6.28,
    c: cols[i % cols.length], petal: i % 3 !== 0
  });
  const t0 = performance.now(), life = 7000;
  (function frame(t) {
    const el = t - t0; ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.globalAlpha = el > life - 1200 ? Math.max(0, (life - el) / 1200) : 1;
    for (const p of P) {
      p.sw += 0.03; p.x += p.vx + Math.sin(p.sw) * 0.7; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
      if (p.petal) { ctx.beginPath(); ctx.ellipse(0, 0, p.s * 0.55, p.s, 0, 0, 6.283); ctx.fill(); }
      else ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      ctx.restore();
    }
    if (el < life) requestAnimationFrame(frame); else { cv.remove(); removeEventListener('resize', size); }
  })(t0);
})();
