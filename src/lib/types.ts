export type Lang = 'en' | 'zh';
export type CohortId = 'all' | 'trending' | 'new' | 'top';
export type CardTheme = 'editorial-ivory' | 'dark-press';

export interface AppSettings {
  coingeckoProKey: string;
  solanaRpcUrl: string;
}

export interface AtlasPool {
  id: string;
  mint: string;
  symbol: string;
  name: string;
  cohort: 'trending' | 'new' | 'top';
  dex: string;
  priceUsd: number;
  change24h: number | null;
  reserveUsd: number;
  volume24hUsd: number;
  turnoverRatio: number;
  buyFlowPct: number;
  txCount24h: number;
  mintAuthorityActive: boolean | null;
  freezeAuthorityActive: boolean | null;
  tokenProgram: 'SPL Token' | 'Token-2022' | 'Unknown';
}

export interface LiquidityBucket {
  id: string;
  label: string;
  minUsd: number;
  maxUsd: number | null;
  count: number;
  pct: number;
  totalVolumeUsd: number;
}

export interface DexVenueShare {
  dex: string;
  poolCount: number;
  poolSharePct: number;
  totalLiquidityUsd: number;
  totalVolume24hUsd: number;
  volumeSharePct: number;
}

export interface CohortStats {
  cohort: 'trending' | 'new' | 'top';
  count: number;
  medianLiquidityUsd: number;
  medianTurnover: number;
  avgBuyFlowPct: number;
  thinPoolPct: number; // < $50K reserve
  activeAuthorityPct: number | null;
}

export interface EditorialHeadline {
  id: string;
  kickerEn: string;
  kickerZh: string;
  headlineEn: string;
  headlineZh: string;
  statLabelEn: string;
  statLabelZh: string;
  statValue: string;
  subtextEn: string;
  subtextZh: string;
}

export interface AtlasSnapshot {
  fetchedAt: string;
  solanaSlot: number | null;
  solPriceUsd: number;
  solChange24h: number | null;
  pools: AtlasPool[];
  buckets: LiquidityBucket[];
  dexShares: DexVenueShare[];
  cohortStats: CohortStats[];
  headlines: EditorialHeadline[];
  verifiedMintCount: number;
  activeAuthorityCount: number;
}
