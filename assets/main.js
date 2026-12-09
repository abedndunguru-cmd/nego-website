/* NEGO Technologies — site script (v2).
   Every section reads content/site.json, which is edited in the Pages CMS admin (.pages.yml).
   Sections with no content stay hidden until something is added in the admin. */
{
const SLIDE_SECONDS = 6;
const $ = (s, r=document) => r.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rel = p => String(p || '').replace(/^\//, '');            // works on the live site and in previews
const slug = t => String(t).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';
const list = v => Array.isArray(v) ? v.filter(Boolean) : [];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let WA = '255717460096';
const wa = text => 'https://wa.me/' + WA + (text ? '?text=' + encodeURIComponent(text) : '');
const tsh = n => 'TSh ' + Number(n).toLocaleString('en');
const setText = (sel, v) => { const el = $(sel); if (el && v) el.textContent = v; };

const ICONS = {
  camera: '<path d="M4 7h4l2-3h4l2 3h4a1 1 0 0 1 1 1v11H3V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="3.5"/>',
  code: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 8h20m-13 3-3 3 3 3m6-6 3 3-3 3"/>',
  marketing: '<path d="m3 10 5-1 12-5v15L8 14l-5-1Zm5 4 2 6H7l-2-6M17 6v11"/>',
  training: '<path d="m2 9 10-5 10 5-10 5Zm4 3v4c3 4 9 4 12 0v-4m4-3v7"/>',
  studio: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12c6 3 12 3 18 0m-9 0v3"/>'
};

function artHTML(p, eager, extra){
  const x = extra ? ' ' + extra : '';
  if (p.style === 'wedding-title') return '<span class="art wedding'+x+'" role="img" aria-label="Wedding film title design reading Our day"><span class="framing"></span><span><small>WEDDING TITLE STUDY</small><strong>Our <em>day.</em></strong></span><span class="play">▷</span></span>';
  if (p.style === 'web-mock') return '<span class="art web'+x+'" role="img" aria-label="'+esc(p.title)+' website concept"><span class="mock"><small>'+esc(String(p.title).toUpperCase())+'</small><strong>New<br><em>Form.</em></strong><i></i></span></span>';
  return '<span class="art photo'+x+'"><img src="'+esc(rel(p.image))+'" alt="'+esc(p.alt || p.title)+'" loading="'+(eager?'eager':'lazy')+'" decoding="async"></span>';
}

/* ---------- Mobile menu ---------- */
const menuBtn = $('.menu-btn'), nav = $('#site-nav');
function setMenu(open){ menuBtn.setAttribute('aria-expanded', open); nav.classList.toggle('open', open); }
menuBtn.onclick = () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

/* ---------- Modal ---------- */
const modal = $('#modal'), box = $('#body');
function show(html, cls){ modal.className = cls || ''; box.innerHTML = html; if (!modal.open) modal.showModal(); }
$('.close').onclick = () => modal.close();
modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });

/* ---------- Booking → WhatsApp ---------- */
function openBooking(service){
  const t = new Date(); t.setMinutes(t.getMinutes() - t.getTimezoneOffset());
  show('<h2 id="dialog-title">'+esc(service)+'</h2>'+
    '<p class="note">Fill this in and WhatsApp will open with your request ready to send.</p>'+
    '<form><label>Your name<input name="name" autocomplete="name" maxlength="120" required></label>'+
    '<label>Preferred date<input name="day" type="date" min="'+t.toISOString().slice(0,10)+'"></label>'+
    '<label>Location or online<input name="location" maxlength="180" placeholder="Town, venue or Online"></label>'+
    '<label>Tell us about your project<textarea name="brief" maxlength="1500" required></textarea></label>'+
    '<button class="pill" type="submit">Send on WhatsApp ↗</button></form>');
  const form = box.querySelector('form');
  form.onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    const lines = ['Hi NEGO Technologies, I would like to book: ' + service, '', 'Name: ' + d.name.trim()];
    if (d.day) lines.push('Preferred date: ' + d.day);
    if (d.location.trim()) lines.push('Location: ' + d.location.trim());
    lines.push('', d.brief.trim());
    const url = wa(lines.join('\n'));
    window.open(url, '_blank', 'noopener');
    show('<h2 id="dialog-title">Almost done</h2><p>WhatsApp has opened with your request. Press <strong>Send</strong> there and we will reply to confirm the details.</p><a class="pill" href="'+esc(url)+'" target="_blank" rel="noopener">Open WhatsApp again ↗</a>');
  };
  box.querySelector('input').focus();
}

