#!/usr/bin/env python3
"""Builds the 6 static pages of negotechnologies.co.tz from one shared header and footer.

Run:  python3 _build/build.py      (from the repository root)

Text, photos, prices etc. are NOT here: they live in content/site.json and are edited
in the Pages CMS admin. This file only holds the page structure.
"""
from pathlib import Path
import hashlib

ROOT = Path(__file__).resolve().parent.parent

# ---------------------------------------------------------------- languages
# English pages live at the root, Swahili under /sw/ and French under /fr/.
# Only pages listed in TRANSLATED get a /sw/ or /fr/ version; the language switcher
# sends visitors to that language's home page for any other page.
import json as _j, re as _r, html as _h
LANGS = ["en", "sw", "fr"]
PREFIX = {"en": "", "sw": "/sw", "fr": "/fr"}
LOCALE = {"en": "en_TZ", "sw": "sw_TZ", "fr": "fr_FR"}
PHASE1 = {"/", "/services/", "/work/", "/about/", "/contact/", "/websites/", "/ai/", "/social-media/", "/training/", "/digital-marketing/", "/graphic-design/", "/photography/", "/photography/corporate/", "/photography/portraits/", "/photography/weddings/", "/photography/send-off/"}
TRANSLATED = {"sw": set(PHASE1), "fr": set(PHASE1)}


def _load_dict(lang):
    f = ROOT / "_build" / "i18n" / f"{lang}.json"
    return _j.loads(f.read_text(encoding="utf-8")) if f.exists() else {"pages": {}, "ui": {}}


I18N = {l: _load_dict(l) for l in LANGS if l != "en"}


def merge_lang(base, over):
    """Same rules as mergeLang() in main.js: text from the overlay, everything else from site.json."""
    if isinstance(base, list) and isinstance(over, list):
        key = next((k for k in ("icon", "image") if over and all(isinstance(o, dict) and o.get(k) for o in over)), None)
        out = []
        for i, b in enumerate(base):
            o = next((x for x in over if x.get(key) == (b or {}).get(key)), None) if key else (over[i] if i < len(over) else None)
            out.append(b if o is None else merge_lang(b, o))
        return out
    if isinstance(base, dict) and isinstance(over, dict):
        out = dict(base)
        for k, v in over.items():
            out[k] = merge_lang(base[k], v) if k in base else v
        return out
    if isinstance(over, str):
        return over if over.strip() else base
    return base


def site_data(lang):
    base = _j.loads((ROOT / "content" / "site.json").read_text(encoding="utf-8"))
    if lang != "en":
        f = ROOT / "content" / f"site.{lang}.json"
        if f.exists():
            base = merge_lang(base, _j.loads(f.read_text(encoding="utf-8")))
    return base


def _get(d, path):
    for k in path.split("."):
        d = d.get(k) if isinstance(d, dict) else None
    return d


def fill_bindings(markup, data):
    """Write the current site.json text into data-text / data-rich elements, so the HTML
    (what search engines read first) matches what the page shows after it loads."""
    def sub(m):
        v = _get(data, m.group(4))
        if not isinstance(v, str) or not v.strip():
            return m.group(0)
        inner = _h.escape(v, quote=False)
        if m.group(3) == "rich":
            inner = _r.sub(r"\*([^*]+)\*", r"<em>\1</em>", inner)
        return m.group(1) + inner + m.group(6)
    return _r.sub(r'(<(\w+)\b[^>]*?\sdata-(text|rich)="([^"]+)"[^>]*>)(.*?)(</\2>)', sub, markup, flags=_r.S)


def translate(markup, lang):
    if lang == "en":
        return markup
    d = dict(I18N[lang].get("ui", {}))
    d.update(I18N[lang].get("pages", {}))
    # 1. Phrases that contain markup, e.g. 'Our <em>services</em>'
    for k in sorted((k for k in d if "<" in k), key=len, reverse=True):
        markup = markup.replace(k, d[k])
    # 2. Plain text between tags
    def text(m):
        raw = m.group(1); core = raw.strip()
        if not core:
            return m.group(0)
        key = _h.unescape(core)
        if key in d:
            lead = raw[:len(raw) - len(raw.lstrip())]; trail = raw[len(raw.rstrip()):]
            return ">" + lead + _h.escape(d[key], quote=False) + trail + "<"
        return m.group(0)
    markup = _r.sub(r">([^<>]+)<", text, markup)
    # 3. Attributes people or screen readers see, and WhatsApp messages
    def attr(m):
        key = _h.unescape(m.group(2))
        return f'{m.group(1)}="{_h.escape(d[key])}"' if key in d else m.group(0)
    return _r.sub(r'\b(placeholder|aria-label|alt|title|data-wa|content)="([^"]*)"', attr, markup)


def localise_links(markup, lang):
    """Point internal links at the /sw/ or /fr/ version of a page when it exists."""
    pre = PREFIX[lang]
    if not pre:
        return markup
    def tag(m):
        t = m.group(0)
        if "hreflang=" in t:
            return t
        def href(h):
            path, rest = h.group(1), h.group(2)
            return f'href="{pre}{path}{rest}"' if path in TRANSLATED[lang] else h.group(0)
        return _r.sub(r'href="(/[^"#?]*)([^"]*)"', href, t)
    return _r.sub(r"<a\b[^>]*>", tag, markup)


def lang_url(lang, path):
    if lang == "en":
        return path if not path.startswith("/msaada/") else "/"
    return PREFIX[lang] + (path if path in TRANSLATED[lang] else "/")


def lang_switch(cur, path):
    names = {"en": ("EN", "English"), "sw": ("SW", "Kiswahili"), "fr": ("FR", "Français")}
    links = []
    for l in LANGS:
        short, full = names[l]
        here = ' aria-current="true"' if l == cur else ""
        links.append(f'<a href="{lang_url(l, path)}" hreflang="{l}" lang="{l}" title="{full}"{here}>{short}</a>')
    return '<div class="lang-switch" role="group" aria-label="Language"><svg class="globe" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z"/></svg>' + "".join(links) + "</div>"


def alternates(path):
    if path not in PHASE1:
        return ""
    out = [f'<link rel="alternate" hreflang="{l}" href="{SITE}{PREFIX[l]}{path}">' for l in LANGS if l == "en" or path in TRANSLATED[l]]
    out.append(f'<link rel="alternate" hreflang="x-default" href="{SITE}{path}">')
    return "\n".join(out) + "\n"


def ui_script(lang):
    if lang == "en":
        return ""
    data = {"LANG": lang, "I18N": I18N[lang].get("ui", {}), "LANG_PAGES": sorted(TRANSLATED[lang])}
    return "<script>" + "".join(f"window.{k}={_j.dumps(v, ensure_ascii=False)};" for k, v in data.items()) + "</script>\n"


def ver(rel):
    """Short content hash so browsers fetch the new file after every update."""
    return hashlib.sha1((ROOT / rel).read_bytes()).hexdigest()[:8]
SITE = "https://negotechnologies.co.tz"

NAV = [("/", "Home"), ("/services/", "Services"), ("/work/", "Work"),
       ("/training/", "Training"), ("/msaada/", "Msaada wa IT"), ("/about/", "About"), ("/contact/", "Contact")]

FONTS = ("https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800"
         "&family=Playfair+Display:ital,wght@1,500;1,600&display=swap")

WA_ICON = ('<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.2-.3-.2-.5-.3Z"/></svg>')
IG_ICON = ('<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">'
           '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.4" cy="6.8" r="1" fill="currentColor" stroke="none"/></svg>')


def head(title, desc, path, lang="en", ogtype="website", url_path=None):
    url = SITE + (url_path if url_path is not None else PREFIX[lang] + path)
    return f"""<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}">
{alternates(path) if url_path is None else ""}<meta name="theme-color" content="#0c254c">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="{ogtype}">
<meta property="og:site_name" content="NEGO Technologies">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/og-image.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="{LOCALE[lang]}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="{FONTS}">
<link rel="stylesheet" href="/assets/style.css?v={ver("assets/style.css")}">
<script>document.documentElement.classList.add('js')</script>
"""


def schema():
    return """<script type="application/ld+json">
{"@context":"https://schema.org","@type":"ProfessionalService","name":"NEGO Technologies",
 "description":"IT and digital services company offering websites and IT services, AI content and training, social media management, computer training, digital marketing, photography and graphic design.",
 "url":"https://negotechnologies.co.tz/","image":"https://negotechnologies.co.tz/og-image.jpg","logo":"https://negotechnologies.co.tz/brand/logo.png",
 "telephone":"+255717460096","email":"info@negotechnologies.co.tz","areaServed":"Tanzania",
 "address":{"@type":"PostalAddress","streetAddress":"Mivumoni Road, Madale","addressLocality":"Dar es Salaam","addressCountry":"TZ"},"sameAs":["https://www.instagram.com/negotechnologies_/"]}
</script>
"""


SERVICE_MENU = [
    ("Websites & IT Services", "/websites/", "code", []),
    ("AI Content & Training", "/ai/", "ai", []),
    ("Social Media Management", "/social-media/", "social", []),
    ("Computer Training", "/training/", "training", []),
    ("Digital Marketing", "/digital-marketing/", "marketing", []),
    ("Photography & Videography", "/photography/", "camera", [
        ("Corporate events", "/photography/corporate/"),
        ("Weddings", "/photography/weddings/"),
        ("Send-off", "/photography/send-off/"),
        ("Portraits & family", "/photography/portraits/")]),
    ("Graphic Design", "/graphic-design/", "palette", []),
]

