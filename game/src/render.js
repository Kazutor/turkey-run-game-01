// Everything the player sees, drawn on one canvas in a fixed 1280x720 logical
// field, scaled to the window. No images: the turkey, the farmer, the farm,
// the kitchen and every hazard are drawn from paths, so the game ships no
// assets at all. Screens: title, play, paused, over (caught or escaped).

import { CORN, ESCAPE_DISTANCE, FARMER, FIELD, FONT, LIVES, TURKEY, VARIANTS } from './config.js';
import { KIND_FENCE, KIND_HAY, KIND_KNIFE, KIND_MUD, KIND_OVEN, KIND_PUMPKIN } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let viewW = FIELD.width;
  let viewH = FIELD.height;
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    scale = Math.min(w / FIELD.width, h / FIELD.height) * dpr;
    viewW = w * dpr;
    viewH = h * dpr;
    offsetX = (viewW - FIELD.width * scale) / 2;
    offsetY = (viewH - FIELD.height * scale) / 2;
  }

  window.addEventListener('resize', resize);
  resize();

  function fit() {
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  }

  function text(str, x, y, size, color, align = 'center', weight = 800) {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // --- The turkey, drawn from paths: fanned tail, brown body, red wattle. ---
  function drawTurkey(x, y, phase, sliding, airborne, variant) {
    const pal = variant.palette;
    ctx.save();
    ctx.translate(x, y);
    if (sliding) ctx.scale(1.25, 0.55);
    else if (airborne) ctx.rotate(-0.12);
    else ctx.rotate(Math.sin(phase) * 0.04);
    // Tail fan: five feathers behind the body.
    const tailColors = ['#c0392b', '#d2691e', '#e8a33c', '#a0522d', '#8e44ad'];
    for (let i = 0; i < 5; i += 1) {
      const angle = -0.9 + (i * 0.45);
      ctx.save();
      ctx.rotate(angle);
      ctx.fillStyle = tailColors[i];
      ctx.beginPath();
      ctx.ellipse(-26, -34, 12, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2c94c';
      ctx.beginPath();
      ctx.ellipse(-26, -52, 5, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = '#8a5230';
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a0663a';
    ctx.beginPath();
    ctx.ellipse(4, -6, 24, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing.
    ctx.fillStyle = '#6b3f22';
    ctx.beginPath();
    ctx.ellipse(-2, 2, 18, 12, -0.3 + Math.sin(phase * 2) * 0.08, 0, Math.PI * 2);
    ctx.fill();
    // Head and neck.
    ctx.fillStyle = '#c9d2e3';
    ctx.beginPath();
    ctx.ellipse(26, -34, 13, 15, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Beak.
    ctx.fillStyle = '#e8912d';
    ctx.beginPath();
    ctx.moveTo(36, -38);
    ctx.lineTo(50, -32);
    ctx.lineTo(36, -28);
    ctx.closePath();
    ctx.fill();
    // Wattle.
    ctx.fillStyle = '#e5534b';
    ctx.beginPath();
    ctx.ellipse(34, -22, 5, 9, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // Eye.
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath();
    ctx.arc(29, -38, 3, 0, Math.PI * 2);
    ctx.fill();
    // Legs: two, scissoring with the run phase; tucked when airborne.
    ctx.strokeStyle = '#e8912d';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    const legSwing = airborne ? 0.35 : Math.sin(phase) * 0.5;
    for (const side of [-1, 1]) {
      const swing = legSwing * side;
      ctx.beginPath();
      ctx.moveTo(-6 + side * 8, 26);
      ctx.lineTo(-6 + side * 8 + swing * 22, airborne ? 34 : 40);
      ctx.stroke();
    }
    ctx.restore();
  }

  // --- Farmer Bram: straw hat, red shirt, blue overalls, a net in one hand. ---
  function drawFarmer(x, y, phase, close) {
    ctx.save();
    ctx.translate(x, y);
    const swing = Math.sin(phase) * 0.5;
    // Legs.
    ctx.strokeStyle = '#2c4a7a';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 6, -52);
      ctx.lineTo(side * 6 + swing * side * 26, 0);
      ctx.stroke();
    }
    // Overalls body.
    ctx.fillStyle = '#2c4a7a';
    roundRect(-22, -108, 44, 62, 10);
    ctx.fill();
    // Red shirt sleeves and arms: one arm reaches forward with the net.
    ctx.fillStyle = '#b83226';
    roundRect(-30, -106, 14, 40, 7);
    ctx.fill();
    ctx.save();
    ctx.translate(20, -100);
    ctx.rotate(0.5);
    roundRect(-4, -6, 34, 12, 6);
    ctx.fill();
    // The net.
    ctx.strokeStyle = '#d8c9a3';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(44, 0, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(44 - 18, 0);
    ctx.lineTo(44 + 18, 0);
    ctx.moveTo(44, -18);
    ctx.lineTo(44, 18);
    ctx.stroke();
    ctx.restore();
    // Head.
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(0, -122, 17, 0, Math.PI * 2);
    ctx.fill();
    // Angry brows and moustache.
    ctx.strokeStyle = '#5a3a1a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, -130);
    ctx.lineTo(-2, -126);
    ctx.moveTo(10, -130);
    ctx.lineTo(2, -126);
    ctx.stroke();
    ctx.fillStyle = '#5a3a1a';
    ctx.beginPath();
    ctx.ellipse(0, -112, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Straw hat.
    ctx.fillStyle = '#e8c85a';
    ctx.beginPath();
    ctx.ellipse(0, -134, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -138, 15, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    if (close) {
      text('!', 0, -168, 44, '#ff5c39');
    }
    ctx.restore();
  }

  function drawHay(x, y, w, h) {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a8762a';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, (w / 2) * (0.7 - Math.abs(i) * 0.2), (h / 2) * (0.7 - Math.abs(i) * 0.2), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawFence(x, y, w, h) {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(x, y + 8, w, 10);
    ctx.fillRect(x, y + h - 18, w, 10);
    for (let i = 0; i < 3; i += 1) {
      const px = x + 6 + i * ((w - 12) / 2);
      ctx.fillRect(px, y, 10, h);
    }
  }

  function drawPumpkin(x, y, w, h) {
    ctx.fillStyle = '#e8722a';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b34d12';
    ctx.lineWidth = 3;
    for (const off of [-0.4, 0, 0.4]) {
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, (w / 2) * 0.55, h / 2, off * 0.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#2c7a2c';
    ctx.fillRect(x + w / 2 - 3, y - 8, 6, 12);
    // Grumpy carved face, watching Pip run past.
    ctx.fillStyle = '#2b1d12';
    ctx.beginPath();
    ctx.moveTo(x + 14, y + 18);
    ctx.lineTo(x + 24, y + 26);
    ctx.lineTo(x + 14, y + 26);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + w - 14, y + 18);
    ctx.lineTo(x + w - 24, y + 26);
    ctx.lineTo(x + w - 14, y + 26);
    ctx.closePath();
    ctx.fill();
  }

  function drawOven(x, y, w, h, variant, time) {
    const glow = 0.5 + Math.sin(time * 6) * 0.2;
    ctx.fillStyle = '#5a5f6b';
    roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.fillStyle = '#3c4048';
    roundRect(x + 8, y + 10, w - 16, 34, 6);
    ctx.fill();
    // The oven window glows with fire: this is what Pip is running from.
    ctx.fillStyle = `rgba(255, ${Math.round(120 + glow * 60)}, 40, ${0.75 + glow * 0.25})`;
    roundRect(x + 16, y + 52, w - 32, h - 72, 6);
    ctx.fill();
    ctx.strokeStyle = '#2b2e35';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 16, y + 78);
    ctx.lineTo(x + w - 16, y + 78);
    ctx.stroke();
    ctx.fillStyle = '#e8e8e8';
    ctx.font = `800 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('HOT!', x + w / 2, y + 30);
    // A carving knife rests on top, for good measure.
    ctx.save();
    ctx.translate(x + w / 2, y - 6);
    ctx.rotate(0.1);
    ctx.fillStyle = '#c9ced6';
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.lineTo(14, -5);
    ctx.lineTo(26, 0);
    ctx.lineTo(14, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7a4a26';
    ctx.fillRect(14, -4, 16, 8);
    ctx.restore();
  }

  function drawKnife(x, y, w, h, spin) {
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(Math.sin(spin) * 0.35);
    ctx.fillStyle = '#c9ced6';
    ctx.beginPath();
    ctx.moveTo(-w / 2, -4);
    ctx.lineTo(w / 4, -9);
    ctx.lineTo(w / 2, 0);
    ctx.lineTo(w / 4, 9);
    ctx.lineTo(-w / 2, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7a4a26';
    roundRect(w / 4 - 4, -7, 22, 14, 4);
    ctx.fill();
    ctx.restore();
  }

  function drawMud(x, y, w, h) {
    ctx.fillStyle = '#5a3a22';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a5230';
    ctx.beginPath();
    ctx.ellipse(x + w / 2 - 18, y + h / 2 - 2, 12, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(x + w / 2 + 22, y + h / 2 + 1, 9, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCorn(x, y, golden, time) {
    const bob = Math.sin(time * 5 + x * 0.05) * 3;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.rotate(-0.25);
    ctx.fillStyle = golden ? '#ffd94d' : '#f2c94c';
    roundRect(-7, -14, 14, 28, 7);
    ctx.fill();
    ctx.fillStyle = golden ? '#fff3b0' : '#e8b93c';
    for (let r = -1; r <= 1; r += 1) {
      ctx.fillRect(-6, r * 8 - 2, 12, 3);
    }
    ctx.fillStyle = '#5d8a2e';
    ctx.beginPath();
    ctx.moveTo(-7, 8);
    ctx.lineTo(-14, 20);
    ctx.lineTo(-2, 14);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(7, 8);
    ctx.lineTo(14, 20);
    ctx.lineTo(2, 14);
    ctx.closePath();
    ctx.fill();
    if (golden) {
      ctx.fillStyle = 'rgba(255, 240, 160, 0.9)';
      ctx.beginPath();
      ctx.arc(0, -18, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCranberry(x, y, time) {
    const bob = Math.sin(time * 5 + x * 0.05) * 3;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e5534b';
    ctx.beginPath();
    ctx.arc(-3, -4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBackground(state, variant, time) {
    const pal = variant.palette;
    const stage = state.stage;
    const scroll = state.distance * 25;
    const night = variant.id === 'b';
    const kitchen = variant.id === 'c' || stage === 2;

    // Sky.
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, pal.skyTop);
    sky.addColorStop(1, pal.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Sun or moon.
    ctx.fillStyle = pal.sun;
    ctx.beginPath();
    ctx.arc(night ? 1060 : 180, night ? 110 : 100, night ? 42 : 52, 0, Math.PI * 2);
    ctx.fill();
    if (night) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 40; i += 1) {
        const sx = (i * 197) % FIELD.width;
        const sy = (i * 89) % 260 + 10;
        ctx.globalAlpha = 0.4 + ((i * 37) % 10) / 16;
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.globalAlpha = 1;
    }
    // Far hills.
    ctx.fillStyle = pal.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY - 90);
    for (let x = 0; x <= FIELD.width; x += 80) {
      ctx.lineTo(x, FIELD.groundY - 90 - Math.sin((x + scroll * 0.2) * 0.004) * 46);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.lineTo(0, FIELD.groundY);
    ctx.closePath();
    ctx.fill();

    if (kitchen) {
      // Kitchen wall: tiles, a window, hanging pots and a counter in the back.
      ctx.fillStyle = pal.hillNear;
      ctx.fillRect(0, 180, FIELD.width, FIELD.groundY - 180);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 2;
      for (let x = 0; x < FIELD.width; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 180);
        ctx.lineTo(x, FIELD.groundY);
        ctx.stroke();
      }
      for (let y = 180; y < FIELD.groundY; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(FIELD.width, y);
        ctx.stroke();
      }
      ctx.fillStyle = '#2b1d12';
      ctx.fillRect(0, 470, FIELD.width, 26);
      ctx.fillStyle = pal.groundTop;
      ctx.fillRect(0, 470, FIELD.width, 8);
      // Hanging pots, scrolling slowly.
      for (let i = 0; i < 5; i += 1) {
        const px = ((i * 320 - scroll * 0.35) % (FIELD.width + 200) + FIELD.width + 200) % (FIELD.width + 200) - 100;
        ctx.fillStyle = '#3c4048';
        ctx.beginPath();
        ctx.arc(px, 300, 26, 0, Math.PI);
        ctx.fill();
        ctx.fillRect(px - 26, 296, 52, 6);
      }
    } else {
      // Near hill, trees and fence posts scrolling past.
      ctx.fillStyle = pal.hillNear;
      ctx.beginPath();
      ctx.moveTo(0, FIELD.groundY - 30);
      for (let x = 0; x <= FIELD.width; x += 80) {
        ctx.lineTo(x, FIELD.groundY - 30 - Math.sin((x + scroll * 0.45) * 0.006) * 26);
      }
      ctx.lineTo(FIELD.width, FIELD.groundY);
      ctx.lineTo(0, FIELD.groundY);
      ctx.closePath();
      ctx.fill();
      for (let i = 0; i < 6; i += 1) {
        const tx = ((i * 260 - scroll * 0.6) % (FIELD.width + 240) + FIELD.width + 240) % (FIELD.width + 240) - 120;
        const ty = FIELD.groundY - 60 - ((i * 53) % 40);
        ctx.fillStyle = pal.treeTrunk;
        ctx.fillRect(tx - 6, ty, 12, 60);
        ctx.fillStyle = pal.tree;
        ctx.beginPath();
        ctx.arc(tx, ty - 18, 42, 0, Math.PI * 2);
        ctx.arc(tx - 26, ty + 2, 28, 0, Math.PI * 2);
        ctx.arc(tx + 26, ty + 2, 28, 0, Math.PI * 2);
        ctx.fill();
      }
      // Fence posts.
      ctx.fillStyle = pal.fence;
      for (let x = -((scroll * 0.9) % 90); x < FIELD.width; x += 90) {
        ctx.fillRect(x, FIELD.groundY - 58, 8, 58);
        ctx.fillRect(x + 8, FIELD.groundY - 52, 82, 6);
      }
    }

    // Ground.
    ctx.fillStyle = pal.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = pal.groundTop;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let x = -((scroll) % 120); x < FIELD.width; x += 120) {
      ctx.beginPath();
      ctx.ellipse(x + 40, FIELD.groundY + 60, 26, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (night) {
      // Fireflies drifting over the yard.
      ctx.fillStyle = 'rgba(242, 201, 76, 0.9)';
      for (let i = 0; i < 12; i += 1) {
        const fx = ((i * 173 + time * 24) % (FIELD.width + 60)) - 30;
        const fy = 380 + Math.sin(time * 1.4 + i * 2.1) * 40 + (i % 3) * 30;
        ctx.globalAlpha = 0.35 + Math.abs(Math.sin(time * 2 + i)) * 0.6;
        ctx.beginPath();
        ctx.arc(fx, fy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawHud(state, variant, best) {
    const pal = variant.palette;
    const s = state;
    ctx.fillStyle = 'rgba(20, 14, 8, 0.55)';
    roundRect(16, 14, FIELD.width - 32, 64, 12);
    ctx.fill();
    text(`SCORE ${Math.floor(s.score)}`, 40, 34, 26, pal.text, 'left');
    text(`${Math.floor(s.distance)}m / ${ESCAPE_DISTANCE}m`, FIELD.width / 2, 34, 26, pal.text);
    // Lives as hearts.
    for (let i = 0; i < LIVES; i += 1) {
      const hx = FIELD.width - 46 - i * 36;
      ctx.fillStyle = i < s.lives ? '#e5534b' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(hx - 6, 30, 8, 0, Math.PI * 2);
      ctx.arc(hx + 6, 30, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(hx - 13, 34);
      ctx.lineTo(hx, 48);
      ctx.lineTo(hx + 13, 34);
      ctx.closePath();
      ctx.fill();
    }
    text(`STAGE ${s.stage + 1}/3 · ${variant.stages[s.stage]}`, 40, 62, 15, pal.muted, 'left');
    text(`BEST ${best}`, FIELD.width / 2, 62, 15, pal.muted);
    // Farmer gap bar: how close Bram is.
    const barX = FIELD.width - 360;
    const barW = 300;
    const frac = clamp(s.farmerGap / FARMER.maxGap, 0, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    roundRect(barX, 88, barW, 16, 8);
    ctx.fill();
    ctx.fillStyle = frac > 0.45 ? '#7fae4c' : frac > 0.2 ? '#f2c94c' : '#e5534b';
    roundRect(barX, 88, barW * frac, 16, 8);
    ctx.fill();
    text('FARMER', barX - 10, 96, 14, pal.text, 'right');
    text('PIP', barX + barW + 10, 96, 14, pal.text, 'left');
    // Dash meter.
    const dashW = 180;
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    roundRect(40, FIELD.height - 34, dashW, 12, 6);
    ctx.fill();
    ctx.fillStyle = s.dashing ? '#ff9d5c' : pal.gold;
    roundRect(40, FIELD.height - 34, dashW * (s.dashMeter / 100), 12, 6);
    ctx.fill();
    text('DASH [SHIFT]', 40 + dashW + 10, FIELD.height - 28, 13, pal.muted, 'left');
    // Stage banner.
    if (s.stageFlash > 0) {
      const alpha = clamp(s.stageFlash, 0, 1);
      ctx.globalAlpha = alpha;
      text(variant.stages[s.stage], FIELD.width / 2, 190, 54, pal.text);
      text(s.stage === 3 ? 'THE WOODS ARE CLOSE — RUN!' : 'THE FARMER IS STILL BEHIND YOU', FIELD.width / 2, 232, 20, pal.gold);
      ctx.globalAlpha = 1;
    }
  }

  function drawWorld(state, variant, time) {
    const s = state;
    const p = s.player;
    drawBackground(state, variant, time);
    // Pickups.
    for (const pk of s.pickups) {
      if (!pk.active) continue;
      if (variant.pickup === 'cranberry') drawCranberry(pk.x, pk.y, time);
      else drawCorn(pk.x, pk.y, pk.golden, time);
    }
    // Hazards.
    for (const o of s.obstacles) {
      if (!o.active) continue;
      if (o.kind === KIND_HAY) drawHay(o.x, o.y, o.w, o.h);
      else if (o.kind === KIND_FENCE) drawFence(o.x, o.y, o.w, o.h);
      else if (o.kind === KIND_PUMPKIN) drawPumpkin(o.x, o.y, o.w, o.h);
      else if (o.kind === KIND_OVEN) drawOven(o.x, o.y, o.w, o.h, variant, time);
      else if (o.kind === KIND_KNIFE) drawKnife(o.x, o.y, o.w, o.h, o.spin);
      else if (o.kind === KIND_MUD) drawMud(o.x, o.y, o.w, o.h);
    }
    // The farmer, closing in from the left as the gap shrinks.
    const gapPx = s.farmerGap * 2.1;
    const farmerX = TURKEY.x - 60 - gapPx;
    if (farmerX > -140) {
      drawFarmer(Math.max(farmerX, 40), FIELD.groundY, p.runPhase * 1.1, s.farmerGap < 60);
    }
    // Pip.
    const flash = p.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
    if (!flash) {
      drawTurkey(
        p.x + TURKEY.width / 2,
        p.y + TURKEY.height,
        p.runPhase,
        p.sliding,
        !p.onGround,
        variant,
      );
    }
    // Low-gap danger vignette: the farmer is almost on you.
    if (s.farmerGap < 50 && !s.over) {
      const pulse = 0.12 + Math.sin(time * 8) * 0.06;
      ctx.fillStyle = `rgba(229, 83, 75, ${pulse})`;
      ctx.fillRect(0, 0, 90, FIELD.height);
    }
    // Night lantern glow around Pip.
    if (variant.id === 'b') {
      const glow = ctx.createRadialGradient(
        p.x + 30, p.y + 30, 60, p.x + 30, p.y + 30, 340,
      );
      glow.addColorStop(0, 'rgba(255, 220, 130, 0.10)');
      glow.addColorStop(1, 'rgba(10, 12, 30, 0.42)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  function drawTitle(state, variant, best, time) {
    const pal = variant.palette;
    drawWorld(state, variant, time);
    ctx.fillStyle = 'rgba(20, 12, 6, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Title plate.
    ctx.fillStyle = 'rgba(20, 14, 8, 0.72)';
    roundRect(FIELD.width / 2 - 430, 78, 860, 250, 18);
    ctx.fill();
    ctx.strokeStyle = pal.panelEdge;
    ctx.lineWidth = 3;
    roundRect(FIELD.width / 2 - 430, 78, 860, 250, 18);
    ctx.stroke();
    text(variant.title, FIELD.width / 2, 148, 84, pal.text);
    text(variant.subtitle, FIELD.width / 2, 208, 24, pal.gold);
    text(variant.tagline, FIELD.width / 2, 244, 19, pal.muted);
    text('3 STAGES · 6 HAZARDS · 3 LIVES · 1,500m TO FREEDOM', FIELD.width / 2, 282, 17, pal.text);
    text('You are Pip the turkey. Thanksgiving is coming — RUN!', FIELD.width / 2, 312, 17, pal.muted);
    const blink = Math.sin(time * 4) > -0.2;
    if (blink) text('PRESS SPACE OR CLICK TO RUN', FIELD.width / 2, 392, 30, pal.text);
    text('SPACE / CLICK jump  ·  DOWN slide  ·  SHIFT dash  ·  P pause  ·  M mute', FIELD.width / 2, 446, 18, pal.muted);
    text('1 / 2 / 3 — switch escape route:', FIELD.width / 2, 500, 16, pal.muted);
    const names = ['1 GOBBLE DASH', '2 MIDNIGHT GOBBLE', '3 OVEN BREAK'];
    names.forEach((name, i) => {
      const x = FIELD.width / 2 + (i - 1) * 230;
      const active = VARIANTS[['a', 'b', 'c'][i]].id === variant.id;
      ctx.fillStyle = active ? pal.gold : 'rgba(255,255,255,0.16)';
      roundRect(x - 100, 522, 200, 40, 10);
      ctx.fill();
      text(name, x, 543, 15, active ? '#2b1d12' : pal.text);
    });
    if (best > 0) text(`BEST SCORE ${best}`, FIELD.width / 2, 600, 20, pal.gold);
    text('An original game — no turkeys were harmed. The farmer disagrees.', FIELD.width / 2, 668, 15, pal.muted);
  }

  function drawPaused(state, variant) {
    drawWorld(state, variant, 0);
    ctx.fillStyle = 'rgba(20, 12, 6, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('PAUSED', FIELD.width / 2, 300, 72, variant.palette.text);
    text('P or SPACE to keep running — the farmer is waiting', FIELD.width / 2, 380, 22, variant.palette.muted);
  }

  function drawOver(state, variant, best, time) {
    const pal = variant.palette;
    const s = state;
    drawWorld(state, variant, 0);
    ctx.fillStyle = s.escaped ? 'rgba(20, 40, 16, 0.62)' : 'rgba(40, 10, 6, 0.66)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = 'rgba(20, 14, 8, 0.78)';
    roundRect(FIELD.width / 2 - 400, 130, 800, 380, 18);
    ctx.fill();
    ctx.strokeStyle = s.escaped ? '#7fae4c' : pal.accent;
    ctx.lineWidth = 3;
    roundRect(FIELD.width / 2 - 400, 130, 800, 380, 18);
    ctx.stroke();
    if (s.escaped) {
      text('ESCAPED!', FIELD.width / 2, 200, 76, '#9ed06a');
      text('Pip made it to the woods. No roast this year.', FIELD.width / 2, 258, 22, pal.text);
    } else {
      text('CAUGHT!', FIELD.width / 2, 200, 76, pal.accent);
      text(s.caughtReason || 'Farmer Bram got you.', FIELD.width / 2, 258, 22, pal.text);
    }
    text(`SCORE ${Math.floor(s.score)}`, FIELD.width / 2, 318, 30, pal.text);
    text(`DISTANCE ${Math.floor(s.distance)}m of ${ESCAPE_DISTANCE}m`, FIELD.width / 2, 360, 22, pal.muted);
    text(`BEST ${best}`, FIELD.width / 2, 396, 22, pal.gold);
    // The restart line blinks on the frozen end-screen clock, so a screenshot
    // of this screen always shows it (a Date.now() blink would not).
    const blink = Math.sin(time * 4) > -0.2;
    if (blink) text('PRESS SPACE OR CLICK TO RUN AGAIN', FIELD.width / 2, 452, 24, pal.text);
    text('The oven stays hot. The knife stays sharp. Try again.', FIELD.width / 2, 496, 16, pal.muted);
  }

  function draw(state, screen, variant, best, time) {
    fit();
    ctx.clearRect(0, 0, viewW, viewH);
    ctx.fillStyle = '#11141b';
    ctx.fillRect(0, 0, viewW, viewH);
    if (screen === SCREEN_TITLE) drawTitle(state, variant, best, time);
    else if (screen === SCREEN_PAUSED) drawPaused(state, variant);
    else if (screen === SCREEN_OVER) drawOver(state, variant, best, time);
    else {
      drawWorld(state, variant, time);
      drawHud(state, variant, best);
    }
  }

  return { draw, resize };
}
