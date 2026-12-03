import React, { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { CryptoAsset } from '../types/wallet';
import { CryptoIcon } from './CryptoIcons';

type TimeRange = 'All' | '1Y' | '1M' | '1W';

interface PortfolioAnalyticsViewProps {
  assets: CryptoAsset[];
  totalUsdt: number;
  onBack: () => void;
}

const TIME_RANGES: TimeRange[] = ['All', '1Y', '1M', '1W'];

const RANGE_SERIES: Record<
  TimeRange,
  { periodLabel: string; deltaPct: number; ratios: number[] }
> = {
  All: {
    periodLabel: 'All time',
    deltaPct: 42.6,
    ratios: [
      0.46, 0.49, 0.48, 0.52, 0.55, 0.53, 0.58, 0.61, 0.59, 0.63, 0.66, 0.65,
      0.69, 0.72, 0.70, 0.74, 0.77, 0.76, 0.81, 0.84, 0.83, 0.87, 0.89, 0.91,
      0.94, 0.96, 0.98, 1.0,
    ],
  },
  '1Y': {
    periodLabel: 'Past year',
    deltaPct: 24.8,
    ratios: [
      0.64, 0.66, 0.65, 0.68, 0.70, 0.69, 0.72, 0.75, 0.73, 0.76, 0.79, 0.78,
      0.81, 0.80, 0.83, 0.85, 0.84, 0.87, 0.89, 0.88, 0.91, 0.93, 0.92, 0.95,
      0.97, 0.96, 0.99, 1.0,
    ],
  },
  '1M': {
    periodLabel: 'Last month',
    deltaPct: 11.4,
    ratios: [
      0.78, 0.79, 0.81, 0.80, 0.82, 0.84, 0.83, 0.85, 0.84, 0.86, 0.88, 0.87,
      0.89, 0.90, 0.89, 0.91, 0.93, 0.92, 0.94, 0.95, 0.94, 0.96, 0.97, 0.96,
      0.98, 0.99, 0.99, 1.0,
    ],
  },
  '1W': {
    periodLabel: 'Past 7 days',
    deltaPct: 4.8,
    ratios: [
      0.91, 0.92, 0.915, 0.93, 0.925, 0.94, 0.935, 0.95, 0.945, 0.955, 0.96,
      0.952, 0.965, 0.97, 0.968, 0.975, 0.98, 0.976, 0.984, 0.988, 0.985, 0.99,
      0.993, 0.991, 0.995, 0.997, 0.998, 1.0,
    ],
  },
};

function formatCompactUsd(val: number): string {
  if (val >= 1000) {
    const k = val / 1000;
    return `US$ ${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return `US$ ${Math.round(val)}`;
}

export const PortfolioAnalyticsView: React.FC<PortfolioAnalyticsViewProps> = ({
  assets,
  totalUsdt,
  onBack,
}) => {
  const [range, setRange] = useState<TimeRange>('1M');
  const [activeBarIndex, setActiveBarIndex] = useState<number | null>(null);

  const series = RANGE_SERIES[range];

  const bars = useMemo(() => {
    return series.ratios.map((ratio, i) => ({
      index: i,
      value: totalUsdt > 0 ? ratio * totalUsdt : 0,
    }));
  }, [series, totalUsdt]);

  const maxBarValue = useMemo(() => {
    const peak = Math.max(...bars.map((b) => b.value));
    return peak > 0 ? peak * 1.06 : 100;
  }, [bars]);

  const displayedValue =
    activeBarIndex !== null && bars[activeBarIndex]
      ? bars[activeBarIndex].value
      : totalUsdt;

  const periodStartValue = bars[0]?.value ?? totalUsdt;
  const periodDeltaUsd = displayedValue - periodStartValue;
  const isPositiveDelta = periodDeltaUsd >= 0;

  const sortedAssets = useMemo(
    () =>
      [...assets].sort(
        (a, b) => b.balance * b.priceUsd - a.balance * a.priceUsd
      ),
    [assets]
  );

  const gridLevels = [1, 0.66, 0.33, 0];

  return (
    <section aria-label="Portfolio Analytics" className="space-y-4">
      {/* Top Page Title + Back Button */}
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Wallet"
          className="mt-0.5 w-10 h-10 rounded-xl bg-[#1C2230] border border-white/[0.08] hover:border-[#0EA5E9]/50 flex items-center justify-center text-slate-300 hover:text-white transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9]"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">
            Portfolio Analytics
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5 leading-relaxed">
            Track your investment portfolio value and performance
          </p>
        </div>
      </div>

      {/* Portfolio Value & Blue Bar Columns Card (matching reference screenshot) */}
      <div className="rounded-3xl bg-[#121824] border border-white/[0.08] p-5 space-y-5">
        {/* Top Portfolio Value Header */}
        <div className="flex flex-col items-start">
          <span className="text-xs font-medium text-slate-400">
            Portfolio Value
          </span>

          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="font-mono-num text-2xl sm:text-3xl font-bold tracking-tight text-white">
              US${' '}
              {displayedValue.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </div>

          <div className="mt-1 flex items-center gap-2 text-xs">
            <span
              className={`font-mono-num font-semibold ${
                isPositiveDelta ? 'text-[#38BDF8]' : 'text-rose-400'
              }`}
            >
              {isPositiveDelta ? 'US$ +' : 'US$ -'}
              {Math.abs(periodDeltaUsd).toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
            <span className="text-slate-400">
              {activeBarIndex !== null
                ? `Point ${activeBarIndex + 1} of ${bars.length}`
                : series.periodLabel}
            </span>
          </div>
        </div>

        {/* Blue Vertical Bars Chart with Y-axis US$ Labels & Horizontal Gridlines */}
        <div className="relative pt-1">
          <div className="flex items-stretch gap-3">
            {/* Y-Axis Labels */}
            <div className="flex flex-col justify-between text-[11px] font-mono-num text-slate-400 shrink-0 py-0.5 select-none">
              {gridLevels.map((lvl) => (
                <span key={lvl} className="leading-none">
                  {formatCompactUsd(maxBarValue * lvl)}
                </span>
              ))}
            </div>

            {/* Bars Plot Area */}
            <div className="relative flex-1 h-40 sm:h-44">
              {/* 4 Horizontal Gridlines */}
              <div
                aria-hidden="true"
                className="absolute inset-0 flex flex-col justify-between pointer-events-none"
              >
                {gridLevels.map((lvl) => (
                  <div
                    key={lvl}
                    className="w-full border-b border-white/[0.07]"
                  />
                ))}
              </div>

              {/* Vertical Blue Column Bars */}
              <div
                className="relative z-10 h-full flex items-end gap-[3px] sm:gap-1"
                onMouseLeave={() => setActiveBarIndex(null)}
              >
                {bars.map((bar, idx) => {
                  const heightPct = Math.max(
                    6,
                    Math.min(100, (bar.value / maxBarValue) * 100)
                  );
                  const isActive = activeBarIndex === idx;
                  const isDimmed =
                    activeBarIndex !== null && activeBarIndex !== idx;

                  return (
                    <button
                      key={bar.index}
                      type="button"
                      onMouseEnter={() => setActiveBarIndex(idx)}
                      onClick={() =>
                        setActiveBarIndex((prev) => (prev === idx ? null : idx))
                      }
                      aria-label={`US$ ${bar.value.toFixed(2)}`}
                      className="flex-1 h-full flex items-end focus:outline-none group"
                    >
                      <span
                        style={{ height: `${heightPct}%` }}
                        className={`w-full rounded-t-[3px] transition-all duration-150 ${
                          isActive
                            ? 'bg-[#60B5FF] shadow-[0_0_12px_rgba(41,151,255,0.45)]'
                            : isDimmed
                            ? 'bg-[#2997FF]/55'
                            : 'bg-[#2997FF] group-hover:bg-[#52ADFF]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Rounded Pill Selector: All · 1Y · 1M · 1W */}
        <div
          role="tablist"
          aria-label="Timeframe Selector"
          className="rounded-full bg-[#1E2633] p-1 grid grid-cols-4 items-center gap-1"
        >
          {TIME_RANGES.map((tf) => {
            const isSelected = range === tf;
            return (
              <button
                key={tf}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => {
                  setRange(tf);
                  setActiveBarIndex(null);
                }}
                className={`h-9 rounded-full text-xs font-semibold font-mono-num transition-all whitespace-nowrap ${
                  isSelected
                    ? 'bg-[#5A6372]/75 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tf}
              </button>
            );
          })}
        </div>
      </div>

      {/* Portfolio Asset Breakdown */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-sm font-semibold text-slate-200">Allocation Breakdown</h2>
          <span className="text-xs text-slate-400">Share & Value</span>
        </div>

        <div className="space-y-2">
          {sortedAssets.map((asset) => {
            const usdVal = asset.balance * asset.priceUsd;
            const sharePct = totalUsdt > 0 ? (usdVal / totalUsdt) * 100 : 0;

            return (
              <div
                key={asset.id}
                className="rounded-2xl bg-[#1C2230] border border-white/[0.07] px-4 py-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <CryptoIcon symbol={asset.symbol} iconUrl={asset.iconUrl} className="w-9 h-9" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">
                        {asset.nameEn}
                      </p>
                      <p className="text-xs text-slate-400 font-mono-num">
                        {sharePct.toFixed(1)}% of portfolio
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-mono-num text-sm font-semibold text-white">
                      $
                      {usdVal.toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </p>
                    <p className="font-mono-num text-xs text-slate-400">
                      {asset.balance.toLocaleString('en-US', { maximumFractionDigits: 4 })}{' '}
                      {asset.symbol}
                    </p>
                  </div>
                </div>

                {/* Allocation bar */}
                <div className="h-1.5 w-full rounded-full bg-white/[0.05] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#0EA5E9] to-[#38BDF8]"
                    style={{ width: `${Math.max(2, Math.min(100, sharePct))}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
