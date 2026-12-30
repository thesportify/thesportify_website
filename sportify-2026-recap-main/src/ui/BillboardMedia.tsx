import { useEffect, useState, type CSSProperties, type MutableRefObject } from 'react';
import {
  BILLBOARD_DESIGNS,
  MONTH_BILLBOARDS,
  OFFICIAL_LOGO,
  type BillboardDesign,
  type MonthCode,
} from '../data/billboards';
import {
  MONTH_GALLERY,
  type CuratedMediaItem,
  type LegParadeSchedule,
  type MonthMediaSlide,
} from '../data/monthGallery';

export interface BoardCopy {
  tag: string;
  headline: string;
  sub: string;
}

export interface TracksideBillboardProps {
  month: MonthCode;
  variant?: 0 | 1;
  tagOverride?: string;
  headlineOverride?: string;
  subOverride?: string;
}

/**
 * Monotonic gentle S-curve easing that slows horizontal glide smoothly across
 * the center reading zone (~0.62x speed dead center) and enters/exits briskly
 * off-screen — zero pauses, zero jerks, effortlessly readable posters!
 */
function gentleCenterEase(u: number): number {
  const c = u - 0.5;
  return u + 0.38 * (4 * c * c * c - c);
}

/**
 * Drives every banner/poster node in a month's trackside parade in one straight line
 * using subpixel-smooth pixel `translate3d` (never discrete `0.1vw` jumps!) and
 * `visibility: hidden` culling so even 9-poster months (SEP) glide flicker-free at 60fps.
 */
export function updateBillboardParade(
  refs: (HTMLDivElement | null)[],
  t: number,
  schedule: LegParadeSchedule,
): void {
  const { s1End, offsets, passSec } = schedule;
  const spanPx = (typeof window !== 'undefined' ? window.innerWidth : 1280) * 1.36;
  for (let i = 0; i < refs.length; i++) {
    const el = refs[i];
    if (!el) continue;
    const u = (t - (s1End + offsets[i])) / passSec;
    if (u > -0.06 && u < 1.06) {
      const eased = gentleCenterEase(u);
      const xPx = (0.5 - eased) * spanPx;
      el.style.transform = `translate3d(${xPx.toFixed(2)}px, 0, 0)`;
      if (el.dataset.vis !== '1') {
        el.dataset.vis = '1';
        el.style.opacity = '1';
        el.style.visibility = 'visible';
      }
    } else if (el.dataset.vis !== '0') {
      el.dataset.vis = '0';
      el.style.opacity = '0';
      el.style.visibility = 'hidden';
    }
  }
}

/**
 * Renders every single banner and poster of a month as its own full-size trackside
 * billboard or backlit Citylight poster totem arranged sequentially along the track.
 */
export function BillboardParade({
  month,
  schedule,
  boardRefs,
  firstBoard,
  secondBoard,
  top = '34%',
  zIndex = 2,
}: {
  month: MonthCode;
  schedule: LegParadeSchedule;
  boardRefs: MutableRefObject<(HTMLDivElement | null)[]>;
  firstBoard: BoardCopy;
  secondBoard: BoardCopy;
  top?: string;
  width?: string;
  zIndex?: number;
}) {
  const d = BILLBOARD_DESIGNS[month];
  const { slides } = schedule;

  return (
    <>
      {slides.map((slide, idx) => {
        // Always prioritize each slide's own artwork-verified caption from MONTH_GALLERY!
        const copy: BoardCopy = {
          tag: slide.tag || (idx === 0 ? firstBoard.tag : idx === 1 ? secondBoard.tag : d.tag),
          headline: slide.headline || (idx === 0 ? firstBoard.headline : idx === 1 ? secondBoard.headline : d.headline),
          sub: slide.sub || (idx === 0 ? firstBoard.sub : idx === 1 ? secondBoard.sub : d.sub),
        };
        return (
          <div
            key={slide.key}
            ref={(el) => {
              boardRefs.current[idx] = el;
            }}
            data-vis="0"
            className="bb-parade-slot"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top,
              height: 0,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              opacity: 0,
              visibility: 'hidden',
              pointerEvents: 'none',
              willChange: 'transform',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              zIndex,
            }}
          >
            <TracksideSlide d={d} month={month} slide={slide} copy={copy} />
          </div>
        );
      })}
    </>
  );
}