MENU_ICONS = {
    "palette": '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.5-.8 1.5-1.6 0-1.3-1-1.6-1-2.6 0-.9.8-1.6 1.7-1.6H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3Z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
    "camera": '<path d="M4 7h4l2-3h4l2 3h4a1 1 0 0 1 1 1v11H3V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="3.5"/>',
    "code": '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 8h20m-13 3-3 3 3 3m6-6 3 3-3 3"/>',
    "social": '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/>',
    "marketing": '<path d="m3 10 5-1 12-5v15L8 14l-5-1Zm5 4 2 6H7l-2-6M17 6v11"/>',
    "ai": '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8Z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z"/>',
    "training": '<path d="m2 9 10-5 10 5-10 5Zm4 3v4c3 4 9 4 12 0v-4m4-3v7"/>',
}


def header(active, path="", lang="en"):
    def item(href, label):
        cur = ' aria-current="page"' if href == active else ""
        return f'      <a href="{href}"{cur}>{label}</a>'
    svc_cur = ' aria-current="page"' if active == "/services/" else ""
    cols = []
    for name, href, ic, subs in SERVICE_MENU:
        here = ' class="here"' if path == href or (href != "/" and path.startswith(href) and href.endswith("/") and len(href) > 1) else ""
        link = f'<a href="{href}"{here}><span class="mm-ico"><svg viewBox="0 0 24 24" aria-hidden="true">{MENU_ICONS[ic]}</svg></span>{name}</a>'
        if subs:
            sid = "sub-" + ic
            sub = "".join(f'<a class="sub{" here" if path == h else ""}" href="{h}">{l}</a>' for l, h in subs)
            cols.append(f'<div class="mm-item has-sub"><div class="mm-row">{link}<button type="button" class="sub-toggle" aria-expanded="false" aria-controls="{sid}" aria-label="Show {name} services"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button></div><div class="subs" id="{sid}">{sub}</div></div>')
        else:
            cols.append(f'<div class="mm-item">{link}</div>')
    dropdown = f"""      <div class="has-menu">
        <button type="button" class="menu-toggle" aria-expanded="false" aria-controls="svc-menu"{svc_cur}>Services <svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
        <div class="mega" id="svc-menu">
          <div class="mega-grid">{"".join(cols)}</div>
          <a class="mega-all" href="/services/">All services →</a>
        </div>
      </div>"""
    links = [item("/", "Home"), dropdown] + [item(h, l) for h, l in NAV if h not in ("/", "/services/")]
    links = "\n".join(links)
    return f"""  <header class="wrap nav">
    <a class="brand" href="/" aria-label="NEGO Technologies, home"><svg class="brand-mark" viewBox="0 0 100 100" aria-hidden="true"><rect x="11" y="12" width="13" height="13" rx="3"/><rect x="11" y="28" width="13" height="13" rx="3"/><rect x="11" y="44" width="13" height="13" rx="3"/><rect x="11" y="60" width="13" height="13" rx="3"/><rect x="11" y="76" width="13" height="13" rx="3"/><rect x="27" y="28" width="13" height="13" rx="3" class="d"/><rect x="43" y="44" width="13" height="13" rx="3" class="d"/><rect x="59" y="60" width="13" height="13" rx="3" class="d"/><rect x="75" y="12" width="13" height="13" rx="3"/><rect x="75" y="28" width="13" height="13" rx="3"/><rect x="75" y="44" width="13" height="13" rx="3"/><rect x="75" y="60" width="13" height="13" rx="3"/><rect x="75" y="76" width="13" height="13" rx="3"/></svg><span class="bt">NEGO <span>Technologies</span><small>IT &amp; Digital Services</small></span></a>
    {lang_switch(lang, path)}
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-nav"><span class="sr">Menu</span><i></i><i></i><i></i></button>
    <nav id="site-nav" aria-label="Main">
{links}
      <a class="nav-book" href="/contact/#book">Book a service</a>
    </nav>
  </header>"""


def page_hero(key, title, text):
    """Short navy banner at the top of inner pages. Text is filled from site.json (pages.KEY)."""
    return f"""<div class="mast mast-page">
{{HEADER}}
  <section class="wrap page-hero">
    <div class="page-glow" aria-hidden="true"></div>
    <h1 data-rich="pages.{key}.title">{title}</h1>
    <p data-text="pages.{key}.text">{text}</p>
  </section>
</div>"""


CTA = """<section class="wrap cta-band reveal">
  <div>
    <h2 data-rich="cta.title">Ready to <em>start</em> your project?</h2>
    <p data-text="cta.text">Tell us what you need. We reply on WhatsApp.</p>
  </div>
  <div class="cta-actions">
    <a class="pill" data-wa="Hi NEGO Technologies, I'd like to start a project." href="https://wa.me/255717460096" target="_blank" rel="noopener">Chat on WhatsApp</a>
    <a class="ghost dark" href="/contact/#book">Book a service</a>
  </div>
</section>"""

FOOTER = f"""<div class="site-end">
  <footer class="wrap foot">
    <div class="foot-brand">
      <a class="brand" href="/" aria-label="NEGO Technologies, home"><svg class="brand-mark" viewBox="0 0 100 100" aria-hidden="true"><rect x="11" y="12" width="13" height="13" rx="3"/><rect x="11" y="28" width="13" height="13" rx="3"/><rect x="11" y="44" width="13" height="13" rx="3"/><rect x="11" y="60" width="13" height="13" rx="3"/><rect x="11" y="76" width="13" height="13" rx="3"/><rect x="27" y="28" width="13" height="13" rx="3" class="d"/><rect x="43" y="44" width="13" height="13" rx="3" class="d"/><rect x="59" y="60" width="13" height="13" rx="3" class="d"/><rect x="75" y="12" width="13" height="13" rx="3"/><rect x="75" y="28" width="13" height="13" rx="3"/><rect x="75" y="44" width="13" height="13" rx="3"/><rect x="75" y="60" width="13" height="13" rx="3"/><rect x="75" y="76" width="13" height="13" rx="3"/></svg><span class="bt">NEGO <span>Technologies</span></span></a>
      <p data-text="footer.text">IT and digital services in Tanzania: websites, AI content, social media, computer training, digital marketing, photography and graphic design.</p>
      <a class="instagram" data-ig href="https://www.instagram.com/negotechnologies_/" target="_blank" rel="noopener">{IG_ICON}<span>@negotechnologies_</span></a>
    </div>
    <div>
      <h3>Pages</h3>
      <ul class="foot-links">
        <li><a href="/services/">Services</a></li>
        <li><a href="/work/">Work</a></li>
        <li><a href="/websites/">Website packages</a></li>
        <li><a href="/ai/">AI content and training</a></li>
        <li><a href="/social-media/">Social media packages</a></li>
        <li><a href="/training/">Computer training</a></li>
        <li><a href="/digital-marketing/">Digital marketing course</a></li>
        <li><a href="/photography/">Photo and video packages</a></li>
        <li><a href="/graphic-design/">Graphic design prices</a></li>
        <li><a href="/msaada/">Msaada wa IT (makala)</a></li>
        <li><a href="/about/">About</a></li>
        <li><a href="/contact/">Contact</a></li>
      </ul>
    </div>
    <div>
      <h3>Services</h3>
      <ul class="foot-links" id="foot-services"></ul>
    </div>
    <div>
      <h3>Contact</h3>
      <ul class="foot-links" id="foot-contact"></ul>
    </div>
  </footer>
  <div class="wrap foot-bottom">
    <span>© <span id="year">2026</span> NEGO Technologies · Tanzania</span>
    <a href="#top">Back to top ↑</a>
  </div>
</div>

<a class="wa-float" data-wa="Hi NEGO Technologies, I'd like to discuss a project." href="https://wa.me/255717460096" target="_blank" rel="noopener" aria-label="Chat with NEGO Technologies on WhatsApp">{WA_ICON}</a>

<dialog id="modal" aria-labelledby="dialog-title">
  <button class="close" type="button" aria-label="Close">×</button>
  <div id="body"></div>
</dialog>

<script src="/assets/main.js?v=MAINVER" defer></script>
</body>
</html>
"""

# ---------------------------------------------------------------- pages

