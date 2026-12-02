import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Check,
  Copy,
  Download,
  RefreshCw,
  Settings2,
  Share2,
} from 'lucide-react';
import {
  buildXThread,
  computeDexShares,
  computeLiquidityBuckets,
  DEFAULT_SOLANA_RPC,
  fetchLiveAtlasSnapshot,
  formatCompactUsd,
  formatUsd,
} from './lib/atlas-engine';
import { renderShareableCard } from './lib/card-renderer';
import { ATLAS_COPY } from './lib/i18n';
import type {
  AppSettings,
  AtlasPool,
  AtlasSnapshot,
  CardTheme,
  CohortId,
  Lang,
} from './lib/types';

const SETTINGS_KEY = 'tailatlas_settings_v1';
const LANG_KEY = 'tailatlas_lang_v1';

function getInitialLang(): Lang {
  try {
    const qs = new URLSearchParams(window.location.search).get('lang');
    if (qs === 'zh' || qs === 'en') return qs;
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'zh' || saved === 'en') return saved;
  } catch {
    // ignore
  }
  return 'en';
}

function getInitialSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<AppSettings>;
      return {
        coingeckoProKey: p.coingeckoProKey ?? '',
        solanaRpcUrl: p.solanaRpcUrl || DEFAULT_SOLANA_RPC,
      };
    }
  } catch {
    // ignore
  }
  return { coingeckoProKey: '', solanaRpcUrl: DEFAULT_SOLANA_RPC };
}

const COHORT_COLORS: Record<'new' | 'trending' | 'top', string> = {
  new: '#c2410c',
  trending: '#2563eb',
  top: '#0f766e',
};

