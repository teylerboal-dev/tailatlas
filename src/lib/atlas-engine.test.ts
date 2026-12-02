import { describe, expect, it } from 'vitest';
import {
  buildXThread,
  computeCohortStats,
  computeDexShares,
  computeLiquidityBuckets,
  generateEditorialHeadlines,
} from './atlas-engine';
import type { AtlasPool, AtlasSnapshot } from './types';

const mockPools: AtlasPool[] = [
  {
    id: 'new-1',
    mint: '11111111111111111111111111111111',
    symbol: 'MICRO',
    name: 'Micro Launch',
    cohort: 'new',
    dex: 'PumpSwap',
    priceUsd: 0.0004,
    change24h: 120,
    reserveUsd: 8_500,
    volume24hUsd: 68_000,
    turnoverRatio: 8.0,
    buyFlowPct: 62,
    txCount24h: 820,
    mintAuthorityActive: true,
    freezeAuthorityActive: false,
    tokenProgram: 'SPL Token',
  },
  {
    id: 'new-2',
    mint: 'So11111111111111111111111111111111111111112',
    symbol: 'THIN',
    name: 'Thin Launch',
    cohort: 'new',
    dex: 'Raydium',
    priceUsd: 0.002,
    change24h: -12,
    reserveUsd: 32_000,
    volume24hUsd: 160_000,
    turnoverRatio: 5.0,
    buyFlowPct: 48,
    txCount24h: 410,
    mintAuthorityActive: false,
    freezeAuthorityActive: false,
    tokenProgram: 'SPL Token',
  },
  {
    id: 'top-1',
    mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
    symbol: 'BONK',
    name: 'Bonk',
    cohort: 'top',
    dex: 'Meteora',
    priceUsd: 0.00002,
    change24h: 4.5,
    reserveUsd: 2_400_000,
    volume24hUsd: 5_200_000,
    turnoverRatio: 2.16,
    buyFlowPct: 55,
    txCount24h: 9500,
    mintAuthorityActive: false,
    freezeAuthorityActive: false,
    tokenProgram: 'SPL Token',
  },
];

describe('TailAtlas analytics engine', () => {
  it('buckets liquidity reserves accurately into 5 tiers summing to 100%', () => {
    const buckets = computeLiquidityBuckets(mockPools);
    expect(buckets).toHaveLength(5);
    const totalCount = buckets.reduce((a, b) => a + b.count, 0);
    expect(totalCount).toBe(3);
    expect(buckets[0].count).toBe(1); // <$10K
    expect(buckets[1].count).toBe(1); // $10K-$50K
    expect(buckets[4].count).toBe(1); // $1M+
  });

  it('aggregates DEX venue market share ordered by 24h volume', () => {
    const shares = computeDexShares(mockPools);
    expect(shares[0].dex).toBe('Meteora');
    expect(shares[0].volumeSharePct).toBeGreaterThan(90);
  });

  it('computes cross-cohort survival & authority statistics accurately', () => {
    const stats = computeCohortStats(mockPools);
    const newC = stats.find((s) => s.cohort === 'new')!;
    const topC = stats.find((s) => s.cohort === 'top')!;
    expect(newC.thinPoolPct).toBe(100);
    expect(newC.activeAuthorityPct).toBe(50);
    expect(topC.thinPoolPct).toBe(0);
    expect(topC.activeAuthorityPct).toBe(0);
  });

  it('generates original headlines and bilingual shareable X threads', () => {
    const buckets = computeLiquidityBuckets(mockPools);
    const dexShares = computeDexShares(mockPools);
    const cohortStats = computeCohortStats(mockPools);
    const headlines = generateEditorialHeadlines(mockPools, dexShares, cohortStats);
    expect(headlines).toHaveLength(3);

    const snap: AtlasSnapshot = {
      fetchedAt: '2026-12-02T10:00:00Z',
      solanaSlot: 312000123,
      solPriceUsd: 190.25,
      solChange24h: 3.1,
      pools: mockPools,
      buckets,
      dexShares,
      cohortStats,
      headlines,
      verifiedMintCount: 3,
      activeAuthorityCount: 1,
    };
    const enThread = buildXThread(snap, headlines[0], 'en');
    const zhThread = buildXThread(snap, headlines[0], 'zh');
    expect(enThread).toContain('CoinGecko');
    expect(enThread).toContain('312,000,123');
    expect(zhThread).toContain('TailAtlas');
  });
});