function TracksideSlide({
  d,
  month,
  slide,
  copy,
}: {
  d: BillboardDesign;
  month: MonthCode;
  slide: MonthMediaSlide;
  copy: BoardCopy;
}) {
  const counterLabel = slide.total > 1 ? `${slide.index} / ${slide.total}` : undefined;
  const tiltSign: 1 | -1 = slide.index % 2 === 1 ? -1 : 1;
  const staggerShift = ((slide.index % 3) - 1) * 14; // -14px, 0px, +14px organic roadside rhythm

  if (slide.kind === 'banner' && slide.src && slide.ratio) {
    return (
      <BannerBillboard
        d={d}
        src={slide.src}
        ratio={slide.ratio}
        tag={copy.tag}
        headline={copy.headline}
        sub={copy.sub}
        counterLabel={counterLabel}
      />
    );
  }

  if (slide.kind === 'poster' && slide.src && slide.ratio) {
    return (
      <PosterTotem
        d={d}
        poster={{ src: slide.src, ratio: slide.ratio, tag: copy.tag, headline: copy.headline, sub: copy.sub }}
        counterLabel={counterLabel}
        tag={copy.tag}
        headline={copy.headline}
        sub={copy.sub}
        tiltSign={tiltSign}
        yShiftPx={staggerShift}
      />
    );
  }

  return (
    <EditorialStatPlaque
      d={d}
      month={month}
      tag={copy.tag}
      headline={copy.headline}
      sub={copy.sub}
      counterLabel={counterLabel}
    />
  );
}

/**
 * Legacy single-board wrapper (kept for compatibility outside the parade track).
 */
export function TracksideBillboard({
  month,
  variant = 0,
  tagOverride,
  headlineOverride,
  subOverride,
}: TracksideBillboardProps) {
  const d = BILLBOARD_DESIGNS[month];
  const gallery = MONTH_GALLERY[month];
  const copy: BoardCopy = {
    tag: tagOverride ?? d.tag,
    headline: headlineOverride ?? d.headline,
    sub: subOverride ?? d.sub,
  };
  const isBoard1 = variant === 0;

  if (isBoard1 && gallery.banner && gallery.bannerRatio) {
    return (
      <BannerBillboard
        d={d}
        src={gallery.banner}
        ratio={gallery.bannerRatio}
        tag={copy.tag}
        headline={copy.headline}
        sub={copy.sub}
      />
    );
  }

  if (!isBoard1 && gallery.extraBanners && gallery.extraBanners.length > 0) {
    const b = gallery.extraBanners[0];
    return (
      <BannerBillboard
        d={d}
        src={b.src}
        ratio={b.ratio}
        tag={copy.tag}
        headline={copy.headline}
        sub={copy.sub}
      />
    );
  }

  const chosenPoster: CuratedMediaItem | undefined = gallery.banner
    ? gallery.posterItems[0]
    : isBoard1
      ? gallery.posterItems[0]
      : gallery.posterItems[1];

  if (!chosenPoster) {
    return (
      <EditorialStatPlaque
        d={d}
        month={month}
        tag={copy.tag}
        headline={copy.headline}
        sub={copy.sub}
      />
    );
  }

  return (
    <PosterTotem
      d={d}
      poster={chosenPoster}
      tag={copy.tag}
      headline={copy.headline}
      sub={copy.sub}
      tiltSign={isBoard1 ? -1 : 1}
    />
  );
}

/* =========================== FULL-BLEED HIGHWAY BILLBOARD (BANNERS) =========================== */

