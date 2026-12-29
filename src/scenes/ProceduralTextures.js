import * as THREE from 'three';

/**
 * Shared procedural PBR CanvasTexture library (albedo + linear bump maps).
 * Applies SRGBColorSpace on color maps, NoColorSpace on bump maps, and max anisotropy.
 */
export class ProceduralTextures {
  constructor(renderer) {
    this.maxAniso = renderer?.capabilities?.getMaxAnisotropy?.() || 1;
    this.cache = new Map();
  }

  _make(key, w, h, draw, { srgb = true, repeat = null } = {}) {
    if (this.cache.has(key)) return this.cache.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    draw(ctx, w, h);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = this.maxAniso;
    if (repeat) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeat[0], repeat[1]);
    }
    tex.needsUpdate = true;
    this.cache.set(key, tex);
    return tex;
  }

  grassField(base = '#556e3f', repeat = [18, 18]) {
    return this._make(
      `grass_${base}_${repeat.join('x')}`,
      512,
      512,
      (ctx, w, h) => {
        ctx.fillStyle = base;
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 1600; i++) {
          const x = Math.random() * w;
          const y = Math.random() * h;
          const light = (Math.random() - 0.5) * 30;
          ctx.fillStyle = tintHex(base, light);
          ctx.fillRect(x, y, 3 + Math.random() * 6, 3 + Math.random() * 6);
        }
        // Subtle earthy patches
        for (let i = 0; i < 24; i++) {
          ctx.fillStyle = 'rgba(92,74,50,0.08)';
          ctx.beginPath();
          ctx.arc(Math.random() * w, Math.random() * h, 14 + Math.random() * 28, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      { repeat }
    );
  }

  cobblestone(base = '#7a7066', mortar = '#46403b', repeat = [10, 10]) {
    return this._make(
      `cobble_${base}_${repeat.join('x')}`,
      512,
      512,
      (ctx, w, h) => {
        ctx.fillStyle = mortar;
        ctx.fillRect(0, 0, w, h);
        const rows = 8;
        const cols = 6;
        const rh = h / rows;
        const cw = w / cols;
        for (let r = 0; r < rows; r++) {
          const offset = (r % 2) * (cw * 0.5);
          for (let c = -1; c <= cols; c++) {
            const x = c * cw + offset + 3;
            const y = r * rh + 3;
            const shade = (Math.sin(r * 13.7 + c * 9.3) * 0.5 + 0.5) * 26 - 13;
            ctx.fillStyle = tintHex(base, shade);
            roundRect(ctx, x, y, cw - 6, rh - 6, 7);
            ctx.fill();
            ctx.fillStyle = 'rgba(255,250,240,0.05)';
            ctx.fillRect(x + 5, y + 3, cw - 16, 4);
          }
        }
      },
      { repeat }
    );
  }

  asphalt(repeat = [10, 10], base = '#3f4045') {
    return this._make(
      `asphalt_${base}_${repeat.join('x')}`,
      512,
      512,
      (ctx, w, h) => {
        ctx.fillStyle = base;
        ctx.fillRect(0, 0, w, h);
        // Mineral aggregate grain
        for (let i = 0; i < 4200; i++) {
          const x = Math.random() * w;
          const y = Math.random() * h;
          const delta = (Math.random() - 0.5) * 28;
          ctx.fillStyle = tintHex(base, delta);
          const sz = Math.random() < 0.8 ? 2 : 3;
          ctx.fillRect(x, y, sz, sz);
        }
        // Subtle weathered patches / tire tracks
        for (let i = 0; i < 18; i++) {
          ctx.fillStyle = i % 2 === 0 ? 'rgba(20,22,26,0.08)' : 'rgba(210,205,195,0.04)';
          ctx.beginPath();
          ctx.arc(Math.random() * w, Math.random() * h, 18 + Math.random() * 44, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      { repeat }
    );
  }

  cobblestoneBump(repeat = [10, 10]) {
    return this._make(
      `cobble_bump_${repeat.join('x')}`,
      512,
      512,
      (ctx, w, h) => {
        ctx.fillStyle = '#303030';
        ctx.fillRect(0, 0, w, h);
        const rows = 8;
        const cols = 6;
        const rh = h / rows;
        const cw = w / cols;
        for (let r = 0; r < rows; r++) {
          const offset = (r % 2) * (cw * 0.5);
          for (let c = -1; c <= cols; c++) {
            ctx.fillStyle = '#c8c8c8';
            roundRect(ctx, c * cw + offset + 4, r * rh + 4, cw - 8, rh - 8, 7);
            ctx.fill();
          }
        }
      },
      { srgb: false, repeat }
    );
  }

  ballastGravel(repeat = [24, 3]) {
    return this._make(
      `ballast_${repeat.join('x')}`,
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = '#625d56';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 2400; i++) {
          const g = 75 + Math.floor(Math.random() * 68);
          ctx.fillStyle = `rgb(${g},${g - 3},${g - 7})`;
          ctx.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 4, 2 + Math.random() * 4);
        }
      },
      { repeat }
    );
  }

  platformConcrete(repeat = [14, 2]) {
    return this._make(
      `platform_${repeat.join('x')}`,
      512,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = '#9b968e';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 900; i++) {
          const v = 135 + Math.floor(Math.random() * 38);
          ctx.fillStyle = `rgba(${v},${v - 2},${v - 6},0.45)`;
          ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
        }
        // Subtle expansion joints
        ctx.strokeStyle = 'rgba(60,55,50,0.35)';
        ctx.lineWidth = 3;
        for (let x = 0; x < w; x += 128) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
          ctx.stroke();
        }
      },
      { repeat }
    );
  }

  corrugatedRoof(base = '#555d66', repeat = [12, 2]) {
    return this._make(
      `corrugated_${base}_${repeat.join('x')}`,
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = base;
        ctx.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 16) {
          ctx.fillStyle = 'rgba(255,255,255,0.1)';
          ctx.fillRect(x, 0, 5, h);
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.fillRect(x + 9, 0, 5, h);
        }
      },
      { repeat }
    );
  }

  sandstone(base = '#cda073', repeat = [2, 2]) {
    return this._make(
      `sandstone_${base}_${repeat.join('x')}`,
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = base;
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 6; i++) {
          const y = i * (h / 6);
          ctx.fillStyle = 'rgba(60,34,16,0.2)';
          ctx.fillRect(0, y, w, 2);
          ctx.fillStyle = 'rgba(255,242,220,0.1)';
          ctx.fillRect(0, y + 2, w, 2);
          for (let j = 0; j < 4; j++) {
            const x = ((j + (i % 2) * 0.5) * w) / 4;
            ctx.fillStyle = 'rgba(60,34,16,0.16)';
            ctx.fillRect(x, y, 2, h / 6);
          }
        }
        for (let s = 0; s < 750; s++) {
          ctx.fillStyle = s % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(35,20,10,0.08)';
          ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
      },
      { repeat }
    );
  }

  sandstoneBump(repeat = [2, 2]) {
    return this._make(
      `sandstone_bump_${repeat.join('x')}`,
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = '#c0c0c0';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 6; i++) {
          const y = i * (h / 6);
          ctx.fillStyle = '#383838';
          ctx.fillRect(0, y, w, 3);
          for (let j = 0; j < 4; j++) {
            ctx.fillRect(((j + (i % 2) * 0.5) * w) / 4, y, 3, h / 6);
          }
        }
      },
      { srgb: false, repeat }
    );
  }

  brick(base = '#914232', repeat = [4, 2]) {
    return this._make(
      `brick_${base}_${repeat.join('x')}`,
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = '#bfb4a5';
        ctx.fillRect(0, 0, w, h);
        const rows = 8;
        const cols = 4;
        const rh = h / rows;
        const cw = w / cols;
        for (let r = 0; r < rows; r++) {
          const off = (r % 2) * (cw * 0.5);
          for (let c = -1; c <= cols; c++) {
            const shade = (Math.sin(r * 19 + c * 7) * 0.5 + 0.5) * 26 - 13;
            ctx.fillStyle = tintHex(base, shade);
            ctx.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
          }
        }
      },
      { repeat }
    );
  }

  terracottaTiles(base = '#9c4a2d', repeat = [4, 2]) {
    return this._make(
      `tiles_${base}_${repeat.join('x')}`,
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = base;
        ctx.fillRect(0, 0, w, h);
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            const x = c * 32;
            const y = r * 32;
            ctx.fillStyle = tintHex(base, ((r + c) % 2 === 0 ? 10 : -10));
            roundRect(ctx, x + 1, y + 1, 30, 30, 6);
            ctx.fill();
            ctx.fillStyle = 'rgba(0,0,0,0.18)';
            ctx.fillRect(x, y + 29, 32, 3);
          }
        }
      },
      { repeat }
    );
  }

  woodGrain(base = '#6b4226', repeat = [1, 1]) {
    return this._make(
      `wood_${base}_${repeat.join('x')}`,
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = base;
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 42; i++) {
          const y = (i / 42) * h;
          ctx.strokeStyle = i % 3 === 0 ? 'rgba(28,14,6,0.25)' : 'rgba(255,215,175,0.08)';
          ctx.lineWidth = 2 + (i % 3);
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.bezierCurveTo(w * 0.33, y + Math.sin(i) * 8, w * 0.66, y - Math.cos(i) * 8, w, y);
          ctx.stroke();
        }
      },
      { repeat }
    );
  }

  cowHide() {
    return this._make('cow_hide', 512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#efe7db';
      ctx.fillRect(0, 0, w, h);
      const patches = [
        [95, 110, 72, 54],
        [280, 145, 86, 62],
        [430, 88, 60, 48],
        [165, 320, 95, 68],
        [375, 360, 82, 58],
        [60, 430, 58, 42],
      ];
      ctx.fillStyle = '#261e1b';
      patches.forEach(([x, y, rx, ry], i) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(i * 0.55);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      ctx.strokeStyle = 'rgba(130,105,86,0.14)';
      for (let i = 0; i < 650; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 4, y + 7);
        ctx.stroke();
      }
    });
  }

  tntFace() {
    return this._make('tnt_face', 256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#8d1d1d';
      ctx.fillRect(0, 0, w, h);
      for (let i = 1; i < 5; i++) {
        ctx.fillStyle = 'rgba(30,8,8,0.45)';
        ctx.fillRect(0, (h / 5) * i, w, 4);
      }
      drawCautionBar(ctx, 0, 0, w, 34);
      drawCautionBar(ctx, 0, h - 34, w, 34);
      ctx.fillStyle = '#f5ecd9';
      ctx.fillRect(0, h / 2 - 42, w, 84);
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#111827';
      ctx.font = 'bold 88px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TNT', w / 2, h / 2 + 4);
    });
  }

  clockDial() {
    return this._make('clock_dial', 256, 256, (ctx, w, h) => {
      const r = w / 2 - 8;
      ctx.fillStyle = '#f5efe1';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5c3c18';
      ctx.lineWidth = 10;
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.rotate(a);
        ctx.fillStyle = '#1f1914';
        ctx.fillRect(r - 24, -4, 16, 8);
        ctx.restore();
      }
      ctx.fillStyle = '#1f1914';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 8, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  signBoard(text, bg = '#2b1b12', fg = '#f6dfb0', border = '#b88b3a', sub = '') {
    return this._make(`sign_v2_${text}_${bg}_${sub}`, 640, 180, (ctx, w, h) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = border;
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const maxTextW = w - 64;
      let titleSize = sub ? 48 : 56;
      ctx.font = `bold ${titleSize}px Georgia, serif`;
      while (titleSize > 20 && ctx.measureText(text).width > maxTextW) {
        titleSize -= 2;
        ctx.font = `bold ${titleSize}px Georgia, serif`;
      }
      ctx.fillText(text, w / 2, sub ? h * 0.41 : h * 0.52);

      if (sub) {
        ctx.fillStyle = fg;
        ctx.globalAlpha = 0.88;
        let subSize = 24;
        ctx.font = `600 ${subSize}px system-ui, sans-serif`;
        while (subSize > 14 && ctx.measureText(sub).width > maxTextW) {
          subSize -= 1;
          ctx.font = `600 ${subSize}px system-ui, sans-serif`;
        }
        ctx.fillText(sub, w / 2, h * 0.74);
        ctx.globalAlpha = 1;
      }
    });
  }

  cakeLadybugBottom() {
    return this._make('cake_ladybug_bottom', 1024, 384, (ctx, w, h) => {
      ctx.fillStyle = '#c8102e';
      ctx.fillRect(0, 0, w, h);
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(255,140,160,0.22)');
      g.addColorStop(0.5, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(70,0,16,0.34)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#111116';
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 10; col++) {
          ctx.beginPath();
          ctx.arc(col * 102 + (row % 2) * 51 + 30, 38 + row * 82, 22, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = '#141418';
      ctx.fillRect(0, h - 58, w, 58);
      ctx.strokeStyle = '#d4a33a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, h - 58);
      ctx.lineTo(w, h - 58);
      ctx.stroke();
      ctx.fillStyle = '#111116';
      for (let i = 0; i < 4; i++) {
        const cx = i * 256 + 128;
        ctx.beginPath();
        ctx.moveTo(cx - 28, h - 58);
        ctx.quadraticCurveTo(cx - 8, h - 125, cx - 3, h - 175);
        ctx.lineTo(cx + 3, h - 175);
        ctx.quadraticCurveTo(cx + 8, h - 125, cx + 28, h - 58);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#c8102e';
        ctx.beginPath();
        ctx.arc(cx, h - 58, 12, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#111116';
      }
    });
  }

  cakeCatNoirMiddle() {
    return this._make('cake_cat_noir', 1024, 320, (ctx, w, h) => {
      ctx.fillStyle = '#16181e';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) {
        const cx = i * 128 + 64;
        const cy = i % 2 === 0 ? 115 : 205;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((i % 2 === 0 ? -1 : 1) * 0.2);
        ctx.fillStyle = '#22a357';
        ctx.beginPath();
        ctx.ellipse(0, 12, 22, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        [[-20, -10], [-7, -22], [8, -22], [21, -10]].forEach(([tx, ty]) => {
          ctx.beginPath();
          ctx.ellipse(tx, ty, 7, 10, 0, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, h - 18);
      for (let x = 0; x <= w; x += 64) {
        ctx.lineTo(x + 32, h - 34);
        ctx.lineTo(x + 64, h - 18);
      }
      ctx.stroke();
    });
  }

  cakeSplitTop() {
    return this._make('cake_split_top', 512, 256, (ctx, w, h) => {
      ctx.fillStyle = '#c8102e';
      ctx.fillRect(0, 0, w / 2, h);
      ctx.fillStyle = '#15161b';
      ctx.fillRect(w / 2, 0, w / 2, h);
      ctx.fillStyle = '#14151a';
      [[52, 60], [168, 122], [82, 190], [205, 58]].forEach(([x, y]) => {
        ctx.beginPath();
        ctx.arc(x, y, 18, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = '#22a357';
      ctx.beginPath();
      ctx.ellipse(370, 126, 20, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      [[350, 102], [370, 92], [390, 102]].forEach(([x, y]) => {
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.fill();
      });
    });
  }

  stainedGlass() {
    return this._make('stained_glass', 256, 384, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#c89b3c');
      grad.addColorStop(0.45, '#b84b68');
      grad.addColorStop(1, '#3b7ea1');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#1e191e';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(w / 2, w / 2, w * 0.32, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(w / 2, 0);
        ctx.lineTo(w / 2, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, (h / 6) * i);
        ctx.lineTo(w, (h / 6) * i);
        ctx.stroke();
      }
    });
  }

  oceanWater() {
    return this._make(
      'ocean_water',
      512,
      512,
      (ctx, w, h) => {
        const g = ctx.createRadialGradient(w / 2, h / 2, 80, w / 2, h / 2, w * 0.65);
        g.addColorStop(0, '#2e6f95');
        g.addColorStop(0.65, '#1d4f73');
        g.addColorStop(1, '#12334d');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(200,235,255,0.08)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 120; i++) {
          const x = Math.random() * w;
          const y = Math.random() * h;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.quadraticCurveTo(x + 18, y - 3, x + 36, y);
          ctx.stroke();
        }
      }
    );
  }

  dispose() {
    this.cache.forEach((tex) => tex.dispose());
    this.cache.clear();
  }
}

function drawCautionBar(ctx, x, y, w, h) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = '#d9b120';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#14181f';
  for (let i = -h; i < w + h; i += 36) {
    ctx.beginPath();
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i + 18, y);
    ctx.lineTo(x + i + 18 - h, y + h);
    ctx.lineTo(x + i - h, y + h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function tintHex(hex, amt) {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, Math.max(0, (num >> 16) + amt));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amt));
  const b = Math.min(255, Math.max(0, (num & 0xff) + amt));
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
