# Project Architecture & Technical Report: Sportify Express 2027

**Project Title:** Sportify Express — 12-Station Cinematic Year-in-Review

**Organization:** The Sportify (Sports Society of IIT Madras BS)

**Target Experience:** A 2.5–3 minute, **100% autopilot, zero-scroll, AAA 3D cinematic web film** aboard the Indian Railways **Vande Bharat Express**, traversing 12 iconic Indian railway engineering marvels (January–December 2026) culminating in a **TTE ticket-check climax**, **personalized shareable ticket generation**, **2027 Express boarding**, and a **post-credit teaser**.

**Design Philosophy:** Movie-first, zero camera-control friction, optical drone motion, spatial audio-first pacing, and razor-sharp downloadable social media artifacts.

---

## 1. Executive Summary

Unlike traditional annual reports, Google Forms, or 2D scroll-linked websites, **Sportify Express 2027** treats a year-in-review as a **directed animated feature film running natively in the browser**.

Upon clicking a single entry button (`Board the Express`), the user loses all scrolling and camera controls. A deterministic **Master Director Engine** drives a high-detail 3D **Vande Bharat Express** and an independent **cinema-drone camera** along mathematical 3D splines through 12 distinct Indian landscapes—from the misty steel arch of the **Chenab Rail Bridge** in Kashmir to the sweeping S-curves of the **Konkan Railway / Western Ghats**.

Between stations, the experience showcases Sportify’s monthly milestones through cinematic lighting shifts and environmental storytelling. At station stops, the engine applies **slow-motion time dilation** (`timeScale: 0.25`) while sleek letterbox prompts collect the passenger's personal sports journey data. After Station 12 (December), the passenger steps onto **2026 Terminal Junction**, interacts with a **TTE (Travelling Ticket Examiner)**, prints a personalized **luxury Vande Bharat ticket**, stamps it for the **2027 Express**, watches a **movie credit roll + post-credit scene**, and exports a **1080×1920 Instagram Story PNG**.

---

## 2. Core Experience & Narrative Design

### 2.1 Zero-Scroll Autopilot Rules

* **No Scroll Listeners:** `window.scroll` and `OrbitControls` are completely disabled. The user cannot break framing, zoom out, or clip into terrain.
* **Single Entry Trigger:** Landing screen displays the live, misty Chenab bridge with distant Vande Bharat headlights and a single button: **`Board the Express (Sound Recommended)`**.
* **Time-Locked Director:** Every camera cut, tunnel exit, lighting shift, and audio swell is synchronized to a single master clock (`timeline.elapsed` in seconds).
* **Target Runtime:** **~165 seconds (2 min 45 sec)** of pure transit cinema + user pause time during quick station prompts.

### 2.2 The 12-Station Route (Jan–Dec 2026)

| Station | Month | Iconic Railway Backdrop | Drone Shot / Optical Motion | Society Highlight (In-Transit) | Passenger Prompt (Slow-Mo Stop) |
| --- | --- | --- | --- | --- | --- |
| **01** | **JAN** | **Chenab Rail Bridge** (J&K) | Left-to-right high wide sweep → under-arch swoop | New Year kickoff & 2026 Sportify vision | **Name** & **Age** |
| **02** | **FEB** | **Kalka–Shimla Hill Curves** | Overhead diagonal glide through pine mist | Winter tournaments & indoor clashes | **Gender** & **Boarding Year** (Year joined Sportify) |
| **03** | **MAR** | **Pamban Sea Bridge** (TN) | Low skimming ocean chase alongside waves | Spring athletics & track events | **Favorite Sport** |
| **04** | **APR** | **Thar Desert Viaduct** (RJ) | Golden-hour telephoto side-tracking pan | Summer league qualifiers & trials | **Number of Sports Played** |
| **05** | **MAY** | **Braganza Ghat / Dudhsagar** | Snake-curve orbit passing waterfall spray | Mid-year inter-house championships | **Sportify Events Participated In** (count) |
| **06** | **JUN** | **Konkan Railway** (MH) | Moody monsoon tunnel burst → cliffside flyby | Monsoon indoor games & fitness drives | **Have You Ever Won a Sportify Event?** (Yes / Not yet) |
| **07** | **JUL** | **Neral–Matheran / Western Ghats** | Low-angle foggy hairpin ascent | Team camps, strategy & workshops | **Previous Goals Achieved** (Slider: 0–100%) |
| **08** | **AUG** | **Bogibeel Bridge** (Assam) | Massive truss fly-through over Brahmaputra | Independence Day run & flagship cup | **Daily Sports Play Time** (mins/hrs) |
| **09** | **SEP** | **Araku Valley / Borra Caves** | High canyon dive → stone tunnel whip-pan | Freshers' welcome & rising talent | **Sportify Experience** (1-line memory / vibe tag) |
| **10** | **OCT** | **Himalayan Foothill Tunnels** | Dusk signal-light bokeh & warm cabin glow | Festive night tournaments | *Pure cinema breather — no prompt* |
| **11** | **NOV** | **Mumbai–Pune Express Ghat** | Dramatic "snake" S-curve FPV drone chase | Grand Finals & Trophy Month | **Rate Sportify (1–100)** (Speedometer dial) |
| **12** | **DEC** | **2026 Terminal Junction** | Smooth deceleration into sunlit glass station | Full 2026 recap & stat tally | **Choice:** *"Board the 2027 Express?"* |

