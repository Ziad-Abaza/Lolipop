import React, { useState } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  Check,
  CheckCircle2,
  Layers,
  LayoutGrid,
  Moon,
  Settings,
  Sun,
} from 'lucide-react';
import type { PaletteItem, PreviewMode, ThemeMode } from '../types/palette';
import { getVividFromSurface, hexWithAlpha } from '../utils/color';

interface MiniUiPreviewProps {
  palette: PaletteItem;
  previewMode: PreviewMode;
  themeMode: ThemeMode;
  onToggleTheme?: (mode: ThemeMode) => void;
  size?: 'card' | 'expanded';
}

export const MiniUiPreview: React.FC<MiniUiPreviewProps> = ({
  palette,
  previewMode,
  themeMode,
  onToggleTheme,
  size = 'card',
}) => {
  const t = themeMode === 'light' ? palette.light : palette.dark;
  const domain = palette.sampleDomain ?? {
    appName: palette.name,
    appInitial: palette.name.charAt(0).toUpperCase() || 'L',
    kpi1Label: 'Active Users',
    kpi1Value: '1,420',
    kpi1Delta: '+18%',
    kpi2Label: 'Queue Status',
    kpi2Value: '#Q-089',
    kpi2Badge: 'Active',
    rowTitle: 'Release Pipeline Check',
    rowAction: 'Review',
    heroEyebrow: 'Modern Workflow',
    heroHeadline: 'Ship interfaces with confidence.',
    heroSubcopy: 'Consistent tokens, accessible contrast, and effortless dark mode.',
    heroCta: 'Get Started',
  };

  const isExpanded = size === 'expanded';
  const harmony = palette.harmony ?? 'analogous';
  const distribution = palette.distribution ?? '60-30-10';

  type DashTab = 'Overview' | 'Analytics' | 'Queue' | 'Settings';
  type LandingTab = 'Product' | 'Pricing' | 'Docs';
  const [dashTab, setDashTab] = useState<DashTab>('Overview');
  const [landingTab, setLandingTab] = useState<LandingTab>('Product');
  const [rowDone, setRowDone] = useState(false);
  const [ctaDone, setCtaDone] = useState(false);
  const [demoBooked, setDemoBooked] = useState(false);
  const [settingAlerts, setSettingAlerts] = useState(true);
  const [settingAutoSync, setSettingAutoSync] = useState(false);

  const isMono = harmony === 'monochromatic';
  const isAnalogous = harmony === 'analogous';
  const isComplementary = harmony === 'complementary';
  const isTriadic = harmony === 'triadic';
  const isTetradic = harmony === 'tetradic';

  const is603010 = distribution === '60-30-10';
  const is80155 = distribution === '80-15-5';
  const triad3Color = getVividFromSurface(t.surfaceAlt, themeMode === 'dark');

  // Solid primary CTA guarantees contrast of onPrimary against primary across all palettes
  const primaryCtaStyle: React.CSSProperties = {
    backgroundColor: t.primary,
    color: t.onPrimary,
  };

  // Distribution governs surface area ratio:
  // - 60-30-10: strong 30% secondary presence (sidebar + secondary panels in surfaceAlt)
  // - 70-20-10: balanced 20% secondary (sidebar in surfaceAlt, main rows in surface)
  // - 80-15-5: 80% dominant canvas/surface, minimal 15% secondary, 5% restrained accent
  const sidebarBg = is80155 ? t.surface : t.surfaceAlt;
  const secondaryPanelBg = is80155 ? t.surface : t.surfaceAlt;
  const actionRowBg = is603010 && !isExpanded ? t.surfaceAlt : t.surface;
  const cardBorderColor = t.border;

  const kpi1BadgeColor = is80155 ? t.mutedText : t.primary;
  const kpi2BadgeColor = is80155
    ? t.mutedText
    : isMono
      ? t.primary
      : isComplementary || isTriadic || isTetradic || isAnalogous
        ? t.accent
        : t.success;
  const eyebrowColor = is80155 ? t.primary : isMono ? t.primary : t.accent;

  const secondaryBtnStyle: React.CSSProperties = {
    backgroundColor: t.surfaceAlt,
    borderColor: t.border,
    color: t.text,
  };

  const ThemeTogglePill = (
    <div
      className="inline-flex items-center rounded-lg p-0.5 border text-[11px] font-medium shrink-0"
      style={{
        backgroundColor: t.surface,
        borderColor: t.border,
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => onToggleTheme?.('light')}
        aria-label={`Switch ${palette.name} preview to light mode`}
        className="inline-flex items-center gap-1 px-2 py-1 rounded-md transition-colors cursor-pointer"
        style={
          themeMode === 'light'
            ? { backgroundColor: t.primary, color: t.onPrimary }
            : { color: t.mutedText }
        }
      >
        <Sun className="w-3 h-3" aria-hidden="true" />
        <span>Light</span>
      </button>
      <button
        type="button"
        onClick={() => onToggleTheme?.('dark')}
        aria-label={`Switch ${palette.name} preview to dark mode`}
        className="inline-flex items-center gap-1 px-2 py-1 rounded-md transition-colors cursor-pointer"
        style={
          themeMode === 'dark'
            ? { backgroundColor: t.primary, color: t.onPrimary }
            : { color: t.mutedText }
        }
      >
        <Moon className="w-3 h-3" aria-hidden="true" />
        <span>Dark</span>
      </button>
    </div>
  );

  if (previewMode === 'landing') {
    return (
      <div
        className={`w-full transition-colors duration-200 select-none ${
          isExpanded ? 'p-5 sm:p-6 rounded-2xl border' : 'p-4'
        }`}
        style={{
          backgroundColor: t.background,
          borderColor: t.border,
          color: t.text,
        }}
      >
        {/* Mini Website Navbar */}
        <div
          className="flex items-center justify-between gap-3 pb-3 mb-3.5 border-b"
          style={{ borderColor: t.border }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold shrink-0"
              style={primaryCtaStyle}
            >
              {domain.appInitial}
            </span>
            <span className="text-xs font-semibold tracking-[-0.01em] truncate" style={{ color: t.text }}>
              {domain.appName}
            </span>
            {isExpanded && (
              <nav className="hidden sm:flex items-center gap-1 ml-3 text-[11px]" aria-label="Preview navigation">
                {(['Product', 'Pricing', 'Docs'] as const).map((tab) => {
                  const active = landingTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setLandingTab(tab);
                      }}
                      className="px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer"
                      style={
                        active
                          ? { backgroundColor: t.surfaceAlt, color: t.text }
                          : { color: t.mutedText }
                      }
                    >
                      {tab}
                    </button>
                  );
                })}
              </nav>
            )}
          </div>
          {onToggleTheme ? (
            ThemeTogglePill
          ) : (
            <span
              className="px-2 py-0.5 rounded-md text-[10px] font-semibold"
              style={{ backgroundColor: t.primary, color: t.onPrimary }}
            >
              {domain.heroCta}
            </span>
          )}
        </div>

        {/* Landing Sub-views when Pricing / Docs tab is active in Expanded mode */}
        {isExpanded && landingTab === 'Pricing' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              className="rounded-xl border p-4"
              style={{ backgroundColor: t.surface, borderColor: cardBorderColor }}
            >
              <div className="text-[11px] font-semibold" style={{ color: t.mutedText }}>
                Starter
              </div>
              <div className="text-xl font-bold tabular-nums tracking-tight mt-1" style={{ color: t.text }}>
                $19 <span className="text-xs font-normal" style={{ color: t.mutedText }}>/mo</span>
              </div>
              <p className="text-xs mt-1.5 leading-relaxed" style={{ color: t.mutedText }}>
                Up to 5 team members and live token sync.
              </p>
            </div>
            <div
              className="rounded-xl border p-4"
              style={{
                backgroundColor: t.surfaceAlt,
                borderColor: cardBorderColor,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold" style={{ color: t.primary }}>
                  Pro Scale
                </span>
                <span
                  className="text-[10px] font-semibold"
                  style={{ color: t.accent }}
                >
                  Recommended
                </span>
              </div>
              <div className="text-xl font-bold tabular-nums tracking-tight mt-1" style={{ color: t.text }}>
                $49 <span className="text-xs font-normal" style={{ color: t.mutedText }}>/mo</span>
              </div>
              <p className="text-xs mt-1.5 leading-relaxed" style={{ color: t.mutedText }}>
                Unlimited workspaces, WCAG CI checks, and SSO.
              </p>
            </div>
          </div>
        ) : isExpanded && landingTab === 'Docs' ? (
          <div
            className="rounded-xl border p-4 font-mono text-xs"
            style={{ backgroundColor: t.surface, borderColor: cardBorderColor, color: t.text }}
          >
            <div className="text-[11px] font-sans font-semibold mb-1.5" style={{ color: t.mutedText }}>
              Quick Install
            </div>
            <code>npm i @lolipop/tokens &amp;&amp; npx lolipop init</code>
          </div>
        ) : isExpanded ? (
          /* Expanded Landing: Asymmetric Split Hero + Live Telemetry Card */
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
            <div
              className="md:col-span-7 rounded-xl border p-5 flex flex-col justify-between"
              style={{
                backgroundColor: t.surface,
                borderColor: cardBorderColor,
              }}
            >
              <div>
                <div
                  className="text-[10px] font-semibold uppercase tracking-[0.08em] mb-2"
                  style={{ color: eyebrowColor }}
                >
                  {domain.heroEyebrow}
                </div>

                <h4
                  className="font-display font-bold tracking-[-0.025em] leading-[1.15] text-xl sm:text-2xl mb-2.5"
                  style={{ color: t.text }}
                >
                  {domain.heroHeadline}
                </h4>

                <p
                  className="text-xs sm:text-[13px] leading-[1.55] max-w-md mb-4"
                  style={{ color: t.mutedText }}
                >
                  {domain.heroSubcopy}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCtaDone((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg font-semibold px-3.5 py-2 text-xs cursor-pointer transition-[filter] hover:brightness-95"
                  style={primaryCtaStyle}
                >
                  {ctaDone ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Trial Activated</span>
                    </>
                  ) : (
                    <>
                      <span>{domain.heroCta}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDemoBooked((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg font-medium border px-3.5 py-2 text-xs cursor-pointer transition-[filter] hover:brightness-95"
                  style={secondaryBtnStyle}
                >
                  {demoBooked ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Demo Requested</span>
                    </>
                  ) : (
                    <span>Book Demo</span>
                  )}
                </button>
              </div>
            </div>

            {/* Right Column: Compact Product Proof Panel */}
            <div
              className="md:col-span-5 rounded-xl border p-4 flex flex-col justify-between gap-3"
              style={{
                backgroundColor: secondaryPanelBg,
                borderColor: cardBorderColor,
              }}
            >
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b" style={{ borderColor: t.border }}>
                <span className="text-[11px] font-semibold" style={{ color: t.text }}>
                  System Health
                </span>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-medium" style={{ color: t.mutedText }}>
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: isMono ? t.primary : t.success }}
                  />
                  99.98% SLA
                </span>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[11px]" style={{ color: t.mutedText }}>
                    {domain.kpi1Label}
                  </span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-base font-bold tabular-nums tracking-tight" style={{ color: t.text }}>
                      {domain.kpi1Value}
                    </span>
                    <span className="text-[10px] font-semibold tabular-nums" style={{ color: kpi2BadgeColor }}>
                      {domain.kpi1Delta}
                    </span>
                  </div>
                </div>

                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[11px]" style={{ color: t.mutedText }}>
                    {domain.kpi2Label}
                  </span>
                  <span className="text-xs font-semibold tabular-nums" style={{ color: t.text }}>
                    {domain.kpi2Value}
                  </span>
                </div>
              </div>

              <div className="pt-2.5 border-t flex items-center justify-between gap-2 text-[10px]" style={{ borderColor: t.border }}>
                <span style={{ color: t.mutedText }}>Edge Latency</span>
                <span className="font-semibold tabular-nums" style={{ color: t.text }}>
                  18 ms
                </span>
              </div>
            </div>
          </div>
        ) : (
          /* Card Mode Landing */
          <>
            <div
              className="rounded-xl border p-3.5 mb-2.5"
              style={{
                backgroundColor: t.surface,
                borderColor: cardBorderColor,
              }}
            >
              <div
                className="text-[10px] font-semibold uppercase tracking-[0.08em] mb-1.5"
                style={{ color: eyebrowColor }}
              >
                {domain.heroEyebrow}
              </div>

              <h4
                className="font-display font-bold tracking-[-0.02em] leading-[1.2] text-[15px] mb-1.5"
                style={{ color: t.text }}
              >
                {domain.heroHeadline}
              </h4>

              <p
                className="text-[11px] leading-[1.45] line-clamp-2 mb-3"
                style={{ color: t.mutedText }}
              >
                {domain.heroSubcopy}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1 rounded-lg font-semibold px-2.5 py-1 text-[11px]"
                  style={primaryCtaStyle}
                >
                  {domain.heroCta}
                  <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                </span>
                <span
                  className="inline-flex items-center rounded-lg font-medium border px-2.5 py-1 text-[11px]"
                  style={secondaryBtnStyle}
                >
                  Book Demo
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div
                className="rounded-lg border px-2.5 py-2 flex items-center justify-between gap-2"
                style={{
                  backgroundColor: secondaryPanelBg,
                  borderColor: cardBorderColor,
                }}
              >
                <div className="min-w-0">
                  <div className="text-[10px] truncate" style={{ color: t.mutedText }}>
                    Uptime SLA
                  </div>
                  <div className="text-xs font-bold tabular-nums" style={{ color: t.text }}>
                    99.98%
                  </div>
                </div>
                <CheckCircle2
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: isMono ? t.primary : t.success }}
                  aria-hidden="true"
                />
              </div>
              <div
                className="rounded-lg border px-2.5 py-2 flex items-center justify-between gap-2"
                style={{
                  backgroundColor: secondaryPanelBg,
                  borderColor: cardBorderColor,
                }}
              >
                <div className="min-w-0">
                  <div className="text-[10px] truncate" style={{ color: t.mutedText }}>
                    {domain.kpi1Label}
                  </div>
                  <div className="text-xs font-bold tabular-nums" style={{ color: t.text }}>
                    {domain.kpi1Value}
                  </div>
                </div>
                <span
                  className="text-[10px] font-semibold tabular-nums"
                  style={{ color: kpi2BadgeColor }}
                >
                  {domain.kpi1Delta}
                </span>
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  // Dashboard Preview Mode with Sidebar
  const sidebarItems: { label: DashTab; icon: typeof LayoutGrid }[] = [
    { label: 'Overview', icon: LayoutGrid },
    { label: 'Analytics', icon: BarChart3 },
    { label: 'Queue', icon: Layers },
    { label: 'Settings', icon: Settings },
  ];

  return (
    <div
      className={`w-full transition-colors duration-200 select-none flex overflow-hidden ${
        isExpanded ? 'rounded-2xl border' : ''
      }`}
      style={{
        backgroundColor: t.background,
        borderColor: t.border,
        color: t.text,
      }}
    >
      {/* Dashboard Sidebar */}
      <aside
        className={`shrink-0 border-r flex flex-col justify-between ${
          isExpanded ? 'w-40 sm:w-44 p-3.5 hidden sm:flex' : 'w-11 p-2 items-center'
        }`}
        style={{
          backgroundColor: sidebarBg,
          borderColor: cardBorderColor,
        }}
      >
        <div>
          <div
            className={`flex items-center gap-2 mb-3.5 ${
              isExpanded ? 'px-1.5 py-1' : 'justify-center'
            }`}
          >
            <div
              className={`rounded-lg flex items-center justify-center font-bold shrink-0 ${
                isExpanded ? 'w-7 h-7 text-xs' : 'w-6 h-6 text-[11px]'
              }`}
              style={primaryCtaStyle}
            >
              {domain.appInitial}
            </div>
            {isExpanded && (
              <span className="text-xs font-bold tracking-[-0.01em] truncate" style={{ color: t.text }}>
                {domain.appName}
              </span>
            )}
          </div>

          <div className="space-y-1">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const isActive = dashTab === item.label;
              const itemStyle: React.CSSProperties = isActive
                ? {
                    backgroundColor: hexWithAlpha(t.primary, 0.14),
                    color: t.primary,
                  }
                : {
                    color: t.mutedText,
                  };
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDashTab(item.label);
                  }}
                  className={`w-full flex items-center rounded-lg transition-colors cursor-pointer ${
                    isExpanded ? 'gap-2 px-2.5 py-1.5' : 'justify-center p-1.5'
                  }`}
                  style={itemStyle}
                  title={item.label}
                  aria-label={`${item.label} tab`}
                  aria-pressed={isActive}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {isExpanded && (
                    <span className="text-[11px] font-semibold truncate">{item.label}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Workspace User Indicator */}
        <div
          className={`pt-2.5 border-t flex items-center ${
            isExpanded ? 'gap-2 px-1.5' : 'justify-center w-full'
          }`}
          style={{ borderColor: t.border }}
        >
          <span
            className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0"
            style={{
              backgroundColor: t.surfaceAlt,
              border: `1px solid ${t.border}`,
              color: t.text,
            }}
          >
            {domain.appInitial}
          </span>
          {isExpanded && (
            <div className="min-w-0">
              <div className="text-[10px] font-semibold truncate" style={{ color: t.text }}>
                Workspace
              </div>
              <div className="text-[9px] truncate" style={{ color: t.mutedText }}>
                Production
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main Dashboard Content */}
      <div className={`flex-1 min-w-0 ${isExpanded ? 'p-4 sm:p-5' : 'p-3.5'}`}>
        {/* Top App Header */}
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div className="min-w-0">
            <div
              className={`font-semibold tracking-[-0.01em] truncate ${isExpanded ? 'text-sm' : 'text-[13px]'}`}
              style={{ color: t.text }}
            >
              {domain.appName}
            </div>
            {isExpanded && (
              <div className="text-[11px] truncate" style={{ color: t.mutedText }}>
                Production Workspace
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isExpanded && (
              <span
                className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-medium"
                style={{ color: t.mutedText }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: t.success }}
                />
                Connected
              </span>
            )}
            {onToggleTheme && ThemeTogglePill}
          </div>
        </div>

        {/* Mobile Tab Strip for Expanded Dashboard */}
        {isExpanded && (
          <div className="flex sm:hidden items-center gap-1 mb-3 overflow-x-auto pb-1">
            {sidebarItems.map((item) => {
              const isActive = dashTab === item.label;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDashTab(item.label);
                  }}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap cursor-pointer"
                  style={
                    isActive
                      ? { backgroundColor: hexWithAlpha(t.primary, 0.14), color: t.primary }
                      : { backgroundColor: t.surfaceAlt, color: t.mutedText }
                  }
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}

        {dashTab === 'Analytics' ? (
          <div
            className="rounded-xl border p-3.5"
            style={{ backgroundColor: t.surface, borderColor: cardBorderColor }}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold" style={{ color: t.text }}>
                Weekly Throughput
              </span>
              <span
                className="text-[11px] font-semibold tabular-nums"
                style={{ color: isMono ? t.primary : t.success }}
              >
                +24.6%
              </span>
            </div>
            <div className="flex items-end gap-2 h-20 pt-2">
              {[42, 68, 54, 88, 76, 95, 62].map((val, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div
                    className="w-full rounded-t-md transition-all"
                    style={{
                      height: `${Math.round(val * 0.65)}px`,
                      backgroundColor:
                        i === 5
                          ? t.primary
                          : is80155
                            ? hexWithAlpha(t.primary, 0.22)
                            : i % 2 === 0
                              ? t.accent
                              : isTriadic && i === 3
                                ? triad3Color
                                : isTetradic && i === 3
                                  ? t.warning
                                  : hexWithAlpha(t.primary, 0.35),
                    }}
                  />
                  <span className="text-[9px]" style={{ color: t.mutedText }}>
                    {['M', 'T', 'W', 'T', 'F', 'S', 'S'][i]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : dashTab === 'Queue' ? (
          <div className="space-y-2">
            {[
              { title: domain.rowTitle, status: 'Ready', color: t.success },
              { title: 'Token Contrast Sync', status: 'Pending', color: t.warning },
              { title: 'Edge Cache Purge', status: 'Alert', color: t.danger },
            ].map((q) => (
              <div
                key={q.title}
                className="rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2"
                style={{ backgroundColor: t.surface, borderColor: cardBorderColor }}
              >
                <span className="text-xs font-medium truncate" style={{ color: t.text }}>
                  {q.title}
                </span>
                <span
                  className="text-[10px] font-semibold px-2 py-0.5 rounded-md shrink-0"
                  style={{ backgroundColor: hexWithAlpha(q.color, 0.14), color: q.color }}
                >
                  {q.status}
                </span>
              </div>
            ))}
          </div>
        ) : dashTab === 'Settings' ? (
          <div
            className="rounded-xl border p-3.5 space-y-3"
            style={{ backgroundColor: t.surface, borderColor: cardBorderColor }}
          >
            {[
              {
                label: 'Real-time Alerts',
                checked: settingAlerts,
                toggle: () => setSettingAlerts((v) => !v),
              },
              {
                label: 'Auto-Sync Dark Tokens',
                checked: settingAutoSync,
                toggle: () => setSettingAutoSync((v) => !v),
              },
            ].map((opt) => (
              <div key={opt.label} className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium" style={{ color: t.text }}>
                  {opt.label}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={opt.checked}
                  aria-label={opt.label}
                  onClick={(e) => {
                    e.stopPropagation();
                    opt.toggle();
                  }}
                  className="w-9 h-5 rounded-full p-0.5 transition-colors cursor-pointer flex items-center"
                  style={{
                    backgroundColor: opt.checked ? t.primary : t.surfaceAlt,
                    border: `1px solid ${opt.checked ? t.primary : t.border}`,
                    justifyContent: opt.checked ? 'flex-end' : 'flex-start',
                  }}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full"
                    style={{ backgroundColor: opt.checked ? t.onPrimary : t.mutedText }}
                  />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* Overview Metrics: 2 primary KPIs + in expanded mode a distinct throughput summary */}
            <div className={`grid gap-2.5 mb-2.5 ${isExpanded ? 'grid-cols-1 md:grid-cols-12' : 'grid-cols-2'}`}>
              <div className={`grid grid-cols-2 gap-2.5 ${isExpanded ? 'md:col-span-7' : 'col-span-2'}`}>
                <div
                  className="rounded-xl border p-3"
                  style={{
                    backgroundColor: t.surface,
                    borderColor: cardBorderColor,
                  }}
                >
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <span className="text-[10px] sm:text-[11px] font-medium truncate" style={{ color: t.mutedText }}>
                      {domain.kpi1Label}
                    </span>
                    <span
                      className="text-[10px] font-semibold tabular-nums shrink-0"
                      style={{ color: kpi1BadgeColor }}
                    >
                      {domain.kpi1Delta}
                    </span>
                  </div>
                  <div
                    className={`font-bold tabular-nums tracking-[-0.02em] leading-none ${
                      isExpanded ? 'text-[22px]' : 'text-[17px]'
                    }`}
                    style={{ color: t.text }}
                  >
                    {domain.kpi1Value}
                  </div>
                </div>

                <div
                  className="rounded-xl border p-3"
                  style={{
                    backgroundColor: t.surface,
                    borderColor: cardBorderColor,
                  }}
                >
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <span className="text-[10px] sm:text-[11px] font-medium truncate" style={{ color: t.mutedText }}>
                      {domain.kpi2Label}
                    </span>
                    <span
                      className="px-1.5 py-0.5 rounded text-[10px] font-semibold shrink-0"
                      style={{
                        backgroundColor: hexWithAlpha(kpi2BadgeColor, 0.14),
                        color: kpi2BadgeColor,
                      }}
                    >
                      {domain.kpi2Badge}
                    </span>
                  </div>
                  <div
                    className={`font-bold tabular-nums tracking-[-0.02em] leading-none ${
                      isExpanded ? 'text-[22px]' : 'text-[17px]'
                    }`}
                    style={{ color: t.text }}
                  >
                    {domain.kpi2Value}
                  </div>
                </div>
              </div>

              {isExpanded && (
                <div
                  className="md:col-span-5 rounded-xl border p-3 flex items-center justify-between gap-3"
                  style={{
                    backgroundColor: secondaryPanelBg,
                    borderColor: cardBorderColor,
                  }}
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium truncate" style={{ color: t.mutedText }}>
                      Completed Today
                    </div>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-xl font-bold tabular-nums tracking-[-0.02em] leading-none" style={{ color: t.text }}>
                        254
                      </span>
                      <span
                        className="text-[10px] font-semibold tabular-nums"
                        style={{ color: isMono ? t.primary : t.success }}
                      >
                        98.4%
                      </span>
                    </div>
                  </div>
                  <div className="flex items-end gap-1 h-9 shrink-0" aria-hidden="true">
                    {[38, 62, 48, 84, 70, 96].map((h, i) => (
                      <span
                        key={i}
                        className="w-1.5 rounded-t-sm"
                        style={{
                          height: `${Math.round(h * 0.34)}px`,
                          backgroundColor: i === 5 ? t.primary : hexWithAlpha(t.primary, 0.3),
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Action / Status Row */}
            <div
              className={`rounded-xl border ${isExpanded ? 'p-3.5' : 'px-3 py-2.5'}`}
              style={{
                backgroundColor: actionRowBg,
                borderColor: cardBorderColor,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: isMono ? t.primary : t.success }}
                  />
                  <span className="text-xs font-medium truncate" style={{ color: t.text }}>
                    {domain.rowTitle}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setRowDone((v) => !v);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 cursor-pointer transition-[filter] hover:brightness-95"
                  style={primaryCtaStyle}
                >
                  {rowDone ? (
                    <>
                      <Check className="w-3 h-3" aria-hidden="true" />
                      <span>Done</span>
                    </>
                  ) : (
                    <span>{domain.rowAction}</span>
                  )}
                </button>
              </div>

              {isExpanded && (
                <div
                  className="mt-3 pt-3 border-t flex flex-wrap items-center justify-between gap-2"
                  style={{ borderColor: cardBorderColor }}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDashTab('Queue');
                    }}
                    className="px-2.5 py-1 rounded-lg text-xs font-medium border cursor-pointer transition-[filter] hover:brightness-95"
                    style={secondaryBtnStyle}
                  >
                    View Queue
                  </button>
                  <div className="flex items-center gap-2 text-[11px] font-medium">
                    <span
                      className="inline-flex items-center gap-1.5"
                      style={{ color: isMono ? t.primary : t.danger }}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: isMono ? t.primary : t.danger }}
                      />
                      1 Critical
                    </span>
                    <span style={{ color: t.border }}>·</span>
                    <span style={{ color: isMono ? t.accent : t.warning }}>
                      Expedited
                    </span>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