function BannerBillboard({
  d,
  src,
  ratio,
  tag,
  headline,
  sub,
  counterLabel,
}: {
  d: BillboardDesign;
  src: string;
  ratio: number;
  tag: string;
  headline: string;
  sub: string;
  counterLabel?: string;
}) {
  const isRibbon = ratio >= 3.2;
  const maxWidth = isRibbon ? 'min(620px, 88vw)' : 'min(480px, 82vw)';
  const idealW = Math.round((isRibbon ? 138 : 232) * ratio);
  const radius = d.style === 'neonArcade' || d.style === 'festivalLed' ? 11 : 7;

  return (
    <div
      className="bb-shell bb-banner-shell"
      style={{
        position: 'relative',
        width: 'fit-content',
        maxWidth,
        margin: '0 auto',
        transform: `translate3d(0, ${Math.round(d.yShiftPx * 0.45)}px, 0)`,
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
      }}
    >
      {/* Twin structural steel gantry posts grounded into terrain */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: '16%',
          top: '96%',
          width: 11,
          height: '62vh',
          background: `linear-gradient(90deg, #141922, ${d.postColor}, #141922)`,
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          right: '16%',
          top: '96%',
          width: 11,
          height: '62vh',
          background: `linear-gradient(90deg, #141922, ${d.postColor}, #141922)`,
        }}
      />

      {/* Overhead subtle floodlight lamps */}
      <div
        aria-hidden="true"
        style={{
          display: 'flex',
          justifyContent: 'space-around',
          padding: '0 14%',
          marginBottom: -2,
        }}
      >
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            style={{
              width: 24,
              height: 5,
              borderRadius: '3px 3px 0 0',
              background: '#ffe6ad',
              boxShadow: '0 4px 16px 4px rgba(255,216,128,0.34)',
            }}
          />
        ))}
      </div>

      {/* Official circular Sportify emblem crest */}
      <EmblemCrest accent={d.accent} size={42} />

      {/* Full-bleed edge-to-edge hoarding panel locked to the banner's exact aspect ratio */}
      <div
        className={isRibbon ? 'bb-banner-card bb-banner-card-ribbon' : 'bb-banner-card bb-banner-card-standard'}
        style={{
          background: d.cardBg,
          borderRadius: radius,
          border: `2.5px solid ${d.accent}`,
          boxShadow: '0 16px 40px rgba(0,0,0,0.58), inset 0 1px 0 rgba(255,255,255,0.18)',
          overflow: 'hidden',
        }}
      >
        <div
          className={isRibbon ? 'bb-banner-media bb-banner-ribbon' : 'bb-banner-media'}
          style={{
            width: `min(${idealW}px, ${isRibbon ? '86vw' : '80vw'})`,
            aspectRatio: `${ratio}`,
            maxWidth: '100%',
            background: d.bannerBg,
            position: 'relative',
            overflow: 'hidden',
            flexShrink: 0,
          }}
        >
          <ResilientImage
            src={src}
            alt={`${headline} banner`}
            accent={d.accent}
            headline={headline}
            priority={counterLabel?.startsWith('1 /') || counterLabel?.startsWith('2 /') ? 'high' : 'auto'}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              display: 'block',
            }}
          />
        </div>

        {/* Sleek single-line editorial footer bar locked strictly to the banner width (ZERO dark side gap!) */}
        <div
          className="bb-caption-bar"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            padding: '6px 10px 6px',
            borderTop: `1.5px solid ${d.accent}`,
            background: d.cardBg,
            contain: 'inline-size',
          }}
        >
          <div
            className="bb-banner-caption-inner"
            style={{ display: 'flex', alignItems: 'baseline', gap: 6, minWidth: 0, flex: '1 1 auto' }}
          >
            <span
              className="font-mono bb-banner-tag"
              style={{
                fontSize: 'clamp(7px, 0.8vw, 8.5px)',
                fontWeight: 700,
                letterSpacing: '0.1em',
                color: d.accent,
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              {tag}
            </span>
            <span
              className="font-display bb-banner-headline"
              style={{
                fontSize: 'clamp(13px, 1.65vw, 16.5px)',
                color: d.fg,
                letterSpacing: '0.03em',
                lineHeight: 1.05,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {headline}
            </span>
          </div>
          {ratio >= 3.2 && (
            <span
              className="bb-sub-text"
              style={{
                fontSize: 'clamp(10px, 1.15vw, 11.5px)',
                color: d.subFg,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                maxWidth: '30%',
                flexShrink: 0,
              }}
            >
              {sub}
            </span>
          )}
          {counterLabel && (
            <span
              className="font-mono"
              style={{
                fontSize: 8,
                fontWeight: 700,
                padding: '1px 6px',
                borderRadius: 999,
                border: `1px solid ${d.accent}`,
                color: d.fg,
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              {counterLabel}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/* =========================== BACKLIT CITYLIGHT POSTER TOTEM (SINGLE HERO POSTER PER BILLBOARD) =========================== */

function PosterTotem({
  d,
  poster,
  counterLabel,
  tag,
  headline,
  sub,
  tiltSign,
  yShiftPx = 0,
}: {
  d: BillboardDesign;
  poster: CuratedMediaItem;
  counterLabel?: string;
  tag: string;
  headline: string;
  sub: string;
  tiltSign: 1 | -1;
  yShiftPx?: number;
}) {
  return (
    <div
      className="bb-shell bb-poster-shell"
      style={{
        position: 'relative',
        margin: '0 auto',
        display: 'flex',
        justifyContent: 'center',
        transform: `translate3d(0, ${Math.round(yShiftPx)}px, 0)`,
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
      }}
    >
      {/* Sleek single pedestal pole grounded into terrain */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: '50%',
          top: '96%',
          transform: 'translateX(-50%)',
          width: 14,
          height: '62vh',
          background: `linear-gradient(90deg, #10151e, ${d.postColor}, #10151e)`,
        }}
      />

      {/* Main backlit exhibition frame: vertical on desktop/portrait, split side-plaque on landscape phones! */}
      <div
        className="bb-poster-card"
        style={{
          position: 'relative',
          zIndex: 2,
          background: d.cardBg,
          borderRadius: 9,
          border: `2.5px solid ${d.accent}`,
          boxShadow: `0 18px 42px rgba(0,0,0,0.64), 0 0 0 1px rgba(255,255,255,0.14)`,
          overflow: 'visible',
        }}
      >
        <EmblemCrest accent={d.accent} size={38} />

        {/* Full-bleed edge-to-edge poster matched precisely to its natural aspect ratio (never cropped!) */}
        <div
          className="bb-poster-media"
          style={{
            aspectRatio: `${poster.ratio}`,
            overflow: 'hidden',
            background: '#0b101c',
            flexShrink: 0,
          }}
        >
          <ResilientImage
            src={poster.src}
            alt={`${headline} poster ${counterLabel ?? ''}`.trim()}
            accent={d.accent}
            headline={headline}
            priority={counterLabel?.startsWith('1 /') || counterLabel?.startsWith('2 /') ? 'high' : 'auto'}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              display: 'block',
            }}
          />
        </div>

        {/* Crisp museum-grade caption plaque */}
        <div
          className="bb-poster-meta"
          style={{
            padding: '7px 11px 8px',
            background: d.cardBg,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 2,
            minWidth: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <span
              className="font-mono"
              style={{
                fontSize: 8.5,
                fontWeight: 700,
                letterSpacing: '0.16em',
                color: d.accent,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {tag}
            </span>
            {counterLabel && (
              <span
                className="font-mono"
                style={{
                  fontSize: 8,
                  fontWeight: 700,
                  padding: '1px 6px',
                  borderRadius: 999,
                  border: `1px solid ${d.accent}`,
                  color: d.fg,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                {counterLabel}
              </span>
            )}
          </div>
          <div
            className="font-display"
            style={{
              fontSize: 'clamp(15px, 1.9vw, 19px)',
              color: d.fg,
              letterSpacing: '0.04em',
              lineHeight: 1.04,
            }}
          >
            {headline}
          </div>
          <div
            style={{
              fontSize: 'clamp(10px, 1.1vw, 11.5px)',
              color: d.subFg,
              lineHeight: 1.2,
            }}
          >
            {sub}
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================== EDITORIAL STAT PLAQUE (APR BOARD 2 — SINGLE-POSTER MONTH) =========================== */

function EditorialStatPlaque({
  d,
  month,
  tag,
  headline,
  sub,
  counterLabel,
}: {
  d: BillboardDesign;
  month: MonthCode;
  tag: string;
  headline: string;
  sub: string;
  counterLabel?: string;
}) {
  return (
    <div
      className="bb-shell bb-banner-shell"
      style={{
        position: 'relative',
        width: 'min(420px, 80vw)',
        margin: '0 auto',
        transform: `translate3d(0, ${Math.round(d.altYShiftPx * 0.4)}px, 0)`,
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: '50%',
          top: '96%',
          transform: 'translateX(-50%)',
          width: 16,
          height: '62vh',
          background: d.postColor,
        }}
      />
      <EmblemCrest accent={d.accent} size={40} />
      <div
        style={{
          background: d.cardBg,
          border: `2.5px solid ${d.accent}`,
          borderRadius: 9,
          padding: '18px 22px',
          boxShadow: '0 16px 38px rgba(0,0,0,0.58)',
          textAlign: 'left',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            marginBottom: 4,
          }}
        >
          <span
            className="font-mono"
            style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.2em', color: d.accent }}
          >
            {tag} • {month} 2026
          </span>
          {counterLabel && (
            <span
              className="font-mono"
              style={{
                fontSize: 8,
                fontWeight: 700,
                padding: '1px 6px',
                borderRadius: 999,
                border: `1px solid ${d.accent}`,
                color: d.fg,
                whiteSpace: 'nowrap',
              }}
            >
              {counterLabel}
            </span>
          )}
        </div>
        <div
          className="font-display"
          style={{ fontSize: 'clamp(22px, 3.6vw, 34px)', color: d.fg, letterSpacing: '0.05em', lineHeight: 1.0 }}
        >
          {headline}
        </div>
        <div style={{ fontSize: 13.5, color: d.subFg, marginTop: 6, lineHeight: 1.3 }}>
          {sub}
        </div>
      </div>
    </div>
  );
}

function EmblemCrest({ accent, size }: { accent: string; size: number }) {
  return (
    <div
      className="bb-emblem-crest"
      aria-hidden="true"
      style={{
        position: 'absolute',
        right: -Math.round(size * 0.32),
        top: -Math.round(size * 0.36),
        width: size,
        height: size,
        borderRadius: '50%',
        background: '#0b101d',
        border: `2px solid ${accent}`,
        padding: 2,
        boxShadow: '0 6px 14px rgba(0,0,0,0.62)',
        zIndex: 5,
        overflow: 'hidden',
      }}
    >
      <img
        src={OFFICIAL_LOGO}
        alt=""
        style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
      />
    </div>
  );
}

/**
 * Resilient low-network image loader:
 * - Shows a subtle branded dark-slate frame immediately (never a blank black box).
 * - Automatically retries dropped packets up to 3 times with backoff.
 * - Falls back gracefully to the Sportify crest + headline if completely offline.
 */
function ResilientImage({
  src,
  alt,
  accent,
  headline,
  priority = 'auto',
  style,
}: {
  src: string;
  alt: string;
  accent: string;
  headline: string;
  priority?: 'high' | 'auto';
  style: CSSProperties;
}) {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setAttempt(0);
    setLoaded(false);
    setFailed(false);
  }, [src]);

  const effectiveSrc = attempt === 0 ? src : `${src}?r=${attempt}`;

  if (failed) {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          padding: 12,
          background: 'linear-gradient(135deg, #10182b 0%, #090d1a 100%)',
          textAlign: 'center',
        }}
      >
        <img src={OFFICIAL_LOGO} alt="" style={{ width: 42, height: 42, objectFit: 'contain', opacity: 0.9 }} />
        <span className="font-display" style={{ fontSize: 13, color: accent, letterSpacing: '0.06em' }}>
          {headline}
        </span>
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', background: '#0b101c' }}>
      {!loaded && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(135deg, #121a2d 0%, #090d18 100%)',
          }}
        >
          <img src={OFFICIAL_LOGO} alt="" style={{ width: 32, height: 32, objectFit: 'contain', opacity: 0.28 }} />
        </div>
      )}
      <img
        src={effectiveSrc}
        alt={alt}
        loading="eager"
        decoding="async"
        fetchPriority={priority}
        onLoad={() => setLoaded(true)}
        onError={() => {
          if (attempt < 3) {
            const delay = (attempt + 1) * 900;
            window.setTimeout(() => setAttempt((a) => a + 1), delay);
          } else {
            setFailed(true);
          }
        }}
        style={{
          ...style,
          opacity: loaded ? 1 : 0,
          transition: 'opacity 0.2s ease',
        }}
      />
    </div>
  );
}

/** Legacy compatibility wrapper in case anything still imports BillboardMedia. */
export function BillboardMedia({ month, accent }: { month: MonthCode; accent?: string }) {
  return (
    <img
      src={MONTH_GALLERY[month].banner ?? MONTH_BILLBOARDS[month]}
      alt={`${month} 2026 Sportify banner`}
      style={{
        width: 'clamp(96px, 16vw, 152px)',
        height: 'auto',
        objectFit: 'contain',
        borderRadius: 6,
        border: `2px solid ${accent ?? '#ff944d'}`,
        background: '#0c1226',
        display: 'block',
      }}
    />
  );
}
