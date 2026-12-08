import React from 'react';
import { AlertTriangle, ShieldCheck, Wand2 } from 'lucide-react';
import type { ThemeMode, ThemeTokens } from '../types/palette';
import { getContrastRatio, getWcagRating } from '../utils/color';

interface WcagAuditPanelProps {
  tokens: ThemeTokens;
  themeMode: ThemeMode;
  onAutoFix?: () => void;
}

export const WcagAuditPanel: React.FC<WcagAuditPanelProps> = ({
  tokens,
  themeMode,
  onAutoFix,
}) => {
  const checks = [
    {
      label: 'Text on Surface',
      fg: tokens.text,
      bg: tokens.surface,
    },
    {
      label: 'Text on Background',
      fg: tokens.text,
      bg: tokens.background,
    },
    {
      label: 'On-Primary on Primary',
      fg: tokens.onPrimary,
      bg: tokens.primary,
    },
    {
      label: 'Muted Text on Surface',
      fg: tokens.mutedText,
      bg: tokens.surface,
    },
  ];

  const ratingStyle = (rating: ReturnType<typeof getWcagRating>) => {
    switch (rating) {
      case 'AAA':
        return 'bg-emerald-500/12 text-emerald-700 border-emerald-500/25';
      case 'AA':
        return 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20';
      case 'AA Large':
        return 'bg-amber-500/12 text-amber-700 border-amber-500/25';
      case 'Fail':
        return 'bg-rose-500/12 text-rose-700 border-rose-500/25';
    }
  };

  const failingCount = checks.filter((c) => getContrastRatio(c.fg, c.bg) < 4.5).length;

  return (
    <div className="rounded-2xl border border-[#E7E3F0] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          {failingCount > 0 ? (
            <AlertTriangle className="w-4 h-4 text-amber-600" aria-hidden="true" />
          ) : (
            <ShieldCheck className="w-4 h-4 text-emerald-600" aria-hidden="true" />
          )}
          <h4 className="text-sm font-semibold text-[#181523]">
            WCAG 2.1 Contrast &amp; Accessibility Audit
          </h4>
        </div>
        <div className="flex items-center gap-2">
          {failingCount > 0 && onAutoFix && (
            <button
              type="button"
              onClick={onAutoFix}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-800 border border-amber-500/30 text-[11px] font-semibold hover:bg-amber-500/25 transition-colors cursor-pointer"
            >
              <Wand2 className="w-3 h-3" aria-hidden="true" />
              Auto-Fix ({failingCount})
            </button>
          )}
          <span className="text-xs font-medium text-[#6B657B] capitalize">
            {themeMode} Palette
          </span>
        </div>
      </div>

      {failingCount > 0 && (
        <div className="mb-3 rounded-xl border border-amber-500/25 bg-amber-500/8 px-3 py-2 text-[11px] text-amber-900">
          {failingCount} {failingCount === 1 ? 'pair is' : 'pairs are'} below WCAG AA (4.5:1) for body text.
          {onAutoFix ? ' Click Auto-Fix to adjust foreground lightness automatically.' : ''}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {checks.map((item) => {
          const ratio = getContrastRatio(item.fg, item.bg);
          const rating = getWcagRating(ratio);
          return (
            <div
              key={item.label}
              className="rounded-xl border border-[#ECE8F4] bg-[#FAF9FC] px-3 py-2.5"
            >
              <div className="text-[11px] font-medium text-[#6B657B] truncate mb-1">
                {item.label}
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-bold tabular-nums text-[#181523]">
                  {ratio.toFixed(1)}:1
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${ratingStyle(
                    rating
                  )}`}
                >
                  {rating}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
