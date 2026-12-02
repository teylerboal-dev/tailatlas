import type { AtlasSnapshot, CardTheme, EditorialHeadline, Lang } from './types';
import { formatCompactUsd, formatUsd } from './atlas-engine';

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.includes(' ') ? text.split(' ') : [...text];
  const joiner = text.includes(' ') ? ' ' : '';
  const lines: string[] = [];
  let current = '';

  for (const w of words) {
    const test = current ? `${current}${joiner}${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
      if (lines.length >= maxLines) break;
    } else {
      current = test;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

/** Render a publication-grade 1200x675 shareable PNG data card onto an HTML5 Canvas. */
export function renderShareableCard(
  canvas: HTMLCanvasElement,
  snapshot: AtlasSnapshot,
  headline: EditorialHeadline,
  theme: CardTheme,
  lang: Lang,
  customKicker?: string,
): void {
  const W = 1200;
  const H = 675;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dark = theme === 'dark-press';
  const bg = dark ? '#0F172A' : '#F7F5F0';
  const panel = dark ? '#1E293B' : '#FFFFFF';
  const border = dark ? '#334155' : '#E2DDD3';
  const ink = dark ? '#F8FAFC' : '#0F172A';
  const ink2 = dark ? '#CBD5E1' : '#475569';
  const muted = dark ? '#94A3B8' : '#64748B';
  const accent = dark ? '#FB923C' : '#C2410C';
  const teal = dark ? '#2DD4BF' : '#0F766E';

  // Background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Top editorial rule
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, W, 6);

  // Header brand + live stamp
  ctx.fillStyle = accent;
  ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
  const kicker = (customKicker?.trim() || (lang === 'zh' ? headline.kickerZh : headline.kickerEn)).toUpperCase();
  ctx.fillText(`TAILATLAS  ·  ${kicker}`, 54, 54);

  ctx.fillStyle = muted;
  ctx.font = '500 15px "JetBrains Mono", monospace';
  const stamp = `SOL ${formatUsd(snapshot.solPriceUsd)}  |  SLOT ${snapshot.solanaSlot?.toLocaleString() ?? 'LIVE'}`;
  const stampW = ctx.measureText(stamp).width;
  ctx.fillText(stamp, W - 54 - stampW, 54);

  // Headline
  ctx.fillStyle = ink;
  ctx.font = '700 40px Georgia, "Newsreader", serif';
  const titleText = lang === 'zh' ? headline.headlineZh : headline.headlineEn;
  const titleLines = wrapLines(ctx, titleText, W - 108, 2);
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, 54, 114 + idx * 48);
  });

  // Subtext
  ctx.fillStyle = ink2;
  ctx.font = '400 19px "Plus Jakarta Sans", sans-serif';
  const subText = lang === 'zh' ? headline.subtextZh : headline.subtextEn;
  const subY = 114 + titleLines.length * 48 + 8;
  const subLines = wrapLines(ctx, subText, W - 108, 2);
  subLines.forEach((line, idx) => {
    ctx.fillText(line, 54, subY + idx * 27);
  });

  // Two chart cards inside the graphic
  const cardTop = 278;
  const cardH = 304;
  const leftW = 590;
  const rightX = 54 + leftW + 24;
  const rightW = W - 54 - rightX;

  // Left card: Liquidity Depth Distribution Histogram
  ctx.fillStyle = panel;
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(54, cardTop, leftW, cardH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = ink;
  ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    lang === 'zh' ? 'Solana 资金池深度分布（实时样本）' : 'Solana Pool Reserve Distribution (Live)',
    78,
    cardTop + 34,
  );

  const maxCount = Math.max(1, ...snapshot.buckets.map((b) => b.count));
  const barAreaX = 78;
  const barAreaY = cardTop + 68;
  const barAreaW = leftW - 48;
  const barAreaH = 175;
  const slotW = barAreaW / snapshot.buckets.length;

  snapshot.buckets.forEach((b, i) => {
    const bw = slotW - 22;
    const bh = Math.max(6, (b.count / maxCount) * (barAreaH - 22));
    const bx = barAreaX + i * slotW + 11;
    const by = barAreaY + barAreaH - bh;

    ctx.fillStyle = i <= 1 ? accent : teal;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, [5, 5, 0, 0]);
    ctx.fill();

    // Pct label on top
    ctx.fillStyle = ink;
    ctx.font = '600 14px "JetBrains Mono", monospace';
    const pctTxt = `${b.pct.toFixed(0)}%`;
    const pw = ctx.measureText(pctTxt).width;
    ctx.fillText(pctTxt, bx + (bw - pw) / 2, by - 8);

    // Bucket label below
    ctx.fillStyle = muted;
    ctx.font = '500 12.5px "JetBrains Mono", monospace';
    const lw = ctx.measureText(b.label).width;
    ctx.fillText(b.label, bx + (bw - lw) / 2, barAreaY + barAreaH + 22);
  });

  // Right card: Key Stat + DEX Venue Volume Share
  ctx.fillStyle = panel;
  ctx.strokeStyle = border;
  ctx.beginPath();
  ctx.roundRect(rightX, cardTop, rightW, cardH, 10);
  ctx.fill();
  ctx.stroke();

  // Headline KPI box
  ctx.fillStyle = muted;
  ctx.font = '600 12.5px "Plus Jakarta Sans", sans-serif';
  ctx.fillText((lang === 'zh' ? headline.statLabelZh : headline.statLabelEn).toUpperCase(), rightX + 24, cardTop + 32);

  ctx.fillStyle = accent;
  ctx.font = '700 44px "JetBrains Mono", monospace';
  ctx.fillText(headline.statValue, rightX + 24, cardTop + 82);

  // Divider
  ctx.strokeStyle = border;
  ctx.beginPath();
  ctx.moveTo(rightX + 24, cardTop + 104);
  ctx.lineTo(rightX + rightW - 24, cardTop + 104);
  ctx.stroke();

  // Top 4 DEX Venue Shares
  ctx.fillStyle = ink;
  ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    lang === 'zh' ? '头部 DEX 24h 成交占比' : 'Top DEX 24h Volume Share',
    rightX + 24,
    cardTop + 132,
  );

  snapshot.dexShares.slice(0, 4).forEach((d, idx) => {
    const ry = cardTop + 158 + idx * 34;
    ctx.fillStyle = ink;
    ctx.font = '600 13.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(d.dex, rightX + 24, ry);

    const valStr = `${d.volumeSharePct.toFixed(1)}% (${formatCompactUsd(d.totalVolume24hUsd)})`;
    ctx.fillStyle = ink2;
    ctx.font = '500 12.5px "JetBrains Mono", monospace';
    const vw = ctx.measureText(valStr).width;
    ctx.fillText(valStr, rightX + rightW - 24 - vw, ry);

    // Track
    const barW = rightW - 48;
    ctx.fillStyle = dark ? '#334155' : '#EFECE5';
    ctx.beginPath();
    ctx.roundRect(rightX + 24, ry + 7, barW, 7, 4);
    ctx.fill();

    ctx.fillStyle = idx === 0 ? accent : teal;
    ctx.beginPath();
    ctx.roundRect(rightX + 24, ry + 7, Math.max(8, (d.volumeSharePct / 100) * barW), 7, 4);
    ctx.fill();
  });

  // Footer attribution
  ctx.fillStyle = muted;
  ctx.font = '500 13.5px "JetBrains Mono", monospace';
  ctx.fillText(
    `DATA: COINGECKO ONCHAIN + SOLANA MAINNET RPC  ·  ${snapshot.pools.length} LIVE POOLS  ·  ${snapshot.fetchedAt.slice(0, 16).replace('T', ' ')} UTC`,
    54,
    H - 32,
  );
}