export default function App() {
  const [lang, setLang] = useState<Lang>(getInitialLang);
  const [settings, setSettings] = useState<AppSettings>(getInitialSettings);
  const [draftSettings, setDraftSettings] = useState<AppSettings>(settings);
  const [showSettings, setShowSettings] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<AtlasSnapshot | null>(null);

  const [cohortFilter, setCohortFilter] = useState<CohortId>('all');
  const [selectedStoryId, setSelectedStoryId] = useState<string>('liquidity-cliff');
  const [pinnedPool, setPinnedPool] = useState<AtlasPool | null>(null);

  const [cardTheme, setCardTheme] = useState<CardTheme>('editorial-ivory');
  const [customKicker, setCustomKicker] = useState('');
  const [downloadedPng, setDownloadedPng] = useState(false);
  const [copiedThread, setCopiedThread] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const t = ATLAS_COPY[lang];

  const switchLang = (next: Lang) => {
    setLang(next);
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      // ignore
    }
  };

  const loadSnapshot = useCallback(
    async (settingsOverride?: AppSettings) => {
      setLoading(true);
      setError(null);
      try {
        const snap = await fetchLiveAtlasSnapshot(settingsOverride ?? settings);
        setSnapshot(snap);
        setPinnedPool(snap.pools[0] ?? null);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load live Solana atlas');
      } finally {
        setLoading(false);
      }
    },
    [settings],
  );

  useEffect(() => {
    void loadSnapshot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredPools = useMemo(() => {
    if (!snapshot) return [];
    if (cohortFilter === 'all') return snapshot.pools;
    return snapshot.pools.filter((p) => p.cohort === cohortFilter);
  }, [snapshot, cohortFilter]);

  const activeBuckets = useMemo(
    () => (filteredPools.length > 0 ? computeLiquidityBuckets(filteredPools) : []),
    [filteredPools],
  );

  const activeDexShares = useMemo(
    () => (filteredPools.length > 0 ? computeDexShares(filteredPools) : []),
    [filteredPools],
  );

  const activeHeadline = useMemo(() => {
    if (!snapshot || snapshot.headlines.length === 0) return null;
    return (
      snapshot.headlines.find((h) => h.id === selectedStoryId) ?? snapshot.headlines[0]
    );
  }, [snapshot, selectedStoryId]);

  const threadText = useMemo(() => {
    if (!snapshot || !activeHeadline) return '';
    return buildXThread(snapshot, activeHeadline, lang);
  }, [snapshot, activeHeadline, lang]);

  // Keep Canvas data card rendered live whenever theme, story, language, or kicker changes
  useEffect(() => {
    if (!canvasRef.current || !snapshot || !activeHeadline) return;
    renderShareableCard(
      canvasRef.current,
      snapshot,
      activeHeadline,
      cardTheme,
      lang,
      customKicker,
    );
  }, [snapshot, activeHeadline, cardTheme, lang, customKicker]);

  const handleApplySettings = () => {
    const cleaned: AppSettings = {
      coingeckoProKey: draftSettings.coingeckoProKey.trim(),
      solanaRpcUrl: draftSettings.solanaRpcUrl.trim() || DEFAULT_SOLANA_RPC,
    };
    setSettings(cleaned);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(cleaned));
    } catch {
      // ignore
    }
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 1800);
    void loadSnapshot(cleaned);
  };

  const handleDownloadPng = () => {
    if (!canvasRef.current) return;
    const url = canvasRef.current.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `tailatlas-solana-${selectedStoryId}.png`;
    a.click();
    setDownloadedPng(true);
    window.setTimeout(() => setDownloadedPng(false), 2000);
  };

  const handleCopyThread = async () => {
    if (!threadText) return;
    try {
      await navigator.clipboard.writeText(threadText);
    } catch {
      // ignore
    }
    setCopiedThread(true);
    window.setTimeout(() => setCopiedThread(false), 2000);
  };

  const thinAllPct = useMemo(() => {
    if (!snapshot || snapshot.pools.length === 0) return 0;
    return (
      (snapshot.pools.filter((p) => p.reserveUsd < 50_000).length / snapshot.pools.length) * 100
    );
  }, [snapshot]);

  const leadDex = snapshot?.dexShares[0];
  const maxBucketCount = Math.max(1, ...activeBuckets.map((b) => b.count));

  // Scatter plot coordinates (SVG 520x215)
  const scatterPoints = useMemo(() => {
    return filteredPools.map((p) => {
      const logLiq = Math.log10(Math.max(1_000, p.reserveUsd)); // 3 ($1K) to 8 ($100M)
      const clampedLog = Math.max(3, Math.min(7.8, logLiq));
      const x = 44 + ((clampedLog - 3) / 4.8) * 452;
      const clampedTurn = Math.max(0, Math.min(20, p.turnoverRatio));
      const y = 182 - (clampedTurn / 20) * 158;
      return { pool: p, x, y };
    });
  }, [filteredPools]);

  return (
    <div>
      {/* Editorial Masthead */}
      <header className="masthead">
        <div className="masthead-inner">
          <div className="brand-wrap">
            <div className="brand">
              <div className="brand-logo" aria-hidden="true">
                <BarChart3 size={15} color="#f7f5f0" />
              </div>
              <span className="brand-title">TailAtlas</span>
            </div>

            {snapshot && (
              <div className="live-ticker mono">
                <span>
                  <span className="live-dot" />
                  SOL {formatUsd(snapshot.solPriceUsd)}
                </span>
                <span>Slot {snapshot.solanaSlot?.toLocaleString() ?? 'live'}</span>
                <span>{snapshot.pools.length} pools</span>
              </div>
            )}
          </div>

          <div className="controls">
            <button
              type="button"
              className="btn btn-accent"
              disabled={loading}
              onClick={() => void loadSnapshot()}
              data-testid="refresh-atlas-btn"
            >
              <RefreshCw size={13} className={loading ? 'spin' : ''} />
              {loading ? t.refreshing : t.refreshBtn}
            </button>

            <div className="seg-group" role="group" aria-label="Language">
              <button
                type="button"
                className={`seg-btn ${lang === 'en' ? 'active' : ''}`}
                onClick={() => switchLang('en')}
                data-testid="lang-en"
              >
                EN
              </button>
              <button
                type="button"
                className={`seg-btn ${lang === 'zh' ? 'active' : ''}`}
                onClick={() => switchLang('zh')}
                data-testid="lang-zh"
              >
                中文
              </button>
            </div>

            <button
              type="button"
              className="btn"
              onClick={() => setShowSettings((s) => !s)}
              data-testid="api-settings-btn"
            >
              <Settings2 size={13} />
              {t.apiBtn}
            </button>
          </div>
        </div>
      </header>

      {/* Inline API Settings Drawer */}
      {showSettings && (
        <div className="settings-bar">
          <div className="settings-inner">
            <div className="field">
              <label htmlFor="atlas-cg-key">{t.cgKeyLabel}</label>
              <input
                id="atlas-cg-key"
                type="password"
                className="input mono"
                value={draftSettings.coingeckoProKey}
                onChange={(e) =>
                  setDraftSettings((prev) => ({ ...prev, coingeckoProKey: e.target.value }))
                }
                placeholder={t.cgKeyPlaceholder}
              />
            </div>
            <div className="field">
              <label htmlFor="atlas-rpc">{t.rpcLabel}</label>
              <input
                id="atlas-rpc"
                type="text"
                className="input mono"
                value={draftSettings.solanaRpcUrl}
                onChange={(e) =>
                  setDraftSettings((prev) => ({ ...prev, solanaRpcUrl: e.target.value }))
                }
              />
            </div>
            <button type="button" className="btn btn-accent" onClick={handleApplySettings}>
              {savedToast ? <Check size={13} /> : null}
              {savedToast ? t.applied : t.applyBtn}
            </button>
          </div>
        </div>
      )}

      <main className="shell">
        {loading && (
          <div className="status-banner">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <RefreshCw size={14} className="spin" />
              {t.loadingMsg}
            </span>
          </div>
        )}

        {error && (
          <div className="status-banner error">
            <span>{error}</span>
            <button type="button" className="btn" onClick={() => void loadSnapshot()}>
              {t.retryBtn}
            </button>
          </div>
        )}

        {/* Lead Editorial Headline + 4 KPI Cards */}
        <section className="lead-band">
          <div>
            <h1 className="lead-headline" data-testid="lead-headline">
              {activeHeadline
                ? lang === 'zh'
                  ? activeHeadline.headlineZh
                  : activeHeadline.headlineEn
                : 'Solana Long-Tail Liquidity Atlas'}
            </h1>
            <p className="lead-sub">{t.tagline}</p>
          </div>

          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-num mono">{snapshot?.pools.length ?? 0}</div>
              <div className="kpi-label">{t.kpiPools}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-num mono accent">{thinAllPct.toFixed(0)}%</div>
              <div className="kpi-label">{t.kpiThin}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-num mono teal">
                {leadDex ? `${leadDex.dex} ${leadDex.volumeSharePct.toFixed(0)}%` : '—'}
              </div>
              <div className="kpi-label">{t.kpiLeadDex}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-num mono">
                {snapshot
                  ? `${snapshot.activeAuthorityCount}/${snapshot.verifiedMintCount}`
                  : '—'}
              </div>
              <div className="kpi-label">{t.kpiAuth}</div>
            </div>
          </div>
        </section>

        {/* Auto-Generated Data Story Cards */}
        {snapshot && (
          <section className="story-strip">
            <div className="section-head">
              <h2 className="section-title">{t.storySection}</h2>
              <span className="section-sub">{t.storyDesc}</span>
            </div>
            <div className="story-grid">
              {snapshot.headlines.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  className={`story-card ${selectedStoryId === h.id ? 'active' : ''}`}
                  onClick={() => setSelectedStoryId(h.id)}
                  data-testid={`story-${h.id}`}
                >
                  <span className="story-kicker">
                    {lang === 'zh' ? h.kickerZh : h.kickerEn}
                  </span>
                  <span className="story-headline">
                    {lang === 'zh' ? h.headlineZh : h.headlineEn}
                  </span>
                  <div className="story-stat-row">
                    <span>{lang === 'zh' ? h.statLabelZh : h.statLabelEn}</span>
                    <span className="mono" style={{ fontWeight: 700, color: '#0f172a' }}>
                      {h.statValue}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Cohort Filter Strip */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            marginBottom: 14,
            flexWrap: 'wrap',
          }}
        >
          <div className="seg-group" role="tablist">
            {(['all', 'new', 'trending', 'top'] as CohortId[]).map((cid) => (
              <button
                key={cid}
                type="button"
                className={`seg-btn ${cohortFilter === cid ? 'active' : ''}`}
                onClick={() => setCohortFilter(cid)}
                data-testid={`cohort-tab-${cid}`}
              >
                {t.cohortTabs[cid]}
              </button>
            ))}
          </div>
          <span className="mono" style={{ fontSize: 12, color: '#64748b' }}>
            {filteredPools.length} pools in view
          </span>
        </div>

        {/* Visual Analytics 2x2 Grid */}
        <section className="charts-grid">
          {/* 1. Liquidity Depth Distribution Histogram */}
          <div className="panel" data-testid="histogram-panel">
            <div className="panel-head">
              <div>
                <h2 className="panel-title">{t.histTitle}</h2>
                <div className="panel-sub">{t.histSub}</div>
              </div>
            </div>
            <div className="panel-body">
              <div className="hist-wrap">
                {activeBuckets.map((b, idx) => {
                  const pctH = Math.max(6, Math.round((b.count / maxBucketCount) * 140));
                  return (
                    <div key={b.id} className="hist-col">
                      <span className="hist-val mono">{b.pct.toFixed(0)}%</span>
                      <div
                        className="hist-bar"
                        style={{
                          height: pctH,
                          background: idx <= 1 ? '#c2410c' : '#0f766e',
                        }}
                      />
                      <span className="hist-lbl mono">{b.label}</span>
                      <span className="hist-cnt mono">({b.count})</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 2. Interactive Turnover vs. Liquidity Scatter Plot */}
          <div className="panel" data-testid="scatter-panel">
            <div className="panel-head">
              <div>
                <h2 className="panel-title">{t.scatterTitle}</h2>
                <div className="panel-sub">{t.scatterSub}</div>
              </div>
              <div
                className="mono"
                style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 11, color: '#475569' }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 99, background: '#c2410c', display: 'inline-block' }} />
                  {t.cohortTabs.new}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 99, background: '#2563eb', display: 'inline-block' }} />
                  {t.cohortTabs.trending}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 99, background: '#0f766e', display: 'inline-block' }} />
                  {t.cohortTabs.top}
                </span>
              </div>
            </div>
            <div className="panel-body">
              <svg
                viewBox="0 0 520 210"
                style={{ width: '100%', height: 'auto', display: 'block' }}
                role="img"
                aria-label={t.scatterTitle}
              >
                {/* Gridlines */}
                {[0, 5, 10, 15, 20].map((v) => {
                  const y = 182 - (v / 20) * 158;
                  return (
                    <g key={v}>
                      <line x1={44} y1={y} x2={504} y2={y} stroke="#ebe6dc" strokeWidth={1} />
                      <text
                        x={38}
                        y={y + 4}
                        textAnchor="end"
                        fontSize={10}
                        fill="#64748b"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {v === 20 ? '20×+' : `${v}×`}
                      </text>
                    </g>
                  );
                })}
                {/* X axis ticks */}
                {[
                  { log: 3, lbl: '$1K' },
                  { log: 4, lbl: '$10K' },
                  { log: 5, lbl: '$100K' },
                  { log: 6, lbl: '$1M' },
                  { log: 7, lbl: '$10M' },
                ].map((tk) => {
                  const x = 44 + ((tk.log - 3) / 4.8) * 452;
                  return (
                    <text
                      key={tk.lbl}
                      x={x}
                      y={200}
                      textAnchor="middle"
                      fontSize={10}
                      fill="#64748b"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {tk.lbl}
                    </text>
                  );
                })}
                {/* Points */}
                {scatterPoints.map(({ pool, x, y }) => {
                  const isPinned = pinnedPool?.id === pool.id;
                  return (
                    <circle
                      key={pool.id}
                      cx={x}
                      cy={y}
                      r={isPinned ? 7.5 : 5.2}
                      fill={COHORT_COLORS[pool.cohort]}
                      fillOpacity={isPinned ? 1 : 0.78}
                      stroke={isPinned ? '#0f172a' : '#ffffff'}
                      strokeWidth={isPinned ? 2 : 1.2}
                      style={{ cursor: 'pointer' }}
                      onClick={() => setPinnedPool(pool)}
                    >
                      <title>
                        {pool.symbol} ({pool.dex}) · Depth {formatCompactUsd(pool.reserveUsd)} · Turnover{' '}
                        {pool.turnoverRatio.toFixed(1)}×
                      </title>
                    </circle>
                  );
                })}
              </svg>

              <div className="scatter-inspect mono">
                {pinnedPool ? (
                  <>
                    <span>
                      <strong>{pinnedPool.symbol}</strong> ({pinnedPool.dex}) ·{' '}
                      <span className={`cohort-pill ${pinnedPool.cohort}`}>{pinnedPool.cohort}</span>
                    </span>
                    <span>
                      Depth {formatCompactUsd(pinnedPool.reserveUsd)} · Vol{' '}
                      {formatCompactUsd(pinnedPool.volume24hUsd)} · {pinnedPool.turnoverRatio.toFixed(1)}×
                    </span>
                  </>
                ) : (
                  <span>{t.hoverHint}</span>
                )}
              </div>
            </div>
          </div>

          {/* 3. DEX Venue Market Share */}
          <div className="panel" data-testid="dex-share-panel">
            <div className="panel-head">
              <div>
                <h2 className="panel-title">{t.dexTitle}</h2>
                <div className="panel-sub">{t.dexSub}</div>
              </div>
            </div>
            <div className="panel-body">
              <div className="dex-list">
                {activeDexShares.slice(0, 6).map((d, idx) => (
                  <div key={d.dex}>
                    <div className="dex-top">
                      <strong>
                        {d.dex}{' '}
                        <span style={{ fontWeight: 400, color: '#64748b', fontSize: 12 }}>
                          ({d.poolCount} pools)
                        </span>
                      </strong>
                      <span className="mono" style={{ fontSize: 12 }}>
                        <strong>{d.volumeSharePct.toFixed(1)}%</strong> ·{' '}
                        {formatCompactUsd(d.totalVolume24hUsd)}
                      </span>
                    </div>
                    <div className="dex-track">
                      <div
                        className="dex-fill"
                        style={{
                          width: `${Math.max(3, d.volumeSharePct)}%`,
                          background: idx === 0 ? '#c2410c' : '#0f766e',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 4. Cross-Cohort Survival & Hygiene Matrix */}
          <div className="panel" data-testid="cohort-matrix-panel">
            <div className="panel-head">
              <div>
                <h2 className="panel-title">{t.cohortTitle}</h2>
                <div className="panel-sub">{t.cohortSub}</div>
              </div>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t.colCohort}</th>
                    <th>{t.colPools}</th>
                    <th>{t.colMedLiq}</th>
                    <th>{t.colMedTurn}</th>
                    <th>{t.colThinPct}</th>
                    <th>{t.colAuthPct}</th>
                  </tr>
                </thead>
                <tbody>
                  {(snapshot?.cohortStats ?? []).map((c) => (
                    <tr key={c.cohort}>
                      <td>
                        <span className={`cohort-pill ${c.cohort}`}>
                          {t.cohortNames[c.cohort]}
                        </span>
                      </td>
                      <td className="mono">{c.count}</td>
                      <td className="mono" style={{ fontWeight: 600 }}>
                        {formatCompactUsd(c.medianLiquidityUsd)}
                      </td>
                      <td className="mono">{c.medianTurnover.toFixed(2)}×</td>
                      <td className="mono" style={{ color: c.thinPoolPct >= 50 ? '#c2410c' : '#0f766e', fontWeight: 600 }}>
                        {c.thinPoolPct.toFixed(0)}%
                      </td>
                      <td className="mono">
                        {c.activeAuthorityPct === null ? '—' : `${c.activeAuthorityPct.toFixed(0)}%`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Shareable Data-Card & X Thread Studio */}
        <section className="panel" style={{ marginBottom: 18 }} data-testid="card-studio">
          <div className="panel-head">
            <div>
              <h2 className="panel-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <Share2 size={16} color="#c2410c" />
                {t.studioTitle}
              </h2>
              <div className="panel-sub">{t.studioSub}</div>
            </div>

            <div className="controls">
              <div className="seg-group" role="group">
                <button
                  type="button"
                  className={`seg-btn ${cardTheme === 'editorial-ivory' ? 'active' : ''}`}
                  onClick={() => setCardTheme('editorial-ivory')}
                  data-testid="theme-ivory"
                >
                  {t.themeIvory}
                </button>
                <button
                  type="button"
                  className={`seg-btn ${cardTheme === 'dark-press' ? 'active' : ''}`}
                  onClick={() => setCardTheme('dark-press')}
                  data-testid="theme-dark"
                >
                  {t.themeDark}
                </button>
              </div>

              <button
                type="button"
                className="btn btn-accent"
                disabled={!snapshot}
                onClick={handleDownloadPng}
                data-testid="download-png-btn"
              >
                {downloadedPng ? <Check size={13} /> : <Download size={13} />}
                {downloadedPng ? t.downloadedPng : t.downloadPng}
              </button>

              <button
                type="button"
                className="btn btn-teal"
                disabled={!snapshot}
                onClick={() => void handleCopyThread()}
                data-testid="copy-thread-btn"
              >
                {copiedThread ? <Check size={13} /> : <Copy size={13} />}
                {copiedThread ? t.copiedThread : t.copyThread}
              </button>
            </div>
          </div>

          <div className="panel-body">
            <div className="studio-grid">
              <div>
                <div className="canvas-frame">
                  <canvas ref={canvasRef} data-testid="share-card-canvas" />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="field">
                  <label htmlFor="custom-kicker">{t.kickerLabel}</label>
                  <input
                    id="custom-kicker"
                    type="text"
                    className="input"
                    value={customKicker}
                    onChange={(e) => setCustomKicker(e.target.value)}
                    placeholder={t.kickerPlaceholder}
                    data-testid="kicker-input"
                  />
                </div>

                <div>
                  <div
                    style={{
                      fontSize: 11.5,
                      fontWeight: 700,
                      color: '#475569',
                      marginBottom: 6,
                    }}
                  >
                    {t.threadPreview}
                  </div>
                  <pre className="thread-box">{threadText}</pre>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Underlying Live Cohort Dataset */}
        <section className="panel" data-testid="dataset-table">
          <div className="panel-head">
            <h2 className="panel-title">{t.poolTableTitle}</h2>
            <span className="mono" style={{ fontSize: 12, color: '#64748b' }}>
              Showing top {Math.min(12, filteredPools.length)} of {filteredPools.length}
            </span>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t.colToken}</th>
                  <th>{t.colVenue}</th>
                  <th>{t.colDepth}</th>
                  <th>{t.colVol24h}</th>
                  <th>{t.colChurn}</th>
                  <th>{t.colAuthority}</th>
                </tr>
              </thead>
              <tbody>
                {filteredPools.slice(0, 12).map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{p.symbol}</div>
                      <span className={`cohort-pill ${p.cohort}`}>{p.cohort}</span>
                    </td>
                    <td>
                      <div>{p.dex}</div>
                      <div className="mono" style={{ fontSize: 11, color: '#64748b' }}>
                        {p.tokenProgram}
                      </div>
                    </td>
                    <td className="mono" style={{ fontWeight: 600 }}>
                      {formatCompactUsd(p.reserveUsd)}
                    </td>
                    <td className="mono">{formatCompactUsd(p.volume24hUsd)}</td>
                    <td className="mono">
                      {p.turnoverRatio.toFixed(2)}× · {p.buyFlowPct.toFixed(0)}% buy
                    </td>
                    <td>
                      {p.mintAuthorityActive === false && p.freezeAuthorityActive === false ? (
                        <span className="badge-ok">{t.revoked}</span>
                      ) : p.mintAuthorityActive || p.freezeAuthorityActive ? (
                        <span className="badge-crit">{t.activeRisk}</span>
                      ) : (
                        <span className="badge-muted">{t.unchecked}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <footer className="footer">
        <span>{t.footerNote}</span>
        <span className="mono">TailAtlas · CoinGecko × Solana</span>
      </footer>
    </div>
  );
}
