import {
  DEFAULT_SKIN_ID,
  getSkinTheme,
  type CanvasPalette,
  type SkinTheme,
} from '../theme/skins';
import type { ActiveTile, GameMode, GamePhase, LaneIndex } from '../types/game';

export interface WrongTapEffect {
  lane: LaneIndex;
  topY: number;
  height: number;
  createdAt: number;
}

export interface RenderState {
  now: number;
  width: number;
  height: number;
  mode: GameMode;
  tilesPerSecond: number;
  currentBeat: number;
  tileUnitHeight: number;
  hitLineY: number;
  phase: GamePhase;
  loopCount: number;
  stars: number;
  crowns: number;
  combo: number;
  tiles: ActiveTile[];
  laneFlashes: readonly number[];
  laneHeld: readonly boolean[];
  wrongTap: WrongTapEffect | null;
  missedTileId: number | null;
  rollbackOffsetPx: number;
  shakeOffsetX: number;
  shakeOffsetY: number;
}

interface RGB {
  r: number;
  g: number;
  b: number;
}

interface BackdropPalette {
  top: RGB;
  mid: RGB;
  bottom: RGB;
  orb: RGB;
  accent: RGB;
  starOpacity: number;
}

interface BokehOrb {
  nx: number;
  ny: number;
  radius: number;
  speedY: number;
  driftX: number;
  phase: number;
  alpha: number;
  useSecondary: boolean;
}

interface TwinkleStar {
  nx: number;
  ny: number;
  size: number;
  speed: number;
  phase: number;
}

interface SparkleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  life: number;
  maxLife: number;
  shape: 'star' | 'diamond' | 'circle';
}

interface TapRipple {
  x: number;
  y: number;
  maxRadius: number;
  color: string;
  createdAt: number;
  duration: number;
}

interface FloatingPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  glowColor: string;
  scale: number;
  createdAt: number;
  duration: number;
}

interface MilestoneBanner {
  title: string;
  subtitle?: string;
  isCrown: boolean;
  createdAt: number;
  duration: number;
}

interface SpeedStreak {
  side: 'left' | 'right';
  laneOffset: number;
  ny: number;
  length: number;
  width: number;
  speed: number;
  alpha: number;
  warm: boolean;
}

const NORMAL_STAR_OPACITIES: readonly [number, number, number, number] = [0.36, 0.48, 0.56, 0.78];
const SPEED_STAR_OPACITIES: readonly [number, number, number, number] = [0.4, 0.54, 0.68, 0.86];

const MAX_PARTICLES = 150;
const LANE_FLASH_DURATION_MS = 195;

function tupleToRgb(tuple: readonly [number, number, number]): RGB {
  return { r: tuple[0], g: tuple[1], b: tuple[2] };
}

function canvasPaletteToBackdrop(palette: CanvasPalette, starOpacity: number): BackdropPalette {
  return {
    top: tupleToRgb(palette.top),
    mid: tupleToRgb(palette.mid),
    bottom: tupleToRgb(palette.bottom),
    orb: tupleToRgb(palette.orb),
    accent: tupleToRgb(palette.accent),
    starOpacity,
  };
}

function hexToRgb(hex: string): RGB {
  const cleaned = hex.replace('#', '').trim();
  if (cleaned.length === 3) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return { r, g, b };
    }
  } else if (cleaned.length === 6) {
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return { r, g, b };
    }
  }
  return { r: 255, g: 255, b: 255 };
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(a: RGB, b: RGB, t: number): RGB {
  return {
    r: Math.round(lerp(a.r, b.r, t)),
    g: Math.round(lerp(a.g, b.g, t)),
    b: Math.round(lerp(a.b, b.b, t)),
  };
}

function rgbStr(c: RGB, alpha = 1): string {
  if (alpha >= 1) {
    return `rgb(${c.r}, ${c.g}, ${c.b})`;
  }
  return `rgba(${c.r}, ${c.g}, ${c.b}, ${alpha.toFixed(3)})`;
}

