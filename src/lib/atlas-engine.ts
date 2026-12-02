import { PublicKey } from '@solana/web3.js';
import type {
  AppSettings,
  AtlasPool,
  AtlasSnapshot,
  CohortStats,
  DexVenueShare,
  EditorialHeadline,
  Lang,
  LiquidityBucket,
} from './types';

export const DEFAULT_SOLANA_RPC = 'https://solana.publicnode.com';
const TOKEN_2022 = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
const CG_PUB = 'https://api.coingecko.com/api/v3';
const CG_PRO = 'https://pro-api.coingecko.com/api/v3';
const GT_PUB = 'https://api.geckoterminal.com/api/v2';

const REGULATED_MINTS = new Set([
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
]);

const SKIP_BASE_MINTS = new Set([
  'So11111111111111111111111111111111111111112',
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
]);

export function formatUsd(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  const a = Math.abs(v);
  if (a === 0) return '$0.00';
  if (a >= 1) return v.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (a >= 0.01) return v.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 4, maximumFractionDigits: 4 });
  if (a >= 0.0001) return v.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 6, maximumFractionDigits: 6 });
  return `$${v.toFixed(8).replace(/0+$/, '')}`;
}

export function formatCompactUsd(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  const a = Math.abs(v);
  if (a >= 1_000_000_000) return `$${(v / 1_000_000_000).toFixed(2)}B`;
  if (a >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
  if (a >= 1_000) return `$${(v / 1_000).toFixed(1)}K`;
  return formatUsd(v);
}

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export function isValidMint(s: string): boolean {
  const t = s.trim();
  if (t.length < 32 || t.length > 44) return false;
  try {
    new PublicKey(t);
    return true;
  } catch {
    return false;
  }
}

/** Pure, unit-tested liquidity depth histogram bucketing. */
export function computeLiquidityBuckets(pools: AtlasPool[]): LiquidityBucket[] {
  const defs: Array<{ id: string; label: string; minUsd: number; maxUsd: number | null }> = [
    { id: 'micro', label: '<$10K', minUsd: 0, maxUsd: 10_000 },
    { id: 'thin', label: '$10K–$50K', minUsd: 10_000, maxUsd: 50_000 },
    { id: 'mid', label: '$50K–$250K', minUsd: 50_000, maxUsd: 250_000 },
    { id: 'deep', label: '$250K–$1M', minUsd: 250_000, maxUsd: 1_000_000 },
    { id: 'inst', label: '$1M+', minUsd: 1_000_000, maxUsd: null },
  ];
  const total = Math.max(1, pools.length);
  return defs.map((d) => {
    const matched = pools.filter(
      (p) => p.reserveUsd >= d.minUsd && (d.maxUsd === null || p.reserveUsd < d.maxUsd),
    );
    return {
      ...d,
      count: matched.length,
      pct: (matched.length / total) * 100,
      totalVolumeUsd: matched.reduce((acc, p) => acc + p.volume24hUsd, 0),
    };
  });
}

/** Pure, unit-tested DEX venue market-share aggregator. */
export function computeDexShares(pools: AtlasPool[]): DexVenueShare[] {
  const map = new Map<string, { count: number; liq: number; vol: number }>();
  for (const p of pools) {
    const prev = map.get(p.dex) ?? { count: 0, liq: 0, vol: 0 };
    prev.count += 1;
    prev.liq += p.reserveUsd;
    prev.vol += p.volume24hUsd;
    map.set(p.dex, prev);
  }
  const totalCount = Math.max(1, pools.length);
  const totalVol = Math.max(1, pools.reduce((acc, p) => acc + p.volume24hUsd, 0));
  return [...map.entries()]
    .map(([dex, v]) => ({
      dex,
      poolCount: v.count,
      poolSharePct: (v.count / totalCount) * 100,
      totalLiquidityUsd: v.liq,
      totalVolume24hUsd: v.vol,
      volumeSharePct: (v.vol / totalVol) * 100,
    }))
    .sort((a, b) => b.totalVolume24hUsd - a.totalVolume24hUsd);
}

/** Pure, unit-tested cohort comparison table (New vs Trending vs Top). */
export function computeCohortStats(pools: AtlasPool[]): CohortStats[] {
  const cohorts: Array<'new' | 'trending' | 'top'> = ['new', 'trending', 'top'];
  return cohorts.map((cohort) => {
    const sub = pools.filter((p) => p.cohort === cohort);
    const verified = sub.filter((p) => p.mintAuthorityActive !== null);
    const activeAuth = verified.filter(
      (p) => !REGULATED_MINTS.has(p.mint) && (p.mintAuthorityActive || p.freezeAuthorityActive),
    );
    return {
      cohort,
      count: sub.length,
      medianLiquidityUsd: median(sub.map((p) => p.reserveUsd)),
      medianTurnover: median(sub.map((p) => p.turnoverRatio)),
      avgBuyFlowPct:
        sub.length > 0 ? sub.reduce((a, p) => a + p.buyFlowPct, 0) / sub.length : 50,
      thinPoolPct:
        sub.length > 0
          ? (sub.filter((p) => p.reserveUsd < 50_000).length / sub.length) * 100
          : 0,
      activeAuthorityPct: verified.length > 0 ? (activeAuth.length / verified.length) * 100 : null,
    };
  });
}

/** Generate original, accurate, shareable editorial data-story headlines from live cohorts. */
export function generateEditorialHeadlines(
  pools: AtlasPool[],
  dexShares: DexVenueShare[],
  cohortStats: CohortStats[],
): EditorialHeadline[] {
  const newStats = cohortStats.find((c) => c.cohort === 'new');
  const topStats = cohortStats.find((c) => c.cohort === 'top');
  const leadDex = dexShares[0];
  const highChurn = pools.filter((p) => p.turnoverRatio >= 4);
  const thinAll = pools.filter((p) => p.reserveUsd < 50_000);
  const thinPct = pools.length > 0 ? (thinAll.length / pools.length) * 100 : 0;
  const depthGap =
    newStats && topStats && newStats.medianLiquidityUsd > 0
      ? topStats.medianLiquidityUsd / newStats.medianLiquidityUsd
      : 0;

  return [
    {
      id: 'liquidity-cliff',
      kickerEn: 'LONG-TAIL LIQUIDITY CLIFF',
      kickerZh: '长尾流动性断层',
      headlineEn: `${thinPct.toFixed(0)}% of sampled Solana pools hold under $50K in real reserve depth`,
      headlineZh: `本次实测 Solana 长尾池中，${thinPct.toFixed(0)}% 真实池深不足 $50K`,
      statLabelEn: 'Sub-$50K Share',
      statLabelZh: '浅池占比 (<$50K)',
      statValue: `${thinPct.toFixed(0)}%`,
      subtextEn:
        depthGap >= 2
          ? `Established top pools run ${depthGap.toFixed(1)}× deeper at the median (${formatCompactUsd(topStats?.medianLiquidityUsd)} vs ${formatCompactUsd(newStats?.medianLiquidityUsd)} for fresh launches).`
          : `Median new-launch reserve sits at ${formatCompactUsd(newStats?.medianLiquidityUsd)} across ${pools.length} live CoinGecko Onchain pools.`,
      subtextZh:
        depthGap >= 2
          ? `头部成熟池中位深度（${formatCompactUsd(topStats?.medianLiquidityUsd)}）是刚上线新池（${formatCompactUsd(newStats?.medianLiquidityUsd)}）的 ${depthGap.toFixed(1)} 倍。`
          : `本次跨越 ${pools.length} 个实时 Solana 资金池，新池中位池深仅 ${formatCompactUsd(newStats?.medianLiquidityUsd)}。`,
    },
    {
      id: 'dex-dominance',
      kickerEn: 'VENUE CONCENTRATION',
      kickerZh: 'DEX 流动性版图',
      headlineEn: leadDex
        ? `${leadDex.dex} captures ${leadDex.volumeSharePct.toFixed(1)}% of live 24h long-tail volume`
        : 'Solana DEX volume remains heavily concentrated in top venues',
      headlineZh: leadDex
        ? `${leadDex.dex} 独占本次样本 ${leadDex.volumeSharePct.toFixed(1)}% 的 24 小时成交额`
        : 'Solana 长尾成交额高度集中于少数头部 DEX',
      statLabelEn: leadDex ? `${leadDex.dex} Vol Share` : 'Lead Venue',
      statLabelZh: leadDex ? `${leadDex.dex} 成交占比` : '头部 DEX 占比',
      statValue: leadDex ? `${leadDex.volumeSharePct.toFixed(1)}%` : '—',
      subtextEn: leadDex
        ? `${leadDex.poolCount} pools generating ${formatCompactUsd(leadDex.totalVolume24hUsd)} on ${formatCompactUsd(leadDex.totalLiquidityUsd)} pooled liquidity.`
        : 'Computed across trending, new, and top Solana cohorts.',
      subtextZh: leadDex
        ? `共 ${leadDex.poolCount} 个活跃资金池，以 ${formatCompactUsd(leadDex.totalLiquidityUsd)} 池深撬动 ${formatCompactUsd(leadDex.totalVolume24hUsd)} 日成交。`
        : '基于热门、新池与头部三组实时队列统计。',
    },
    {
      id: 'churn-velocity',
      kickerEn: 'TURNOVER VELOCITY',
      kickerZh: '高换手异动密度',
      headlineEn: `${highChurn.length} of ${pools.length} active pools turned over 4×+ their reserve in 24 hours`,
      headlineZh: `${pools.length} 个活跃池中有 ${highChurn.length} 个 24 小时换手率突破 4×`,
      statLabelEn: '4×+ Churn Pools',
      statLabelZh: '4×+ 高换手池数',
      statValue: `${highChurn.length}/${pools.length}`,
      subtextEn: `Median 24h turnover across new launches is ${(newStats?.medianTurnover ?? 0).toFixed(2)}× vs ${(topStats?.medianTurnover ?? 0).toFixed(2)}× for established pools.`,
      subtextZh: `新池 24h 中位换手率为 ${(newStats?.medianTurnover ?? 0).toFixed(2)}×，成熟头部池为 ${(topStats?.medianTurnover ?? 0).toFixed(2)}×。`,
    },
  ];
}

export function buildXThread(
  snapshot: AtlasSnapshot,
  headline: EditorialHeadline,
  lang: Lang,
): string {
  const leadDex = snapshot.dexShares[0];
  const topVol = [...snapshot.pools].sort((a, b) => b.volume24hUsd - a.volume24hUsd)[0];
  if (lang === 'zh') {
    return [
      `1/ ${headline.headlineZh}（Solana 实时长尾数据快报）`,
      ``,
      `${headline.subtextZh}`,
      ``,
      `2/ 关键链上实测（SOL ${formatUsd(snapshot.solPriceUsd)} · Slot ${snapshot.solanaSlot?.toLocaleString() ?? 'live'}）：`,
      `- 样本池数：${snapshot.pools.length} 个（涵盖热门 / 新上线 / 头部队列）`,
      leadDex ? `- 成交第一 DEX：${leadDex.dex}（占比 ${leadDex.volumeSharePct.toFixed(1)}%）` : '',
      topVol ? `- 最高日成交池：${topVol.symbol}（${formatCompactUsd(topVol.volume24hUsd)}，换手 ${topVol.turnoverRatio.toFixed(1)}×）` : '',
      `- 主网权限抽检：${snapshot.verifiedMintCount} 个合约中发现 ${snapshot.activeAuthorityCount} 个仍开启增发/冻结权限`,
      ``,
      `数据来源：CoinGecko API + Solana Mainnet RPC · 由 TailAtlas 自动生成`,
    ]
      .filter(Boolean)
      .join('\n');
  }
  return [
    `1/ ${headline.headlineEn}`,
    ``,
    `${headline.subtextEn}`,
    ``,
    `2/ Live Solana Long-Tail Snapshot (SOL ${formatUsd(snapshot.solPriceUsd)} · Slot ${snapshot.solanaSlot?.toLocaleString() ?? 'live'}):`,
    `- Sampled cohorts: ${snapshot.pools.length} live pools (Trending + Fresh Launches + Top Pools)`,
    leadDex ? `- #1 Venue by 24h Volume: ${leadDex.dex} (${leadDex.volumeSharePct.toFixed(1)}% share)` : '',
    topVol ? `- Highest 24h Volume Pool: ${topVol.symbol} (${formatCompactUsd(topVol.volume24hUsd)} @ ${topVol.turnoverRatio.toFixed(1)}× turnover)` : '',
    `- Mainnet Contract Audit: ${snapshot.activeAuthorityCount} of ${snapshot.verifiedMintCount} verified mints retain active Mint/Freeze authority`,
    ``,
    `Source: CoinGecko Onchain API & Solana Mainnet RPC · Generated with TailAtlas`,
  ]
    .filter(Boolean)
    .join('\n');
}

function getProKey(settings: AppSettings): string {
  const r = settings.coingeckoProKey.trim();
  if (r) return r;
  return (
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      ?.VITE_COINGECKO_PRO_API_KEY?.trim() || ''
  );
}

function fmtDex(id: string | undefined): string {
  if (!id) return 'Solana DEX';
  if (id.toLowerCase().includes('pumpswap')) return 'PumpSwap';
  if (id.toLowerCase().includes('raydium')) return 'Raydium';
  if (id.toLowerCase().includes('meteora')) return 'Meteora';
  if (id.toLowerCase().includes('orca')) return 'Orca';
  return id.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface RawGtResp {
  data?: Array<{
    id?: string;
    attributes?: {
      name?: string;
      base_token_price_usd?: string | null;
      price_change_percentage?: { h24?: string | null };
      reserve_in_usd?: string | null;
      volume_usd?: { h24?: string | null };
      transactions?: { h24?: { buys?: number; sells?: number } };
    };
    relationships?: {
      base_token?: { data?: { id?: string } };
      dex?: { data?: { id?: string } };
    };
  }>;
  included?: Array<{
    id?: string;
    type?: string;
    attributes?: { address?: string; symbol?: string; name?: string };
  }>;
}

function parsePools(resp: RawGtResp, cohort: 'trending' | 'new' | 'top', maxCount: number): AtlasPool[] {
  const tokenMap = new Map<string, { address: string; symbol: string; name: string }>();
  for (const inc of resp.included ?? []) {
    if (inc.type === 'token' && inc.id && inc.attributes?.address) {
      tokenMap.set(inc.id, {
        address: inc.attributes.address,
        symbol: (inc.attributes.symbol || 'TOKEN').toUpperCase(),
        name: inc.attributes.name || inc.attributes.symbol || 'Solana Token',
      });
    }
  }
  const seen = new Set<string>();
  const out: AtlasPool[] = [];
  for (const p of resp.data ?? []) {
    const baseId = p.relationships?.base_token?.data?.id;
    if (!baseId) continue;
    const tInfo = tokenMap.get(baseId);
    const mint = tInfo?.address || baseId.replace(/^solana_/, '');
    if (!mint || !isValidMint(mint) || SKIP_BASE_MINTS.has(mint) || seen.has(mint)) continue;
    seen.add(mint);

    const reserveUsd = Number(p.attributes?.reserve_in_usd ?? 0) || 0;
    const volume24hUsd = Number(p.attributes?.volume_usd?.h24 ?? 0) || 0;
    const buys = Number(p.attributes?.transactions?.h24?.buys ?? 0) || 0;
    const sells = Number(p.attributes?.transactions?.h24?.sells ?? 0) || 0;
    const tot = buys + sells;

    out.push({
      id: `${cohort}-${p.id || mint}`,
      mint,
      symbol: tInfo?.symbol || (p.attributes?.name?.split('/')[0]?.trim() || 'TOKEN').toUpperCase(),
      name: tInfo?.name || 'Solana Token',
      cohort,
      dex: fmtDex(p.relationships?.dex?.data?.id),
      priceUsd: Number(p.attributes?.base_token_price_usd ?? 0) || 0,
      change24h:
        p.attributes?.price_change_percentage?.h24 !== undefined &&
        p.attributes?.price_change_percentage?.h24 !== null
          ? Number(p.attributes.price_change_percentage.h24)
          : null,
      reserveUsd,
      volume24hUsd,
      turnoverRatio: reserveUsd > 0 ? volume24hUsd / reserveUsd : 0,
      buyFlowPct: tot > 0 ? (buys / tot) * 100 : 50,
      txCount24h: tot,
      mintAuthorityActive: null,
      freezeAuthorityActive: null,
      tokenProgram: 'Unknown',
    });
    if (out.length >= maxCount) break;
  }
  return out;
}

/** Fetch live 3-cohort Solana Atlas dataset with paced CoinGecko requests + chunked Mainnet RPC audit. */
export async function fetchLiveAtlasSnapshot(settings: AppSettings): Promise<AtlasSnapshot> {
  const proKey = getProKey(settings);
  const rpcUrl = settings.solanaRpcUrl.trim() || DEFAULT_SOLANA_RPC;
  const headers: Record<string, string> = {
    accept: 'application/json',
    ...(proKey ? { 'x-cg-pro-api-key': proKey } : {}),
  };
  const cgBase = proKey ? CG_PRO : CG_PUB;
  const gtBase = proKey ? `${CG_PRO}/onchain` : GT_PUB;

  // 1. SOL spot regime
  const solResp = await fetch(
    `${cgBase}/simple/price?ids=solana&vs_currencies=usd&include_24hr_change=true`,
    { headers },
  );
  if (!solResp.ok) throw new Error(`CoinGecko spot HTTP ${solResp.status}`);
  const solJson = (await solResp.json()) as {
    solana?: { usd?: number; usd_24h_change?: number };
  };

  // 2. Paced 3-cohort fetch (avoids public 429 burst while staying fast)
  const trendingResp = await fetch(
    `${gtBase}/networks/solana/trending_pools?include=base_token&page=1`,
    { headers },
  );
  if (!trendingResp.ok) throw new Error(`CoinGecko trending HTTP ${trendingResp.status}`);
  const trendingPools = parsePools((await trendingResp.json()) as RawGtResp, 'trending', 10);

  await pause(380);
  const newResp = await fetch(
    `${gtBase}/networks/solana/new_pools?include=base_token&page=1`,
    { headers },
  );
  if (!newResp.ok) throw new Error(`CoinGecko new_pools HTTP ${newResp.status}`);
  const newPools = parsePools((await newResp.json()) as RawGtResp, 'new', 10);

  await pause(380);
  const topResp = await fetch(
    `${gtBase}/networks/solana/pools?include=base_token&page=1`,
    { headers },
  );
  if (!topResp.ok) throw new Error(`CoinGecko top_pools HTTP ${topResp.status}`);
  const topPools = parsePools((await topResp.json()) as RawGtResp, 'top', 10);

  const pools = [...trendingPools, ...newPools, ...topPools];

  // 3. Round-robin verify Mint/Freeze authorities across all 3 cohorts (up to 16 unique mints, chunked <= 8)
  const interleaved: string[] = [];
  const seenMint = new Set<string>();
  const maxLen = Math.max(newPools.length, trendingPools.length, topPools.length);
  for (let idx = 0; idx < maxLen && interleaved.length < 16; idx++) {
    for (const grp of [newPools, trendingPools, topPools]) {
      const m = grp[idx]?.mint;
      if (m && !seenMint.has(m) && interleaved.length < 16) {
        seenMint.add(m);
        interleaved.push(m);
      }
    }
  }
  const uniqueMints = interleaved;
  let solanaSlot: number | null = null;
  const authMap = new Map<
    string,
    { mintActive: boolean; freezeActive: boolean; program: 'SPL Token' | 'Token-2022' }
  >();

  for (let i = 0; i < uniqueMints.length; i += 8) {
    const chunk = uniqueMints.slice(i, i + 8);
    const rpcRes = await fetch(rpcUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: i + 1,
        method: 'getMultipleAccounts',
        params: [chunk, { encoding: 'jsonParsed' }],
      }),
    });
    if (rpcRes.ok) {
      const j = (await rpcRes.json()) as {
        result?: {
          context?: { slot?: number };
          value?: Array<{
            owner?: string;
            data?: {
              parsed?: { info?: { mintAuthority?: string | null; freezeAuthority?: string | null } };
            };
          } | null>;
        };
      };
      if (j.result?.context?.slot) solanaSlot = j.result.context.slot;
      (j.result?.value ?? []).forEach((acct, idx) => {
        const info = acct?.data?.parsed?.info;
        if (info) {
          authMap.set(chunk[idx], {
            mintActive: Boolean(info.mintAuthority),
            freezeActive: Boolean(info.freezeAuthority),
            program: acct?.owner === TOKEN_2022 ? 'Token-2022' : 'SPL Token',
          });
        }
      });
    }
  }

  for (const p of pools) {
    const a = authMap.get(p.mint);
    if (a) {
      p.mintAuthorityActive = a.mintActive;
      p.freezeAuthorityActive = a.freezeActive;
      p.tokenProgram = a.program;
    }
  }

  const buckets = computeLiquidityBuckets(pools);
  const dexShares = computeDexShares(pools);
  const cohortStats = computeCohortStats(pools);
  const headlines = generateEditorialHeadlines(pools, dexShares, cohortStats);

  let activeAuthorityCount = 0;
  for (const [m, info] of authMap.entries()) {
    if (!REGULATED_MINTS.has(m) && (info.mintActive || info.freezeActive)) {
      activeAuthorityCount += 1;
    }
  }

  return {
    fetchedAt: new Date().toISOString(),
    solanaSlot,
    solPriceUsd: solJson.solana?.usd ?? 0,
    solChange24h:
      typeof solJson.solana?.usd_24h_change === 'number' ? solJson.solana.usd_24h_change : null,
    pools,
    buckets,
    dexShares,
    cohortStats,
    headlines,
    verifiedMintCount: authMap.size,
    activeAuthorityCount,
  };
}
