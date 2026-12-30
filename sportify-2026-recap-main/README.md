# Sportify 2026 Recap

Interactive 2D animated parallax railway journey across 12 iconic Indian stops celebrating 2026 with **Sportify • IIT Madras BS Official Sports Society**.

## Tech Stack
- **Vite 6** + **React 19** + **TypeScript** (strict mode)
- Pure **2D SVG + CSS + Canvas** particles + **Framer Motion** (zero WebGL / Three.js runtime usage)
- **Zustand** state management + procedural **Web Audio API** train soundscape
- Recorded **MP3 voice clips** (`public/media/`) with automatic Web Speech API fallback
- Interactive **2027 Boarding Pass** with 5 live themes, `1080×1920` PNG story export, Web Share API, and print/PDF stylesheet

## Local Development
```bash
npm ci
npm run dev
```

## Production Build
```bash
npm run build
npm run preview
```

## Assets Included
- `public/sportify-official-logo.png` — Official **Sportify** emblem
- `public/jan/`–`public/dec/` — Month-wise event banners & posters
- `public/Station background music/` — 12 city-matched looping background tracks
- `public/media/` — 24 recorded MP3 voice clips (`intro-welcome.mp3`, `q-01-jan.mp3`–`q-11-nov.mp3`, `nov-roast-1.mp3`–`nov-roast-4.mp3`, `tte-greet.mp3`, `tte-ask.mp3`, `tte-no-1.mp3`–`tte-no-5.mp3`, `tte-yes.mp3`)

## Deploy on Vercel
1. Push this `Sportify` directory to a GitHub/GitLab/Bitbucket repository.
2. Import the repository in [Vercel](https://vercel.com/new).
3. If pushing the parent repository, set **Root Directory** to `Sportify`.
4. Vercel automatically detects `vercel.json`:
   - **Framework Preset:** Vite
   - **Install Command:** `npm ci`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
5. Click **Deploy**. No environment variables are required.

## Credits
- **Official Sports Society:** Sportify • IIT Madras BS Official Sports Society
- **Secretary:** Anshul Sati
- **Deputy Secretary:** Satveer Singh
- **Developer:** Nikhil Kumar Shah
- **2027 Boarding Pass card design adapted from:** [Uiverse.io by zeeshan_2112](https://uiverse.io/zeeshan_2112/shy-rattlesnake-3) (MIT License, Copyright (c) zeeshan_2112 / zeeshan khan)
