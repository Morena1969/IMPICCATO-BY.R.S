import { useEffect, useId, useState } from 'react';
import { loadProcessedCutout, type ProcessedCutout } from '../utils/humanFigureProcessor';

const STAGE_BODY_URLS: Record<number, string> = {
  1: '/src/assets/images/realistic_man_body_1796724918652.jpg',
  2: '/src/assets/images/same_man_stage_2_1796725419759.jpg',
  3: '/src/assets/images/same_man_stage_3_1796725420219.jpg',
  4: '/src/assets/images/same_man_stage_4_1796725420503.jpg',
  5: '/src/assets/images/same_man_stage_5_1796725421067.jpg',
  6: '/src/assets/images/same_man_stage_6_1796725421600.jpg',
};

interface GallowsStageProps {
  errors: number;
  maxErrors: number;
  isLost: boolean;
  isWon: boolean;
  justErrored: boolean;
}

const STAGE_META: readonly { part: string; expression: string }[] = [
  { part: 'Testa', expression: 'Sguardo teso' },
  { part: 'Busto', expression: 'Paura crescente' },
  { part: 'Braccio sinistro', expression: 'Smorfia di dolore' },
  { part: 'Braccio destro', expression: 'Agonia intensa' },
  { part: 'Gamba sinistra', expression: 'Tormento estremo' },
  { part: 'Gamba destra', expression: 'Resa esanime' },
];

// Normalized objectBoundingBox (0..1) polygons for a single seamless unified clipPath.
const PART_POLYGONS: readonly string[] = [
  // 1. Testa & Collo
  '0.24,0 0.76,0 0.76,0.155 0.67,0.168 0.50,0.186 0.33,0.168 0.24,0.155',
  // 2. Busto
  '0.33,0.155 0.50,0.172 0.67,0.155 0.86,0.185 0.822,0.265 0.835,0.562 0.50,0.578 0.165,0.562 0.178,0.265 0.14,0.185',
  // 3. Braccio sinistro
  '0,0.17 0.148,0.182 0.186,0.265 0.174,0.59 0,0.59',
  // 4. Braccio destro
  '0.852,0.182 1,0.17 1,0.59 0.826,0.59 0.814,0.265',
  // 5. Gamba sinistra
  '0,0.548 0.505,0.564 0.505,1 0,1',
  // 6. Gamba destra
  '0.495,0.564 1,0.548 1,1 0.495,1',
];

