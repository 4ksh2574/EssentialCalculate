import React from 'react';
import {
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { X } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass';
import { SkinTheme } from '../types/calculator';
import { GraphModel } from '../logic/graphing';
import { formatCleanNumber } from '../logic/solver';

interface EquationGraphPanelProps {
  model: GraphModel;
  skin: SkinTheme;
  liteEffectsMode: boolean;
  compact?: boolean;
  onClose: () => void;
}

function formatAxisTick(val: unknown): string {
  const num = Number(val);
  if (!Number.isFinite(num)) return '';
  if (Math.abs(num) < 1e-9) return '0';
  if (Math.abs(num) >= 1e5 || (Math.abs(num) > 0 && Math.abs(num) < 1e-2)) {
    return num.toExponential(1).replace(/\.?0+e/, 'e');
  }
  return String(Number(num.toFixed(1)));
}

export const EquationGraphPanel: React.FC<EquationGraphPanelProps> = ({
  model,
  skin,
  liteEffectsMode,
  compact = false,
  onClose,
}) => {
  const secondaryStroke = skin.isDark ? 'rgba(255,255,255,0.68)' : 'rgba(26,25,23,0.65)';

  return (
    <div
      className="relative z-20 w-full max-w-[356px] mx-auto mt-1.5 rounded-2xl px-2.5 pt-1.5 pb-1 border"
      style={{
        backgroundColor: skin.sciDrawerBg,
        borderColor: skin.divider,
      }}
      data-testid="equation-graph-panel"
    >
      {/* Header row */}
      <div className="flex items-center justify-between gap-2 px-1 mb-0.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex items-center gap-1 font-condensed text-[10px] font-bold uppercase tracking-wider truncate" style={{ color: skin.inkMuted }}>
            <span
              className="inline-block w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: skin.accent }}
            />
            <span className="truncate">{model.series1Label}</span>
          </span>
          {model.series2Label && (
            <span className="flex items-center gap-1 font-condensed text-[10px] font-bold uppercase tracking-wider truncate" style={{ color: skin.inkMuted }}>
              <span
                className="inline-block w-2 h-0.5 shrink-0"
                style={{ backgroundColor: secondaryStroke }}
              />
              <span className="truncate">{model.series2Label}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {model.solveSummary && (
            <span
              className="px-1.5 py-0.5 rounded font-condensed text-[10px] font-bold tracking-wide max-w-[140px] truncate"
              style={{
                backgroundColor: skin.accentSoft,
                color: skin.accent,
              }}
              data-testid="graph-solve-summary"
            >
              {model.solveSummary}
            </span>
          )}
          <GlassButton
            size="xs"
            material="clear"
            tint={0.14}
            glassDisabled={liteEffectsMode}
            icon={<X className="w-3 h-3" />}
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            aria-label="Hide equation graph"
            className="!size-6 opacity-80 hover:opacity-100"
            style={{ color: skin.inkMuted }}
          />
        </div>
      </div>

      {/* Recharts Plot */}
      <div className={`w-full min-w-0 ${compact ? 'h-[118px]' : 'h-[144px]'}`}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <ComposedChart
            data={model.points}
            margin={{ top: 8, right: 10, bottom: 0, left: -4 }}
          >
            <CartesianGrid stroke={skin.divider} strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="x"
              type="number"
              domain={model.xDomain}
              allowDataOverflow
              tick={{ fill: skin.inkMuted, fontSize: 9 }}
              tickFormatter={formatAxisTick}
              stroke={skin.divider}
              tickLine={false}
              height={18}
              minTickGap={26}
            />
            <YAxis
              type="number"
              domain={model.yDomain}
              allowDataOverflow
              tick={{ fill: skin.inkMuted, fontSize: 9 }}
              tickFormatter={formatAxisTick}
              stroke={skin.divider}
              tickLine={false}
              width={34}
            />
            <ReferenceLine x={0} stroke={skin.inkMuted} strokeOpacity={0.35} strokeWidth={1} />
            <ReferenceLine y={0} stroke={skin.inkMuted} strokeOpacity={0.35} strokeWidth={1} />

            <Tooltip
              isAnimationActive={false}
              contentStyle={{
                backgroundColor: skin.toastBg,
                color: skin.toastText,
                border: 'none',
                borderRadius: '8px',
                padding: '4px 8px',
                fontSize: '11px',
                boxShadow: '0 6px 16px rgba(0,0,0,0.2)',
              }}
              labelStyle={{ color: skin.toastText, fontWeight: 700, marginBottom: 2 }}
              labelFormatter={(val) => `${model.xLabel} = ${formatCleanNumber(Number(val))}`}
              formatter={(value: unknown, name: unknown) => {
                const label = name === 'y2' ? model.series2Label || 'RHS' : model.series1Label;
                return [typeof value === 'number' ? formatCleanNumber(value) : String(value), label];
              }}
            />

            <Line
              type="monotone"
              dataKey="y1"
              stroke={skin.accent}
              strokeWidth={2.2}
              dot={false}
              connectNulls={false}
              isAnimationActive={!liteEffectsMode}
              animationDuration={220}
            />

            {model.series2Label && (
              <Line
                type="monotone"
                dataKey="y2"
                stroke={secondaryStroke}
                strokeWidth={1.75}
                strokeDasharray="4 3"
                dot={false}
                connectNulls={false}
                isAnimationActive={!liteEffectsMode}
                animationDuration={220}
              />
            )}

            {model.markers.map((m, idx) => (
              <ReferenceDot
                key={`root-${idx}-${m.x}-${m.y}`}
                x={m.x}
                y={m.y}
                r={4.2}
                fill={skin.accent}
                stroke={skin.canvasBg}
                strokeWidth={1.6}
                label={{
                  value: m.label,
                  position: 'top',
                  fill: skin.ink,
                  fontSize: 9,
                  fontWeight: 700,
                }}
              />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
