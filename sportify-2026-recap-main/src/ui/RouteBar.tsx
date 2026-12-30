import { Maximize2, Minimize2, RotateCw, Volume2, VolumeX } from 'lucide-react';
import type { Station2DConfig } from '../types/scene2d';
import { useJourneyStore } from '../state/useJourneyStore';
import { trainAudio } from '../audio/TrainAudioEngine';
import { voiceEngine } from '../audio/VoiceEngine';
import { stationMusic } from '../audio/StationMusicEngine';
import { audioEngine } from '../engine/AudioEngine';
import { useFullscreenRotate } from '../hooks/useFullscreenRotate';
import './RouteBar.css';

export interface RouteBarProps {
  stations: readonly Station2DConfig[];
  speedKmph: number;
}

/**
 * Handcrafted antique-brass & brushed dark-slate railway instrument HUD bar.
 * Left: Indian Railways enamel station crest + glowing month label.
 * Center: Twin steel rails + sleepers + 12 brass nodes + live Vande Bharat marker.
 * Right: 3-digit split-flap mechanical speedometer + Fullscreen/Rotate & Mute buttons.
 */
export function RouteBar({ stations, speedKmph }: RouteBarProps) {
  const index = useJourneyStore((s) => s.currentStationIndex);
  const isMuted = useJourneyStore((s) => s.isMuted);
  const toggleMute = useJourneyStore((s) => s.toggleMute);
  const { isFullscreen, isPortrait, isTouchMobile, toggleFullscreenRotate } = useFullscreenRotate();
  const station = stations[index];

  const handleToggleMute = () => {
    const next = !isMuted;
    trainAudio.unlock();
    trainAudio.setMuted(next);
    voiceEngine.setMuted(next);
    stationMusic.setMuted(next);
    audioEngine.unlock();
    audioEngine.setMuted(next);
    toggleMute();
  };

  if (!station) return null;

  const totalSegments = Math.max(1, stations.length - 1);
  const basePct = (Math.min(index, totalSegments) / totalSegments) * 100;
  // Slightly advance the miniature locomotive along the active track segment when moving
  const movingNudge = speedKmph > 8 && index < totalSegments ? 4.2 : 0;
  const trainLeftPct = Math.min(97, basePct + (index === 0 ? 4.2 : movingNudge));
  const clampedSpeed = Math.max(0, Math.min(999, Math.round(speedKmph)));
  const digits = String(clampedSpeed).padStart(3, '0').split('');
  const isMoving = clampedSpeed > 10;
  const codeFontSize = station.stationCode.length >= 5 ? 11.5 : station.stationCode.length === 4 ? 13 : 15;

  return (
    <header className="rb-header no-print">
      <div className="rb-frame">
        {/* Four outer corner brass rivets */}
        <span aria-hidden="true" className="rb-rivet rb-rivet-tl" />
        <span aria-hidden="true" className="rb-rivet rb-rivet-bl" />
        <span aria-hidden="true" className="rb-rivet rb-rivet-tr" />
        <span aria-hidden="true" className="rb-rivet rb-rivet-br" />

        <div className="rb-body">
          {/* LEFT: Ornate Brass-and-Enamel Station Crest + Month */}
          <div className="rb-left">
            <svg
              viewBox="0 0 88 46"
              className="rb-crest"
              role="img"
              aria-label={`Station code ${station.stationCode}`}
            >
              <defs>
                <linearGradient id="rb-brass-rim" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f0cf88" />
                  <stop offset="48%" stopColor="#b9904c" />
                  <stop offset="100%" stopColor="#6c5024" />
                </linearGradient>
                <linearGradient id="rb-saffron-enamel" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f27a2d" />
                  <stop offset="55%" stopColor="#d9621f" />
                  <stop offset="100%" stopColor="#9d3f0d" />
                </linearGradient>
                <linearGradient id="rb-crest-core" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#263340" />
                  <stop offset="55%" stopColor="#161f29" />
                  <stop offset="100%" stopColor="#10171f" />
                </linearGradient>
              </defs>

              {/* Ornate upper & lower saffron enamel crown tabs */}
              <path
                d="M23 13 C26 3, 62 3, 65 13 Z"
                fill="url(#rb-saffron-enamel)"
                stroke="url(#rb-brass-rim)"
                strokeWidth="2"
              />
              <path
                d="M23 33 C26 43, 62 43, 65 33 Z"
                fill="url(#rb-saffron-enamel)"
                stroke="url(#rb-brass-rim)"
                strokeWidth="2"
              />

              {/* Outer beveled brass shield plaque */}
              <path
                d="M12 12 H76 C80 12, 83 18, 83 23 C83 28, 80 34, 76 34 H12 C8 34, 5 28, 5 23 C5 18, 8 12, 12 12 Z"
                fill="url(#rb-brass-rim)"
                stroke="#3d2c12"
                strokeWidth="1.2"
              />
              {/* Dark slate enameled inner plate */}
              <path
                d="M14 14.5 H74 C77.5 14.5, 80 19.2, 80 23 C80 26.8, 77.5 31.5, 74 31.5 H14 C10.5 31.5, 8 26.8, 8 23 C8 19.2, 10.5 14.5, 14 14.5 Z"
                fill="url(#rb-crest-core)"
                stroke="#7a5d2e"
                strokeWidth="1"
              />

              {/* Subtle side brass rivets */}
              <circle cx="13" cy="23" r="1.4" fill="#e7c682" />
              <circle cx="75" cy="23" r="1.4" fill="#e7c682" />

              {/* Bold station code */}
              <text
                x="44"
                y="23.8"
                textAnchor="middle"
                dominantBaseline="central"
                fill="#ffeac0"
                fontFamily="'Staatliches', Impact, sans-serif"
                fontSize={codeFontSize}
                letterSpacing="1.1"
              >
                {station.stationCode}
              </text>
            </svg>

            <span className="rb-month">{station.month}</span>
          </div>

          {/* Left vertical brass divider plate + warm slit glow */}
          <div aria-hidden="true" className="rb-divider rb-divider-glow">
            <span className="rb-divider-rivet-t" />
            <span className="rb-divider-rivet-b" />
          </div>

          {/* CENTER: Miniature Twin-Rail Track, 12 Brass Nodes & Live Vande Bharat Icon */}
          <div className="rb-center">
            <div className="rb-track-viewport">
              <div aria-hidden="true" className="rb-sleepers" />
              <div aria-hidden="true" className="rb-rail rb-rail-top" />
              <div aria-hidden="true" className="rb-rail rb-rail-bottom" />

              <div className="rb-nodes">
                {stations.map((st, i) => {
                  const active = i === index;
                  const visited = i < index;
                  const leftPct = (i / totalSegments) * 100;
                  return (
                    <span
                      key={st.id}
                      title={`${st.fullMonth} — ${st.platformName}`}
                      className={[
                        'rb-node',
                        visited ? 'rb-node-visited' : '',
                        active ? 'rb-node-active' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      style={{ left: `${leftPct}%` }}
                    />
                  );
                })}
              </div>

              {/* Miniature Saffron/Slate Vande Bharat Express marker */}
              <div
                aria-hidden="true"
                className={`rb-train-marker${isMoving ? ' rb-train-moving' : ''}`}
                style={{ left: `${trainLeftPct}%` }}
              >
                <span className="rb-spark rb-spark-1" />
                <span className="rb-spark rb-spark-2" />
                <span className="rb-spark rb-spark-3" />

                <svg viewBox="0 0 64 22" className="rb-train-svg">
                  <defs>
                    <linearGradient id="rb-vb-cone" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="rgba(255, 232, 160, 0.88)" />
                      <stop offset="55%" stopColor="rgba(255, 198, 92, 0.28)" />
                      <stop offset="100%" stopColor="rgba(255, 198, 92, 0)" />
                    </linearGradient>
                    <linearGradient id="rb-vb-body" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#778491" />
                      <stop offset="55%" stopColor="#46505a" />
                      <stop offset="100%" stopColor="#2c333b" />
                    </linearGradient>
                    <linearGradient id="rb-vb-nose" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#ff8828" />
                      <stop offset="100%" stopColor="#c94b04" />
                    </linearGradient>
                  </defs>

                  {/* Warm headlight cone projecting forward */}
                  <polygon points="44,12 64,6 64,19 44,16" fill="url(#rb-vb-cone)" />

                  {/* Rear coach */}
                  <rect x="2" y="6" width="18" height="11" rx="2" fill="url(#rb-vb-body)" stroke="#1b2229" strokeWidth="0.7" />
                  <rect x="2" y="13.5" width="18" height="2" fill="#E85D04" />
                  <rect x="4" y="8.2" width="14" height="3.2" rx="0.8" fill="#121821" />
                  <rect x="5" y="8.8" width="3.5" height="2" rx="0.4" fill="#ffd98a" opacity="0.88" />
                  <rect x="10" y="8.8" width="3.5" height="2" rx="0.4" fill="#ffd98a" opacity="0.88" />
                  <rect x="15" y="8.8" width="2" height="2" rx="0.4" fill="#ffd98a" opacity="0.82" />

                  {/* Coupling */}
                  <rect x="20" y="7.5" width="2.2" height="8.5" fill="#131920" />

                  {/* Pantograph */}
                  <polyline points="26,6 28.5,3 31,6" fill="none" stroke="#c9a461" strokeWidth="0.9" strokeLinecap="round" />

                  {/* Lead aerodynamic nose coach */}
                  <path
                    d="M22.2 6 H35 C39.5 6, 43.2 9.5, 45 13.8 C45.4 15.2, 44.5 17, 42.6 17 H22.2 Z"
                    fill="url(#rb-vb-body)"
                    stroke="#1b2229"
                    strokeWidth="0.7"
                  />
                  {/* Saffron roof & aerodynamic nose livery */}
                  <path d="M22.2 6 H35 C36.6 6, 38 6.5, 39.2 7.4 H22.2 Z" fill="#E85D04" />
                  <path d="M36 13.4 H44.8 C45 15, 44.2 16.8, 42.6 17 H34.5 Z" fill="url(#rb-vb-nose)" />
                  <rect x="22.2" y="13.5" width="16" height="2" fill="#E85D04" />
                  {/* Cockpit windshield & passenger strip */}
                  <path d="M35.4 8 H39.6 C41.2 8.4, 42.5 10, 43.1 11.4 H35.4 Z" fill="#101822" />
                  <rect x="24" y="8.2" width="10" height="3.2" rx="0.8" fill="#121821" />
                  <rect x="25" y="8.8" width="3.5" height="2" rx="0.4" fill="#ffd98a" opacity="0.9" />
                  <rect x="29.8" y="8.8" width="3.2" height="2" rx="0.4" fill="#ffd98a" opacity="0.9" />
                  {/* Headlight jewel */}
                  <circle cx="44" cy="14" r="1.4" fill="#fff8d4" />

                  {/* Miniature bogie wheels */}
                  {[6.5, 15.5, 26.5, 38].map((wx) => (
                    <circle key={wx} cx={wx} cy="17.6" r="1.8" fill="#212830" stroke="#c9a461" strokeWidth="0.6" />
                  ))}
                </svg>
              </div>
            </div>
          </div>

          {/* Right vertical brass divider plate */}
          <div aria-hidden="true" className="rb-divider">
            <span className="rb-divider-rivet-t" />
            <span className="rb-divider-rivet-b" />
          </div>

          {/* RIGHT: Split-Flap 3-Digit Speedometer + Beveled Glass-and-Brass Buttons */}
          <div className="rb-right">
            <div className="rb-speed-plate" aria-label={`Train speed ${clampedSpeed} km/h`}>
              <div className="rb-flap-wrap">
                {digits.map((d, idx) => (
                  <span key={idx} className={`rb-flap-tile${isMoving ? ' rb-flap-tile-live' : ''}`}>
                    {d}
                  </span>
                ))}
              </div>
              <span className="rb-unit">KM/H</span>
            </div>

            <button
              type="button"
              className={`rb-ctrl-btn${isTouchMobile && isPortrait ? ' rb-ctrl-btn-accent' : ''}`}
              onClick={() => void toggleFullscreenRotate()}
              aria-label={
                isTouchMobile && isPortrait
                  ? 'Rotate and enter fullscreen'
                  : isFullscreen
                  ? 'Exit fullscreen'
                  : 'Enter fullscreen'
              }
              title={
                isTouchMobile && isPortrait
                  ? 'Rotate & Fullscreen'
                  : isFullscreen
                  ? 'Exit Fullscreen'
                  : 'Fullscreen'
              }
            >
              {isTouchMobile && isPortrait ? (
                <RotateCw size={15} />
              ) : isFullscreen ? (
                <Minimize2 size={15} />
              ) : (
                <Maximize2 size={15} />
              )}
            </button>

            <button
              type="button"
              className="rb-ctrl-btn"
              onClick={handleToggleMute}
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
              aria-pressed={!isMuted}
              title={isMuted ? 'Unmute audio' : 'Mute audio'}
            >
              {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
