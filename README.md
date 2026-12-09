# NEGO Technologies website

Static multi-page site for https://negotechnologies.co.tz, hosted on Cloudflare (Workers static assets).

- Edit content: https://app.pagescms.org → sign in with GitHub → this repository → "Website content".
- Content file: `content/site.json` (all text, services, packages, projects, contact details).
- Uploaded photos and PDFs: `uploads/`.
- Pages: `index.html`, `services/`, `social-media/`, `work/`, `training/`, `about/`, `contact/`.
  They are generated from one shared header and footer by `python3 _build/build.py`.
  Edit `_build/build.py` for page structure, then run it; do not edit the generated HTML by hand.
- Design: `assets/style.css`. Behaviour: `assets/main.js`.