/* ---------- Render everything ---------- */
function render(data){
  const c = data.contact || {};
  WA = String(c.whatsapp || WA).replace(/\D/g, '');
  const ig = String(c.instagram || '').replace(/^@/, '');
  const services = list(data.services);

  // Hero
  const h = data.hero || {};
  setText('#hero-line', h.line); setText('#hero-title', h.title); setText('#hero-text', h.text);
  setText('#hero-primary', h.primary); setText('#hero-secondary', h.secondary);
  $('#hero-primary').href = wa("Hi NEGO Technologies, I'd like to book a service.");

  // Stats
  const stats = list(data.stats).filter(s => s.number);
  $('#stats').hidden = !stats.length;
  $('#stats-list').innerHTML = stats.map(s => '<li><strong>'+esc(s.number)+'</strong><span>'+esc(s.label)+'</span></li>').join('');

  // Services
  $('#list').innerHTML = services.map((s,i) =>
    '<article class="reveal"><div class="service-symbol" aria-hidden="true"><svg viewBox="0 0 24 24">'+(ICONS[s.icon] || ICONS.studio)+'</svg></div>'+
    '<h3>'+esc(s.name)+'</h3><p>'+esc(s.description)+'</p>'+
    '<button class="link request" data-i="'+i+'">'+esc(s.button || 'Request service')+' →</button></article>').join('');
  $('#list').querySelectorAll('.request').forEach(b => b.onclick = () => openBooking(services[b.dataset.i].name));

  // Books
  const books = list(data.books);
  $('#books').hidden = !books.length;
  $('.catalogue-grid').innerHTML = books.map(b => {
    const free = !Number(b.price);
    const action = free
      ? (b.file ? '<a class="pill small" href="'+esc(rel(b.file))+'" download>Download (PDF) ↓</a>' : '')
      : '<a class="pill small" target="_blank" rel="noopener" href="'+esc(wa('Hi, I\'d like to order "'+b.title+'" for '+tsh(b.price)+'. Please send me the payment details.'))+'">Order on WhatsApp</a>';
    const cover = b.cover ? '<img src="'+esc(rel(b.cover))+'" alt="" loading="lazy">' : esc(b.title);
    return '<article class="entry reveal"><span class="book-cover" aria-hidden="true">'+cover+'</span><h4>'+esc(b.title)+'</h4>'+
      (b.description ? '<p class="desc">'+esc(b.description)+'</p>' : '')+
      '<p class="price">'+(free ? 'Free PDF' : esc(tsh(b.price)))+'</p>'+action+'</article>';
  }).join('');

  // Showreel (uploaded video or YouTube link)
  const r = data.showreel || {};
  const yt = String(r.youtube || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
  $('#showreel').hidden = !(r.video || yt);
  setText('#reel-title', r.title); setText('#reel-text', r.text);
  if (r.video) $('#reel-frame').innerHTML = '<video controls playsinline preload="metadata"'+(r.poster ? ' poster="'+esc(rel(r.poster))+'"' : '')+'><source src="'+esc(rel(r.video))+'" type="video/mp4"></video>';
  else if (yt) $('#reel-frame').innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/'+yt[1]+'?rel=0" title="'+esc(r.title || 'Showreel')+'" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>';

  // Gallery
  renderGallery(data.gallery || {});

  // Packages
  const pk = data.packages || {}, items = list(pk.items).filter(p => p.name);
  $('#packages').hidden = !items.length;
  setText('#packages-title', pk.title); setText('#packages-text', pk.text);
  $('#package-grid').innerHTML = items.map((p,i) =>
    '<article class="package reveal'+(p.highlight ? ' hot' : '')+'">'+(p.highlight ? '<span class="tag">Most popular</span>' : '')+
    (p.service ? '<span class="svc">'+esc(p.service)+'</span>' : '')+'<h3>'+esc(p.name)+'</h3>'+
    (Number(p.price) ? '<p class="from">Starting from</p><p class="amount">'+esc(tsh(p.price))+'</p>' : '<p class="from">Price on request</p>')+
    '<ul>'+list(p.features).map(f => '<li>'+esc(typeof f === 'string' ? f : f.text)+'</li>').join('')+'</ul>'+
    '<a class="pill" target="_blank" rel="noopener" href="'+esc(wa('Hi NEGO Technologies, I am interested in the "'+p.name+'" package'+(p.service ? ' ('+p.service+')' : '')+'.'))+'">Choose this package</a></article>').join('');

  // Process
  const pr = data.process || {}, steps = list(pr.steps).filter(s => s.title);
  $('#process').hidden = !steps.length;
  setText('#process-title', pr.title);
  $('#steps').innerHTML = steps.map(s => '<li class="reveal"><h3>'+esc(s.title)+'</h3><p>'+esc(s.text)+'</p></li>').join('');

  // Testimonials
  const qs = list(data.testimonials).filter(q => q.quote);
  $('#testimonials').hidden = !qs.length;
  $('#quote-grid').innerHTML = qs.map(q => {
    const pic = q.photo ? '<img src="'+esc(rel(q.photo))+'" alt="" loading="lazy">' : '<span class="ini" aria-hidden="true">'+esc(String(q.name || '?').trim().charAt(0).toUpperCase())+'</span>';
    return '<figure class="quote reveal"><blockquote>'+esc(q.quote)+'</blockquote><figcaption class="who">'+pic+'<span><strong>'+esc(q.name)+'</strong><span>'+esc(q.role)+'</span></span></figcaption></figure>';
  }).join('');

  // About + team
  const a = data.about || {};
  setText('#about-title', a.title);
  $('#about-text').textContent = a.text || '';
  $('#facts').innerHTML = list(a.facts).map(f => '<li><strong>'+esc(f.big)+'</strong><span>'+esc(f.text)+'</span></li>').join('');
  const team = list(data.team).filter(t => t.name);
  $('#team-grid').hidden = !team.length;
  $('#team-grid').innerHTML = team.map(t => '<article class="member reveal">'+(t.photo ? '<img src="'+esc(rel(t.photo))+'" alt="'+esc(t.name)+'" loading="lazy">' : '')+
    '<div><strong>'+esc(t.name)+'</strong><span>'+esc(t.role)+'</span>'+(t.bio ? '<p>'+esc(t.bio)+'</p>' : '')+'</div></article>').join('');

  // FAQ
  const faq = list(data.faq).filter(f => f.q);
  $('#faq').hidden = !faq.length;
  $('#faq-list').innerHTML = faq.map(f => '<details class="reveal"><summary>'+esc(f.q)+'</summary><p>'+esc(f.a)+'</p></details>').join('');

  // Contact
  const rows = [['WhatsApp', c.whatsapp, wa()]];
  if (c.email) rows.push(['Email', c.email, 'mailto:'+c.email]);
  if (ig) rows.push(['Instagram', '@'+ig, 'https://www.instagram.com/'+ig+'/']);
  if (c.location) rows.push(['Location', c.location]);
  if (c.hours) rows.push(['Hours', c.hours]);
  if (c.payments) rows.push(['Payments', c.payments]);
  $('#contact-list').innerHTML = rows.map(([k,v,href]) =>
    '<li><span>'+esc(k)+'</span>'+(href ? '<a href="'+esc(href)+'"'+(href.startsWith('http')?' target="_blank" rel="noopener"':'')+'>'+esc(v)+'</a>' : '<b>'+esc(v)+'</b>')+'</li>').join('');
  const hello = wa("Hi NEGO Technologies, I'd like to discuss a project.");
  $('#wa-main').href = hello;
  document.querySelectorAll('.wa-float').forEach(el => el.href = hello);
  const igFoot = $('#ig-foot');
  if (ig) { igFoot.href = 'https://www.instagram.com/'+ig+'/'; igFoot.querySelector('span').textContent = '@'+ig; } else igFoot.hidden = true;

  renderProjects(list(data.projects), services);
  watchReveals();
}

/* ---------- Gallery + lightbox ---------- */
function renderGallery(g){
  const items = list(g.items).filter(i => i.image);
  $('#gallery').hidden = !items.length;
  if (!items.length) return;
  setText('#gallery-title', g.title);
  const cats = [...new Set(items.map(i => i.category).filter(Boolean))];
  const filter = $('#gallery-filter');
  filter.innerHTML = cats.length > 1 ? ['All', ...cats].map((cat,i) => '<button type="button" aria-pressed="'+(i===0)+'" data-cat="'+esc(i ? cat : '')+'">'+esc(cat)+'</button>').join('') : '';
  const grid = $('#gallery-grid');
  const draw = cat => {
    const shown = items.filter(i => !cat || i.category === cat);
    grid.innerHTML = shown.map((i,n) => '<button type="button" data-n="'+n+'" aria-label="Open photo: '+esc(i.alt || i.category || 'photo')+'"><img src="'+esc(rel(i.image))+'" alt="'+esc(i.alt || '')+'" loading="lazy" decoding="async"></button>').join('');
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
    show('<img src="'+esc(rel(it.image))+'" alt="'+esc(it.alt || '')+'"><p>'+esc(it.alt || it.category || '')+' · '+(n+1)+' / '+items.length+'</p>', 'lightbox'); };
  at(n);
  const keys = e => { if (!modal.open) return document.removeEventListener('keydown', keys);
    if (e.key === 'ArrowRight') at(n+1); if (e.key === 'ArrowLeft') at(n-1); };
  document.addEventListener('keydown', keys);
  box.onclick = e => { if (e.target.tagName === 'IMG') at(n+1); };
}

/* ---------- Portfolio + featured carousel ---------- */
function renderProjects(projects, services){
  const used = {};
  projects.forEach(p => { let id = slug(p.title); while (used[id]) id += '-2'; used[id] = 1; p.id = id; });

  function openProject(p){
    const shots = list(p.images).map(i => typeof i === 'string' ? i : i.image).filter(Boolean);
    show('<h2 id="dialog-title">'+esc(p.title)+'</h2>'+(p.result ? '<span class="result">'+esc(p.result)+'</span>' : '')+'<p>'+esc(p.description)+'</p>'+artHTML(p, true)+
      (shots.length ? '<div class="shots">'+shots.map(s => '<img src="'+esc(rel(s))+'" alt="'+esc(p.title)+'" loading="lazy">').join('')+'</div>' : '')+'<div class="actions"></div>');
    box.querySelector('.art')?.classList.add('motion');
    box.querySelector('.play')?.remove();
    const actions = box.querySelector('.actions');
    if (p.link) actions.insertAdjacentHTML('beforeend','<a class="pill" href="'+esc(p.link)+'" target="_blank" rel="noopener">'+esc(p.linkLabel || 'Open project')+' ↗</a>');
    const book = document.createElement('button');
    book.type = 'button'; book.className = 'pill';
    book.textContent = 'Request something similar';
    book.onclick = () => openBooking(services.some(s => s.name === p.service) ? p.service : (p.category || p.title));
    actions.append(book);
  }

  const track = $('.work-track');
  track.innerHTML = projects.map(p =>
    '<button type="button" class="project" id="'+p.id+'">'+artHTML(p)+
    '<span class="caption"><span><strong>'+esc(p.title)+'</strong><small>'+esc([p.category, p.kind].filter(Boolean).join(' · '))+'</small>'+
    (p.result ? '<span class="result">'+esc(p.result)+'</span>' : '')+'</span><b aria-hidden="true">↗</b></span></button>').join('');
  projects.forEach(p => { document.getElementById(p.id).onclick = () => openProject(p); });

  const workNav = $('.work-nav'), [prevW, nextW] = workNav.querySelectorAll('button');
  function updateWork(){
    const rest = track.scrollWidth - track.clientWidth;
    workNav.hidden = rest < 2;
    prevW.disabled = track.scrollLeft < 2;
    nextW.disabled = track.scrollLeft >= rest - 2;
  }
  function moveWork(dir){
    if (!track.firstElementChild) return;
    const w = track.firstElementChild.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap);
    track.scrollBy({left: dir*w, behavior: reduced.matches ? 'instant' : 'smooth'});
  }
  prevW.onclick = () => moveWork(-1);
  nextW.onclick = () => moveWork(1);
  track.addEventListener('scroll', updateWork, {passive:true});
  const workObserver = new ResizeObserver(updateWork); workObserver.observe(track);

  // Carousel: featured projects
  const featured = projects.filter(p => p.featured !== false);
  const carousel = $('#featured'), slidesEl = $('.slides', carousel);
  if (!featured.length) { carousel.hidden = true; return; }
  slidesEl.innerHTML = featured.map((p,i) =>
    '<div class="slide'+(i===0?' active':'')+'"'+(i?' inert':'')+' role="group" aria-roledescription="slide" aria-label="'+(i+1)+' of '+featured.length+'">'+
    artHTML(p, i===0, 'featured-pos')+
    '<p class="kicker">Featured '+esc(String(p.kind || 'project').toLowerCase())+'</p><h2>'+esc(p.title)+'</h2><p class="cat">'+esc(p.category)+'</p>'+
    '<button type="button" class="pill" data-open="'+p.id+'">View project ↓</button></div>').join('');
  slidesEl.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openProject(projects.find(p => p.id === b.dataset.open)));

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
    toggle.textContent = state.paused ? 'Play' : 'Pause';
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
  document.querySelectorAll('.reveal:not(.in)').forEach(el => revealObserver ? revealObserver.observe(el) : el.classList.add('in'));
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
const videoObserver = new IntersectionObserver(([en]) => { videoVisible = en.isIntersecting; syncVideo(); });
if (video) videoObserver.observe(video);
const mastObserver = new IntersectionObserver(([en]) => float.classList.toggle('away', en.isIntersecting), {threshold:0.15});
mastObserver.observe($('.mast'));
reduced.addEventListener('change', syncVideo);
document.addEventListener('visibilitychange', syncVideo);

$('#year').textContent = new Date().getFullYear();
watchReveals();

fetch('content/site.json', {cache: 'no-cache'})
  .then(r => { if (!r.ok) throw Error(r.status); return r.json(); })
  .then(render)
  .catch(() => { $('#list').textContent = 'Could not load this section. Please refresh the page.'; document.querySelectorAll('.reveal').forEach(el => el.classList.add('in')); });
}