HOME = """<div class="mast" id="home">
{HEADER}
  <main class="wrap hero" id="main">
    <div class="earth-stage">
      <video id="hero-earth" aria-hidden="true" muted playsinline loop preload="metadata" poster="/hero-earth.webp">
        <source src="/hero-earth.mp4" type="video/mp4">
      </video>
      <div class="hero-copy">
        <p class="hero-line" data-text="hero.line">IT &amp; digital services · Tanzania</p>
        <h1 data-rich="hero.title">Technology that moves your business <em>forward</em>.</h1>
        <p class="hero-text" data-text="hero.text">NEGO Technologies is an IT and digital services company in Tanzania. Websites, AI content, social media, digital marketing, photo&nbsp;&amp;&nbsp;video and design, all under one roof, from idea to reality.</p>
        <div class="hero-actions">
          <a class="pill" data-text="hero.primary" data-wa="Hi NEGO Technologies, I'd like to book a service." href="https://wa.me/255717460096" target="_blank" rel="noopener">Book on WhatsApp</a>
          <a class="ghost" data-text="hero.secondary" href="/work/">See our work</a>
        </div>
      </div>
    </div>
    <aside id="featured" aria-label="Featured projects" aria-roledescription="carousel">
      <svg class="circuit-pattern" viewBox="0 0 220 300" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false">
        <defs><path id="traces" d="M225 26H158L126 58H90 M225 44H165L134 75V109L115 128H68 M225 64H180L147 97V138L111 174H78 M225 100H192L162 130V166L120 208H98 M225 130H205L181 154V193L146 228V250 M225 165H214L196 183V219L166 249V286"/></defs>
        <g fill="none" stroke-linecap="round"><use href="#traces" stroke="#8fb8f2"/><use class="circuit-pulse" href="#traces" stroke="#f8c777" stroke-width="2"/></g>
      </svg>
      <div class="slides"></div>
      <div class="slide-controls">
        <span class="slide-count" aria-live="polite">1 / 1</span>
        <button type="button" aria-label="Previous project" data-step="-1">←</button>
        <button type="button" class="toggle">Pause</button>
        <button type="button" aria-label="Next project" data-step="1">→</button>
      </div>
    </aside>
  </main>
</div>

<section class="wrap stats" id="stats" hidden aria-label="NEGO in numbers"><ul id="stats-list"></ul></section>

<section class="wrap block intro" id="intro">
  <figure class="intro-photo reveal">
    <img id="intro-img" src="/uploads/nego-ceo.webp" alt="" loading="lazy">
    <figcaption class="intro-badge" id="intro-badge" hidden></figcaption>
  </figure>
  <div class="intro-copy reveal">
    <p class="kicker-line" data-text="intro.kicker">About us</p>
    <h2 data-rich="intro.title">One team for all your <em>digital</em> needs.</h2>
    <p class="intro-text" data-text="intro.text"></p>
    <ul class="why" id="why"></ul>
    <a class="pill" href="/about/" data-text="intro.button">More about us</a>
  </div>
</section>

<section class="wrap block" id="services-preview">
  <div class="sectionhead reveal">
    <h2 data-rich="home.servicesTitle">What we <em>do</em></h2>
    <a class="text-link" href="/services/">All services →</a>
  </div>
  <div class="svc-grid" id="svc-grid"></div>
</section>

<section class="wrap block" id="work-preview">
  <div class="sectionhead reveal">
    <h2 data-rich="home.workTitle">Selected <em>work</em></h2>
    <a class="text-link" href="/work/">See all work →</a>
  </div>
  <div class="work-grid" id="work-grid" data-limit="3"></div>
</section>

<section id="testimonials" class="wrap block" hidden>
  <div class="sectionhead reveal"><h2>What clients <em>say</em></h2></div>
  <div class="quote-grid" id="quote-grid"></div>
</section>

{CTA}
"""

SERVICES = """{PAGEHERO}
<main id="main">
<section class="wrap block" id="services">
  <div class="svc-detail" id="svc-detail"></div>
</section>

<section id="packages" class="wrap block" hidden>
  <div class="sectionhead reveal"><h2 data-rich="packages.title">Packages</h2><p data-text="packages.text"></p></div>
  <div class="package-grid" id="package-grid"></div>
</section>

<section id="process" class="process">
  <div class="wrap">
    <div class="sectionhead light reveal"><h2 data-rich="process.title">How we work</h2></div>
    <ol class="steps" id="steps"></ol>
  </div>
</section>
</main>

{CTA}
"""

WORK = """{PAGEHERO}
<main id="main">
<section id="showreel" class="wrap block" hidden>
  <div class="sectionhead reveal"><h2 data-rich="showreel.title">Our showreel</h2><p data-text="showreel.text"></p></div>
  <div class="reel-frame reveal" id="reel-frame"></div>
</section>

<section class="wrap block" id="work">
  <div class="sectionhead reveal"><h2>Projects</h2></div>
  <div class="work-grid" id="work-grid"></div>
</section>

<section id="gallery" class="wrap block" hidden>
  <div class="sectionhead reveal"><h2 data-rich="gallery.title">Gallery</h2><div class="chips" id="gallery-filter" role="group" aria-label="Filter photos"></div></div>
  <div class="gallery-grid" id="gallery-grid"></div>
</section>
</main>

{CTA}
"""

TRAINING = """<div class="mast mast-page">
{HEADER}
  <section class="wrap page-hero">
    <div class="page-glow" aria-hidden="true"></div>
    <p class="hero-line">One student, one trainer</p>
    <h1 data-rich="ct.title">Private computer <em>training</em></h1>
    <p data-text="ct.text">Learn to use a computer for everyday work, school and business. Your trainer shows you step by step, then you do the exercise yourself and get feedback at your own level.</p>
    <div class="hero-actions"><a class="pill" href="#ct-packages">See packages</a><a class="ghost" href="#ct-start">Register</a></div>
  </section>
</div>

<main id="main">
<section class="wrap block" id="ct-packages">
  <div class="sectionhead reveal"><h2>Choose your <em>package</em></h2><p>One course fee for private lessons with your own trainer.</p></div>
  <div class="ct-grid" id="ct-grid"></div>
</section>

<section class="wrap block">
  <div class="sectionhead reveal"><h2>What you will <em>learn</em></h2><p>Office applications are in both packages. The Full Package adds three more topics.</p></div>
  <div class="sm-tabs" role="tablist" aria-label="Choose a package to view" id="ct-tabs"></div>
  <div class="sm-table-wrap reveal"><table class="sm-table" id="ct-table" data-active="0"></table></div>
  <div class="mod-grid" id="ct-mods"></div>
</section>

<section class="sm-includes">
  <div class="wrap block">
    <div class="sectionhead light reveal"><h2>How each lesson <em>works</em></h2></div>
    <ol class="ct-method" id="ct-method"></ol>
    <div class="ct-example reveal">
      <h3 id="ct-ex-title">Example practical exercise</h3>
      <ol class="ct-flow" id="ct-flow"></ol>
      <p id="ct-ex-text"></p>
    </div>
  </div>
</section>

<section class="wrap block" id="books">
  <div class="sectionhead reveal"><h2>Training <em>books</em></h2><p>Order on WhatsApp, or download the free sample lesson.</p></div>
  <div class="catalogue-grid"></div>
</section>

<section class="wrap block">
  <a class="ai-link reveal" href="/ai/#ai-training"><span class="why-ico">AI</span><span><strong>Want to learn AI content too?</strong> Courses on making AI images, videos and ads for your business.</span><b>See AI training →</b></a>
</section>

<section class="wrap block" id="ct-start">
  <div class="book-panel sm-start reveal">
    <div>
      <h2>Register for <em>training</em></h2>
      <p class="note" id="ct-reg-note"></p>
    </div>
    <form id="ct-form">
      <label>Your name<input name="name" maxlength="120" required></label>
      <label>Package<select name="package" id="ct-package"></select></label>
      <label>Time that suits you<select name="time"><option>Morning</option><option>Afternoon</option><option>Evening</option><option>Weekend</option></select></label>
      <label>Preferred start date<input name="start" type="date"></label>
      <label>Your level<select name="level"><option>Complete beginner</option><option>I know a little</option><option>I want to improve</option></select></label>
      <label>Do you have a computer?<select name="pc"><option>Yes, a laptop</option><option>Yes, a desktop</option><option>Not yet</option></select></label>
      <label class="full">What you want to use it for<textarea name="notes" maxlength="1000" placeholder="Work, school, business, a CV, a budget…"></textarea></label>
      <button class="pill" type="submit">Send on WhatsApp ↗</button>
    </form>
  </div>
</section>
</main>
"""

ABOUT = """{PAGEHERO}
<main id="main">
<section class="wrap block intro" id="intro">
  <figure class="intro-photo reveal">
    <img id="intro-img" src="/uploads/nego-ceo.webp" alt="" loading="lazy">
    <figcaption class="intro-badge" id="intro-badge" hidden></figcaption>
  </figure>
  <div class="intro-copy reveal">
    <h2 data-rich="about.title">About NEGO Technologies</h2>
    <p class="intro-text" id="about-text"></p>
    <ul class="facts" id="facts"></ul>
  </div>
</section>

<section class="wrap stats flat" id="stats" hidden aria-label="NEGO in numbers"><ul id="stats-list"></ul></section>

<section class="wrap block">
  <div class="sectionhead reveal"><h2>Why <em>NEGO</em></h2></div>
  <ul class="why cards" id="why"></ul>
</section>

<section class="wrap block" id="team-wrap" hidden>
  <div class="sectionhead reveal"><h2>The <em>team</em></h2></div>
  <div class="team-grid" id="team-grid"></div>
</section>

<section id="process" class="process">
  <div class="wrap">
    <div class="sectionhead light reveal"><h2 data-rich="process.title">How we work</h2></div>
    <ol class="steps" id="steps"></ol>
  </div>
</section>
</main>

{CTA}
"""

CONTACT = """{PAGEHERO}
<main id="main">
<section class="wrap block contact-grid">
  <div class="contact-cards" id="contact-cards"></div>
  <div class="book-panel reveal" id="book">
    <h2>Book a <em>service</em></h2>
    <p class="note">Fill this in and WhatsApp opens with your request ready to send.</p>
    <form id="book-form">
      <label>Service<select name="service" id="book-service" required></select></label>
      <label>Your name<input name="name" autocomplete="name" maxlength="120" required></label>
      <label>Preferred date<input name="day" type="date"></label>
      <label>Location or online<input name="location" maxlength="180" placeholder="Town, venue or online"></label>
      <label>Tell us about your project<textarea name="brief" maxlength="1500" required></textarea></label>
      <button class="pill" type="submit">Send on WhatsApp ↗</button>
    </form>
  </div>
</section>

<section id="faq" class="wrap block narrow">
  <div class="sectionhead reveal"><h2>Questions</h2></div>
  <div class="faq-list" id="faq-list"></div>
</section>
</main>
"""


