import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, Search } from 'lucide-react';
import { ConverterCategory, SkinTheme, UnitDef } from '../types/calculator';

interface UnitPickerSheetProps {
  open: boolean;
  onClose: () => void;
  category: ConverterCategory;
  units: UnitDef[];
  selectedId: string;
  onSelect: (unitId: string) => void;
  skin: SkinTheme;
}

export const UnitPickerSheet: React.FC<UnitPickerSheetProps> = ({
  open,
  onClose,
  category,
  units,
  selectedId,
  onSelect,
  skin,
}) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return units;
    return units.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.code.toLowerCase().includes(q) ||
        (u.symbol && u.symbol.toLowerCase().includes(q)),
    );
  }, [units, query]);

  return (
    <AnimatePresence>
      {open && (
        <div className="absolute inset-0 z-50 flex flex-col justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            onClick={onClose}
            className="absolute inset-0 bg-black/45"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 38, stiffness: 460, mass: 0.85 }}
            role="dialog"
            aria-label={`Select ${category.toLowerCase()} unit`}
            className={`relative z-10 w-full rounded-t-[26px] shadow-2xl flex flex-col max-h-[78%] min-h-[340px] will-change-transform ${
              skin.isBlueprint ? 'bg-blueprint-grid' : ''
            }`}
            style={{ backgroundColor: skin.sheetBg, color: skin.ink }}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close unit picker"
              className="w-full pt-3 pb-1 flex justify-center cursor-pointer shrink-0"
            >
              <span
                className="w-10 h-1 rounded-full opacity-25"
                style={{ backgroundColor: skin.ink }}
              />
            </button>

            <div className="px-6 pt-2 pb-3 shrink-0">
              <h2 className="font-condensed text-[20px] font-bold tracking-wide uppercase">
                {category}
              </h2>

              {category === 'CURRENCY' && (
                <div
                  className="mt-3 flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl"
                  style={{ backgroundColor: skin.cardBg }}
                >
                  <Search className="w-4 h-4 shrink-0" style={{ color: skin.inkMuted }} />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search country, currency or code"
                    aria-label="Search country, currency or code"
                    className="w-full bg-transparent text-[14px] outline-none placeholder:opacity-60"
                    style={{ color: skin.ink }}
                  />
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto px-5 pb-6 no-scrollbar">
              <div className="flex flex-col gap-1.5">
                {filtered.map((unit) => {
                  const isSelected = unit.id === selectedId;
                  return (
                    <button
                      key={unit.id}
                      type="button"
                      onClick={() => {
                        onSelect(unit.id);
                        setQuery('');
                        onClose();
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-3 rounded-2xl transition-colors cursor-pointer active:scale-[0.99]"
                      style={{
                        backgroundColor: isSelected ? skin.cardBg : 'transparent',
                      }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {unit.flag ? (
                          <div className="flex items-center gap-2.5 shrink-0">
                            <span
                              className="w-11 text-left font-condensed text-[14px] font-bold tracking-wide"
                              style={{ color: isSelected ? skin.accent : skin.inkMuted }}
                            >
                              {unit.code}
                            </span>
                            <span className="text-[20px] leading-none">{unit.flag}</span>
                          </div>
                        ) : (
                          <span
                            className="min-w-[48px] px-2 py-1 rounded-lg font-condensed text-[13px] font-bold tracking-wide text-center shrink-0"
                            style={{
                              backgroundColor: isSelected ? skin.accentSoft : skin.cardBg,
                              color: isSelected ? skin.accent : skin.ink,
                            }}
                          >
                            {unit.code}
                          </span>
                        )}
                        <span className="text-[15px] font-medium truncate">{unit.name}</span>
                      </div>

                      {isSelected && (
                        <Check
                          className="w-4 h-4 shrink-0"
                          strokeWidth={2.5}
                          style={{ color: skin.accent }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
