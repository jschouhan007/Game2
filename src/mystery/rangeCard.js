/**
 * MARIGOLD VILLAGE RANGE CLUB — PRIZE MILESTONES & 9:16 INSTAGRAM STORY CARD
 * Crisp bright-daylight editorial card generator (1080 × 1920 PNG) featuring
 * Jeetu's real 3D portrait holding the exact firearm/rifle/LMG she used,
 * her balloon-popping score, accuracy, prize tier ribbon, and birthday dedication.
 */

export const RANGE_MILESTONES = [
  {
    id: 'bronze',
    short: 'BRONZE',
    label: 'Bronze Marksman',
    min: 5,
    accent: '#9c5830',
    ribbon: '#d99868',
    ribbonDark: '#a56237',
    badgeBg: '#faebe0',
    textDark: '#5b3016',
  },
  {
    id: 'silver',
    short: 'SILVER',
    label: 'Silver Sharpshooter',
    min: 12,
    accent: '#596575',
    ribbon: '#b9c4d1',
    ribbonDark: '#7a889a',
    badgeBg: '#eef2f6',
    textDark: '#2f3844',
  },
  {
    id: 'gold',
    short: 'GOLD',
    label: 'Gold Grand Champion',
    min: 20,
    accent: '#a37218',
    ribbon: '#f2c14e',
    ribbonDark: '#c58f24',
    badgeBg: '#fff4cf',
    textDark: '#5a3d06',
  },
];

export function getRangeProgress(balloonsPopped = 0) {
  let tier = null;
  const unlocked = [];
  for (const m of RANGE_MILESTONES) {
    if (balloonsPopped >= m.min) {
      tier = m;
      unlocked.push(m.id);
    }
  }
  const next = RANGE_MILESTONES.find((m) => balloonsPopped < m.min) || null;
  return {
    tier,
    unlocked,
    nextMilestone: next ? next.min : null,
    nextLabel: next ? next.label : 'All Prizes Unlocked!',
    unlockedCard: balloonsPopped >= RANGE_MILESTONES[0].min,
  };
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawArchPath(ctx, cx, topY, w, h) {
  const hw = w / 2;
  ctx.beginPath();
  ctx.arc(cx, topY + hw, hw, Math.PI, 0, false);
  ctx.lineTo(cx + hw, topY + h);
  ctx.arcTo(cx + hw, topY + h + 38, cx + hw - 38, topY + h + 38, 38);
  ctx.lineTo(cx - hw + 38, topY + h + 38);
  ctx.arcTo(cx - hw, topY + h + 38, cx - hw, topY + h, 38);
  ctx.closePath();
}

function drawBalloon(ctx, x, y, rx, ry, color, highlight, tilt = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);

  // Delicate curled string
  ctx.strokeStyle = 'rgba(130, 94, 62, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, ry + 8);
  ctx.bezierCurveTo(-18, ry + 48, 22, ry + 92, -6, ry + 138);
  ctx.stroke();

  // Knot
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-7, ry + 10);
  ctx.lineTo(7, ry + 10);
  ctx.lineTo(0, ry - 2);
  ctx.closePath();
  ctx.fill();

  // Bulb
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Glossy daylight highlight
  ctx.fillStyle = highlight;
  ctx.beginPath();
  ctx.ellipse(-rx * 0.32, -ry * 0.3, rx * 0.19, ry * 0.32, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStar(ctx, cx, cy, spikes, outerR, innerR, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / spikes - Math.PI / 2;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRosette(ctx, cx, cy, r, petalColor, centerColor) {
  ctx.save();
  ctx.fillStyle = petalColor;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * (r * 0.55), cy + Math.sin(a) * (r * 0.55), r * 0.44, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = centerColor;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function wrapCenterText(ctx, text, cx, y, maxW, lineH) {
  const words = String(text || '').split(' ');
  let line = '';
  let curY = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, cx, curY);
      line = word;
      curY += lineH;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, cx, curY);
    curY += lineH;
  }
  return curY;
}

/**
 * Generates a downloadable 1080 × 1920 (9:16 Instagram Story) PNG data URL.
 */