SOCIAL = """<div class="mast mast-page">
{HEADER}
  <section class="wrap page-hero">
    <div class="page-glow" aria-hidden="true"></div>
    <p class="hero-line">Social media management</p>
    <h1 data-rich="social.title">Social media <em>management</em></h1>
    <p data-text="social.text">Choose a package based on the platforms you use, the content you need and how much time you want us to spend talking with your customers.</p>
    <div class="hero-actions"><a class="pill" href="#sm-packages">See packages</a><a class="ghost" href="#sm-start">Start now</a></div>
  </section>
</div>

<main id="main">
<section class="wrap block" id="sm-packages">
  <div class="sectionhead reveal">
    <h2>Packages and <em>prices</em></h2>
    <div class="billing" role="group" aria-label="Billing period">
      <button type="button" aria-pressed="true" data-bill="monthly">Monthly</button>
      <button type="button" aria-pressed="false" data-bill="yearly">Yearly <span>−10%</span></button>
    </div>
  </div>
  <div class="sm-grid" id="sm-grid"></div>
  <p class="sm-note" id="sm-discount"></p>
  <p class="sm-note strong" id="sm-ads"></p>
</section>

<section class="wrap block" id="sm-compare-wrap">
  <div class="sectionhead reveal">
    <h2>Compare <em>everything</em></h2>
    <p id="sm-compare-note"></p>
  </div>
  <div class="sm-tabs" role="tablist" aria-label="Choose a package to view" id="sm-tabs"></div>
  <div class="sm-table-wrap reveal"><table class="sm-table" id="sm-table" data-active="1"></table></div>
</section>

<section class="wrap block sm-count reveal" id="sm-count">
  <div>
    <h2 data-text="social.countTitle">How we count content</h2>
    <p id="sm-count-text"></p>
    <p class="muted" id="sm-count-text2"></p>
  </div>
  <div class="sm-count-graphic" id="sm-count-graphic" aria-hidden="true"></div>
</section>

<section class="sm-includes">
  <div class="wrap block">
    <div class="sectionhead light reveal"><h2 data-rich="social.includesTitle">Every package <em>includes</em></h2></div>
    <ul class="inc-grid" id="sm-includes"></ul>
  </div>
</section>

<section class="wrap block">
  <div class="sectionhead reveal"><h2>How we <em>work</em> together</h2><p id="sm-steps-intro"></p></div>
  <ol class="sm-steps" id="sm-steps"></ol>
</section>

<section class="wrap block sm-extra">
  <div class="reveal">
    <h2>Extra <em>services</em></h2>
    <table class="addon-table" id="sm-addons"></table>
  </div>
  <div class="reveal">
    <h2>Payment and <em>other costs</em></h2>
    <ul class="sm-notes" id="sm-notes"></ul>
  </div>
</section>

<section class="wrap block" id="sm-start">
  <div class="book-panel sm-start reveal">
    <div>
      <h2>Start with a <em>package</em></h2>
      <p class="note">Fill this in and WhatsApp opens with your request ready to send. We confirm everything with you in writing before we start.</p>
    </div>
    <form id="sm-form">
      <label>Business name<input name="business" maxlength="120" required></label>
      <label>Package<select name="package" id="sm-package"></select></label>
      <label>Billing<select name="billing"><option value="monthly">Monthly</option><option value="yearly">Yearly (10% off)</option></select></label>
      <label>Preferred start date<input name="start" type="date"></label>
      <fieldset class="platforms"><legend id="sm-plat-legend">Platforms</legend>
        <label><input type="checkbox" name="platforms" value="Instagram"> Instagram</label>
        <label><input type="checkbox" name="platforms" value="Facebook"> Facebook</label>
        <label><input type="checkbox" name="platforms" value="TikTok"> TikTok</label>
        <label><input type="checkbox" name="platforms" value="LinkedIn"> LinkedIn</label>
      </fieldset>
      <p class="form-error" id="sm-error" role="alert"></p>
      <button class="pill" type="submit">Send on WhatsApp ↗</button>
    </form>
  </div>
</section>
</main>
"""


WEB = """<div class="mast mast-page">
{HEADER}
  <section class="wrap page-hero">
    <div class="page-glow" aria-hidden="true"></div>
    <p class="hero-line">Website design and development</p>
    <h1 data-rich="web.title">Website design and <em>development</em></h1>
    <p data-text="web.text">Choose a website based on what you want visitors to do when they arrive: read about your services, ask for a price or order products online.</p>
    <div class="hero-actions"><a class="pill" href="#wb-packages">See packages</a><a class="ghost" href="#wb-start">Ask for a quote</a></div>
  </section>
</div>

<main id="main">
<section class="wrap block" id="wb-packages">
  <div class="sectionhead reveal"><h2>Packages and <em>prices</em></h2><p>One-time prices for building your website.</p></div>
  <div class="one-page reveal" id="wb-one"></div>
  <div class="sm-grid" id="wb-grid"></div>
  <p class="sm-note strong" id="wb-price-note"></p>
</section>

<section class="wrap block" id="wb-proof" hidden>
  <a class="proof reveal" id="wb-proof-card" target="_blank" rel="noopener"></a>
</section>

<section class="wrap block" id="wb-compare-wrap">
  <div class="sectionhead reveal"><h2>Compare <em>everything</em></h2><p id="wb-compare-note"></p></div>
  <div class="sm-tabs" role="tablist" aria-label="Choose a package to view" id="wb-tabs"></div>
  <div class="sm-table-wrap reveal"><table class="sm-table" id="wb-table" data-active="1"></table></div>
</section>

<section class="sm-includes">
  <div class="wrap block">
    <div class="sectionhead light reveal"><h2 data-rich="web.includesTitle">Every website <em>includes</em></h2></div>
    <ul class="inc-grid" id="wb-includes"></ul>
    <div class="handover reveal"><p id="wb-handover"></p><p id="wb-handover2"></p></div>
  </div>
</section>

<section class="wrap block">
  <div class="sectionhead reveal"><h2>Costs and <em>payment</em></h2><p id="wb-cost-intro"></p></div>
  <div class="cost-grid">
    <div class="cost-card reveal">
      <h3>First-year estimate</h3>
      <div class="year-bars" id="wb-year"></div>
      <p class="muted" id="wb-year-note"></p>
    </div>
    <div class="cost-card reveal">
      <h3>Payment in three steps</h3>
      <div class="pay-bar" id="wb-pay"></div>
      <ol class="pay-steps" id="wb-pay-steps"></ol>
      <p class="muted" id="wb-pay-note"></p>
    </div>
  </div>
</section>

<section class="wrap block sm-extra">
  <div class="reveal">
    <h2>Extra <em>services</em></h2>
    <table class="addon-table" id="wb-addons"></table>
  </div>
  <div class="reveal">
    <h2>Good to <em>know</em></h2>
    <ul class="sm-notes" id="wb-notes"></ul>
  </div>
</section>

<section class="wrap block" id="wb-start">
  <div class="book-panel sm-start reveal">
    <div>
      <h2>Ask for a <em>quote</em></h2>
      <p class="note">Tell us your type of business, the pages you need and when you want to launch. WhatsApp opens with your request ready to send, and we reply with a quote for your approval.</p>
    </div>
    <form id="wb-form">
      <label>Business name<input name="business" maxlength="120" required></label>
      <label>Type of business<input name="type" maxlength="120" placeholder="School, hotel, shop, clinic…" required></label>
      <label>Package<select name="package" id="wb-package"></select></label>
      <label>Pages you need<input name="pages" maxlength="200" placeholder="Home, About, Services, Contact"></label>
      <label>Preferred launch date<input name="launch" type="date"></label>
      <label>Do you have a domain already?<select name="domain"><option>Not yet</option><option>Yes, I have a domain</option><option>Yes, domain and hosting</option></select></label>
      <label class="full">Anything else<textarea name="notes" maxlength="1200"></textarea></label>
      <button class="pill" type="submit">Send on WhatsApp ↗</button>
    </form>
  </div>
</section>
</main>
"""


