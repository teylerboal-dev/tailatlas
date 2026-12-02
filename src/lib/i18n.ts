import type { CohortId, Lang } from './types';

export interface AtlasCopy {
  tagline: string;
  refreshBtn: string;
  refreshing: string;
  apiBtn: string;
  cgKeyLabel: string;
  cgKeyPlaceholder: string;
  rpcLabel: string;
  applyBtn: string;
  applied: string;
  cohortTabs: Record<CohortId, string>;
  kpiPools: string;
  kpiThin: string;
  kpiLeadDex: string;
  kpiAuth: string;
  storySection: string;
  storyDesc: string;
  histTitle: string;
  histSub: string;
  scatterTitle: string;
  scatterSub: string;
  dexTitle: string;
  dexSub: string;
  cohortTitle: string;
  cohortSub: string;
  colCohort: string;
  colPools: string;
  colMedLiq: string;
  colMedTurn: string;
  colThinPct: string;
  colBuyFlow: string;
  colAuthPct: string;
  cohortNames: Record<'new' | 'trending' | 'top', string>;
  studioTitle: string;
  studioSub: string;
  themeIvory: string;
  themeDark: string;
  kickerLabel: string;
  kickerPlaceholder: string;
  downloadPng: string;
  downloadedPng: string;
  copyThread: string;
  copiedThread: string;
  threadPreview: string;
  poolTableTitle: string;
  colToken: string;
  colVenue: string;
  colDepth: string;
  colVol24h: string;
  colChurn: string;
  colAuthority: string;
  revoked: string;
  activeRisk: string;
  unchecked: string;
  loadingMsg: string;
  retryBtn: string;
  footerNote: string;
  hoverHint: string;
}