### 2.3 The Climax: TTE Encounter, Ticket Printing & Post-Credit Scene

1. **Disembarkation:** The train brakes with a synthesized pneumatic hiss on Platform 2026. The camera pans to the passenger stepping out.
2. **TTE Dialogue:** A stylized 3D **TTE** (dark-blue coat, brass badge, clipboard) approaches:
* *"Heading to the 2027 Express? Platform 1 departs in 2 minutes."*
* *"Show me your 2027 Sportify Ticket first—print it at the kiosk."*


3. **Thermal Ticket Kiosk:** An animated luxury **IRCTC / Vande Bharat-inspired ticket** prints line-by-line with synthesized paper-feed SFX, populated with:
* **Auto-PNR:** `SPT-2027-XXXX` (deterministic hash of Name + Boarding Year).
* **Passenger Block:** Name, Age, Boarding Year (`Class of 20XX`).
* **Assigned Coach / Quota:** Logic-driven badge (e.g., `COACH: MVP` if winner, `COACH: GRINDER` if daily play time ≥ 60m, `COACH: ALL-ROUNDER` if sports played ≥ 3).
* **Journey Summary:** Favorite Sport, Events Played, Goals Achieved %, Sportify Rating (`/100`).


4. **Stamp Verification:** User taps **`Show Ticket to TTE`**. The TTE stamps **`APPROVED • 2027`** in glowing pink/gold ink with a heavy thud sound.
5. **Boarding 2027 & Post-Credit Scene:** The doors seal, the 2027 Vande Bharat accelerates into a sunrise horizon, movie credits roll (`Directed by The Sportify • Featuring [Name]`), followed by a 3-second glowing **2027 Trophy Teaser** and final **`Download PNG` / `Share Story (1080×1920)`** card.

---

## 3. Technical Stack & Engine Architecture

| Layer | Technology | Purpose |
| --- | --- | --- |
| **Build & Core** | **Vite + TypeScript + React** | Modular component structure, strict typing for station configs and passenger state. |
| **3D Engine** | **Three.js (WebGL2 / WebGPU-ready) + React Three Fiber (R3F)** | High-framerate hardware-accelerated 3D rendering with React scene orchestration. |
| **Post-Processing** | **`@react-three/postprocessing`** | **Bloom** (LED headlights, sun flare), **Depth of Field** (cinematic bokeh), **Vignette**, **Chromatic Aberration** (tunnel rush), **ACES Filmic Tone Mapping**. |
| **Rail & Camera Math** | **`THREE.CatmullRomCurve3` + GSAP** | Independent 3D splines for train movement and sweeping drone camera choreography. |
| **Shaders & World** | **Custom GLSL + `@react-three/drei`** | Animated water (Chenab/Pamban), volumetric-style drifting mist, HDRI sky transitions. |
| **Asset Pipeline** | **Blender → `.glb` + Draco/Meshopt + KTX2** | Compresses hero 3D models and PBR textures by 80–90% for fast mobile loading. |
| **Audio Engine** | **Howler.js + Web Audio API (Spatial)** | Crossfading ambient stems (gorge wind, monsoon rain, rail clatter, Doppler horn, orchestral score). |
| **UI & Ticket Export** | **Framer Motion + Offscreen HTML5 Canvas + SVG** | Crisp letterbox HUD, 12-stop route rail, speedometer dial, and razor-sharp **1080×1920** PNG/Story generator. |
| **Optional Persistence** | **Google Apps Script Web App / Supabase** | Silent single `POST` at Station 12 if Sportify wants to store anonymous feedback/ratings without exposing credentials. |

---

## 4. 3D Asset & Performance Strategy

### 4.1 Asset Classification

* **Hero Models (Authored in Blender → Draco `.glb`):**
* **Vande Bharat Express** (aerodynamic nose, saffron/blue livery, tinted glass, glowing headlights, pantograph, articulated bogies).
* **Iconic Bridge Structures** (Chenab steel arch, Pamban truss span, Bogibeel double-deck).
* **Climax Set** (2026 glass station canopy, TTE character mesh, ticket printing kiosk).


* **World Scale (`THREE.InstancedMesh`):**
* Pine trees, cliffs, boulders, electric catenary poles, and monsoon raindrops batched into **single draw calls** so thousands of objects render smoothly.


* **Vector / SVG Assets:**
* Reserved strictly for crisp 2D overlays: the 12-station route rail, speedometer dial, TTE speech bubbles, IRCTC-inspired ticket frame, and stamps.



### 4.2 Performance & Streaming Architecture