AI = """<div class="mast mast-page">
{HEADER}
  <section class="wrap page-hero">
    <div class="page-glow" aria-hidden="true"></div>
    <p class="hero-line">AI content and training</p>
    <h1 data-rich="ai.title">AI content and <em>training</em></h1>
    <p data-text="ai.text">AI videos, product images and campaign content for your business, plus hands-on classes where you learn to make them yourself, in simple language.</p>
    <div class="hero-actions"><a class="pill" href="#ai-videos">See prices</a><a class="ghost" href="#ai-training">AI training</a></div>
    <nav class="ai-jump" aria-label="On this page"><a href="#ai-videos">01 AI videos</a><a href="#ai-content">02 Business content</a><a href="#ai-training">03 Training</a></nav>
  </section>
</div>

<main id="main">
<section class="wrap block" id="ai-videos">
  <div class="sectionhead reveal"><h2>AI video <em>prices</em></h2><p id="ai-video-intro"></p></div>
  <div class="sm-grid" id="ai-grid"></div>
</section>

<section class="wrap block">
  <div class="sectionhead reveal"><h2>Compare <em>video packages</em></h2></div>
  <div class="sm-tabs" role="tablist" aria-label="Choose a package to view" id="ai-tabs"></div>
  <div class="sm-table-wrap reveal"><table class="sm-table" id="ai-table" data-active="1"></table></div>
</section>

<section class="wrap block">
  <div class="cost-grid">
    <div class="cost-card reveal">
      <h3>Videos over one minute</h3>
      <div class="long-list" id="ai-long"></div>
      <p class="muted" id="ai-long-note"></p>
    </div>
    <div class="cost-card reveal">
      <h3 id="ai-ex-title">Example</h3>
      <ol class="ex-flow" id="ai-ex-flow"></ol>
      <p class="ex-price" id="ai-ex-price"></p>
      <p class="muted" id="ai-ex-text"></p>
      <div class="formats" aria-hidden="true"><span class="f916">9:16</span><span class="f11">1:1</span><span class="f169">16:9</span></div>
      <p class="muted" id="ai-formats"></p>
    </div>
  </div>
</section>

<section class="sm-includes" id="ai-content">
  <div class="wrap block">
    <div class="sectionhead light reveal"><h2>Monthly business <em>content</em></h2><p id="ai-content-intro"></p></div>
    <div class="sm-tabs dark" role="tablist" aria-label="Choose a package to view" id="ai-ctabs"></div>
    <div class="sm-table-wrap reveal"><table class="sm-table" id="ai-ctable" data-active="1"></table></div>
    <p class="sm-note light" id="ai-content-note"></p>
  </div>
</section>

<section class="wrap block sm-extra">
  <div class="reveal">
    <h2>Order <em>separately</em></h2>
    <table class="addon-table" id="ai-addons"></table>
  </div>
  <div class="reveal">
    <h2>Good to <em>know</em></h2>
    <ul class="sm-notes" id="ai-notes"></ul>
  </div>
</section>

<section class="wrap block">
  <div class="sectionhead reveal"><h2>How to <em>order</em></h2></div>
  <ol class="sm-steps" id="ai-steps"></ol>
</section>

<section class="wrap block" id="ai-training">
  <div class="sectionhead reveal"><h2>Learn to make it <em>yourself</em></h2><p id="ai-training-intro"></p></div>
  <div class="sm-tabs" role="tablist" aria-label="Choose a course level" id="ai-ttabs"></div>
  <div class="sm-table-wrap reveal"><table class="sm-table" id="ai-ttable" data-active="1"></table></div>
  <div class="lvl-grid" id="ai-levels"></div>
  <ul class="sm-notes two" id="ai-tnotes"></ul>
</section>

<section class="wrap block" id="ai-start">
  <div class="book-panel sm-start reveal">
    <div>
      <h2>Order or <em>register</em></h2>
      <p class="note">Tell us what you need. WhatsApp opens with your request ready to send, and we confirm the price and dates with you in writing.</p>
    </div>
    <form id="ai-form">
      <label>Your name or business<input name="business" maxlength="120" required></label>
      <label>What you need<select name="service" id="ai-service">
        <option value="video">AI video</option><option value="content">Monthly business content</option><option value="training">AI training</option><option value="extra">Extra service only</option>
      </select></label>
      <label>Package<select name="package" id="ai-package"></select></label>
      <label data-for="video">Video size<select name="size"><option>Vertical 9:16</option><option>Square 1:1</option><option>Landscape 16:9</option></select></label>
      <label data-for="video content">Language<select name="lang"><option>Swahili</option><option>English</option><option>Swahili and English</option></select></label>
      <label data-for="training" hidden>Class type<select name="class" id="ai-class"></select></label>
      <label data-for="training" hidden>Participants<input name="people" type="number" min="1" max="200" value="1"></label>
      <label>Preferred date<input name="date" type="date"></label>
      <label class="full">Your goal and details<textarea name="notes" maxlength="1200" placeholder="Product or service, audience, offer, where the video will be shown…"></textarea></label>
      <button class="pill" type="submit">Send on WhatsApp ↗</button>
    </form>
  </div>
</section>
</main>
"""


DM = """<div class="mast mast-page">
{HEADER}
  <section class="wrap page-hero">
    <div class="page-glow" aria-hidden="true"></div>
    <p class="hero-line" data-text="dm.eyebrow">Practical training for business owners</p>
    <h1 data-rich="dm.title">Digital marketing for your <em>business</em></h1>
    <p data-text="dm.text">People see your products online, but how many ask for the price and end up buying?</p>
    <div class="dm-price" id="dm-price"></div>
    <div class="hero-actions"><a class="pill" href="#dm-start">Register</a><a class="ghost" href="#dm-schedule">See the 7 days</a></div>
  </section>
</div>

<main id="main">
<section class="wrap block">
  <div class="sectionhead reveal"><h2>How digital marketing <em>works</em></h2><p id="dm-how-intro"></p></div>
  <ol class="dm-how" id="dm-how"></ol>
</section>

<section class="wrap block">
  <div class="dm-example reveal">
    <div class="dm-ex-copy">
      <span class="tag-soft">Learning example</span>
      <h2 id="dm-ex-title">Example</h2>
      <p id="dm-ex-text"></p>
      <p class="dm-ex-calc" id="dm-ex-calc"></p>
      <p class="muted" id="dm-ex-note"></p>
      <p class="muted small" id="dm-ex-disc"></p>
    </div>
    <div class="dm-funnel" id="dm-funnel" aria-label="Example results"></div>
  </div>
</section>

<section class="wrap block" id="dm-schedule">
  <div class="sectionhead reveal"><h2>The course, day by <em>day</em></h2><p id="dm-sched-intro"></p></div>
  <ol class="dm-days" id="dm-days"></ol>
</section>

<section class="sm-includes">
  <div class="wrap block">
    <div class="sectionhead light reveal"><h2>Why learn with <em>NEGO</em></h2></div>
    <ul class="inc-grid two" id="dm-benefits"></ul>
    <p class="dm-fee reveal" id="dm-fee"></p>
  </div>
</section>

<section class="wrap block" id="dm-start">
  <div class="book-panel sm-start reveal">
    <div>
      <h2>Register for the <em>course</em></h2>
      <p class="note">Send your details and WhatsApp opens with your registration ready to send. We confirm the dates with you.</p>
      <p class="dm-mini" id="dm-mini"></p>
    </div>
    <form id="dm-form">
      <label>Your name<input name="name" maxlength="120" required></label>
      <label>Business name<input name="business" maxlength="120"></label>
      <label>What you sell<input name="product" maxlength="160" placeholder="Cakes, clothes, cosmetics, a service…" required></label>
      <label>Preferred start date<input name="start" type="date"></label>
      <label class="full">Instagram or Facebook page (optional)<input name="page" maxlength="200" placeholder="@yourbusiness"></label>
      <label class="full">Your sales goal or questions<textarea name="notes" maxlength="1000"></textarea></label>
      <button class="pill" type="submit">Send on WhatsApp ↗</button>
    </form>
  </div>
</section>
</main>
"""


GD = """<div class="mast mast-page">
{HEADER}
  <section class="wrap page-hero">
    <div class="page-glow" aria-hidden="true"></div>
    <p class="hero-line">Graphic design and branding</p>
    <h1 data-rich="gd.title">Graphic design that makes your business <em>stand out</em></h1>
    <p data-text="gd.text">Logos, posters, flyers, brochures and vehicle branding.</p>
    <div class="hero-actions"><a class="pill" href="#gd-logos">See prices</a><a class="ghost" href="#gd-start">Start a design</a></div>
    <nav class="ai-jump" aria-label="On this page"><a href="#gd-logos">Logos</a><a href="#gd-print">Posters, flyers and brochures</a><a href="#gd-car">Car branding</a></nav>
  </section>
</div>

<main id="main">
<section class="wrap block">
  <figure class="gd-feature reveal">
    <img id="gd-feat-img" src="/uploads/banyenzako-truck-branding.webp" alt="" loading="lazy">
    <figcaption><span class="tag-soft">Car branding</span><h2 id="gd-feat-title"></h2><p id="gd-feat-text"></p><a class="text-link" href="#gd-car">See car branding prices →</a></figcaption>
  </figure>
</section>

<section class="wrap block" id="gd-logos">
  <div class="sectionhead reveal"><h2>Logo <em>packages</em></h2><p id="gd-logo-intro"></p></div>
  <div class="sm-grid" id="gd-grid"></div>
</section>

<section class="wrap block">
  <div class="sectionhead reveal"><h2>Compare <em>logo packages</em></h2></div>
  <div class="sm-tabs" role="tablist" aria-label="Choose a package to view" id="gd-tabs"></div>
  <div class="sm-table-wrap reveal"><table class="sm-table" id="gd-table" data-active="1"></table></div>
</section>

<section class="wrap block" id="gd-print">
  <div class="sectionhead reveal"><h2>Posters, flyers and <em>brochures</em></h2><p id="gd-print-intro"></p></div>
  <div class="gd-print" id="gd-print-grid"></div>
</section>

<section class="sm-includes" id="gd-car">
  <div class="wrap block gd-car">
    <div class="gd-car-img reveal"><img id="gd-car-img" src="/uploads/banyenzako-truck-branding.webp" alt="" loading="lazy"></div>
    <div class="reveal">
      <h2>Car <em>branding</em></h2>
      <p class="gd-car-intro" id="gd-car-intro"></p>
      <div class="gd-car-list" id="gd-car-list"></div>
      <p class="gd-car-note" id="gd-car-note"></p>
    </div>
  </div>
</section>

<section class="wrap block">
  <div class="sectionhead reveal"><h2>How it <em>works</em></h2></div>
  <ol class="sm-steps" id="gd-steps"></ol>
  <ul class="sm-notes two" id="gd-notes"></ul>
</section>

<section class="wrap block" id="gd-start">
  <div class="book-panel sm-start reveal">
    <div>
      <h2>Start a <em>design</em></h2>
      <p class="note">Tell us what you need. WhatsApp opens with your request ready to send, and we confirm the price before we start.</p>
    </div>
    <form id="gd-form">
      <label>Your name or business<input name="business" maxlength="120" required></label>
      <label>What you need<select name="item" id="gd-item"></select></label>
      <label data-gd="car" hidden>Vehicle type<select name="vehicle"><option>Saloon</option><option>SUV</option><option>Pick-up</option><option>Van or minibus</option><option>Bus</option><option>Truck</option><option>Motorbike or bajaji</option></select></label>
      <label data-gd="print" hidden>Do you need printing too?<select name="printing"><option>No, design only</option><option>Yes, please quote printing</option></select></label>
      <label>When do you need it?<input name="date" type="date"></label>
      <label class="full">Details<textarea name="notes" maxlength="1200" placeholder="What you sell, your colours, the message, quantity to print…"></textarea></label>
      <button class="pill" type="submit">Send on WhatsApp ↗</button>
    </form>
  </div>
</section>
</main>
"""