export async function generateRangeStoryCardPng({
  portraitDataUrl = '',
  weaponName = 'Marigold M249 Range LMG',
  balloonsPopped = 0,
  shotsFired = 0,
  accuracyPct = 100,
  tier = null,
  outfitLabel = 'Berry Coat',
  dateLabel = '',
} = {}) {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const prize = tier || {
    id: 'rookie',
    short: 'RANGE CLUB',
    label: 'Birthday Sharpshooter',
    accent: '#a8323e',
    ribbon: '#e06371',
    ribbonDark: '#a8323e',
    badgeBg: '#fdecef',
    textDark: '#691b23',
  };

  // 1. Bright sunlit cream-to-blush gradient backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, '#fff9ef');
  bgGrad.addColorStop(0.38, '#fdeee7');
  bgGrad.addColorStop(0.75, '#f9ebd8');
  bgGrad.addColorStop(1, '#f4dfc8');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Soft pastel polka dots for cute stationery warmth
  ctx.fillStyle = 'rgba(212, 164, 66, 0.14)';
  for (let row = 0; row < 24; row++) {
    for (let col = 0; col < 12; col++) {
      const dx = col * 96 + (row % 2 ? 48 : 16);
      const dy = row * 84 + 24;
      ctx.beginPath();
      ctx.arc(dx, dy, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Cute festive pastel balloons floating along corners
  drawBalloon(ctx, 118, 224, 50, 62, '#e86a7a', 'rgba(255,255,255,0.42)', -0.18);
  drawBalloon(ctx, 178, 300, 36, 44, '#f4c54f', 'rgba(255,255,255,0.46)', 0.14);
  drawBalloon(ctx, 962, 232, 52, 64, '#59a7a0', 'rgba(255,255,255,0.4)', 0.16);
  drawBalloon(ctx, 902, 314, 34, 42, '#b08bd4', 'rgba(255,255,255,0.45)', -0.12);
  drawBalloon(ctx, 110, 1590, 42, 52, '#f29e65', 'rgba(255,255,255,0.4)', 0.1);
  drawBalloon(ctx, 968, 1612, 44, 54, '#e57690', 'rgba(255,255,255,0.42)', -0.14);

  // Scattered playful confetti ribbons & gold sparkle stars
  const confetti = [
    [250, 118, '#e85d6f', 0.4], [830, 128, '#f0bc43', -0.5], [140, 680, '#4ca19a', 0.8],
    [946, 740, '#e85d6f', -0.3], [160, 1180, '#f0bc43', 0.25], [932, 1230, '#9b74c9', -0.7],
    [290, 1740, '#4ca19a', 0.3], [795, 1756, '#f0bc43', -0.4],
  ];
  confetti.forEach(([cx, cy, col, rot]) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = col;
    drawRoundedRect(ctx, -14, -6, 28, 12, 6);
    ctx.fill();
    ctx.restore();
  });
  drawStar(ctx, 224, 174, 4, 18, 6, '#e5b23a');
  drawStar(ctx, 860, 168, 4, 20, 7, '#e5b23a');
  drawStar(ctx, 124, 960, 4, 16, 5, '#e86a7a');
  drawStar(ctx, 956, 980, 4, 16, 5, '#e5b23a');

  // 2. Double scalloped editorial frame
  ctx.strokeStyle = '#c49642';
  ctx.lineWidth = 6;
  drawRoundedRect(ctx, 42, 42, W - 84, H - 84, 52);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(168, 50, 62, 0.38)';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, 64, 64, W - 128, H - 128, 42);
  ctx.stroke();

  // Corner rosettes
  drawRosette(ctx, 74, 74, 22, '#f29eb0', '#f6cd58');
  drawRosette(ctx, W - 74, 74, 22, '#f29eb0', '#f6cd58');
  drawRosette(ctx, 74, H - 74, 22, '#f29eb0', '#f6cd58');
  drawRosette(ctx, W - 74, H - 74, 22, '#f29eb0', '#f6cd58');

  // 3. Top Header Pill & Cute Display Title
  ctx.fillStyle = '#a8323e';
  drawRoundedRect(ctx, W / 2 - 265, 118, 530, 56, 28);
  ctx.fill();
  ctx.fillStyle = '#fff9f0';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MARIGOLD VILLAGE · RANGE CLUB', W / 2, 147);

  ctx.fillStyle = '#1e242b';
  ctx.font = '700 76px Georgia, "Times New Roman", serif';
  ctx.fillText("Jeetu's Birthday", W / 2, 242);
  ctx.fillStyle = '#a8323e';
  ctx.font = 'italic 700 66px Georgia, "Times New Roman", serif';
  ctx.fillText('Range Story', W / 2, 316);

  // Thin ornamental gold rule
  ctx.strokeStyle = '#c8963e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(310, 366);
  ctx.lineTo(W - 310, 366);
  ctx.stroke();
  drawStar(ctx, W / 2, 366, 4, 13, 5, '#c8963e');

  // 4. Arched Daylight Portrait Frame holding Jeetu's REAL 3D studio portrait + exact weapon!
  const archX = W / 2;
  const archTop = 408;
  const archW = 736;
  const archH = 682;

  // Soft warm card shadow behind arch
  ctx.save();
  ctx.fillStyle = 'rgba(130, 86, 42, 0.14)';
  drawArchPath(ctx, archX + 10, archTop + 14, archW, archH);
  ctx.fill();
  ctx.restore();

  // Outer white mat + gold border
  ctx.save();
  ctx.fillStyle = '#fffdf9';
  drawArchPath(ctx, archX, archTop - 16, archW + 32, archH + 22);
  ctx.fill();
  ctx.strokeStyle = '#c8963e';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.restore();

  // Clipped inner daylight portrait backdrop
  ctx.save();
  drawArchPath(ctx, archX, archTop, archW, archH);
  ctx.clip();

  const pSky = ctx.createLinearGradient(0, archTop, 0, archTop + archH + 40);
  pSky.addColorStop(0, '#c6e4fb');
  pSky.addColorStop(0.62, '#edf5fb');
  pSky.addColorStop(1, '#f8e6ce');
  ctx.fillStyle = pSky;
  ctx.fillRect(archX - archW / 2 - 4, archTop - 4, archW + 8, archH + 54);

  // Subtle sunlit halo rays behind Jeetu
  ctx.fillStyle = 'rgba(255, 249, 224, 0.65)';
  ctx.beginPath();
  ctx.arc(archX, archTop + archH * 0.44, 240, 0, Math.PI * 2);
  ctx.fill();

  if (portraitDataUrl) {
    await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const iw = img.width || 1;
        const ih = img.height || 1;
        const targetH = archH + 42;
        const scale = Math.max(archW / iw, targetH / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        const dx = archX - dw / 2;
        const dy = archTop + (targetH - dh) * 0.5;
        ctx.drawImage(img, dx, dy, dw, dh);
        resolve();
      };
      img.onerror = resolve;
      img.src = portraitDataUrl;
    });
  }
  ctx.restore();

  // Inner crisp hairline border inside arch
  ctx.save();
  drawArchPath(ctx, archX, archTop, archW, archH);
  ctx.strokeStyle = 'rgba(168, 50, 62, 0.3)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // 5. Prize Tier Ribbon overlapping the lower rim of the portrait arch
  const ribY = archTop + archH + 14;
  const ribW = 660;
  const ribH = 86;

  // Ribbon swallowtail ends
  ctx.fillStyle = prize.ribbonDark;
  ctx.beginPath();
  ctx.moveTo(W / 2 - ribW / 2 - 56, ribY + 18);
  ctx.lineTo(W / 2 - ribW / 2 + 24, ribY + 18);
  ctx.lineTo(W / 2 - ribW / 2 + 24, ribY + ribH + 18);
  ctx.lineTo(W / 2 - ribW / 2 - 56, ribY + ribH + 18);
  ctx.lineTo(W / 2 - ribW / 2 - 22, ribY + ribH / 2 + 18);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(W / 2 + ribW / 2 + 56, ribY + 18);
  ctx.lineTo(W / 2 + ribW / 2 - 24, ribY + 18);
  ctx.lineTo(W / 2 + ribW / 2 - 24, ribY + ribH + 18);
  ctx.lineTo(W / 2 + ribW / 2 + 56, ribY + ribH + 18);
  ctx.lineTo(W / 2 + ribW / 2 + 22, ribY + ribH / 2 + 18);
  ctx.closePath();
  ctx.fill();

  // Main ribbon banner
  ctx.fillStyle = prize.ribbon;
  drawRoundedRect(ctx, W / 2 - ribW / 2, ribY, ribW, ribH, 16);
  ctx.fill();
  ctx.strokeStyle = prize.accent;
  ctx.lineWidth = 4;
  ctx.stroke();

  drawStar(ctx, W / 2 - ribW / 2 + 44, ribY + ribH / 2, 5, 18, 8, prize.textDark);
  drawStar(ctx, W / 2 + ribW / 2 - 44, ribY + ribH / 2, 5, 18, 8, prize.textDark);

  ctx.fillStyle = prize.textDark;
  ctx.font = '800 30px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(prize.label.toUpperCase(), W / 2, ribY + ribH / 2 + 1);

  // 6. Hero Score Block
  ctx.fillStyle = '#a8323e';
  ctx.font = '800 132px Georgia, serif';
  ctx.fillText(String(balloonsPopped), W / 2, 1298);
  ctx.fillStyle = '#4a3d33';
  ctx.font = '700 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('BALLOON TARGETS POPPED', W / 2, 1368);

  // 7. Three crisp sunlit stat cards (Weapon · Accuracy · Shots)
  const cardTop = 1418;
  const cardH = 142;
  const gap = 22;
  const totalCardsW = 876;
  const startX = (W - totalCardsW) / 2;
  const w1 = 414;
  const w2 = 220;
  const w3 = 200;

  const drawStatBox = (bx, bw, label, value, big = false) => {
    ctx.fillStyle = '#fffdf9';
    drawRoundedRect(ctx, bx, cardTop, bw, cardH, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(184, 137, 58, 0.55)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#a8323e';
    ctx.font = '700 18px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, bx + bw / 2, cardTop + 36);

    ctx.fillStyle = '#1e242b';
    ctx.font = big ? '800 44px Georgia, serif' : '700 26px Georgia, serif';
    wrapCenterText(ctx, value, bx + bw / 2, cardTop + (big ? 92 : 82), bw - 30, 31);
  };

  drawStatBox(startX, w1, 'SIGNATURE ARM', weaponName, false);
  drawStatBox(startX + w1 + gap, w2, 'ACCURACY', `${accuracyPct}%`, true);
  drawStatBox(startX + w1 + gap + w2 + gap, w3, 'SHOTS', String(Math.max(shotsFired, balloonsPopped)), true);

  // 8. Cute Birthday Note Card from Jaiuu
  const noteY = 1602;
  ctx.fillStyle = '#fff9f2';
  drawRoundedRect(ctx, 102, noteY, W - 204, 148, 28);
  ctx.fill();
  ctx.strokeStyle = 'rgba(168, 50, 62, 0.35)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#1e242b';
  ctx.font = 'italic 600 32px Georgia, serif';
  ctx.fillText('“Happy Birthday, Jeetu!”', W / 2, noteY + 56);
  ctx.fillStyle = '#6c5a4c';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('Cupcakes, books & prizes pre-ordered with love by Jaiuu', W / 2, noteY + 104);

  // 9. Clean Editorial Footer
  const stampDate = dateLabel || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  ctx.fillStyle = '#755f4d';
  ctx.font = '700 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${outfitLabel.toUpperCase()}  ·  ${stampDate.toUpperCase()}  ·  9:16 STORY EDITION`, W / 2, 1806);
  ctx.fillStyle = '#a8323e';
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('#JEETUSBIRTHDAY   ·   JAIUU & CO. ARMORY', W / 2, 1842);

  return canvas.toDataURL('image/png');
}

export function downloadDataUrl(dataUrl, filename = 'jeetu-range-story.png') {
  if (!dataUrl) return;
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