export function GallowsStage({
  errors,
  maxErrors,
  isLost,
  isWon,
  justErrored,
}: GallowsStageProps) {
  const clipId = useId().replace(/:/g, '');
  const [stageCutouts, setStageCutouts] = useState<Record<number, ProcessedCutout>>({});
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    let active = true;
    Object.entries(STAGE_BODY_URLS).forEach(([stageKey, url]) => {
      const stage = Number(stageKey);
      loadProcessedCutout(url)
        .then((res) => {
          if (active) {
            setStageCutouts((prev) => ({ ...prev, [stage]: res }));
          }
        })
        .catch(() => {
          if (active && stage === 1) setImgFailed(true);
        });
    });
    return () => {
      active = false;
    };
  }, []);

  const hasRopeStage = maxErrors === 7;
  const showRope = hasRopeStage ? errors >= 1 : true;
  const bodyPartsVisible = hasRopeStage ? Math.max(0, errors - 1) : errors;

  const activeStage = Math.min(6, Math.max(1, bodyPartsVisible));
  const currentCutout = stageCutouts[activeStage] ?? stageCutouts[1] ?? null;
  const activeMeta = bodyPartsVisible >= 1 ? STAGE_META[activeStage - 1] : null;

  const currentStageLabel = (() => {
    if (isWon) return 'Condanna revocata';
    if (isLost) return 'Sentenza eseguita · Resa esanime';
    if (errors === 0) return hasRopeStage ? 'Patibolo vuoto' : 'Il cappio attende';
    if (hasRopeStage && errors === 1) return 'Il cappio è pronto';
    return activeMeta ? `${activeMeta.part} · ${activeMeta.expression}` : 'In attesa';
  })();

  const figureAspect = currentCutout?.aspectRatio ?? 0.39;
  const neckW = (currentCutout?.neckWidthRatio ?? 0.15) * 100;
  const neckYRatio = currentCutout?.neckYRatio ?? 0.138;
  // Convert body height ratio to SVG viewBox (0..100 wide, offset top: -6%) units
  const neckY = ((neckYRatio + 0.06) / figureAspect) * 100;
  const leftNeckX = 50 - neckW / 2 - 0.6;
  const rightNeckX = 50 + neckW / 2 + 0.6;

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-between py-2 select-none">
      {/* Subtle overhead moonlight shaft */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-6 top-0 bottom-8 rounded-full opacity-45 blur-3xl transition-opacity duration-500"
        style={{
          background: isLost
            ? 'radial-gradient(ellipse at 54% 38%, rgba(185, 28, 28, 0.28), transparent 70%)'
            : 'radial-gradient(ellipse at 54% 32%, rgba(226, 232, 240, 0.16), transparent 68%)',
        }}
      />

      {/* Gallows + Suspended Realistic Human Figure */}
      <div className="relative flex w-full flex-1 items-center justify-center min-h-0">
        <div className="relative aspect-[4/5] h-full max-h-[540px] w-auto max-w-full">
          {/* Weathered Wooden Gallows SVG */}
          <svg
            viewBox="0 0 400 500"
            className="h-full w-full overflow-visible drop-shadow-[0_20px_35px_rgba(0,0,0,0.85)]"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="woodBeam" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#1d1815" />
                <stop offset="50%" stopColor="#2e2520" />
                <stop offset="100%" stopColor="#161210" />
              </linearGradient>
              <linearGradient id="woodHoriz" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#322822" />
                <stop offset="55%" stopColor="#221b17" />
                <stop offset="100%" stopColor="#130f0d" />
              </linearGradient>
              <linearGradient id="stoneBase" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22252c" />
                <stop offset="100%" stopColor="#0f1116" />
              </linearGradient>
            </defs>

            {/* Stone scaffold platform */}
            <polygon
              points="36,466 364,466 376,486 24,486"
              fill="url(#stoneBase)"
              stroke="#334155"
              strokeWidth="1"
              strokeOpacity="0.35"
            />
            <rect
              x="48"
              y="454"
              width="304"
              height="12"
              rx="1"
              fill="#1b1e24"
              stroke="#334155"
              strokeWidth="0.8"
              strokeOpacity="0.25"
            />

            {/* Vertical gallows post */}
            <rect
              x="80"
              y="42"
              width="24"
              height="414"
              fill="url(#woodBeam)"
              stroke="#090a0d"
              strokeWidth="1.2"
            />
            <line x1="87" y1="54" x2="87" y2="448" stroke="#0c0a09" strokeWidth="1" strokeOpacity="0.6" />
            <line x1="96" y1="70" x2="96" y2="440" stroke="#443831" strokeWidth="0.7" strokeOpacity="0.35" />

            {/* Diagonal support struts */}
            <polygon points="104,134 178,62 192,62 104,152" fill="url(#woodHoriz)" stroke="#090a0d" strokeWidth="1" />
            <polygon points="56,454 80,412 80,454" fill="#1b1613" />
            <polygon points="128,454 104,412 104,454" fill="#1b1613" />

            {/* Top horizontal crossbeam */}
            <rect
              x="68"
              y="40"
              width="224"
              height="22"
              rx="1"
              fill="url(#woodHoriz)"
              stroke="#090a0d"
              strokeWidth="1.2"
            />
            <circle cx="92" cy="51" r="3" fill="#475569" />
            <circle cx="92" cy="142" r="2.2" fill="#475569" />
            <circle cx="184" cy="51" r="2.2" fill="#475569" />

            {/* Hemp rope coil around beam */}
            {showRope && (
              <g>
                <rect x="234" y="38" width="12" height="26" rx="2" fill="#6e5740" stroke="#1c1610" strokeWidth="1" />
                <line x1="234" y1="44" x2="246" y2="44" stroke="#2d2218" strokeWidth="1.3" />
                <line x1="234" y1="50" x2="246" y2="50" stroke="#2d2218" strokeWidth="1.3" />
                <line x1="234" y1="56" x2="246" y2="56" stroke="#2d2218" strokeWidth="1.3" />
              </g>
            )}
          </svg>

          {/* Swinging Rope + Hanging Human Assembly */}
          {showRope && (
            <div
              key={`sway-${errors}`}
              className={`absolute left-[60%] top-[12.4%] -translate-x-1/2 ${
                justErrored ? 'animate-impact-sway' : 'animate-slow-sway'
              }`}
              style={{ height: '72%', width: '58%' }}
            >
              {/* Empty hanging noose before head appears */}
              {bodyPartsVisible === 0 && (
                <svg
                  viewBox="0 0 100 100"
                  className="pointer-events-none absolute left-1/2 top-0 z-0 h-[28%] w-auto -translate-x-1/2 overflow-visible"
                  aria-hidden="true"
                >
                  <line x1="50" y1="0" x2="50" y2="38" stroke="#8b7054" strokeWidth="4" />
                  <line x1="48.5" y1="0" x2="48.5" y2="38" stroke="#b89a78" strokeWidth="1.1" strokeOpacity="0.65" />
                  <rect x="44" y="24" width="12" height="16" rx="2.5" fill="#775e46" stroke="#231a12" strokeWidth="1.1" />
                  <line x1="44" y1="29" x2="56" y2="29" stroke="#231a12" strokeWidth="1.2" />
                  <line x1="44" y1="34" x2="56" y2="34" stroke="#231a12" strokeWidth="1.2" />
                  <ellipse
                    cx="50"
                    cy="66"
                    rx="14"
                    ry="24"
                    fill="none"
                    stroke="#8b7054"
                    strokeWidth="3.8"
                  />
                </svg>
              )}

              {/* Vertical rope descending from beam coil directly to the centered knot */}
              {bodyPartsVisible >= 1 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-0 z-0 h-[14%] w-[4px] -translate-x-1/2 bg-gradient-to-r from-[#6f5740] via-[#a38567] to-[#654e38]"
                />
              )}

              {/* Unified ClipPath Definition */}
              <svg className="pointer-events-none absolute h-0 w-0" aria-hidden="true">
                <defs>
                  <clipPath id={clipId} clipPathUnits="objectBoundingBox">
                    {PART_POLYGONS.slice(0, bodyPartsVisible).map((pts, i) => (
                      <polygon key={i} points={pts} />
                    ))}
                  </clipPath>
                </defs>
              </svg>

              {/* Hanging Realistic Human Body + Snug Symmetrical Neck Noose */}
              <div
                className="absolute left-1/2 top-[13%] z-10 h-[82%] -translate-x-1/2"
                style={{
                  aspectRatio: String(figureAspect),
                  filter: isLost
                    ? 'drop-shadow(0 0 14px rgba(185, 28, 28, 0.42)) brightness(0.88) contrast(1.06)'
                    : justErrored
                      ? 'drop-shadow(0 0 10px rgba(220, 38, 38, 0.5)) drop-shadow(0 8px 18px rgba(0, 0, 0, 0.85)) brightness(0.96)'
                      : 'drop-shadow(0 8px 18px rgba(0, 0, 0, 0.85)) drop-shadow(0 0 8px rgba(203, 213, 225, 0.14)) brightness(0.96)',
                }}
              >
                {/* Layer 0 (z-0, BEHIND head): Centered knot above hair + taut ropes hugging the sides of head/neck */}
                {bodyPartsVisible >= 1 && (
                  <svg
                    viewBox="0 0 100 75"
                    className="pointer-events-none absolute left-0 -top-[6%] z-0 w-full overflow-visible"
                    aria-hidden="true"
                  >
                    {/* Coiled hangman's knot centered at x=50 directly above head */}
                    <rect x="46" y="1" width="8" height="13" rx="2.2" fill="#775e46" stroke="#231a12" strokeWidth="1" />
                    <line x1="46" y1="5" x2="54" y2="5" stroke="#231a12" strokeWidth="1" />
                    <line x1="46" y1="9.5" x2="54" y2="9.5" stroke="#231a12" strokeWidth="1" />

                    {/* Symmetrical taut noose sides hugging closely behind cheeks/ears straight onto neck edges */}
                    <path
                      d={`M 48.5 13 C ${leftNeckX - 5} 18, ${leftNeckX - 4} ${neckY - 12}, ${leftNeckX} ${neckY}`}
                      fill="none"
                      stroke="#8b7054"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                    <path
                      d={`M 51.5 13 C ${rightNeckX + 5} 18, ${rightNeckX + 4} ${neckY - 12}, ${rightNeckX} ${neckY}`}
                      fill="none"
                      stroke="#8b7054"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                )}

                {/* Layer 1 (z-10): Realistic Human Figure centered at x=50 */}
                {bodyPartsVisible >= 1 && (
                  currentCutout && !imgFailed ? (
                    <img
                      src={currentCutout.dataUrl}
                      alt={`Condannato: ${currentStageLabel}`}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="pointer-events-none relative z-10 block h-full w-full"
                      style={{
                        clipPath: `url(#${clipId})`,
                      }}
                    />
                  ) : (
                    /* Zero-Broken-Image SVG Fallback */
                    <svg viewBox="0 0 120 240" className="relative z-10 h-full w-full" aria-hidden="true">
                      {bodyPartsVisible >= 1 && <ellipse cx="60" cy="20" rx="14" ry="18" fill="#8b7365" />}
                      {bodyPartsVisible >= 2 && <path d="M40 36 L80 36 L75 122 L45 122 Z" fill="#3a332f" />}
                      {bodyPartsVisible >= 3 && <path d="M40 38 L18 118 L28 122 L45 64 Z" fill="#3a332f" />}
                      {bodyPartsVisible >= 4 && <path d="M80 38 L102 118 L92 122 L75 64 Z" fill="#3a332f" />}
                      {bodyPartsVisible >= 5 && <path d="M45 122 L58 122 L50 232 L34 232 Z" fill="#232226" />}
                      {bodyPartsVisible >= 6 && <path d="M62 122 L75 122 L86 232 L70 232 Z" fill="#232226" />}
                    </svg>
                  )
                )}

                {/* Layer 2 (z-20, IN FRONT of neck, exact same 100x75 coordinate box): Tight symmetric neck collar */}
                {bodyPartsVisible >= 1 && (
                  <svg
                    viewBox="0 0 100 75"
                    className="pointer-events-none absolute left-0 -top-[6%] z-20 w-full overflow-visible"
                    aria-hidden="true"
                  >
                    <path
                      d={`M ${leftNeckX} ${neckY} C ${leftNeckX + 2} ${neckY + 3.2}, 47 ${neckY + 4.2}, 50 ${neckY + 4.2} C 53 ${neckY + 4.2}, ${rightNeckX - 2} ${neckY + 3.2}, ${rightNeckX} ${neckY}`}
                      fill="none"
                      stroke="#8b7054"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                    <path
                      d={`M ${leftNeckX + 0.5} ${neckY} C ${leftNeckX + 2.2} ${neckY + 2.7}, 47 ${neckY + 3.5}, 50 ${neckY + 3.5} C 53 ${neckY + 3.5}, ${rightNeckX - 2.2} ${neckY + 2.7}, ${rightNeckX - 0.5} ${neckY}`}
                      fill="none"
                      stroke="#bfa180"
                      strokeWidth="0.95"
                      strokeOpacity="0.6"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Unboxed gallows status readout */}
      <div className="mt-2 flex items-center gap-3 text-xs tracking-wide text-stone-400">
        <span className="font-mono-tabular text-stone-300">
          {errors} / {maxErrors}
        </span>
        <span aria-hidden="true" className="text-stone-600">
          ·
        </span>
        <span className={isLost ? 'font-medium text-red-400' : 'text-stone-300'}>
          {currentStageLabel}
        </span>
      </div>
    </div>
  );
}