PHOTO = """<div class="mast mast-page">
{HEADER}
  <section class="wrap page-hero">
    <div class="page-glow" aria-hidden="true"></div>
    <p class="hero-line">Photography and videography</p>
    <h1 data-rich="photo.title">Photography and <em>videography</em></h1>
    <p data-text="photo.text"></p>
  </section>
</div>

<main id="main">
<section class="wrap block" id="ph-hub">
  <div class="sectionhead reveal"><h2>Choose your <em>event</em></h2><p>Each type of event has its own packages, prices and what you receive.</p></div>
  <div class="hub-grid" id="ph-hub-grid"></div>
</section>

<section class="wrap block sm-extra" id="ph-extras">
  <div class="reveal">
    <h2>Extra <em>services</em></h2>
    <p class="extra-intro" id="ph-extras-intro"></p>
    <table class="addon-table" id="ph-extras-table"></table>
    <p class="sm-note" id="ph-extras-note"></p>
  </div>
  <div class="reveal">
    <h2>Cost <em>example</em></h2>
    <div class="example" id="ph-example"></div>
  </div>
</section>

<section class="wrap block">
  <div class="sectionhead reveal"><h2>Booking and <em>delivery</em></h2></div>
  <ul class="why cards" id="ph-terms"></ul>
</section>

<section class="wrap block" id="ph-start">
  <div class="book-panel sm-start reveal">
    <div>
      <h2>Ask for a <em>quote</em></h2>
      <p class="note">Tell us the package and the services you need. WhatsApp opens with your request ready to send, and we confirm all costs in writing before work begins.</p>
    </div>
    <form id="ph-form">
      <label>Type of event<select name="category" id="ph-cat">
        <option value="corporate">Corporate event</option><option value="wedding">Wedding or celebration</option><option value="portrait">Portrait, graduation or family</option></select></label>
      <label>Package<select name="package" id="ph-package"><option>Standard</option><option>Elite</option><option>Premium</option></select></label>
      <label id="ph-cover-label">Coverage<select name="coverage" id="ph-cover"><option value="both">Photos and video</option><option value="photos">Photos only</option><option value="video">Video only</option></select></label>
      <label>Date<input name="date" type="date"></label>
      <label class="full">Venue or location<input name="venue" maxlength="180" placeholder="Venue, area or town"></label>
      <label class="full">Programme and extras<textarea name="notes" maxlength="1500" placeholder="Start time, key moments, extra services you need"></textarea></label>
      <button class="pill" type="submit">Send on WhatsApp ↗</button>
    </form>
  </div>
</section>
</main>
"""

PHOTO_CORP = """<div class="mast mast-page">
{HEADER}
  <section class="wrap page-hero">
    <div class="page-glow" aria-hidden="true"></div>
    <p class="crumbs"><a href="/photography/">Photography</a> / <span>Corporate events</span></p>
    <h1 data-rich="photo.corporate.title">Corporate <em>events</em></h1>
    <p data-text="photo.corporate.text"></p>
    <div class="hero-actions"><a class="pill" href="#ph-corporate">See packages</a><a class="ghost" href="#ph-start">Ask for a quote</a></div>
  </section>
</div>

<main id="main">
<section class="wrap block" id="ph-corporate">
  <div class="sectionhead reveal">
    <div><h2>Packages and <em>prices</em></h2><p>Starting prices for a one-day event in Dar es Salaam.</p></div>
    <div class="billing cover" role="group" aria-label="Coverage">
      <button type="button" aria-pressed="false" data-cover="photos">Photos</button>
      <button type="button" aria-pressed="false" data-cover="video">Video</button>
      <button type="button" aria-pressed="true" data-cover="both">Photos + video</button>
    </div>
  </div>
  <div class="sm-grid" id="ph-corp-grid"></div>
  <ul class="sm-notes inline" id="ph-corp-notes"></ul>
  <details class="more-table reveal"><summary>Compare corporate packages</summary>
    <div class="sm-tabs" role="tablist" aria-label="Choose a package to view" id="ph-corp-tabs"></div>
    <div class="sm-table-wrap"><table class="sm-table" id="ph-corp-table" data-active="1"></table></div>
  </details>
</section>

<section class="wrap block">
  <div class="sectionhead reveal"><h2>Booking and <em>delivery</em></h2></div>
  <ul class="why cards" id="ph-terms"></ul>
</section>

<section class="wrap block" id="ph-start">
  <div class="book-panel sm-start reveal">
    <div>
      <h2>Ask for a <em>quote</em></h2>
      <p class="note">Tell us the package and the services you need. WhatsApp opens with your request ready to send, and we confirm all costs in writing before work begins.</p>
    </div>
    <form id="ph-form">
      <label>Type of event<select name="category" id="ph-cat">
        <option value="corporate">Corporate event</option><option value="wedding">Wedding or celebration</option><option value="portrait">Portrait, graduation or family</option></select></label>
      <label>Package<select name="package" id="ph-package"><option>Standard</option><option>Elite</option><option>Premium</option></select></label>
      <label id="ph-cover-label">Coverage<select name="coverage" id="ph-cover"><option value="both">Photos and video</option><option value="photos">Photos only</option><option value="video">Video only</option></select></label>
      <label>Date<input name="date" type="date"></label>
      <label class="full">Venue or location<input name="venue" maxlength="180" placeholder="Venue, area or town"></label>
      <label class="full">Programme and extras<textarea name="notes" maxlength="1500" placeholder="Start time, key moments, extra services you need"></textarea></label>
      <button class="pill" type="submit">Send on WhatsApp ↗</button>
    </form>
  </div>
</section>
</main>
"""

PHOTO_POR = """<div class="mast mast-page">
{HEADER}
  <section class="wrap page-hero">
    <div class="page-glow" aria-hidden="true"></div>
    <p class="crumbs"><a href="/photography/">Photography</a> / <span>Portraits &amp; family</span></p>
    <h1 data-rich="photo.portrait.title">Portraits, graduation and <em>family</em></h1>
    <p data-text="photo.portrait.text"></p>
    <div class="hero-actions"><a class="pill" href="#ph-portrait">See packages</a><a class="ghost" href="#ph-start">Book a session</a></div>
  </section>
</div>

<main id="main">
<section class="wrap block" id="ph-portrait">
  <div class="sectionhead reveal"><div><h2>Packages and <em>prices</em></h2></div></div>
  <div class="portrait-grid" id="ph-por-grid"></div>
  <ul class="sm-notes inline" id="ph-por-notes"></ul>
</section>

<section class="wrap block" id="ph-start">
  <div class="book-panel sm-start reveal">
    <div>
      <h2>Ask for a <em>quote</em></h2>
      <p class="note">Tell us the package and the services you need. WhatsApp opens with your request ready to send, and we confirm all costs in writing before work begins.</p>
    </div>
    <form id="ph-form">
      <label>Type of event<select name="category" id="ph-cat">
        <option value="corporate">Corporate event</option><option value="wedding">Wedding or celebration</option><option value="portrait">Portrait, graduation or family</option></select></label>
      <label>Package<select name="package" id="ph-package"><option>Standard</option><option>Elite</option><option>Premium</option></select></label>
      <label id="ph-cover-label">Coverage<select name="coverage" id="ph-cover"><option value="both">Photos and video</option><option value="photos">Photos only</option><option value="video">Video only</option></select></label>
      <label>Date<input name="date" type="date"></label>
      <label class="full">Venue or location<input name="venue" maxlength="180" placeholder="Venue, area or town"></label>
      <label class="full">Programme and extras<textarea name="notes" maxlength="1500" placeholder="Start time, key moments, extra services you need"></textarea></label>
      <button class="pill" type="submit">Send on WhatsApp ↗</button>
    </form>
  </div>
</section>
</main>
"""