1. **Tunnel-Masked Streaming:** Only **Station 1** loads initially behind the entry curtain. Stations `N+1` and `N+2` preload silently in the background. Dark 1.5-second **tunnel transitions** mask GPU scene swaps and dispose of previous biome geometry/textures.
2. **Adaptive Quality Tiering:** Measures frame gap during the first 2 seconds:
* **Tier High (Desktop / Flagship Phone):** Full DPR, Bloom + DoF, dense instanced foliage, dynamic shadows, animated water shader.
* **Tier Medium/Low (Budget Mobile):** Caps DPR at `1.25`, disables DoF, reduces particle counts, uses specular cubemap water—maintaining smooth 60fps.


3. **Aspect-Safe Dynamic FOV:** Automatically adjusts `camera.fov` based on viewport aspect ratio so left-to-right drone sweeps stay dramatically framed on both mobile portrait and desktop widescreen.

---

## 5. Recommended Directory Structure

```text
sportify-express-2027/
├── public/
│   ├── models/              # Draco-compressed .glb (vande_bharat.glb, chenab_arch.glb, tte.glb)
│   ├── hdri/                # Compressed sky lighting (dawn.hdr, monsoon.hdr, sunset.hdr)
│   ├── textures/            # KTX2 PBR maps (steel, granite, wet_rock, foliage)
│   └── audio/               # Seamless stems (rail_hum.mp3, wind.mp3, rain.mp3, horn.mp3, score.mp3)
├── src/
│   ├── data/
│   │   └── stations.json    # All 12 months: biome ID, splines, durations, copy, question schema
│   ├── state/
│   │   └── useJourneyStore.ts # Zustand store for passenger answers, timeline clock, audio mute
│   ├── engine/
│   │   ├── SceneManager.tsx # R3F Canvas, ACES Filmic tone mapping, adaptive quality scaler
│   │   ├── Director.ts      # Master zero-scroll clock, slow-mo timeScale dilation, tunnel swaps
│   │   ├── SplineRail.ts    # CatmullRomCurve3 train + camera path generator
│   │   ├── PostFX.tsx       # Bloom, DepthOfField, Vignette, ChromaticAberration
│   │   └── AudioEngine.ts   # Multi-stem spatial crossfader synced to biome transitions
│   ├── biomes/
│   │   ├── ChenabBridge.tsx # Station 01
│   │   ├── KonkanGhat.tsx   # Station 06
│   │   └── Terminal2026.tsx # Station 12 + TTE encounter + 2027 Train
│   ├── ui/
│   │   ├── EntryOverlay.tsx # Minimal "Board the Express" trigger
│   │   ├── LetterboxHUD.tsx # Floating movie-style prompt card during slow-mo
│   │   ├── StationRail.tsx  # Top 12-month progress track
│   │   ├── TicketPrinter.tsx# Thermal print animation + 1080x1920 Canvas exporter
│   │   └── CreditsRoll.tsx  # 2027 boarding credits + post-credit teaser
│   └── App.tsx
├── index.html
├── package.json
└── vite.config.ts

```

---

## 6. Data Schema: `stations.json`

Each station is completely data-driven so the entire experience can be reused for **2028** simply by updating JSON:

```json
{
  "id": 1,
  "month": "JAN",
  "biome": "chenab_bridge",
  "title": "Chenab Rail Bridge",
  "location": "Jammu & Kashmir",
  "durationSec": 14,
  "slowMoAt": 0.65,
  "highlight": "2026 Kickoff • New Year Vision",
  "audioStem": "wind_gorge",
  "cameraFov": [42, 38],
  "trainPoints": [[0, 12, -80], [0, 12, 0], [0, 12, 80]],
  "cameraPoints": [[-45, 22, -30], [-18, 6, 15], [30, 14, 45]],
  "prompts": [
    { "key": "name", "type": "text", "label": "Passenger Name", "required": true },
    { "key": "age", "type": "number", "label": "Age", "min": 14, "max": 80 }
  ]
}

```

---

## 7. Development Roadmap & Milestones

| Phase | Deliverable | Key Acceptance Criteria |
| --- | --- | --- |
| **Milestone 1: Vertical Slice** | Station 01 (**Chenab Rail Bridge**) | Vite + R3F scene running with Vande Bharat spline, autopilot left-to-right drone sweep, morning mist, Bloom/DoF, spatial wind + horn audio, and Name/Age slow-mo prompt. Locked 60fps on desktop & mid-range mobile. |
| **Milestone 2: Tunnel Pipeline & 3 Hero Biomes** | Stations 01, 06 (**Konkan Monsoon**), 12 (**Terminal**) | Seamless dark tunnel scene swapper, dynamic audio crossfading (wind → rain → station chime), adaptive quality tiering verified. |
| **Milestone 3: Climax & Ticket Engine** | TTE Encounter + Ticket Exporter | Animated TTE dialogue, thermal ticket printer with Web Audio SFX, **1080×1920 PNG / IG Story export**, `COACH` badge logic, credit roll, and post-credit teaser. |
| **Milestone 4: Full 12-Station Rollout** | All 12 Months (`stations.json`) | All 12 biomes populated, full orchestral score beat-synced to tunnel exits, optional Google Sheet/Supabase submission webhook, final mobile share testing. |