function easeOutCubic(t: number): number {
  const inv = 1 - clamp(t, 0, 1);
  return 1 - inv * inv * inv;
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = clamp(t, 0, 1) - 1;
  return 1 + c3 * x * x * x + c1 * x * x;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawTopRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  topRadius: number,
  bottomRadius: number
): void {
  const rTop = Math.max(0, Math.min(topRadius, w * 0.5, h * 0.5));
  const rBot = Math.max(0, Math.min(bottomRadius, w * 0.5, h * 0.5));
  ctx.beginPath();
  ctx.moveTo(x + rTop, y);
  ctx.lineTo(x + w - rTop, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rTop);
  ctx.lineTo(x + w, y + h - rBot);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rBot, y + h);
  ctx.lineTo(x + rBot, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rBot);
  ctx.lineTo(x, y + rTop);
  ctx.quadraticCurveTo(x, y, x + rTop, y);
  ctx.closePath();
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  innerR: number,
  rotation: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 4;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export class PianoTilesRenderer {
  private skin: SkinTheme;
  private bokehOrbs: BokehOrb[] = [];
  private twinkleStars: TwinkleStar[] = [];
  private speedStreaks: SpeedStreak[] = [];
  private particles: SparkleParticle[] = [];
  private ripples: TapRipple[] = [];
  private popups: FloatingPopup[] = [];
  private banners: MilestoneBanner[] = [];
  private currentThemeIndex = 0;

  constructor(skin: SkinTheme = getSkinTheme(DEFAULT_SKIN_ID)) {
    this.skin = skin;
    this.initAmbientElements();
  }

  public setSkin(skin: SkinTheme): void {
    this.skin = skin;
  }

  public reset(): void {
    this.particles = [];
    this.ripples = [];
    this.popups = [];
    this.banners = [];
    this.currentThemeIndex = 0;
  }

  public spawnTileHitEffect(
    x: number,
    y: number,
    now: number,
    options: { isDouble?: boolean; isStart?: boolean; isHoldStart?: boolean } = {}
  ): void {
    const { isDouble = false, isStart = false, isHoldStart = false } = options;
    const { particleColors, holdHeadGlow, holdRibbon } = this.skin.canvas;
    const baseColors = particleColors.length > 0 ? particleColors : ['#FFFFFF'];

    this.ripples.push({
      x,
      y,
      maxRadius: isStart ? 82 : isDouble ? 64 : 56,
      color: isStart || isHoldStart ? holdHeadGlow : 'rgba(255, 255, 255, 0.88)',
      createdAt: now,
      duration: isStart ? 380 : 300,
    });

    const count = isStart ? 18 : isDouble ? 12 : 9;
    const colors = isStart
      ? [...baseColors, holdRibbon[0], holdRibbon[2], '#FFE89E']
      : isDouble
        ? [...baseColors, holdRibbon[0], holdRibbon[2]]
        : baseColors;

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = 75 + Math.random() * (isStart ? 180 : 140);
      const shapeRoll = Math.random();
      this.pushParticle({
        x: x + (Math.random() - 0.5) * 20,
        y: y + (Math.random() - 0.5) * 14,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 48,
        size: 3 + Math.random() * (isStart ? 5.5 : 4.2),
        color: colors[i % colors.length],
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 6,
        life: 0,
        maxLife: 340 + Math.random() * 240,
        shape: shapeRoll < 0.42 ? 'star' : shapeRoll < 0.78 ? 'diamond' : 'circle',
      });
    }
  }

  public spawnHoldAmbientSparkle(x: number, y: number): void {
    const spreadX = (Math.random() - 0.5) * 26;
    const { holdRibbon, particleColors } = this.skin.canvas;
    const sparkPool = ['#FFFFFF', ...holdRibbon, ...particleColors];
    const color = sparkPool[Math.floor(Math.random() * sparkPool.length)];
    this.pushParticle({
      x: x + spreadX,
      y: y + (Math.random() - 0.5) * 6,
      vx: spreadX * 1.4 + (Math.random() - 0.5) * 35,
      vy: -70 - Math.random() * 85,
      size: 2.5 + Math.random() * 3.4,
      color,
      rotation: Math.random() * Math.PI,
      vRot: (Math.random() - 0.5) * 5,
      life: 0,
      maxLife: 280 + Math.random() * 190,
      shape: Math.random() < 0.5 ? 'star' : 'circle',
    });
  }

  public spawnHoldTickEffect(x: number, y: number, now: number, amount = 1): void {
    const { holdHeadGlow, holdRibbon, particleColors } = this.skin.canvas;
    const tickColors = ['#FFFFFF', holdRibbon[0], holdRibbon[2], ...particleColors];

    this.popups.push({
      x: x + (Math.random() - 0.5) * 14,
      y: y - 10,
      text: `+${amount}`,
      color: '#FFFFFF',
      glowColor: holdHeadGlow,
      scale: 1,
      createdAt: now,
      duration: 500,
    });

    for (let i = 0; i < 4; i++) {
      this.pushParticle({
        x: x + (Math.random() - 0.5) * 18,
        y,
        vx: (Math.random() - 0.5) * 90,
        vy: -55 - Math.random() * 90,
        size: 3 + Math.random() * 2.8,
        color: tickColors[i % tickColors.length],
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 5,
        life: 0,
        maxLife: 320 + Math.random() * 160,
        shape: 'diamond',
      });
    }
  }

  public spawnHoldCompleteEffect(x: number, y: number, now: number): void {
    const { holdHeadGlow, holdRibbon, particleColors } = this.skin.canvas;
    const burstColors = ['#FFE88A', '#FFFFFF', ...holdRibbon, ...particleColors];

    this.ripples.push({
      x,
      y,
      maxRadius: 72,
      color: holdHeadGlow,
      createdAt: now,
      duration: 340,
    });

    for (let i = 0; i < 14; i++) {
      const angle = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.3;
      const speed = 85 + Math.random() * 135;
      this.pushParticle({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        size: 3.5 + Math.random() * 4.5,
        color: burstColors[i % burstColors.length],
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 7,
        life: 0,
        maxLife: 380 + Math.random() * 220,
        shape: i % 2 === 0 ? 'star' : 'diamond',
      });
    }
  }

  public spawnScorePopup(x: number, y: number, now: number, text: string, accent = false): void {
    this.popups.push({
      x,
      y,
      text,
      color: accent ? '#FFF2A6' : '#FFFFFF',
      glowColor: accent ? 'rgba(255, 198, 66, 0.9)' : this.skin.canvas.holdHeadGlow,
      scale: accent ? 1.12 : 0.92,
      createdAt: now,
      duration: 460,
    });
  }

  public spawnMilestoneBanner(
    title: string,
    subtitle: string | undefined,
    isCrown: boolean,
    now: number
  ): void {
    this.banners.push({
      title,
      subtitle,
      isCrown,
      createdAt: now,
      duration: 1450,
    });
  }

  public update(dtMs: number, now: number, state: RenderState): void {
    const dtSec = Math.min(dtMs, 50) / 1000;

    // Smooth cross-fade between sky phases (loop-based in Normal mode, TPS-based in Speed Test mode)
    const paletteSet =
      state.mode === 'speed_test'
        ? this.skin.canvas.speedTestPhases
        : this.skin.canvas.normalPhases;
    const targetTheme =
      state.mode === 'speed_test'
        ? clamp((state.tilesPerSecond - 3.0) / 1.5, 0, paletteSet.length - 1)
        : clamp(state.loopCount, 0, paletteSet.length - 1);
    const blendFactor = 1 - Math.exp(-dtSec * (state.mode === 'speed_test' ? 2.4 : 1.8));
    this.currentThemeIndex = lerp(this.currentThemeIndex, targetTheme, blendFactor);

    // Drift ambient bokeh orbs gently upward (faster under high speed)
    const speedBoost = state.tilesPerSecond > 4.2 ? 1 + (state.tilesPerSecond - 4.2) * 0.28 : 1;
    for (let i = 0; i < this.bokehOrbs.length; i++) {
      const orb = this.bokehOrbs[i];
      orb.ny -= orb.speedY * speedBoost * dtSec;
      orb.nx += Math.sin(now * 0.0005 + orb.phase) * orb.driftX * dtSec;
      if (orb.ny < -0.12) {
        orb.ny = 1.12;
        orb.nx = Math.random();
      }
      if (orb.nx < -0.1) orb.nx = 1.1;
      if (orb.nx > 1.1) orb.nx = -0.1;
    }

    // Stream vertical speed-warp light streaks downward when speed >= 4.2 块/秒
    if (state.tilesPerSecond >= 4.2 && state.phase === 'playing') {
      const warpFactor = 1 + clamp((state.tilesPerSecond - 4.2) / 3.5, 0, 1.8);
      for (let i = 0; i < this.speedStreaks.length; i++) {
        const s = this.speedStreaks[i];
        s.ny += s.speed * warpFactor * dtSec;
        if (s.ny > 1.25) {
          s.ny = -0.25 - Math.random() * 0.35;
          s.laneOffset = Math.random();
        }
      }
    }

    // Update sparkle particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dtMs;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      p.vy += 210 * dtSec; // gentle gravity
      p.vx *= 0.985;
      p.rotation += p.vRot * dtSec;
    }

    // Prune expired ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      if (now - this.ripples[i].createdAt >= this.ripples[i].duration) {
        this.ripples.splice(i, 1);
      }
    }

    // Prune expired popups
    for (let i = this.popups.length - 1; i >= 0; i--) {
      if (now - this.popups[i].createdAt >= this.popups[i].duration) {
        this.popups.splice(i, 1);
      }
    }

    // Prune expired banners
    for (let i = this.banners.length - 1; i >= 0; i--) {
      if (now - this.banners[i].createdAt >= this.banners[i].duration) {
        this.banners.splice(i, 1);
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const { width, height, shakeOffsetX, shakeOffsetY } = state;
    if (width <= 0 || height <= 0) return;

    ctx.save();
    if (shakeOffsetX !== 0 || shakeOffsetY !== 0) {
      ctx.translate(shakeOffsetX, shakeOffsetY);
    }

    const palette = this.getInterpolatedPalette(state.mode);

    this.drawBackdrop(ctx, width, height, state.now, palette);
    this.drawSpeedWarpStreaks(ctx, state, palette);
    this.drawLaneFlashes(ctx, state, palette);
    this.drawRhythmGuide(ctx, state, palette);
    this.drawLaneDividers(ctx, width, height);
    this.drawTiles(ctx, state);

    if (state.wrongTap) {
      this.drawWrongTapTile(ctx, state);
    }

    this.drawRipples(ctx, state.now);
    this.drawParticles(ctx);
    this.drawPopups(ctx, state.now);
    this.drawMilestoneBanners(ctx, width, height, state.now);

    ctx.restore();
  }

  private initAmbientElements(): void {
    this.bokehOrbs = [];
    for (let i = 0; i < 22; i++) {
      this.bokehOrbs.push({
        nx: Math.random(),
        ny: Math.random(),
        radius: 14 + Math.random() * 44,
        speedY: 0.012 + Math.random() * 0.028,
        driftX: 0.008 + Math.random() * 0.014,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.06 + Math.random() * 0.14,
        useSecondary: i % 3 === 0,
      });
    }

    this.twinkleStars = [];
    for (let i = 0; i < 18; i++) {
      this.twinkleStars.push({
        nx: 0.05 + Math.random() * 0.9,
        ny: 0.04 + Math.random() * 0.68,
        size: 2.2 + Math.random() * 3.8,
        speed: 0.0018 + Math.random() * 0.0028,
        phase: Math.random() * Math.PI * 2,
      });
    }

    this.speedStreaks = [];
    for (let i = 0; i < 20; i++) {
      this.speedStreaks.push({
        side: i % 2 === 0 ? 'left' : 'right',
        laneOffset: Math.random(),
        ny: Math.random() * 1.4 - 0.2,
        length: 64 + Math.random() * 116,
        width: 1.2 + Math.random() * 1.8,
        speed: 1.25 + Math.random() * 1.35,
        alpha: 0.16 + Math.random() * 0.26,
        warm: i % 3 === 0,
      });
    }
  }

  private pushParticle(p: SparkleParticle): void {
    if (this.particles.length >= MAX_PARTICLES) {
      this.particles.shift();
    }
    this.particles.push(p);
  }

  private getInterpolatedPalette(mode: GameMode): BackdropPalette {
    const paletteSet =
      mode === 'speed_test'
        ? this.skin.canvas.speedTestPhases
        : this.skin.canvas.normalPhases;
    const starOpacities =
      mode === 'speed_test' ? SPEED_STAR_OPACITIES : NORMAL_STAR_OPACITIES;
    const clamped = clamp(this.currentThemeIndex, 0, paletteSet.length - 1);
    const lowIdx = Math.floor(clamped);
    const highIdx = Math.min(paletteSet.length - 1, lowIdx + 1);
    const t = clamped - lowIdx;

    const a = canvasPaletteToBackdrop(paletteSet[lowIdx], starOpacities[lowIdx]);
    if (lowIdx === highIdx || t <= 0.0001) {
      return a;
    }

    const b = canvasPaletteToBackdrop(paletteSet[highIdx], starOpacities[highIdx]);
    return {
      top: lerpRgb(a.top, b.top, t),
      mid: lerpRgb(a.mid, b.mid, t),
      bottom: lerpRgb(a.bottom, b.bottom, t),
      orb: lerpRgb(a.orb, b.orb, t),
      accent: lerpRgb(a.accent, b.accent, t),
      starOpacity: lerp(a.starOpacity, b.starOpacity, t),
    };
  }

  private drawSpeedWarpStreaks(
    ctx: CanvasRenderingContext2D,
    state: RenderState,
    palette: BackdropPalette
  ): void {
    if (state.tilesPerSecond < 4.2) return;

    const intensity = clamp((state.tilesPerSecond - 4.2) / 3.8, 0, 1);
    if (intensity <= 0.01) return;

    const { width, height } = state;
    const edgeBand = Math.min(width * 0.14, 56);
    const isOverdrive = state.tilesPerSecond >= 6.5;

    ctx.save();

    // Subtle luminous edge vignette aura at high speed
    const edgeAlpha = 0.08 + intensity * 0.16;
    const edgeColor = isOverdrive
      ? `rgba(255, 214, 140, ${edgeAlpha.toFixed(3)})`
      : rgbStr(palette.accent, edgeAlpha);

    const leftEdgeGrad = ctx.createLinearGradient(0, 0, edgeBand, 0);
    leftEdgeGrad.addColorStop(0, edgeColor);
    leftEdgeGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = leftEdgeGrad;
    ctx.fillRect(0, 0, edgeBand, height);

    const rightEdgeGrad = ctx.createLinearGradient(width, 0, width - edgeBand, 0);
    rightEdgeGrad.addColorStop(0, edgeColor);
    rightEdgeGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = rightEdgeGrad;
    ctx.fillRect(width - edgeBand, 0, edgeBand, height);

    // Crisp vertical translucent speed-warp streaks along outer lane edges
    for (let i = 0; i < this.speedStreaks.length; i++) {
      const s = this.speedStreaks[i];
      const inset = 3 + s.laneOffset * (edgeBand * 0.78);
      const x = s.side === 'left' ? inset : width - inset;
      const y = s.ny * height;
      const len = s.length * (0.72 + intensity * 0.85);
      const alpha = s.alpha * (0.36 + intensity * 0.64);

      const streakGrad = ctx.createLinearGradient(x, y - len, x, y);
      streakGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      if (isOverdrive && s.warm) {
        streakGrad.addColorStop(0.62, `rgba(255, 224, 146, ${(alpha * 0.85).toFixed(3)})`);
        streakGrad.addColorStop(1, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
      } else {
        streakGrad.addColorStop(0.62, rgbStr(palette.accent, alpha * 0.82));
        streakGrad.addColorStop(1, rgbStr(palette.orb, alpha));
      }

      ctx.strokeStyle = streakGrad;
      ctx.lineWidth = s.width * (0.85 + intensity * 0.35);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y - len);
      ctx.lineTo(x, y);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawBackdrop(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    now: number,
    palette: BackdropPalette
  ): void {
    // Dreamy soft-pastel vertical sky gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, rgbStr(palette.top));
    bgGrad.addColorStop(0.5, rgbStr(palette.mid));
    bgGrad.addColorStop(1, rgbStr(palette.bottom));
    ctx.fillStyle = bgGrad;
    ctx.fillRect(-16, -16, width + 32, height + 32);

    // Soft pastel mist bloom in upper sky
    const upperBloom = ctx.createRadialGradient(
      width * 0.24,
      height * 0.16,
      width * 0.04,
      width * 0.24,
      height * 0.16,
      width * 0.85
    );
    upperBloom.addColorStop(0, rgbStr(palette.orb, 0.26));
    upperBloom.addColorStop(0.5, rgbStr(palette.accent, 0.09));
    upperBloom.addColorStop(1, rgbStr(palette.accent, 0));
    ctx.fillStyle = upperBloom;
    ctx.fillRect(0, 0, width, height * 0.65);

    // Subtle soft atmospheric light bloom near lower horizon
    const glowCenterY = height * 0.88;
    const horizonRadial = ctx.createRadialGradient(
      width * 0.5,
      glowCenterY,
      width * 0.05,
      width * 0.5,
      glowCenterY,
      width * 0.92
    );
    horizonRadial.addColorStop(0, rgbStr(palette.orb, 0.38));
    horizonRadial.addColorStop(0.55, rgbStr(palette.orb, 0.12));
    horizonRadial.addColorStop(1, rgbStr(palette.orb, 0));
    ctx.fillStyle = horizonRadial;
    ctx.fillRect(0, height * 0.45, width, height * 0.55);

    // Floating soft bokeh light orbs
    for (let i = 0; i < this.bokehOrbs.length; i++) {
      const orb = this.bokehOrbs[i];
      const cx = orb.nx * width;
      const cy = orb.ny * height;
      const pulse = 0.82 + 0.18 * Math.sin(now * 0.0012 + orb.phase);
      const r = orb.radius * pulse;
      const color = orb.useSecondary ? palette.accent : palette.orb;
      const alphaScale = orb.useSecondary ? 0.72 : 1.32;

      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      grad.addColorStop(0, rgbStr(color, orb.alpha * alphaScale));
      grad.addColorStop(0.55, rgbStr(color, orb.alpha * alphaScale * 0.42));
      grad.addColorStop(1, rgbStr(color, 0));

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Delicate twinkling musical sparkles / stars in upper sky
    if (palette.starOpacity > 0.05) {
      for (let i = 0; i < this.twinkleStars.length; i++) {
        const s = this.twinkleStars[i];
        const twinkle = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(now * s.speed + s.phase));
        const alpha = palette.starOpacity * twinkle;
        ctx.fillStyle = rgbStr(palette.orb, alpha);
        drawFourPointStar(
          ctx,
          s.nx * width,
          s.ny * height,
          s.size * (0.85 + 0.25 * twinkle),
          s.size * 0.28,
          0
        );
      }
    }
  }

  private drawLaneFlashes(
    ctx: CanvasRenderingContext2D,
    state: RenderState,
    palette: BackdropPalette
  ): void {
    const laneWidth = state.width / 4;

    for (let lane = 0; lane < 4; lane++) {
      const flashedAt = state.laneFlashes[lane] ?? 0;
      const elapsed = state.now - flashedAt;
      const isHeld = Boolean(state.laneHeld[lane]);

      let strength = 0;
      if (elapsed >= 0 && elapsed < LANE_FLASH_DURATION_MS) {
        const t = elapsed / LANE_FLASH_DURATION_MS;
        strength = (1 - t) * (1 - t);
      }
      if (isHeld) {
        strength = Math.max(strength, 0.34);
      }

      if (strength <= 0.01) continue;

      const x = lane * laneWidth;
      const beamGrad = ctx.createLinearGradient(0, state.height, 0, state.height * 0.14);
      beamGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.42 * strength).toFixed(3)})`);
      beamGrad.addColorStop(0.45, rgbStr(palette.accent, 0.24 * strength));
      beamGrad.addColorStop(1, rgbStr(palette.accent, 0));

      ctx.fillStyle = beamGrad;
      ctx.fillRect(x, 0, laneWidth, state.height);
    }
  }

  private drawRhythmGuide(
    ctx: CanvasRenderingContext2D,
    state: RenderState,
    palette: BackdropPalette
  ): void {
    const y = Math.round(state.hitLineY) + 0.5;

    // Soft ambient rhythm band around the judgement guide
    const bandHeight = 26;
    const bandGrad = ctx.createLinearGradient(0, y - bandHeight, 0, y + bandHeight);
    bandGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    bandGrad.addColorStop(0.5, rgbStr(palette.orb, 0.26));
    bandGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = bandGrad;
    ctx.fillRect(0, y - bandHeight, state.width, bandHeight * 2);

    // Subtle crisp horizontal hairline harmonized with lane dividers
    ctx.save();
    ctx.strokeStyle = this.skin.canvas.laneDivider;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(state.width, y);
    ctx.stroke();
    ctx.restore();
  }

  private drawLaneDividers(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    const laneWidth = width / 4;
    ctx.save();
    ctx.strokeStyle = this.skin.canvas.laneDivider;
    ctx.lineWidth = 1;
    for (let i = 1; i <= 3; i++) {
      const x = Math.round(laneWidth * i) + 0.5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawTiles(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const laneWidth = state.width / 4;
    const { currentBeat, tileUnitHeight, hitLineY, rollbackOffsetPx, height, now } = state;

    for (let i = 0; i < state.tiles.length; i++) {
      const tile = state.tiles[i];
      const bottomY = hitLineY + (currentBeat - tile.beat) * tileUnitHeight - rollbackOffsetPx;
      const tileHeight = tile.durationBeats * tileUnitHeight;
      const topY = bottomY - tileHeight;

      // Cull off-screen tiles
      if (bottomY < -24 || topY > height + 24) {
        continue;
      }

      const x = tile.lane * laneWidth + 0.75;
      const w = laneWidth - 1.5;
      const drawTop = topY + 0.75;
      const drawH = Math.max(10, tileHeight - 1.5);

      if (tile.state === 'missed' || tile.id === state.missedTileId) {
        this.drawMissedTile(ctx, x, drawTop, w, drawH, now - tile.stateChangedAt);
        continue;
      }

      if (tile.isStartTile && tile.state === 'active') {
        this.drawStartTile(ctx, x, drawTop, w, drawH, now, state.mode);
        continue;
      }

      if (tile.type === 'hold') {
        this.drawHoldTile(ctx, tile, x, drawTop, w, drawH, tileUnitHeight, now);
        continue;
      }

      this.drawStandardTile(ctx, tile, x, drawTop, w, drawH, now);
    }
  }

  private drawStartTile(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    now: number,
    mode: GameMode
  ): void {
    const pulse = 0.5 + 0.5 * Math.sin(now * 0.0055);
    const isSpeedTest = mode === 'speed_test';
    const [gradStart, gradMid, gradEnd] = isSpeedTest
      ? this.skin.canvas.startTileSpeed
      : this.skin.canvas.startTileNormal;
    const glowRgb = hexToRgb(gradMid);

    ctx.save();

    // Soft outer breathing glow derived from the active skin's start tile gradient
    ctx.shadowColor = rgbStr(glowRgb, 0.48 + 0.32 * pulse);
    ctx.shadowBlur = 16 + 10 * pulse;

    drawRoundedRectPath(ctx, x, y, w, h, 4);
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, gradStart);
    grad.addColorStop(0.5, gradMid);
    grad.addColorStop(1, gradEnd);
    ctx.fillStyle = grad;
    ctx.fill();

    // Reset shadow for crisp internal details
    ctx.shadowBlur = 0;

    // Top glossy glass sheen
    ctx.save();
    drawRoundedRectPath(ctx, x, y, w, h, 4);
    ctx.clip();

    const sheenGrad = ctx.createLinearGradient(x, y, x, y + h * 0.44);
    sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
    sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheenGrad;
    ctx.fillRect(x, y, w, h * 0.44);

    // Subtle luminous accent sheen & energy bar for Speed Test start tile
    if (isSpeedTest) {
      const accentSheen = ctx.createLinearGradient(x, y + h, x + w, y + h * 0.25);
      accentSheen.addColorStop(0, `rgba(255, 244, 214, ${(0.28 + 0.14 * pulse).toFixed(3)})`);
      accentSheen.addColorStop(0.48, 'rgba(255, 255, 255, 0.08)');
      accentSheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = accentSheen;
      ctx.fillRect(x, y, w, h);

      const barGrad = ctx.createLinearGradient(x, 0, x + w, 0);
      barGrad.addColorStop(0, 'rgba(255, 255, 255, 0.32)');
      barGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.94)');
      barGrad.addColorStop(1, 'rgba(255, 255, 255, 0.32)');
      ctx.fillStyle = barGrad;
      ctx.fillRect(x, y + h - 4, w, 4);
    }

    // Subtle pulsing circular halo behind label
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;
    const haloR = Math.min(w, h) * (0.28 + 0.08 * pulse);
    const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, haloR);
    halo.addColorStop(0, `rgba(255, 255, 255, ${(0.26 * pulse).toFixed(3)})`);
    halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Crisp luminous border
    drawRoundedRectPath(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 4);
    ctx.strokeStyle = `rgba(255, 255, 255, ${(0.62 + 0.28 * pulse).toFixed(3)})`;
    ctx.lineWidth = isSpeedTest ? 1.5 : 1.3;
    ctx.stroke();

    // Crisp white labels with gentle shadow for effortless readability on all pastel themes
    const mainFontSize = isSpeedTest
      ? Math.round(clamp(w * 0.205, 14, 22))
      : Math.round(clamp(w * 0.28, 18, 28));
    const subFontSize = isSpeedTest
      ? Math.round(clamp(w * 0.105, 8.5, 12))
      : Math.round(clamp(w * 0.115, 9, 13));

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = 'rgba(24, 30, 56, 0.44)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 1;
    ctx.font = `700 ${mainFontSize}px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
    ctx.fillText(isSpeedTest ? '开始测速' : '开始', x + w * 0.5, y + h * 0.44);

    ctx.shadowColor = 'rgba(24, 30, 56, 0.36)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.font = `700 ${subFontSize}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(
      isSpeedTest ? 'SPEED TEST' : 'START',
      x + w * 0.5,
      y + h * 0.44 + mainFontSize * 0.92
    );

    ctx.restore();
  }

  private drawStandardTile(
    ctx: CanvasRenderingContext2D,
    tile: ActiveTile,
    x: number,
    y: number,
    w: number,
    h: number,
    now: number
  ): void {
    ctx.save();

    if (tile.state === 'hit') {
      const elapsed = Math.max(0, now - tile.stateChangedAt);
      const flashT = clamp(1 - elapsed / 95, 0, 1);
      const settleT = clamp(elapsed / 260, 0, 1);
      const [hitTop, hitBottom] = this.skin.canvas.hitTint;

      // Translucent skin-tinted glass fade
      ctx.save();
      ctx.globalAlpha = lerp(1.0, 0.58, easeOutCubic(settleT));
      drawRoundedRectPath(ctx, x, y, w, h, 3);
      const hitGrad = ctx.createLinearGradient(x, y, x, y + h);
      hitGrad.addColorStop(0, hitTop);
      hitGrad.addColorStop(1, hitBottom);
      ctx.fillStyle = hitGrad;
      ctx.fill();
      ctx.restore();

      // Quick crisp white flash on initial tap
      if (flashT > 0.01) {
        drawRoundedRectPath(ctx, x, y, w, h, 3);
        ctx.fillStyle = `rgba(255, 255, 255, ${(flashT * 0.42).toFixed(3)})`;
        ctx.fill();
      }

      // Subtle frosty outline
      drawRoundedRectPath(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 3);
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.56 * (1 - settleT * 0.5)).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Quick upward light beam inside the tapped tile
      if (elapsed < 180) {
        const beamAlpha = (1 - elapsed / 180) * 0.42;
        const beamGrad = ctx.createLinearGradient(x, y + h, x, y);
        beamGrad.addColorStop(0, `rgba(255, 255, 255, ${beamAlpha.toFixed(3)})`);
        beamGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = beamGrad;
        ctx.fillRect(x, y, w, h);
      }

      ctx.restore();
      return;
    }

    const chordAccentRgb = hexToRgb(this.skin.canvas.holdRibbon[0]);
    const chordSecondaryRgb = hexToRgb(this.skin.canvas.holdRibbon[2]);

    // Active glossy midnight charcoal-indigo short tile (pops crisply against all pastel skies)
    drawRoundedRectPath(ctx, x, y, w, h, 3);
    const bodyGrad = ctx.createLinearGradient(x, y, x, y + h);
    bodyGrad.addColorStop(0, '#151C2F');
    bodyGrad.addColorStop(0.55, '#111728');
    bodyGrad.addColorStop(1, '#0D1322');
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    ctx.save();
    drawRoundedRectPath(ctx, x, y, w, h, 3);
    ctx.clip();

    // Crisp glassy top specular sheen
    const topSheenH = Math.min(32, h * 0.3);
    const topSheen = ctx.createLinearGradient(x, y, x, y + topSheenH);
    topSheen.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
    topSheen.addColorStop(0.45, 'rgba(255, 255, 255, 0.06)');
    topSheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = topSheen;
    ctx.fillRect(x, y, w, topSheenH);

    // Faint angled piano-key specular reflection
    const diagGrad = ctx.createLinearGradient(x, y, x + w, y + h * 0.65);
    diagGrad.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
    diagGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0.018)');
    diagGrad.addColorStop(0.52, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = diagGrad;
    ctx.fillRect(x, y, w, h);

    // Subtle bottom key bevel shadow
    const bottomBevel = ctx.createLinearGradient(x, y + h - 8, x, y + h);
    bottomBevel.addColorStop(0, 'rgba(0, 0, 0, 0)');
    bottomBevel.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
    ctx.fillStyle = bottomBevel;
    ctx.fillRect(x, y + h - 8, w, 8);

    // Double / chord tile indicator: luminous twin-diamond markers tinted with active skin accent
    if (tile.type === 'double') {
      const shimmer = 0.68 + 0.32 * Math.sin(now * 0.0085);
      const cx = x + w * 0.5;
      const cy = y + h * 0.52;
      const diamondGap = Math.max(10, w * 0.19);
      const dSize = clamp(w * 0.068, 4.2, 6.2);

      // Soft ambient skin-tinted halo around the twin diamonds
      const haloR = Math.max(22, w * 0.32);
      const centerHalo = ctx.createRadialGradient(cx, cy, 0, cx, cy, haloR);
      centerHalo.addColorStop(0, rgbStr(chordAccentRgb, 0.28 * shimmer));
      centerHalo.addColorStop(1, rgbStr(chordSecondaryRgb, 0));
      ctx.fillStyle = centerHalo;
      ctx.beginPath();
      ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
      ctx.fill();

      // Subtle glowing bottom chord bar
      const chordGlow = ctx.createLinearGradient(x, y + h - 16, x, y + h);
      chordGlow.addColorStop(0, rgbStr(chordSecondaryRgb, 0));
      chordGlow.addColorStop(1, rgbStr(chordSecondaryRgb, 0.28 * shimmer));
      ctx.fillStyle = chordGlow;
      ctx.fillRect(x, y + h - 16, w, 16);

      // Luminous twin-diamond chord markers
      const drawDiamond = (dx: number, dy: number, r: number): void => {
        ctx.beginPath();
        ctx.moveTo(dx, dy - r);
        ctx.lineTo(dx + r * 0.78, dy);
        ctx.lineTo(dx, dy + r);
        ctx.lineTo(dx - r * 0.78, dy);
        ctx.closePath();
        ctx.fill();
      };

      ctx.fillStyle = rgbStr(chordAccentRgb, 0.96 * shimmer);
      drawDiamond(cx - diamondGap * 0.5, cy, dSize);
      ctx.fillStyle = rgbStr(chordSecondaryRgb, 0.96 * shimmer);
      drawDiamond(cx + diamondGap * 0.5, cy, dSize);

      // Crisp white specular cores inside each diamond
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.94 * shimmer).toFixed(3)})`;
      drawDiamond(cx - diamondGap * 0.5, cy, dSize * 0.45);
      drawDiamond(cx + diamondGap * 0.5, cy, dSize * 0.45);
    }

    ctx.restore();

    // Crisp subtle inner edge highlight & clean dark outline
    drawRoundedRectPath(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 3);
    ctx.strokeStyle =
      tile.type === 'double'
        ? rgbStr(chordAccentRgb, 0.52)
        : 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  }

  private drawHoldTile(
    ctx: CanvasRenderingContext2D,
    tile: ActiveTile,
    x: number,
    y: number,
    w: number,
    h: number,
    tileUnitHeight: number,
    now: number
  ): void {
    const cx = x + w * 0.5;
    const isHit = tile.state === 'hit';
    const isHolding = tile.state === 'holding';
    const isActive = tile.state === 'active';
    const progress = clamp(tile.holdProgress, 0, 1);
    const topCornerR = Math.min(11, w * 0.16);
    const botCornerR = 4;

    const [ribbonStart, ribbonMid, ribbonEnd] = this.skin.canvas.holdRibbon;
    const ribbonStartRgb = hexToRgb(ribbonStart);
    const ribbonMidRgb = hexToRgb(ribbonMid);
    const ribbonEndRgb = hexToRgb(ribbonEnd);
    const headGlow = this.skin.canvas.holdHeadGlow;

    ctx.save();

    // Overall opacity gently softens after completion/release
    if (isHit) {
      const elapsed = Math.max(0, now - tile.stateChangedAt);
      const fadeT = clamp(elapsed / 280, 0, 1);
      ctx.globalAlpha = lerp(0.84, 0.42, easeOutCubic(fadeT));
    }

    // Sleek glossy midnight charcoal-indigo long hold tile body (high contrast on all pastel skies)
    drawTopRoundedRectPath(ctx, x, y, w, h, topCornerR, botCornerR);
    const bodyGrad = ctx.createLinearGradient(x, y, x, y + h);
    bodyGrad.addColorStop(0, '#151C2F');
    bodyGrad.addColorStop(0.52, '#111728');
    bodyGrad.addColorStop(1, '#0D1322');
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Clip inner elements to hold tile silhouette
    ctx.save();
    drawTopRoundedRectPath(ctx, x, y, w, h, topCornerR, botCornerR);
    ctx.clip();

    // Subtle vertical skin-tinted side highlights distinguishing long hold tiles from short tiles
    const sideW = Math.max(4, w * 0.085);
    const leftSideGrad = ctx.createLinearGradient(x, 0, x + sideW, 0);
    leftSideGrad.addColorStop(0, rgbStr(ribbonStartRgb, isHolding ? 0.44 : 0.26));
    leftSideGrad.addColorStop(1, rgbStr(ribbonStartRgb, 0));
    ctx.fillStyle = leftSideGrad;
    ctx.fillRect(x, y, sideW, h);

    const rightSideGrad = ctx.createLinearGradient(x + w, 0, x + w - sideW, 0);
    rightSideGrad.addColorStop(0, rgbStr(ribbonEndRgb, isHolding ? 0.44 : 0.26));
    rightSideGrad.addColorStop(1, rgbStr(ribbonEndRgb, 0));
    ctx.fillStyle = rightSideGrad;
    ctx.fillRect(x + w - sideW, y, sideW, h);

    // Subtle glossy top cap sheen
    const topSheen = ctx.createLinearGradient(x, y, x, y + 30);
    topSheen.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
    topSheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = topSheen;
    ctx.fillRect(x, y, w, 30);

    // Luminous skin-colored center track spine from tap-head to glowing top end-cap dot
    const headY = y + h - Math.min(tileUnitHeight * 0.34, h * 0.22);
    const capY = y + Math.min(20, h * 0.13);

    if (headY > capY + 6) {
      // Soft outer glow behind spine
      const spineGlow = ctx.createLinearGradient(cx, headY, cx, capY);
      spineGlow.addColorStop(0, rgbStr(ribbonStartRgb, 0.36));
      spineGlow.addColorStop(0.55, rgbStr(ribbonMidRgb, 0.26));
      spineGlow.addColorStop(1, rgbStr(ribbonEndRgb, 0.18));
      ctx.strokeStyle = spineGlow;
      ctx.lineWidth = 7.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, headY);
      ctx.lineTo(cx, capY);
      ctx.stroke();

      // Crisp inner hold-ribbon track spine
      const lineGrad = ctx.createLinearGradient(cx, headY, cx, capY);
      lineGrad.addColorStop(0, ribbonStart);
      lineGrad.addColorStop(0.55, ribbonMid);
      lineGrad.addColorStop(1, ribbonEnd);
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, headY);
      ctx.lineTo(cx, capY);
      ctx.stroke();

      // Top endpoint luminous dot + soft halo
      const capHalo = ctx.createRadialGradient(cx, capY, 0, cx, capY, 11);
      capHalo.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
      capHalo.addColorStop(0.45, headGlow);
      capHalo.addColorStop(1, rgbStr(ribbonEndRgb, 0));
      ctx.fillStyle = capHalo;
      ctx.beginPath();
      ctx.arc(cx, capY, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx, capY, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Vibrant skin holdRibbon gradient filling smoothly upward while held/completed
    if (progress > 0.005) {
      const filledH = h * progress;
      const fillTopY = y + h - filledH;

      const fillGrad = ctx.createLinearGradient(x, y + h, x, fillTopY);
      fillGrad.addColorStop(0, ribbonStart);
      fillGrad.addColorStop(0.48, ribbonMid);
      fillGrad.addColorStop(0.86, ribbonEnd);
      fillGrad.addColorStop(1, '#FFFFFF');
      ctx.fillStyle = fillGrad;
      ctx.fillRect(x, fillTopY, w, filledH);

      // Soft vertical inner sheen along center of ribbon
      const centerBeam = ctx.createLinearGradient(x, 0, x + w, 0);
      centerBeam.addColorStop(0, 'rgba(255, 255, 255, 0)');
      centerBeam.addColorStop(0.5, 'rgba(255, 255, 255, 0.36)');
      centerBeam.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = centerBeam;
      ctx.fillRect(x, fillTopY, w, filledH);

      // Intense bright crest line + energy orb at the rising fill edge
      ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
      ctx.fillRect(x, fillTopY - 1.75, w, 3.5);

      if (isHolding) {
        const orbR = 16 + 3.5 * Math.sin(now * 0.022);
        const crestGlow = ctx.createRadialGradient(cx, fillTopY, 0, cx, fillTopY, orbR);
        crestGlow.addColorStop(0, 'rgba(255, 255, 255, 1)');
        crestGlow.addColorStop(0.45, headGlow);
        crestGlow.addColorStop(1, rgbStr(ribbonEndRgb, 0));
        ctx.fillStyle = crestGlow;
        ctx.beginPath();
        ctx.arc(cx, fillTopY, orbR, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Iconic Piano Tiles 2 circular tap-head with pulsing concentric target rings
    const pulse = 0.5 + 0.5 * Math.sin(now * 0.0075);
    const baseRingR = clamp(w * 0.24, 13, 20);
    const coreR = clamp(w * 0.14, 8, 12);

    // Soft pulsing aura behind tap-head using skin holdHeadGlow
    const headAuraR = baseRingR * (1.28 + 0.18 * pulse);
    const headAura = ctx.createRadialGradient(cx, headY, coreR * 0.4, cx, headY, headAuraR);
    headAura.addColorStop(0, headGlow);
    headAura.addColorStop(1, rgbStr(ribbonEndRgb, 0));
    ctx.fillStyle = headAura;
    ctx.beginPath();
    ctx.arc(cx, headY, headAuraR, 0, Math.PI * 2);
    ctx.fill();

    // Outer pulsing concentric ripple ring for active hold tiles
    if (isActive) {
      const waveT = (now * 0.0014) % 1;
      const outerPulseR = baseRingR + 2 + waveT * 10;
      const outerPulseAlpha = (1 - waveT) * 0.6;
      ctx.strokeStyle = rgbStr(ribbonEndRgb, outerPulseAlpha);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, headY, outerPulseR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Primary concentric target ring
    const ringR = baseRingR + (isActive ? pulse * 2.2 : 0);
    ctx.strokeStyle =
      isHolding || progress > 0
        ? 'rgba(255, 255, 255, 0.94)'
        : rgbStr(ribbonStartRgb, 0.68 + 0.3 * pulse);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, headY, ringR, 0, Math.PI * 2);
    ctx.stroke();

    // Luminous circular tap-head core
    const coreGrad = ctx.createRadialGradient(cx, headY, 0, cx, headY, coreR);
    coreGrad.addColorStop(0, '#FFFFFF');
    coreGrad.addColorStop(0.58, ribbonStart);
    coreGrad.addColorStop(1, ribbonEnd);
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(cx, headY, coreR, 0, Math.PI * 2);
    ctx.fill();

    // Subtle crisp "按住" micro-badge above the tap-head on active hold tiles
    if (isActive && headY - capY > 56) {
      const badgeY = Math.max(capY + 24, headY - baseRingR - 18);
      const badgeW = clamp(w * 0.48, 34, 44);
      const badgeH = 16;

      drawRoundedRectPath(ctx, cx - badgeW * 0.5, badgeY - badgeH * 0.5, badgeW, badgeH, 8);
      ctx.fillStyle = 'rgba(13, 19, 34, 0.84)';
      ctx.fill();
      ctx.strokeStyle = rgbStr(ribbonMidRgb, 0.64 + 0.26 * pulse);
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 10px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
      ctx.fillText('按住', cx, badgeY + 0.5);
    }

    ctx.restore();

    // Crisp outer border glow (brightens vividly while holding)
    drawTopRoundedRectPath(ctx, x + 0.5, y + 0.5, w - 1, h - 1, topCornerR, botCornerR);
    ctx.strokeStyle = isHolding
      ? 'rgba(255, 255, 255, 0.94)'
      : rgbStr(ribbonMidRgb, 0.54);
    ctx.lineWidth = isHolding ? 1.85 : 1.25;
    ctx.stroke();

    ctx.restore();
  }

  private drawMissedTile(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    elapsedMs: number
  ): void {
    // 3 crisp coral-crimson warning pulses
    const flash = 0.5 + 0.5 * Math.cos(Math.max(0, elapsedMs) * 0.032);

    ctx.save();
    ctx.shadowColor = `rgba(255, 62, 96, ${(0.45 + 0.45 * flash).toFixed(3)})`;
    ctx.shadowBlur = 18;

    drawRoundedRectPath(ctx, x, y, w, h, 3);
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    if (flash > 0.38) {
      grad.addColorStop(0, '#FF4D6D');
      grad.addColorStop(1, '#D9264A');
    } else {
      grad.addColorStop(0, '#3C1222');
      grad.addColorStop(1, '#5A1B32');
    }
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.shadowBlur = 0;
    drawRoundedRectPath(ctx, x + 0.75, y + 0.75, w - 1.5, h - 1.5, 3);
    ctx.strokeStyle = `rgba(255, 220, 226, ${(0.5 + 0.5 * flash).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.restore();
  }

  private drawWrongTapTile(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const wrong = state.wrongTap;
    if (!wrong) return;

    const laneWidth = state.width / 4;
    const x = wrong.lane * laneWidth + 0.75;
    const w = laneWidth - 1.5;
    const y = wrong.topY;
    const h = wrong.height;

    const elapsed = Math.max(0, state.now - wrong.createdAt);
    // 3 sharp Piano Tiles 2 crimson flashes over ~550ms
    const pulse = 0.5 + 0.5 * Math.cos(elapsed * 0.034);
    const alpha = 0.35 + 0.65 * pulse;

    ctx.save();
    ctx.shadowColor = `rgba(255, 45, 85, ${(0.65 * pulse).toFixed(3)})`;
    ctx.shadowBlur = 20;

    drawRoundedRectPath(ctx, x, y, w, h, 4);
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, `rgba(255, 82, 108, ${alpha.toFixed(3)})`);
    grad.addColorStop(0.5, `rgba(242, 42, 74, ${alpha.toFixed(3)})`);
    grad.addColorStop(1, `rgba(204, 24, 58, ${alpha.toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.shadowBlur = 0;
    drawRoundedRectPath(ctx, x + 1, y + 1, w - 2, h - 2, 4);
    ctx.strokeStyle = `rgba(255, 232, 236, ${(0.4 + 0.6 * pulse).toFixed(3)})`;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.restore();
  }

  private drawRipples(ctx: CanvasRenderingContext2D, now: number): void {
    for (let i = 0; i < this.ripples.length; i++) {
      const r = this.ripples[i];
      const t = clamp((now - r.createdAt) / r.duration, 0, 1);
      const eased = easeOutCubic(t);
      const radius = 10 + (r.maxRadius - 10) * eased;
      const alpha = (1 - t) * (1 - t);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = lerp(3.2, 0.8, eased);
      ctx.beginPath();
      ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const t = clamp(p.life / p.maxLife, 0, 1);
      const alpha = 1 - t * t;
      const scale = 1 - t * 0.45;
      const sz = p.size * scale;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;

      if (p.shape === 'star') {
        drawFourPointStar(ctx, p.x, p.y, sz * 1.35, sz * 0.38, p.rotation);
      } else if (p.shape === 'diamond') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.beginPath();
        ctx.moveTo(0, -sz);
        ctx.lineTo(sz * 0.68, 0);
        ctx.lineTo(0, sz);
        ctx.lineTo(-sz * 0.68, 0);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, sz * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  private drawPopups(ctx: CanvasRenderingContext2D, now: number): void {
    for (let i = 0; i < this.popups.length; i++) {
      const pop = this.popups[i];
      const t = clamp((now - pop.createdAt) / pop.duration, 0, 1);
      const rise = easeOutCubic(t) * 46;
      const alpha = t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8;
      const scale = pop.scale * (t < 0.22 ? lerp(0.7, 1.12, t / 0.22) : lerp(1.12, 0.96, (t - 0.22) / 0.78));

      ctx.save();
      ctx.translate(pop.x, pop.y - rise);
      ctx.scale(scale, scale);
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.font = '800 18px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = pop.glowColor;
      ctx.shadowBlur = 10;
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, 0, 0);
      ctx.restore();
    }
  }

  private drawMilestoneBanners(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    now: number
  ): void {
    for (let i = 0; i < this.banners.length; i++) {
      const b = this.banners[i];
      const t = clamp((now - b.createdAt) / b.duration, 0, 1);

      // Pop-in, hover, then graceful upward fade-out
      let scale = 1;
      let alpha = 1;
      let driftY = 0;

      if (t < 0.2) {
        const p = t / 0.2;
        scale = lerp(0.55, 1, easeOutBack(p));
        alpha = clamp(p * 1.4, 0, 1);
      } else if (t > 0.72) {
        const p = (t - 0.72) / 0.28;
        alpha = 1 - p * p;
        driftY = -28 * easeOutCubic(p);
        scale = lerp(1, 1.06, p);
      }

      const cx = width * 0.5;
      const cy = height * 0.28 + driftY;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.globalAlpha = clamp(alpha, 0, 1);

      // Radiant burst glow behind banner (harmonized with active skin)
      const glowRadius = Math.min(width * 0.42, 160);
      const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, glowRadius);
      const bannerAccentRgb = hexToRgb(
        b.isCrown ? this.skin.canvas.holdRibbon[2] : this.skin.canvas.holdRibbon[0]
      );
      glow.addColorStop(0, 'rgba(255, 232, 136, 0.56)');
      glow.addColorStop(0.5, rgbStr(bannerAccentRgb, 0.28));
      glow.addColorStop(1, rgbStr(bannerAccentRgb, 0));
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      // Auto-fit title font & frosted pill width so rich Chinese celebration banners never clip
      const maxPillW = Math.min(width * 0.9, 340);
      let titleFontSize = b.title.length > 10 ? 18 : b.title.length > 7 ? 20 : 23;
      ctx.font = `800 ${titleFontSize}px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
      let titleWidth = ctx.measureText(b.title).width;
      while (titleWidth > maxPillW - 36 && titleFontSize > 14) {
        titleFontSize -= 1;
        ctx.font = `800 ${titleFontSize}px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
        titleWidth = ctx.measureText(b.title).width;
      }

      let subtitleWidth = 0;
      if (b.subtitle) {
        ctx.font = '700 12px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
        subtitleWidth = ctx.measureText(b.subtitle).width;
      }

      const pillW = clamp(Math.max(titleWidth, subtitleWidth) + 46, Math.min(width * 0.62, 224), maxPillW);
      const pillH = b.subtitle ? 68 : 48;
      drawRoundedRectPath(ctx, -pillW * 0.5, -pillH * 0.5, pillW, pillH, pillH * 0.5);
      const pillGrad = ctx.createLinearGradient(-pillW * 0.5, 0, pillW * 0.5, 0);
      if (b.isCrown) {
        pillGrad.addColorStop(0, 'rgba(34, 24, 58, 0.84)');
        pillGrad.addColorStop(0.5, 'rgba(62, 36, 94, 0.9)');
        pillGrad.addColorStop(1, 'rgba(34, 24, 58, 0.84)');
      } else {
        pillGrad.addColorStop(0, 'rgba(21, 28, 47, 0.82)');
        pillGrad.addColorStop(0.5, 'rgba(32, 42, 68, 0.88)');
        pillGrad.addColorStop(1, 'rgba(21, 28, 47, 0.82)');
      }
      ctx.fillStyle = pillGrad;
      ctx.fill();

      ctx.strokeStyle = b.isCrown
        ? 'rgba(255, 222, 118, 0.94)'
        : 'rgba(255, 236, 160, 0.88)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Title
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${titleFontSize}px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
      ctx.shadowColor = b.isCrown ? 'rgba(255, 186, 56, 0.85)' : 'rgba(255, 214, 78, 0.8)';
      ctx.shadowBlur = 12;
      ctx.fillStyle = b.isCrown ? '#FFE382' : '#FFF4B8';
      ctx.fillText(b.title, 0, b.subtitle ? -11 : 0);

      // Subtitle
      if (b.subtitle) {
        ctx.shadowBlur = 4;
        ctx.font = '700 12px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.fillText(b.subtitle, 0, 15);
      }

      ctx.restore();
    }
  }
}