def event_page(key, label, other_key, other_label, other_path):
    return """<div class="mast mast-page">
{HEADER}
  <section class="wrap page-hero">
    <div class="page-glow" aria-hidden="true"></div>
    <p class="crumbs"><a href="/photography/">Photography</a> / <span>""" + label + """</span></p>
    <h1 data-rich="events.""" + key + """.title">""" + label + """</h1>
    <p data-text="events.""" + key + """.text"></p>
    <div class="hero-actions"><a class="pill" href="#ev-packages">See packages</a><a class="ghost" href=\"""" + other_path + """\">""" + other_label + """ packages →</a></div>
  </section>
</div>

<main id="main" class="event-page" data-event=\"""" + key + """\" data-other=\"""" + other_key + """\">
<section class="wrap block" id="ev-packages">
  <div class="sectionhead reveal"><h2>Packages and <em>prices</em></h2><p>Starting prices for one event in Dar es Salaam, photos and video.</p></div>
  <div class="sm-grid" id="ev-grid"></div>
</section>

<section class="wrap block">
  <div class="sectionhead reveal"><h2>Compare <em>everything</em></h2></div>
  <div class="sm-tabs" role="tablist" aria-label="Choose a package to view" id="ev-tabs"></div>
  <div class="sm-table-wrap reveal"><table class="sm-table" id="ev-table" data-active="1"></table></div>
</section>

<section class="wrap block ev-receive">
  <div class="reveal">
    <h2>What you will <em>receive</em></h2>
    <ul class="sm-notes" id="ev-notes"></ul>
  </div>
  <div class="reveal prints-box">
    <h2 data-rich="events.prints.title">Mounted print <em>sizes</em></h2>
    <div class="prints" id="ev-prints"></div>
    <p class="muted" data-text="events.prints.text"></p>
  </div>
</section>

<section class="ph-wedding-band" id="ev-bundle">
  <div class="wrap block">
    <div class="sectionhead light reveal"><div><h2 data-rich="events.bundle.title">Wedding and send-off <em>together</em></h2><p data-text="events.bundle.text"></p></div></div>
    <div class="bundle-grid" id="ev-bundle-grid"></div>
  </div>
</section>

<section class="wrap block">
  <div class="sectionhead reveal"><h2>Booking and <em>delivery</em></h2></div>
  <ul class="why cards" id="ev-terms"></ul>
</section>

<section class="wrap block" id="ev-start">
  <div class="book-panel sm-start reveal">
    <div>
      <h2>Check your <em>date</em></h2>
      <p class="note" data-text="events.cta">Send your date, venues, programme and package to confirm the team is available.</p>
    </div>
    <form id="ev-form">
      <label>Event<select name="event" id="ev-which">
        <option value="wedding">Wedding</option><option value="sendoff">Send-off</option><option value="both">Wedding and send-off (5% off)</option></select></label>
      <label>Package<select name="package" id="ev-package"><option>Standard</option><option>Elite</option><option>Premium</option></select></label>
      <label>Your names<input name="names" maxlength="160" required placeholder="Bride and groom"></label>
      <label id="ev-date1">Wedding date<input name="date1" type="date"></label>
      <label id="ev-date2" hidden>Send-off date<input name="date2" type="date"></label>
      <label class="full">Venues<input name="venues" maxlength="200" placeholder="Church, hall, photo locations"></label>
      <label class="full">Programme and wishes<textarea name="notes" maxlength="1500" placeholder="Start time, key moments, anything we should know"></textarea></label>
      <button class="pill" type="submit">Send on WhatsApp ↗</button>
    </form>
  </div>
</section>
</main>
"""


PAGES = [
    # path, file, title, description, body, (page-hero defaults)
    ("/", "index.html", "NEGO Technologies | Websites, IT, AI & Digital Services in Tanzania",
     "NEGO Technologies is an IT and digital services company in Tanzania: websites and IT services, AI content and training, social media management, computer training, digital marketing, photography and graphic design.",
     HOME, None),
    ("/services/", "services/index.html", "Services | NEGO Technologies",
     "Websites and IT services, AI content and training, social media management, computer training, digital marketing, photography and graphic design in Tanzania, with packages and prices.",
     SERVICES, ("services", "Our <em>services</em>", "Websites and IT, AI content, social media, computer training, digital marketing, photography and graphic design. Everything your business needs, from one team.")),
    ("/work/", "work/index.html", "Work and portfolio | NEGO Technologies",
     "Selected projects by NEGO Technologies: school and business websites, wedding photography, video and design.",
     WORK, ("work", "Our <em>work</em>", "Real projects for real clients across Tanzania.")),
    ("/photography/", "photography/index.html", "Photography and videography packages | NEGO Technologies",
     "Event, wedding and portrait photography and videography in Dar es Salaam, with Standard, Elite and Premium packages and prices.",
     PHOTO, None),
    ("/photography/corporate/", "photography/corporate/index.html", "Corporate event photography and video | NEGO Technologies",
     "Photography and video for conferences, meetings, trainings, launches and award ceremonies in Dar es Salaam, with photos-only, video-only and combined prices.",
     PHOTO_CORP, None),
    ("/photography/portraits/", "photography/portraits/index.html", "Portrait, graduation and family photography | NEGO Technologies",
     "Personal, graduation and family photo sessions in Dar es Salaam: Standard, Elite and Premium packages.",
     PHOTO_POR, None),
    ("/photography/weddings/", "photography/weddings/index.html", "Wedding photography and video packages | NEGO Technologies",
     "Wedding photography and film in Dar es Salaam: Standard, Elite and Premium packages with photos, films, Reels, prints and photobooks.",
     event_page("wedding", "Weddings", "sendoff", "Send-off", "/photography/send-off/"), None),
    ("/photography/send-off/", "photography/send-off/index.html", "Send-off photography and video packages | NEGO Technologies",
     "Send-off photography and film in Dar es Salaam: Standard, Elite and Premium packages, plus 5% off when you book with your wedding.",
     event_page("sendoff", "Send-off", "wedding", "Wedding", "/photography/weddings/"), None),
    ("/websites/", "websites/index.html", "Website design packages and prices | NEGO Technologies",
     "Website design in Tanzania: one-page sites, business profile, CMS and online shop packages with prices, delivery times and support.",
     WEB, None),
    ("/social-media/", "social-media/index.html", "Social media management packages | NEGO Technologies",
     "Social media management in Tanzania: Standard, Elite and Premium packages for Instagram, Facebook, TikTok and LinkedIn, with monthly and yearly prices.",
     SOCIAL, None),
    ("/ai/", "ai/index.html", "AI content and AI training in Tanzania | NEGO Technologies",
     "AI videos, product images and monthly business content, plus AI content creation courses in Dar es Salaam and online, with Standard, Elite and Premium prices.",
     AI, None),
    ("/graphic-design/", "graphic-design/index.html", "Graphic design and car branding in Dar es Salaam | NEGO Technologies",
     "Logo design, posters, flyers, brochures, business cards and car, van and truck branding in Tanzania, with clear prices from NEGO Technologies.",
     GD, None),
    ("/digital-marketing/", "digital-marketing/index.html", "Digital marketing course for businesses in Tanzania | NEGO Technologies",
     "A practical 7-day digital marketing course for business owners: Instagram, Facebook, WhatsApp Business, Meta Ads and sales tracking. TSh 350,000 for the whole course.",
     DM, None),
    ("/training/", "training/index.html", "Private computer training in Dar es Salaam | NEGO Technologies",
     "Private computer lessons with your own trainer: Microsoft Word, Excel, PowerPoint, computer basics, installing software and fixing common problems. Full Package and Office Applications prices.",
     TRAINING, None),
    ("/about/", "about/index.html", "About | NEGO Technologies",
     "NEGO Technologies is an independent IT and digital services company in Tanzania. Meet the team and see how we work.",
     ABOUT, ("about", "About <em>us</em>", "An independent IT and digital services company in Tanzania.")),
    ("/contact/", "contact/index.html", "Contact and booking | NEGO Technologies",
     "Contact NEGO Technologies on WhatsApp, email or Instagram, or send a booking request in one minute.",
     CONTACT, ("contact", "Let’s <em>talk</em>", "Book a service or ask a question. We reply on WhatsApp.")),
]



# ---------------- Msaada wa IT (articles) ----------------
import html as _html, json as _json, re as _re, datetime as _dt
try:
    import markdown as _md
except ImportError:
    _md = None
try:
    import yaml as _yaml
except ImportError:
    _yaml = None

MONTHS_SW = ["Januari", "Februari", "Machi", "Aprili", "Mei", "Juni", "Julai", "Agosti", "Septemba", "Oktoba", "Novemba", "Desemba"]
ART_ICONS = {
    "code": '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 8h20m-13 3-3 3 3 3m6-6 3 3-3 3"/>',
    "device": '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8m-4-4v4"/>',
    "chat": '<path d="M4 5h16v11H8l-4 4Z"/><path d="M8 9h8m-8 3h5"/>',
    "ai": '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8Z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z"/>',
    "marketing": '<path d="m3 10 5-1 12-5v15L8 14l-5-1Zm5 4 2 6H7l-2-6M17 6v11"/>',
    "social": '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/>',
    "palette": '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.5-.8 1.5-1.6 0-1.3-1-1.6-1-2.6 0-.9.8-1.6 1.7-1.6H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3Z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
    "camera": '<path d="M4 7h4l2-3h4l2 3h4a1 1 0 0 1 1 1v11H3V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="3.5"/>',
    "training": '<path d="m2 9 10-5 10 5-10 5Zm4 3v4c3 4 9 4 12 0v-4m4-3v7"/>',
}


