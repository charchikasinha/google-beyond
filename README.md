# Google Visitor Experience — Gradient Canopy (3D Virtual Tour)

**Live Demo:** https://charchikasinha.github.io/google-beyond/

An interactive 3D web experience recreating the **Google Visitor Experience at Gradient Canopy** (Mountain View, CA), built with React, Three.js, React Three Fiber, Drei, and Zustand.

100% client-side static app — works out of the box on **GitHub Pages**, **Netlify**, **Vercel**, and **Cloudflare Pages** with zero backend or installation required.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Production Build

```bash
npm run build
npm run preview
```

The static production bundle is emitted to `dist/` using relative asset paths (`base: './'`), so it works cleanly at any domain root or repository subpath.

## 1-Step Static Deployment

### GitHub Pages (Automatic)
1. Push this repository to GitHub on the `main` branch.
2. In **Settings → Pages**, set **Source** to **GitHub Actions**.
3. The included `.github/workflows/deploy.yml` workflow will automatically build and publish `dist/` to `https://<username>.github.io/<repo>/`.

### Netlify
- **CLI**: `npx netlify-cli deploy --prod --dir=dist` (after `npm run build`), or
- **Dashboard**: Connect your repo with Build Command `npm run build` and Publish Directory `dist`.

### Vercel
- **CLI**: `npx vercel --prod`, or
- **Dashboard**: Import your repo (Vite is auto-detected; Output Directory `dist`).

### Cloudflare Pages
- Connect your repo with Build Command `npm run build` and Build Output Directory `dist`.
