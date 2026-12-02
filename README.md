# TailAtlas — Solana Long-Tail Liquidity Atlas & Shareable Data-Card Studio

> Built for the **CoinGecko × Superteam Earn Long Tail Solana** bounty — **Track 4: Analytics, Data & Media**.

**Live App**: https://teylerboal-dev.github.io/tailatlas/ (supports `EN` and `中文` via the top-right toggle or `?lang=zh`)

TailAtlas is a live data journalism & visual analytics studio for Solana’s long-tail DEX ecosystem. Instead of a static article or generic price table, it samples **three live CoinGecko Onchain cohorts** (`Fresh Launches`, `Trending Pools`, and `Top Established Pools`) alongside **Solana Mainnet RPC contract audits**, computes original cross-cohort liquidity & survival insights, and renders **publication-grade `1200×675` PNG data cards + ready-to-post X threads** in one click.

---

## Original Insights & Media Capabilities

1. **Auto-Generated Live Data Stories (3 Editorial Angles)**
   - **Long-Tail Liquidity Cliff**: Quantifies the exact share of active Solana pools sitting under `$50K` reserve depth and the median depth multiple between established pools and fresh launches.
   - **DEX Venue Concentration**: Tracks live 24h long-tail volume share across Raydium, Meteora, PumpSwap, Orca, and emerging venues.
   - **Turnover Velocity**: Highlights pools churning `4×+` their entire liquidity reserve in 24 hours.

2. **Interactive Multi-Chart Visual Analytics**
   - **Liquidity Depth Distribution Histogram**: Live reserve buckets (`<$10K`, `$10K–$50K`, `$50K–$250K`, `$250K–$1M`, `$1M+`) with cohort filtering (`All` / `New` / `Trending` / `Top`).
   - **Turnover Velocity vs. Pool Depth Scatter Plot (SVG)**: Plots `log10(reserve USD)` vs. 24h volume/reserve multiple; click any point to pin pool details.
   - **DEX Venue Market-Share Breakdown** & **Cross-Cohort Survival & Hygiene Matrix** (median depth, median turnover, thin-pool %, and live Solana Mainnet active Mint/Freeze authority %).

3. **1-Click Shareable PNG Data-Card & X Thread Studio**
   - Renders a crisp `1200×675` publication-grade PNG graphic directly in browser HTML5 Canvas (`Editorial Ivory` or `Dark Press` theme, optional custom editorial kicker) with **Download PNG Card** and **Copy X Thread** actions.

---

## Screenshots

| Live Editorial Masthead & Data Stories | Liquidity Distribution & Interactive Scatter Plot |
| :---: | :---: |
| ![TailAtlas Editorial Overview](./docs/screenshots/01-atlas-overview.png) | ![TailAtlas Charts](./docs/screenshots/02-charts-and-scatter.png) |

| Publication-Grade PNG Data-Card Studio (Dark Press) | Cohort Survival Matrix & Bilingual UI |
| :---: | :---: |
| ![Shareable Data-Card Studio](./docs/screenshots/03-shareable-card-studio.png) | ![Cohort Matrix and Dataset](./docs/screenshots/04-cohort-matrix-and-dataset.png) |

---

## How CoinGecko API is Used

- **CoinGecko Core API (`/api/v3/simple/price`)**: Anchors the live masthead and shareable PNG graphics with real-time `SOL/USD` spot price and 24h change. Supports optional CoinGecko Pro API keys (`x-cg-pro-api-key`) via the inline **API** drawer or `VITE_COINGECKO_PRO_API_KEY`.
- **CoinGecko Onchain / GeckoTerminal (`/networks/solana/trending_pools`, `/new_pools`, `/pools`)**: Samples 3 distinct live cohorts (`Trending`, `Fresh Launches`, and `Top Established`) with paced public calls to compute cross-cohort liquidity cliffs, DEX market share, and 24h turnover velocity.

## How Solana is Used

- **Solana Mainnet RPC (`getMultipleAccounts` with `encoding: "jsonParsed"`, chunked <= 8 mints)**: Verifies live SPL Mint Authority, Freeze Authority, Token vs Token-2022 program ownership, and stamps every chart & shareable PNG card with the confirmed Mainnet **slot**.

---

## Quick Start

```bash
cp .env.example .env
npm install
npm run typecheck
npm test
npm run build
npm run dev
```

---

## Disclaimer

TailAtlas provides real-time on-chain analytics and visual data journalism for informational purposes only. It is not financial advice.
