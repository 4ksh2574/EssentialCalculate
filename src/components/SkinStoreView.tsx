import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Check, ChevronRight, Lock } from 'lucide-react';
import { ALL_SKINS, STORE_MATERIALS, STORE_SKIN_CARDS } from '../data/skins';
import { MaterialId, SettingsState, SkinId, SkinTheme } from '../types/calculator';

interface SkinStoreViewProps {
  skin: SkinTheme;
  settings: SettingsState;
  onBack: () => void;
  onUnlockAndApplySkin: (skinId: SkinId) => void;
  onUnlockMaterial: (materialId: MaterialId) => void;
  onUnlockEverything: () => void;
  onRestorePurchases: () => void;
}

export const SkinStoreView: React.FC<SkinStoreViewProps> = ({
  skin,
  settings,
  onBack,
  onUnlockAndApplySkin,
  onUnlockMaterial,
  onUnlockEverything,
  onRestorePurchases,
}) => {
  const [bundleOpen, setBundleOpen] = useState(false);
  const isUnlocked = (id: string) => settings.unlockedItems.includes(id);

  return (
    <motion.div
      initial={{ x: '24%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '24%', opacity: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className={`relative flex flex-col h-full w-full select-none ${
        skin.isBlueprint ? 'bg-blueprint-grid' : ''
      }`}
      style={{ backgroundColor: skin.canvasBg, color: skin.ink }}
    >
      {/* Header */}
      <header className="relative flex items-center justify-center px-5 pt-4 pb-3 shrink-0">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back from skin store"
          className="absolute left-4 w-11 h-11 rounded-full flex items-center justify-center cursor-pointer transition-transform active:scale-90"
          style={{ color: skin.ink }}
        >
          <ArrowLeft className="w-5 h-5" strokeWidth={2.1} />
        </button>
        <h1 className="font-condensed text-[21px] font-bold tracking-wider uppercase">
          SKIN STORE
        </h1>
      </header>

      {/* Scrollable Store Content */}
      <div className="flex-1 overflow-y-auto px-5 pb-10 no-scrollbar">
        {/* EVERYTHING BUNDLE */}
        <button
          type="button"
          onClick={() => setBundleOpen(true)}
          className="w-full rounded-2xl p-4 mb-3 flex items-center justify-between text-left cursor-pointer active:scale-[0.985] transition-transform"
          style={{ backgroundColor: skin.cardBg }}
        >
          <div>
            <span
              className="inline-block px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase mb-1"
              style={{ backgroundColor: skin.accent, color: skin.accentText }}
            >
              71% OFF
            </span>
            <div className="font-condensed text-[22px] font-bold tracking-wide uppercase leading-tight">
              EVERYTHING
            </div>
            <div className="text-[11px] font-medium mt-0.5" style={{ color: skin.inkMuted }}>
              3 skins, 5 materials. One payment.
            </div>
            <div
              className="flex items-center gap-1 font-condensed text-[12px] font-bold tracking-wider uppercase mt-2"
              style={{ color: skin.accent }}
            >
              <span>SEE THE BUNDLE</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </div>
          </div>

          <div className="relative w-24 h-20 shrink-0">
            <div className="absolute left-0 top-2 w-11 h-16 rounded-lg bg-[#2E1322] border border-rose-400/30 rotate-[-10deg] p-1.5 flex flex-col justify-between shadow">
              <span className="text-[11px] font-bold text-rose-200 text-right">128</span>
              <div className="grid grid-cols-3 gap-0.5 opacity-60">
                {Array.from({ length: 6 }).map((_, i) => (
                  <span key={i} className="h-1 rounded-full bg-rose-200/70" />
                ))}
              </div>
            </div>
            <div className="absolute left-6 top-0 w-12 h-18 rounded-lg bg-[#16181D] border border-white/20 p-1.5 flex flex-col justify-between shadow-lg z-10">
              <span className="text-[12px] font-bold text-emerald-400 text-right">128</span>
              <div className="grid grid-cols-3 gap-0.5 opacity-70">
                {Array.from({ length: 6 }).map((_, i) => (
                  <span key={i} className="h-1 rounded-full bg-white/70" />
                ))}
              </div>
            </div>
            <div className="absolute right-0 top-2 w-11 h-16 rounded-lg bg-[#E6EDE0] border border-black/15 rotate-[10deg] p-1.5 flex flex-col justify-between shadow">
              <span className="text-[11px] font-bold text-[#1E2F1A] text-right">128</span>
              <div className="grid grid-cols-3 gap-0.5 opacity-50">
                {Array.from({ length: 6 }).map((_, i) => (
                  <span key={i} className="h-1 rounded-full bg-black/50" />
                ))}
              </div>
            </div>
          </div>
        </button>

        {/* DUNESDAY LIMITED EDITION */}
        <button
          type="button"
          onClick={() => onUnlockAndApplySkin('mirage')}
          className="w-full rounded-2xl p-4 mb-6 flex items-center justify-between text-left cursor-pointer active:scale-[0.985] transition-transform"
          style={{
            background: 'linear-gradient(125deg, #27130B 0%, #140B07 60%, #1B1712 100%)',
            color: '#FFF6EB',
          }}
        >
          <div>
            <div className="text-[9px] font-bold tracking-[0.18em] uppercase text-amber-400">
              LIMITED EDITION
            </div>
            <div className="font-condensed text-[23px] font-bold tracking-wider leading-tight">
              DUNESDAY
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-[12px] font-bold tabular-nums">
              <span>₹299.00</span>
              <span className="line-through opacity-50 text-[11px]">₹400.00</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 pr-1">
            <div className="w-11 h-16 rounded-lg bg-[#7A2B12] border border-amber-500/40 p-1 flex flex-col justify-between rotate-[-6deg]">
              <span className="text-[11px] font-bold text-amber-200 text-right">128</span>
              <div className="grid grid-cols-3 gap-0.5 opacity-60">
                {Array.from({ length: 6 }).map((_, i) => (
                  <span key={i} className="h-1 rounded-full bg-amber-100/60" />
                ))}
              </div>
            </div>
            <div className="w-11 h-16 rounded-lg bg-[#0D2E1D] border border-emerald-400/40 p-1 flex flex-col justify-between rotate-[5deg] -ml-2">
              <span className="text-[11px] font-bold text-emerald-300 text-right">128</span>
              <div className="grid grid-cols-3 gap-0.5 opacity-60">
                {Array.from({ length: 6 }).map((_, i) => (
                  <span key={i} className="h-1 rounded-full bg-emerald-200/60" />
                ))}
              </div>
            </div>
          </div>
        </button>

        {/* LIMITED DROP */}
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="font-condensed text-[19px] font-bold tracking-wide uppercase">
            LIMITED DROP
          </h2>
          <span className="text-[11px] font-medium" style={{ color: skin.inkMuted }}>
            38 days left
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-7">
          {(['mirage', 'reckoning'] as const).map((id) => {
            const s = ALL_SKINS[id];
            const unlocked = isUnlocked(id);
            const active = settings.skin === id;
            const code = id === 'mirage' ? 'LTD-MRG' : 'LTD-RCK';
            return (
              <div key={id} className="flex flex-col">
                <button
                  type="button"
                  onClick={() => onUnlockAndApplySkin(id)}
                  className="relative rounded-2xl p-3 h-[196px] flex flex-col justify-between overflow-hidden cursor-pointer active:scale-[0.98] transition-transform text-left"
                  style={{
                    backgroundColor: s.canvasBg,
                    color: s.ink,
                    border: active ? `2.5px solid ${skin.accent}` : '1px solid rgba(255,255,255,0.12)',
                  }}
                >
                  <span className="inline-block self-start px-2 py-0.5 rounded-full text-[8px] font-bold tracking-wider uppercase bg-sky-400/90 text-slate-950">
                    LIMITED EDITION
                  </span>
                  <div className="my-auto text-center">
                    <div className="text-[9px] opacity-70 tabular-nums">32 ÷ 4</div>
                    <div className="text-[34px] font-bold tracking-tight leading-none">128</div>
                  </div>
                  <div className="grid grid-cols-4 gap-1 text-[9px] font-semibold text-center opacity-75">
                    <span>C</span><span>%</span><span>⌫</span><span style={{ color: s.accent }}>÷</span>
                    <span>7</span><span>8</span><span>9</span><span style={{ color: s.accent }}>×</span>
                    <span>4</span><span>5</span><span>6</span><span style={{ color: s.accent }}>−</span>
                    <span>1</span><span>2</span><span>3</span><span style={{ color: s.accent }}>+</span>
                  </div>
                </button>

                <div className="flex items-center justify-between mt-2 px-0.5">
                  <div>
                    <div className="font-condensed text-[15px] font-bold tracking-wide uppercase">
                      {s.name}
                    </div>
                    <div className="text-[10px] font-medium" style={{ color: skin.inkMuted }}>
                      {code}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUnlockAndApplySkin(id)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums cursor-pointer"
                    style={{
                      backgroundColor: active || unlocked ? skin.accentSoft : skin.accent,
                      color: active || unlocked ? skin.accent : skin.accentText,
                    }}
                  >
                    {active ? (
                      <>
                        <Check className="w-3 h-3" /> ACTIVE
                      </>
                    ) : unlocked ? (
                      'APPLY'
                    ) : (
                      <>
                        <Lock className="w-2.5 h-2.5" /> ₹200.00
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* MATERIALS */}
        <h2 className="font-condensed text-[19px] font-bold tracking-wide uppercase">
          MATERIALS
        </h2>
        <p className="text-[11px] mb-3" style={{ color: skin.inkMuted }}>
          Look, sound and haptics, made as one set.
        </p>

        <div className="grid grid-cols-2 gap-3 mb-7">
          {STORE_MATERIALS.map((mat) => {
            const unlocked = isUnlocked(`mat-${mat.id}`);
            const active = settings.material === mat.id;
            return (
              <div key={mat.id} className="flex flex-col">
                <button
                  type="button"
                  onClick={() => onUnlockMaterial(mat.id)}
                  className="rounded-2xl p-3 h-[176px] flex flex-col justify-between cursor-pointer active:scale-[0.98] transition-transform text-left"
                  style={{
                    background: mat.bg,
                    color: mat.numColor,
                    border: active ? `2.5px solid ${skin.accent}` : '1px solid rgba(255,255,255,0.10)',
                  }}
                >
                  <div className="text-center mt-2">
                    <div className="text-[9px] opacity-60 tabular-nums">32 ÷ 4</div>
                    <div className="text-[32px] font-bold leading-none">128</div>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {Array.from({ length: 12 }).map((_, i) => (
                      <span
                        key={i}
                        className="h-4 rounded-[4px]"
                        style={{
                          backgroundColor: (i + 1) % 4 === 0 ? mat.accentColor : mat.keyBg,
                          opacity: (i + 1) % 4 === 0 ? 0.85 : 1,
                        }}
                      />
                    ))}
                  </div>
                </button>

                <div className="flex items-center justify-between mt-2 px-0.5">
                  <div>
                    <div className="font-condensed text-[15px] font-bold tracking-wide uppercase">
                      {mat.name}
                    </div>
                    <div className="text-[10px] font-medium" style={{ color: skin.inkMuted }}>
                      {mat.code}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUnlockMaterial(mat.id)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums cursor-pointer"
                    style={{
                      backgroundColor: active || unlocked ? skin.accentSoft : skin.accent,
                      color: active || unlocked ? skin.accent : skin.accentText,
                    }}
                  >
                    {active ? (
                      <>
                        <Check className="w-3 h-3" /> ON
                      </>
                    ) : unlocked ? (
                      'USE'
                    ) : (
                      <>
                        <Lock className="w-2.5 h-2.5" /> {mat.price}
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* SKINS */}
        <h2 className="font-condensed text-[19px] font-bold tracking-wide uppercase">
          SKINS
        </h2>
        <p className="text-[11px] mb-3" style={{ color: skin.inkMuted }}>
          A new face for every numeral and key.
        </p>

        <div className="grid grid-cols-2 gap-3 mb-8">
          {STORE_SKIN_CARDS.map((card) => {
            const s = ALL_SKINS[card.id];
            const unlocked = isUnlocked(card.id);
            const active = settings.skin === card.id;
            return (
              <div key={card.id} className="flex flex-col">
                <button
                  type="button"
                  onClick={() => onUnlockAndApplySkin(card.id)}
                  className="rounded-2xl p-3 h-[176px] flex flex-col justify-between cursor-pointer active:scale-[0.98] transition-transform text-left"
                  style={{
                    backgroundColor: s.canvasBg,
                    color: s.ink,
                    border: active ? `2.5px solid ${skin.accent}` : '1px solid rgba(128,128,128,0.2)',
                  }}
                >
                  <div className="text-center mt-2">
                    <div className="text-[9px] opacity-60 tabular-nums">32 ÷ 4</div>
                    <div className="text-[32px] font-bold leading-none">128</div>
                  </div>
                  <div className="grid grid-cols-4 gap-1 text-[9px] font-semibold text-center opacity-75">
                    <span>C</span><span>%</span><span>⌫</span><span style={{ color: s.accent }}>÷</span>
                    <span>7</span><span>8</span><span>9</span><span style={{ color: s.accent }}>×</span>
                    <span>4</span><span>5</span><span>6</span><span style={{ color: s.accent }}>−</span>
                    <span>1</span><span>2</span><span>3</span><span style={{ color: s.accent }}>+</span>
                  </div>
                </button>

                <div className="flex items-center justify-between mt-2 px-0.5">
                  <div>
                    <div className="font-condensed text-[15px] font-bold tracking-wide uppercase">
                      {card.name}
                    </div>
                    <div className="text-[10px] font-medium" style={{ color: skin.inkMuted }}>
                      {card.code}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUnlockAndApplySkin(card.id)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums cursor-pointer"
                    style={{
                      backgroundColor: active || unlocked ? skin.accentSoft : skin.accent,
                      color: active || unlocked ? skin.accent : skin.accentText,
                    }}
                  >
                    {active ? (
                      <>
                        <Check className="w-3 h-3" /> ACTIVE
                      </>
                    ) : unlocked ? (
                      'APPLY'
                    ) : (
                      <>
                        <Lock className="w-2.5 h-2.5" /> {card.price}
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Restore Purchases */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onRestorePurchases}
            className="font-condensed text-[12px] font-bold tracking-widest uppercase px-4 py-2 rounded-full cursor-pointer hover:opacity-80"
            style={{ color: skin.inkMuted }}
          >
            RESTORE PURCHASES
          </button>
        </div>
      </div>

      {/* Everything Bundle Modal */}
      <AnimatePresence>
        {bundleOpen && (
          <div className="absolute inset-0 z-50 flex items-center justify-center p-5 bg-black/50">
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="w-full rounded-3xl p-5 shadow-2xl"
              style={{ backgroundColor: skin.sheetBg, color: skin.ink }}
            >
              <span
                className="inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase mb-2"
                style={{ backgroundColor: skin.accent, color: skin.accentText }}
              >
                71% OFF BUNDLE
              </span>
              <h3 className="font-condensed text-[24px] font-bold tracking-wide uppercase">
                EVERYTHING PACK
              </h3>
              <p className="text-[13px] mt-1 mb-4" style={{ color: skin.inkMuted }}>
                Unlock Mirage, Reckoning, Matcha, Frost, Velvet, and all 5 tactile materials (Chrome, Glass, Wood, Neon, Mechanical) with synced sounds.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onUnlockEverything();
                    setBundleOpen(false);
                  }}
                  className="flex-1 py-2.5 rounded-xl font-condensed text-[15px] font-bold tracking-wider uppercase cursor-pointer active:scale-95 transition-transform"
                  style={{ backgroundColor: skin.accent, color: skin.accentText }}
                >
                  TRY & UNLOCK ALL
                </button>
                <button
                  type="button"
                  onClick={() => setBundleOpen(false)}
                  className="px-4 py-2.5 rounded-xl font-condensed text-[14px] font-bold uppercase cursor-pointer"
                  style={{ backgroundColor: skin.cardBg, color: skin.ink }}
                >
                  CLOSE
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
