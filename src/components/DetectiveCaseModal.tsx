import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  DETECTIVE_LEADS,
  DetectiveState,
  getActiveDetectiveLead,
} from '../logic/detectiveCase';
import { GlassButton } from '@/components/liquid-glass';
import { SkinTheme } from '../types/calculator';

interface DetectiveCaseModalProps {
  open: boolean;
  onClose: () => void;
  detective: DetectiveState;
  skin: SkinTheme;
  liteEffectsMode: boolean;
  onApplyNewsprint?: () => void;
  onReplayCase?: () => void;
}

export const DetectiveCaseModal: React.FC<DetectiveCaseModalProps> = ({
  open,
  onClose,
  detective,
  skin,
  liteEffectsMode,
  onApplyNewsprint,
  onReplayCase,
}) => {
  const activeLead = getActiveDetectiveLead(detective);
  const crackedCount = detective.crackedLeads.length;
  const isSolved = detective.newsprintUnlocked;

  const crackedOld = DETECTIVE_LEADS.filter((l) => detective.crackedLeads.includes(l.id)).sort(
    (a, b) => b.id - a.id,
  );
  const redactedFuture = DETECTIVE_LEADS.filter(
    (l) => !detective.crackedLeads.includes(l.id) && l.id !== activeLead?.id,
  );

  return (
    <AnimatePresence>
      {open && (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="The Editor's Case File"
          data-testid="detective-case-modal"
        >
          {/* Scrim backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            onClick={onClose}
            className="absolute inset-0 bg-black/62"
          />

          {/* Manila / Newsprint Dossier Folder */}
          <motion.div
            initial={liteEffectsMode ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={liteEffectsMode ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-[366px] will-change-transform"
          >
            {/* Top-left Manilla Folder Tab */}
            <div className="inline-block ml-3 px-3.5 py-1 rounded-t-xl bg-[#EAE2CF] text-[#453F35] font-mono-tabular text-[11px] font-bold tracking-[0.12em] uppercase border border-b-0 border-[#D8CEB8]">
              CASE PC-1337
            </div>

            {/* Folder Body */}
            <div className="relative rounded-[22px] rounded-tl-[8px] bg-[#F5EFE2] text-[#1A1815] border border-[#DBD1BC] shadow-[0_26px_65px_rgba(0,0,0,0.45)] p-5 max-h-[82dvh] flex flex-col">
              {/* Tilted Red Rubber Stamp */}
              <div
                className="pointer-events-none absolute top-4 right-4 rotate-[8deg] px-2.5 py-0.5 border-[1.8px] border-[#C92D22] text-[#C92D22] font-mono-tabular text-[10px] font-bold tracking-[0.14em] uppercase opacity-90 select-none bg-[#F5EFE2]/80"
                aria-hidden="true"
              >
                {isSolved ? 'CASE CLOSED' : 'CONFIDENTIAL'}
              </div>

              {/* Header */}
              <div className="pr-28 mb-4">
                <h2 className="font-condensed text-[21px] font-black tracking-wide uppercase leading-none text-[#181613]">
                  THE EDITOR&apos;S CASE FILE
                </h2>
                <div className="mt-1.5 font-mono-tabular text-[10.5px] font-semibold tracking-[0.1em] uppercase text-[#6D6659] flex flex-wrap items-center gap-x-1.5">
                  <span>LEADS {crackedCount}/5</span>
                  <span aria-hidden="true">·</span>
                  <span>{isSolved ? 'SOLVED' : 'OPEN'}</span>
                </div>
                <div className="mt-1 font-mono-tabular text-[10px] font-bold tracking-[0.09em] uppercase text-[#C92D22]">
                  TARGET: AKSH&apos;S FAVOURITE THEME
                </div>
              </div>

              {/* Scrollable Dossier Body */}
              <div className="flex-1 overflow-y-auto no-scrollbar pr-0.5 space-y-2.5 pb-2">
                {/* Active Open Lead Card with Silver Paperclip */}
                {activeLead ? (
                  <div
                    className="relative rounded-2xl bg-white border border-[#DED5C2] shadow-[0_6px_18px_rgba(26,24,21,0.08)] p-4 pt-3.5 mt-1"
                    data-testid="active-lead-card"
                  >
                    {/* Metallic Paperclip SVG */}
                    <svg
                      viewBox="0 0 28 60"
                      fill="none"
                      className="pointer-events-none absolute -top-5 right-4 w-6 h-12 drop-shadow-sm"
                      aria-hidden="true"
                    >
                      <path
                        d="M19 14V44C19 49.5228 14.5228 54 9 54C3.47715 54 -1 49.5228 -1 44V12C-1 7.58172 2.58172 4 7 4C11.4183 4 15 7.58172 15 12V40C15 42.7614 12.7614 45 10 45C7.23858 45 5 42.7614 5 40V16"
                        transform="translate(5 2)"
                        stroke="#9CA3AF"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                    </svg>

                    <div className="font-mono-tabular text-[10.5px] font-bold tracking-[0.14em] uppercase text-[#C92D22] mb-1.5">
                      {activeLead.code}
                    </div>
                    <p className="font-mono-tabular text-[13.5px] font-medium leading-relaxed text-[#1B1916]">
                      {activeLead.clue}
                    </p>
                  </div>
                ) : (
                  <div
                    className="relative rounded-2xl bg-white border border-[#DED5C2] shadow-[0_6px_18px_rgba(26,24,21,0.08)] p-4"
                    data-testid="solved-case-banner"
                  >
                    <div className="font-mono-tabular text-[10.5px] font-bold tracking-[0.14em] uppercase text-[#C92D22] mb-1">
                      UNLOCKED · NEWSPRINT
                    </div>
                    <p className="font-mono-tabular text-[13px] font-medium leading-relaxed text-[#1B1916]">
                      Aksh&apos;s Favourite Theme is yours. Every lead in the archive has been cracked.
                    </p>
                  </div>
                )}

                {/* Previously Cracked Leads */}
                {crackedOld.map((lead) => (
                  <div
                    key={lead.id}
                    className="relative rounded-xl bg-[#ECE5D5] border border-[#DDD4BF] px-3.5 py-2.5 flex items-center justify-between gap-3"
                    data-testid={`cracked-lead-${lead.id}`}
                  >
                    <div className="min-w-0">
                      <div className="font-mono-tabular text-[10px] font-bold tracking-[0.12em] uppercase text-[#7A7366]">
                        {lead.code}
                      </div>
                      <p className="font-mono-tabular text-[12px] text-[#6E675A] line-through leading-snug mt-0.5">
                        {lead.clue}
                      </p>
                    </div>
                    <span
                      className="shrink-0 rotate-[-7deg] px-2 py-0.5 border-[1.6px] border-[#C92D22] text-[#C92D22] font-mono-tabular text-[9px] font-bold tracking-[0.12em] uppercase bg-[#F5EFE2]/80"
                    >
                      CRACKED
                    </span>
                  </div>
                ))}

                {/* Redacted Future Leads */}
                {redactedFuture.map((lead, idx) => (
                  <div
                    key={lead.id}
                    className="py-1.5 px-1"
                    data-testid={`redacted-lead-${lead.id}`}
                  >
                    <div className="font-mono-tabular text-[10px] font-bold tracking-[0.12em] uppercase text-[#8A8273] mb-1.5">
                      {lead.code}
                    </div>
                    <div className="space-y-1.5" aria-hidden="true">
                      <div
                        className="h-2.5 rounded-[3px] bg-[#24211D]"
                        style={{ width: idx % 2 === 0 ? '82%' : '68%' }}
                      />
                      <div
                        className="h-2.5 rounded-[3px] bg-[#24211D]"
                        style={{ width: idx % 2 === 0 ? '56%' : '88%' }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Bottom CTA */}
              <div className="pt-3 mt-1 border-t border-[#E0D6C2] flex flex-col gap-2">
                {isSolved && skin.id !== 'newsprint' && onApplyNewsprint ? (
                  <GlassButton
                    size="lg"
                    material="tinted"
                    glassDisabled={liteEffectsMode}
                    onClick={onApplyNewsprint}
                    className="w-full !h-12 rounded-xl bg-[#1C1A17] text-[#FAF7F0] font-condensed text-[15px] font-bold tracking-[0.16em] uppercase"
                  >
                    EQUIP NEWSPRINT
                  </GlassButton>
                ) : (
                  <GlassButton
                    size="lg"
                    material="tinted"
                    glassDisabled={liteEffectsMode}
                    onClick={onClose}
                    className="w-full !h-12 rounded-xl bg-[#1C1A17] text-[#FAF7F0] font-condensed text-[15px] font-bold tracking-[0.16em] uppercase"
                    data-testid="case-file-cta-btn"
                  >
                    {isSolved ? 'CLOSE CASE FILE' : 'ON THE CASE'}
                  </GlassButton>
                )}

                {isSolved && onReplayCase && (
                  <GlassButton
                    size="xs"
                    material="clear"
                    tint={0.14}
                    glassDisabled={liteEffectsMode}
                    onClick={onReplayCase}
                    className="w-full !h-8 font-mono-tabular text-[10.5px] font-bold tracking-[0.12em] uppercase text-[#7A7366] hover:text-[#1C1A17] !bg-transparent !border-transparent !shadow-none"
                    data-testid="replay-detective-case-btn"
                  >
                    RESET & REPLAY CASE
                  </GlassButton>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

/**
 * Full-screen blackout -> halftone dot burst explosion when Newsprint (Aksh's Favourite Theme) is cracked (Lead #05).
 */
const REVEAL_RAYS = Array.from({ length: 24 }, (_, i) => {
  const angle = (i * 360) / 24;
  return {
    angle,
    delay: (i % 3) * 0.025,
    rStart: 18 + (i % 2) * 14,
    rEnd: 175 + (i % 4) * 30,
    isAccent: i % 3 === 0,
  };
});

const REVEAL_DOTS = Array.from({ length: 28 }, (_, i) => {
  const angle = (i * 360) / 28 + 6;
  const dist = 65 + (i % 5) * 36;
  return {
    angle,
    dist,
    r: 2 + (i % 3) * 1.4,
    isAccent: i % 4 === 0,
  };
});

export const DetectiveUnlockOverlay: React.FC<{
  active: boolean;
  liteEffectsMode: boolean;
}> = ({ active, liteEffectsMode }) => {
  return (
    <AnimatePresence>
      {active && (
        <motion.div
          key="detective-unlock-sequence"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 1, 0] }}
          exit={{ opacity: 0 }}
          transition={{ duration: liteEffectsMode ? 0.5 : 1.45, times: [0, 0.12, 0.45, 1], ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute inset-0 z-[70] flex items-center justify-center overflow-hidden"
          data-testid="detective-unlock-overlay"
        >
          {/* Phase 1 dark blackout scrim dissolving after 0.55s */}
          <motion.div
            initial={{ opacity: 1 }}
            animate={{ opacity: [1, 1, 0] }}
            transition={{ duration: liteEffectsMode ? 0.45 : 0.95, times: [0, 0.55, 1] }}
            className="absolute inset-0 bg-[#12110F]"
          />

          {/* Phase 2 radial halftone dot explosion + red ink streaks (pure compositor CSS transforms) */}
          {!liteEffectsMode && (
            <div
              className="relative z-10 w-full h-full max-w-[440px] max-h-[440px] overflow-visible pointer-events-none"
              aria-hidden="true"
            >
              {REVEAL_RAYS.map((ray, idx) => (
                <span
                  key={`ray-${idx}`}
                  className="anim-detective-ray absolute left-1/2 top-1/2 origin-left rounded-full"
                  style={
                    {
                      width: '22px',
                      height: ray.isAccent ? '2.5px' : '1.75px',
                      marginTop: ray.isAccent ? '-1.25px' : '-0.875px',
                      backgroundColor: ray.isAccent ? '#C92D22' : '#1A1917',
                      '--ray-angle': `${ray.angle}deg`,
                      '--ray-start': `${ray.rStart}px`,
                      '--ray-end': `${ray.rEnd}px`,
                      '--ray-delay': `${Math.round((0.36 + ray.delay) * 1000)}ms`,
                    } as React.CSSProperties
                  }
                />
              ))}

              {REVEAL_DOTS.map((dot, idx) => {
                const rad = (dot.angle * Math.PI) / 180;
                const tx = Math.cos(rad) * dot.dist;
                const ty = Math.sin(rad) * dot.dist;
                const diameter = dot.r * 2;
                return (
                  <span
                    key={`dot-${idx}`}
                    className="anim-detective-dot absolute left-1/2 top-1/2 rounded-full"
                    style={
                      {
                        width: `${diameter}px`,
                        height: `${diameter}px`,
                        marginLeft: `${-dot.r}px`,
                        marginTop: `${-dot.r}px`,
                        backgroundColor: dot.isAccent ? '#C92D22' : '#1A1917',
                        '--dot-mid-x': `${(tx * 0.72).toFixed(1)}px`,
                        '--dot-mid-y': `${(ty * 0.72).toFixed(1)}px`,
                        '--dot-end-x': `${(tx * 1.25).toFixed(1)}px`,
                        '--dot-end-y': `${(ty * 1.25).toFixed(1)}px`,
                      } as React.CSSProperties
                    }
                  />
                );
              })}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