export const ATLAS_COPY: Record<Lang, AtlasCopy> = {
  en: {
    tagline:
      'Live Solana long-tail liquidity distribution, DEX venue concentration, cross-cohort survival analytics, and a 1-click publication-grade PNG data-card studio.',
    refreshBtn: 'Refresh Live Atlas',
    refreshing: 'Sampling...',
    apiBtn: 'API',
    cgKeyLabel: 'CoinGecko Pro API Key (optional)',
    cgKeyPlaceholder: 'CG-... (leave blank for public live endpoints)',
    rpcLabel: 'Solana Mainnet RPC',
    applyBtn: 'Apply',
    applied: 'Applied',
    cohortTabs: {
      all: 'All Cohorts',
      new: 'Fresh Launches',
      trending: 'Trending Pools',
      top: 'Top Active Pools',
    },
    kpiPools: 'Live Pools Sampled',
    kpiThin: 'Sub-$50K Thin Pools',
    kpiLeadDex: 'Lead 24h DEX Share',
    kpiAuth: 'Mainnet Mint/Freeze Active',
    storySection: 'Auto-Generated Data Stories (Select to Load Into Card Studio)',
    storyDesc: 'Original cross-cohort insights synthesized live from CoinGecko Onchain and Solana Mainnet.',
    histTitle: 'Liquidity Depth Distribution',
    histSub: 'Pool reserve tiers revealing the long-tail liquidity cliff',
    scatterTitle: 'Turnover Velocity vs. Pool Depth (Interactive)',
    scatterSub: 'Log10 reserve depth vs. 24h volume/liquidity multiple — click any dot to inspect',
    dexTitle: 'DEX Venue Market Share',
    dexSub: 'Share of 24h long-tail trading volume & active pool count by Solana venue',
    cohortTitle: 'Cross-Cohort Survival & Hygiene Matrix',
    cohortSub: 'Comparing freshly launched long-tail pools against trending and established pools',
    colCohort: 'Cohort',
    colPools: 'Pools',
    colMedLiq: 'Median Depth',
    colMedTurn: 'Median Turnover',
    colThinPct: '<$50K Share',
    colBuyFlow: 'Avg Buy Flow',
    colAuthPct: 'Active Auth %',
    cohortNames: {
      new: 'Fresh Launches',
      trending: 'Trending Now',
      top: 'Top Active Pools',
    },
    studioTitle: 'Shareable Data-Card & X Thread Studio',
    studioSub: 'Live 1200×675 publication-grade graphic rendered directly in browser Canvas for X, newsletters, and research reports.',
    themeIvory: 'Editorial Ivory',
    themeDark: 'Dark Press',
    kickerLabel: 'Custom Editorial Kicker (optional)',
    kickerPlaceholder: 'e.g. WEEKLY SOLANA BRIEFING',
    downloadPng: 'Download PNG Card',
    downloadedPng: 'PNG Downloaded',
    copyThread: 'Copy X Thread',
    copiedThread: 'Thread Copied',
    threadPreview: 'Ready-to-Post Data Thread',
    poolTableTitle: 'Underlying Live Cohort Dataset',
    colToken: 'Token / Cohort',
    colVenue: 'DEX / Program',
    colDepth: 'Pool Depth',
    colVol24h: '24h Volume',
    colChurn: 'Turnover / Buy %',
    colAuthority: 'Mainnet Authority',
    revoked: 'Revoked',
    activeRisk: 'Active Key',
    unchecked: 'Sampled',
    loadingMsg: 'Sampling 3 live Solana cohorts from CoinGecko Onchain and auditing Mainnet SPL mints...',
    retryBtn: 'Retry Sample',
    footerNote:
      'Live analytics powered by CoinGecko API, CoinGecko Onchain (GeckoTerminal), and Solana Mainnet RPC. Informational data journalism only, not financial advice.',
    hoverHint: 'Click any scatter point to pin pool details',
  },
  zh: {
    tagline:
      'Solana 长尾流动性分布图谱、DEX 成交版图、新旧池存活率对比与一键生成可分享 PNG 数据长图/推文工作室。',
    refreshBtn: '刷新实时图谱',
    refreshing: '采集中...',
    apiBtn: '接口设置',
    cgKeyLabel: 'CoinGecko Pro Key（可选）',
    cgKeyPlaceholder: 'CG-...（留空默认直连实时公开接口）',
    rpcLabel: 'Solana 主网 RPC 节点',
    applyBtn: '应用',
    applied: '已应用',
    cohortTabs: {
      all: '全部队列',
      new: '刚上线新池',
      trending: '热门异动池',
      top: '成熟头部池',
    },
    kpiPools: '实时采样资金池',
    kpiThin: '浅池占比 (<$50K)',
    kpiLeadDex: '第一 DEX 成交占比',
    kpiAuth: '主网未销毁权限',
    storySection: '自动提炼的数据新闻头条（点击切换下方出图卡片）',
    storyDesc: '基于 CoinGecko Onchain 三大实时队列与 Solana 主网权限抽检即时计算的原创洞察。',
    histTitle: '资金池深度分层直方图',
    histSub: '直观呈现 Solana 长尾代币池的流动性断层',
    scatterTitle: '换手倍率 × 池深散点图（可点击查看）',
    scatterSub: '横轴为池深对数、纵轴为 24h 换手倍率，点击圆点可固定查看该资金池详情',
    dexTitle: 'DEX 流动性与成交额版图',
    dexSub: '统计 Raydium、Meteora、PumpSwap、Orca 等主流 DEX 的 24h 成交占比',
    cohortTitle: '新池 vs 热门池 vs 头部池存活对比表',
    cohortSub: '横向对比三类队列的中位池深、中位换手、浅池比例与主网合约权限开启率',
    colCohort: '队列分类',
    colPools: '池数',
    colMedLiq: '中位池深',
    colMedTurn: '中位换手',
    colThinPct: '浅池占比',
    colBuyFlow: '平均买盘比',
    colAuthPct: '未销毁权限比',
    cohortNames: {
      new: '刚上线新池',
      trending: '实时热门池',
      top: '成熟头部池',
    },
    studioTitle: '一键分享数据卡片 & X 推文工作室',
    studioSub: '浏览器 Canvas 实时渲染 1200×675 出版级数据图卡，一键下载 PNG 发推或嵌入研报。',
    themeIvory: '报刊象牙白',
    themeDark: '深蓝财经版',
    kickerLabel: '自定义栏目眉题（可选）',
    kickerPlaceholder: '例如：SOLANA 长尾周报',
    downloadPng: '下载 PNG 数据图卡',
    downloadedPng: '已下载 PNG',
    copyThread: '复制 X 数据推文',
    copiedThread: '已复制推文',
    threadPreview: '可直接发布的带数据推文草稿',
    poolTableTitle: '底层实时采样数据明细',
    colToken: '代币 / 队列',
    colVenue: 'DEX / 合约标准',
    colDepth: '资金池深度',
    colVol24h: '24h 成交额',
    colChurn: '换手 / 买盘占比',
    colAuthority: '主网合约权限',
    revoked: '已双销毁',
    activeRisk: '存在活跃权限',
    unchecked: '未抽检',
    loadingMsg: '正在从 CoinGecko Onchain 采集三组 Solana 实时队列并核验主网合约权限...',
    retryBtn: '重新采集',
    footerNote:
      '数据实时取自 CoinGecko API、CoinGecko Onchain (GeckoTerminal) 及 Solana 主网 RPC。仅供链上数据研究与新闻可视化，不构成投资建议。',
    hoverHint: '点击散点图任意圆点可查看该资金池数据',
  },
};
