import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowUpDown, ChevronsUpDown, Copy, RefreshCw } from 'lucide-react';
import { CONVERTER_CATEGORIES } from '../data/units';
import { ConverterCategory, SettingsState, SkinTheme } from '../types/calculator';
import {
  convertValue,
  formatConvertedOutput,
  formatUnitRateLine,
} from '../logic/converter';
import { formatNumberString } from '../logic/calculator';
import { DotMatrixDisplay } from './DotMatrixDisplay';
import { BackspaceIcon } from './CalculatorView';
import { UnitPickerSheet } from './UnitPickerSheet';

interface ConverterViewProps {
  skin: SkinTheme;
  settings: SettingsState;
  lastAnswer: string;
  onBack: () => void;
  onCopy: (text: string) => void;
  onPlaySound: (kind: 'digit' | 'operator' | 'clear') => void;
}

export const ConverterView: React.FC<ConverterViewProps> = ({
  skin,
  settings,
  lastAnswer,
  onBack,
  onCopy,
  onPlaySound,
}) => {
  const [category, setCategory] = useState<ConverterCategory>('CURRENCY');
  const [unitSelections, setUnitSelections] = useState<
    Record<ConverterCategory, { from: string; to: string }>
  >(() =>
    CONVERTER_CATEGORIES.reduce((acc, c) => {
      acc[c.id] = { from: c.defaultFrom, to: c.defaultTo };
      return acc;
    }, {} as Record<ConverterCategory, { from: string; to: string }>),
  );
  const [inputStr, setInputStr] = useState<string>('0');
  const [pickerTarget, setPickerTarget] = useState<'from' | 'to' | null>(null);
  const [customRates, setCustomRates] = useState<Record<string, number> | undefined>(
    undefined,
  );
  const [ratesLabel, setRatesLabel] = useState<string>('Rates of 9 Nov, 05:32');
  const [refreshingRates, setRefreshingRates] = useState(false);

  const catConfig = useMemo(
    () => CONVERTER_CATEGORIES.find((c) => c.id === category)!,
    [category],
  );
  const selection = unitSelections[category];
  const fromUnit = useMemo(
    () => catConfig.units.find((u) => u.id === selection.from) || catConfig.units[0],
    [catConfig, selection.from],
  );
  const toUnit = useMemo(
    () => catConfig.units.find((u) => u.id === selection.to) || catConfig.units[1],
    [catConfig, selection.to],
  );

  const numericInput = useMemo(() => {
    const parsed = Number(inputStr);
    return Number.isFinite(parsed) ? parsed : 0;
  }, [inputStr]);

  const convertedVal = useMemo(
    () =>
      convertValue(
        numericInput,
        category,
        fromUnit.id,
        toUnit.id,
        category === 'CURRENCY' ? customRates : undefined,
      ),
    [numericInput, category, fromUnit.id, toUnit.id, customRates],
  );

  const formattedInput = formatNumberString(inputStr);
  const formattedTarget = formatConvertedOutput(convertedVal, category === 'CURRENCY');
  const targetDisplayWithSymbol =
    category === 'CURRENCY' && toUnit.symbol
      ? `${toUnit.symbol}${formattedTarget}`
      : formattedTarget;

  const rateLine = formatUnitRateLine(
    category,
    fromUnit,
    toUnit,
    category === 'CURRENCY' ? customRates : undefined,
  );

  const handleDigit = (d: string) => {
    onPlaySound('digit');
    setInputStr((prev) => {
      if (d === '.') {
        if (prev.includes('.')) return prev;
        return prev + '.';
      }
      if (prev === '0') return d;
      if (prev === '-0') return '-' + d;
      if (prev.replace(/[-.]/g, '').length >= 12) return prev;
      return prev + d;
    });
  };

  const handleBackspace = () => {
    onPlaySound('digit');
    setInputStr((prev) => {
      const next = prev.slice(0, -1);
      if (next === '' || next === '-') return '0';
      return next;
    });
  };

  const handleClear = () => {
    onPlaySound('clear');
    setInputStr('0');
  };

  const handleToggleSign = () => {
    onPlaySound('operator');
    setInputStr((prev) => {
      if (prev === '0') return prev;
      return prev.startsWith('-') ? prev.slice(1) : '-' + prev;
    });
  };

  const handleAns = () => {
    onPlaySound('operator');
    const clean = lastAnswer.replace(/,/g, '').replace(/%$/, '');
    const num = Number(clean);
    if (Number.isFinite(num)) {
      setInputStr(String(num));
    }
  };

  const handleSwap = () => {
    onPlaySound('operator');
    setUnitSelections((prev) => ({
      ...prev,
      [category]: { from: selection.to, to: selection.from },
    }));
  };

  const handleRefreshRates = async () => {
    if (refreshingRates) return;
    setRefreshingRates(true);
    onPlaySound('operator');
    try {
      const res = await fetch('https://open.er-api.com/v6/latest/USD');
      if (res.ok) {
        const data = (await res.json()) as { rates?: Record<string, number> };
        if (data.rates) {
          setCustomRates(data.rates);
        }
      }
    } catch {
      // Offline / sandbox fallback: retain built-in rates cleanly
    } finally {
      const now = new Date();
      const label = now.toLocaleString('en-GB', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      setRatesLabel(`Rates of ${label}`);
      setRefreshingRates(false);
    }
  };

  return (
    <motion.div
      initial={{ x: '22%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '22%', opacity: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className={`relative flex flex-col h-full w-full select-none will-change-transform ${
        skin.isBlueprint ? 'bg-blueprint-grid' : ''
      }`}
      style={{ backgroundColor: skin.canvasBg, color: skin.ink }}
    >
      {/* Top Header */}
      <header className="relative flex items-center justify-center px-5 pt-[max(16px,env(safe-area-inset-top))] pb-2 shrink-0">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to calculator"
          className="absolute left-4 w-11 h-11 rounded-full flex items-center justify-center cursor-pointer transition-transform active:scale-90"
          style={{ color: skin.ink }}
        >
          <ArrowLeft className="w-5 h-5" strokeWidth={2.1} />
        </button>
        <h1 className="font-condensed text-[21px] font-bold tracking-wider uppercase">
          CONVERT
        </h1>
      </header>

      {/* Horizontal Category Tabs */}
      <nav
        aria-label="Conversion categories"
        className="flex items-center gap-5 px-5 pt-1 pb-2 overflow-x-auto no-scrollbar shrink-0"
      >
        {CONVERTER_CATEGORIES.map((c) => {
          const active = c.id === category;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                onPlaySound('digit');
                setCategory(c.id);
              }}
              className="relative flex flex-col items-center pb-2 shrink-0 cursor-pointer whitespace-nowrap"
            >
              <span
                className="font-condensed text-[15px] font-bold tracking-wider uppercase transition-colors"
                style={{ color: active ? skin.ink : skin.inkMuted }}
              >
                {c.label}
              </span>
              <span
                className="mt-1 w-1.5 h-1.5 rounded-full transition-transform duration-200"
                style={{
                  backgroundColor: skin.accent,
                  transform: active ? 'scale(1)' : 'scale(0)',
                }}
              />
            </button>
          );
        })}
      </nav>

      {/* Conversion Display Area */}
      <div className="flex-1 flex flex-col items-center justify-center px-5 gap-1.5 min-h-[240px]">
        {/* Source Unit Selector */}
        <button
          type="button"
          onClick={() => setPickerTarget('from')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full cursor-pointer transition-opacity hover:opacity-80 active:scale-95"
        >
          {fromUnit.flag && <span className="text-[16px] leading-none">{fromUnit.flag}</span>}
          <span className="font-condensed text-[15px] font-bold tracking-wide uppercase">
            {fromUnit.name}
          </span>
          <span
            className="font-condensed text-[15px] font-bold tracking-wide uppercase"
            style={{ color: skin.accent }}
          >
            {fromUnit.code}
          </span>
          <ChevronsUpDown className="w-3.5 h-3.5" style={{ color: skin.inkMuted }} />
        </button>

        {/* Source Numeric Display */}
        <div className="w-full flex justify-center">
          <DotMatrixDisplay
            value={formattedInput}
            skin={skin}
            legacyFont={settings.legacyFont}
            liteEffectsMode={settings.liteEffectsMode}
            isMuted={inputStr === '0'}
            baseHeight={74}
            maxWidth={330}
          />
        </div>

        {/* Circular Swap Button */}
        <button
          type="button"
          onClick={handleSwap}
          aria-label="Swap units"
          className="my-1 w-10 h-10 rounded-full flex items-center justify-center cursor-pointer transition-transform active:scale-90 active:rotate-180"
          style={{ backgroundColor: skin.accentSoft, color: skin.accent }}
        >
          <ArrowUpDown className="w-4 h-4" strokeWidth={2.3} />
        </button>

        {/* Target Unit Selector */}
        <button
          type="button"
          onClick={() => setPickerTarget('to')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full cursor-pointer transition-opacity hover:opacity-80 active:scale-95"
        >
          {toUnit.flag && <span className="text-[16px] leading-none">{toUnit.flag}</span>}
          <span className="font-condensed text-[15px] font-bold tracking-wide uppercase">
            {toUnit.name}
          </span>
          <span
            className="font-condensed text-[15px] font-bold tracking-wide uppercase"
            style={{ color: skin.accent }}
          >
            {toUnit.code}
          </span>
          <ChevronsUpDown className="w-3.5 h-3.5" style={{ color: skin.inkMuted }} />
        </button>

        {/* Target Converted Output */}
        <div
          className="w-full flex items-center justify-center min-h-[54px]"
          data-testid="converter-target-display"
        >
          <span
            className="font-bold tabular-nums tracking-tight leading-none text-center whitespace-nowrap"
            style={{
              color: skin.accent,
              fontSize:
                targetDisplayWithSymbol.length > 14
                  ? '32px'
                  : targetDisplayWithSymbol.length > 10
                    ? '38px'
                    : '46px',
            }}
          >
            {targetDisplayWithSymbol}
          </span>
        </div>

        {/* Formula / Rate Line */}
        <div className="flex flex-col items-center gap-1 mt-0.5">
          <span
            className="text-[12px] font-medium tabular-nums"
            style={{ color: skin.inkMuted }}
          >
            {rateLine}
          </span>

          {category === 'CURRENCY' && (
            <button
              type="button"
              onClick={handleRefreshRates}
              className="flex items-center gap-1.5 text-[11px] font-medium cursor-pointer hover:opacity-80"
              style={{ color: skin.inkMuted }}
            >
              <span>• {ratesLabel}</span>
              <RefreshCw
                className={`w-3 h-3 ${refreshingRates ? 'animate-spin' : ''}`}
              />
            </button>
          )}
        </div>
      </div>

      {/* Converter 4 x 4 Keypad */}
      <div className="px-4 pb-[max(20px,env(safe-area-inset-bottom))] pt-2 shrink-0">
        <div className="grid grid-cols-4 gap-y-1.5">
          {[
            { id: '7', label: '7', kind: 'num', onClick: () => handleDigit('7') },
            { id: '8', label: '8', kind: 'num', onClick: () => handleDigit('8') },
            { id: '9', label: '9', kind: 'num', onClick: () => handleDigit('9') },
            { id: 'BS', label: 'BS', kind: 'fn', onClick: handleBackspace },
            { id: '4', label: '4', kind: 'num', onClick: () => handleDigit('4') },
            { id: '5', label: '5', kind: 'num', onClick: () => handleDigit('5') },
            { id: '6', label: '6', kind: 'num', onClick: () => handleDigit('6') },
            { id: 'C', label: 'C', kind: 'fn', onClick: handleClear },
            { id: '1', label: '1', kind: 'num', onClick: () => handleDigit('1') },
            { id: '2', label: '2', kind: 'num', onClick: () => handleDigit('2') },
            { id: '3', label: '3', kind: 'num', onClick: () => handleDigit('3') },
            { id: '+/-', label: '+/-', kind: 'fn', onClick: handleToggleSign },
            { id: 'ANS', label: 'ANS', kind: 'accent', onClick: handleAns },
            { id: '0', label: '0', kind: 'num', onClick: () => handleDigit('0') },
            { id: '.', label: '.', kind: 'num', onClick: () => handleDigit('.') },
            {
              id: 'COPY',
              label: 'COPY',
              kind: 'accent',
              onClick: () => onCopy(formattedTarget),
            },
          ].map((k) => (
            <button
              key={k.id}
              type="button"
              onPointerDown={(e) => {
                e.currentTarget.setAttribute('data-pressed', 'true');
              }}
              onPointerUp={(e) => e.currentTarget.removeAttribute('data-pressed')}
              onPointerLeave={(e) => e.currentTarget.removeAttribute('data-pressed')}
              onPointerCancel={(e) => e.currentTarget.removeAttribute('data-pressed')}
              onClick={k.onClick}
              aria-label={
                k.id === 'BS'
                  ? 'Backspace'
                  : k.id === 'COPY'
                    ? 'Copy converted result'
                    : k.id === 'ANS'
                      ? 'Insert last calculator answer'
                      : k.label
              }
              className="calc-key h-[56px] sm:h-[60px] flex items-center justify-center rounded-full cursor-pointer"
            >
              {k.id === 'BS' ? (
                <BackspaceIcon color={skin.ink} />
              ) : k.id === 'COPY' ? (
                <Copy className="w-[21px] h-[21px]" style={{ color: skin.accent }} />
              ) : (
                <span
                  className={
                    k.id === 'ANS'
                      ? 'font-condensed text-[21px] font-bold tracking-wide'
                      : 'text-[26px] font-medium tabular-nums'
                  }
                  style={{
                    color: k.kind === 'accent' ? skin.accent : skin.ink,
                  }}
                >
                  {k.label}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Unit / Currency Picker Sheet */}
      <UnitPickerSheet
        open={pickerTarget !== null}
        onClose={() => setPickerTarget(null)}
        category={category}
        units={catConfig.units}
        selectedId={pickerTarget === 'from' ? fromUnit.id : toUnit.id}
        onSelect={(unitId) => {
          if (!pickerTarget) return;
          setUnitSelections((prev) => ({
            ...prev,
            [category]: {
              ...prev[category],
              [pickerTarget]: unitId,
            },
          }));
        }}
        skin={skin}
      />
    </motion.div>
  );
};