def _ico(name):
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ART_ICONS.get(name, ART_ICONS["code"]) + "</svg>"


def _date_sw(d):
    return f"{d.day} {MONTHS_SW[d.month - 1]} {d.year}"


def load_articles():
    folder = ROOT / "content" / "msaada"
    arts = []
    if not folder.exists() or not _md or not _yaml:
        return arts
    for f in sorted(folder.glob("*.md")):
        raw = f.read_text(encoding="utf-8")
        m = _re.match(r"^---\s*\n(.*?)\n---\s*\n(.*)$", raw, _re.S)
        if not m:
            continue
        meta = _yaml.safe_load(m.group(1)) or {}
        if meta.get("draft"):
            continue
        body = m.group(2)
        d = meta.get("date") or _dt.date.today()
        if isinstance(d, str):
            d = _dt.date.fromisoformat(d[:10])
        elif isinstance(d, _dt.datetime):
            d = d.date()
        words = len(_re.findall(r"\w+", _re.sub(r"<[^>]+>", " ", body)))
        arts.append({
            "slug": f.stem, "title": str(meta.get("title", f.stem)), "desc": str(meta.get("description", "")),
            "date": d, "category": str(meta.get("category", "IT")), "icon": str(meta.get("icon", "code")),
            "service": str(meta.get("service", "/services/")), "serviceLabel": str(meta.get("serviceLabel", "Angalia huduma zetu")),
            "html": _md.markdown(body, extensions=["tables", "sane_lists"]),
            "mins": max(2, -(-words // 180)), "order": int(meta.get("order") or 99),
        })
    arts.sort(key=lambda a: (-a["date"].toordinal(), a["order"], a["title"]))
    return arts


def art_card(a):
    e = _html.escape
    return (f'<a class="art-card reveal" href="/msaada/{a["slug"]}/"><span class="art-ico">{_ico(a["icon"])}</span>'
            f'<span class="art-cat">{e(a["category"])} · {a["mins"]} dk</span><h3>{e(a["title"])}</h3><p>{e(a["desc"])}</p>'
            f'<span class="text-link">Soma makala →</span></a>')


def article_page(a, arts):
    e = _html.escape
    url = f"{SITE}/msaada/{a['slug']}/"
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "Article", "headline": a["title"], "description": a["desc"], "inLanguage": "sw",
         "datePublished": a["date"].isoformat(), "dateModified": a["date"].isoformat(),
         "author": {"@type": "Organization", "name": "NEGO Technologies", "url": SITE + "/"},
         "publisher": {"@type": "Organization", "name": "NEGO Technologies", "url": SITE + "/"},
         "mainEntityOfPage": url, "image": SITE + "/og-image.jpg"},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Home", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": "Msaada wa IT", "item": SITE + "/msaada/"},
            {"@type": "ListItem", "position": 3, "name": a["title"], "item": url}]}]}
    others = [x for x in arts if x["slug"] != a["slug"]][:3]
    wa_text = _html.escape("https://wa.me/255717460096?text=" + __import__("urllib.parse").parse.quote(f"Habari NEGO Technologies, nimesoma makala \"{a['title']}\" na ninahitaji msaada."))
    body = f"""<div class="mast mast-page">
{{HEADER}}
  <section class="wrap page-hero art-hero">
    <div class="page-glow" aria-hidden="true"></div>
    <p class="crumbs"><a href="/msaada/">Msaada wa IT</a> / <span>{e(a["category"])}</span></p>
    <h1>{e(a["title"])}</h1>
    <p>{e(a["desc"])}</p>
    <p class="art-meta"><span>{_date_sw(a["date"])}</span><span>Dakika {a["mins"]} kusoma</span><span>NEGO Technologies</span></p>
  </section>
</div>

<main id="main">
<div class="wrap block art-wrap">
  <article class="prose" lang="sw">
{a["html"]}
  </article>
  <aside class="art-side">
    <div class="art-cta">
      <span class="art-ico">{_ico(a["icon"])}</span>
      <h2>Unahitaji <em>msaada?</em></h2>
      <p>Timu ya NEGO Technologies inaweza kukusaidia moja kwa moja, Dar es Salaam au mtandaoni.</p>
      <a class="pill" href="{e(a["service"])}">{e(a["serviceLabel"])} →</a>
      <a class="ghost" href="{wa_text}" target="_blank" rel="noopener">Tuandikie WhatsApp</a>
    </div>
  </aside>
</div>
""" + (f"""<section class="wrap block">
  <div class="sectionhead reveal"><h2>Makala <em>nyingine</em></h2><a class="text-link" href="/msaada/">Makala zote →</a></div>
  <div class="art-grid">{"".join(art_card(x) for x in others)}</div>
</section>
""" if others else "") + "</main>\n"
    return body, '<script type="application/ld+json">' + _json.dumps(ld, ensure_ascii=False) + "</script>\n"


def blog_index(arts):
    cats = []
    for a in arts:
        if a["category"] not in cats:
            cats.append(a["category"])
    chips = "".join(f'<span>{_html.escape(c)}</span>' for c in cats)
    return f"""<div class="mast mast-page">
{{HEADER}}
  <section class="wrap page-hero">
    <div class="page-glow" aria-hidden="true"></div>
    <p class="hero-line">Makala kwa Kiswahili</p>
    <h1>Msaada wa <em>IT</em></h1>
    <p>Majibu ya maswali ya kompyuta, websites, email, AI na masoko ya kidijitali, kwa lugha rahisi. Imeandikwa na timu ya NEGO Technologies.</p>
    <div class="art-chips">{chips}</div>
  </section>
</div>

<main id="main">
<section class="wrap block">
  <div class="art-grid">{"".join(art_card(a) for a in arts)}</div>
</section>
<section class="wrap block">
  <div class="art-ask reveal">
    <div><h2>Una swali <em>lako?</em></h2><p>Tuulize kwenye WhatsApp. Swali lako linaweza kuwa makala yetu inayofuata.</p></div>
    <a class="pill" href="https://wa.me/255717460096?text=Habari%20NEGO%20Technologies%2C%20nina%20swali%20la%20IT%3A%20" target="_blank" rel="noopener">Uliza kwenye WhatsApp ↗</a>
  </div>
</section>
</main>
"""


def build_blog(urls):
    global _sw_data
    _sw_data = site_data("sw")
    arts = load_articles()
    if not arts:
        return
    pages = [("/msaada/", "msaada/index.html", "Msaada wa IT: makala za kompyuta, websites na AI kwa Kiswahili | NEGO Technologies",
              "Makala za Kiswahili kuhusu kompyuta, websites, email ya kampuni, AI na masoko ya kidijitali kwa biashara Tanzania, kutoka NEGO Technologies.",
              blog_index(arts), "", "website")]
    for a in arts:
        body, ld = article_page(a, arts)
        pages.append((f"/msaada/{a['slug']}/", f"msaada/{a['slug']}/index.html", f"{a['title']} | NEGO Technologies", a["desc"], body, ld, "article"))
    for path, file, title, desc, body, ld, ogt in pages:
        html = head(_html.escape(title), _html.escape(desc), path, lang="sw", ogtype=ogt, url_path=path) + "<!--UI-->" + ld + "</head>\n<body id=\"top\">\n<a class=\"skip\" href=\"#main\">Skip to content</a>\n\n"
        html += body.replace("{HEADER}", header("/msaada/", path, "sw")) + "\n" + FOOTER.replace("MAINVER", ver("assets/main.js"))
        html = localise_links(translate(fill_bindings(html, _sw_data), "sw"), "sw").replace("<!--UI-->", ui_script("sw"), 1)
        out = ROOT / file
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(html, encoding="utf-8")
        urls.append(SITE + path)
        print("built", file)


def build():
    urls = []
    data = {l: site_data(l) for l in LANGS}
    for lang in LANGS:
        for path, file, title, desc, body, ph in PAGES:
            if lang != "en" and path not in TRANSLATED[lang]:
                continue
            active = "/services/" if path in ("/social-media/", "/websites/", "/ai/", "/digital-marketing/", "/graphic-design/") or path.startswith("/photography/") else path
            page = head(title, desc, path, lang) + "<!--UI-->" + (schema() if path == "/" else "") + "</head>\n<body id=\"top\">\n<a class=\"skip\" href=\"#main\">Skip to content</a>\n\n"
            if ph:
                body = body.replace("{PAGEHERO}", page_hero(*ph))
            body = body.replace("{HEADER}", header(active, path, lang)).replace("{CTA}", CTA)
            page += body + "\n" + FOOTER.replace("MAINVER", ver("assets/main.js"))
            page = localise_links(translate(fill_bindings(page, data[lang]), lang), lang).replace("<!--UI-->", ui_script(lang), 1)
            out = ROOT / (PREFIX[lang].strip("/") + "/" + file if PREFIX[lang] else file)
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_text(page, encoding="utf-8")
            urls.append(SITE + PREFIX[lang] + path)
            print("built", out.relative_to(ROOT))
    build_blog(urls)
    sitemap = ['<?xml version="1.0" encoding="UTF-8"?>',
               '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    sitemap += [f"  <url><loc>{u}</loc></url>" for u in urls]
    sitemap.append("</urlset>")
    (ROOT / "sitemap.xml").write_text("\n".join(sitemap) + "\n", encoding="utf-8")
    print("built sitemap.xml")


if __name__ == "__main__":
    build()
