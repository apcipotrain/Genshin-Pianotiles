export type SkinId = 'blue-pink' | 'orange-green' | 'lavender-mint' | 'peach-cream' | 'classic-sky';

export interface CanvasPalette {
  top: [number, number, number];
  mid: [number, number, number];
  bottom: [number, number, number];
  orb: [number, number, number];
  accent: [number, number, number];
}

export interface SkinTheme {
  id: SkinId;
  name: string;
  subtitle: string;
  /** Preview gradient for skin swatch cards */
  swatchGradient: string;
  /** CSS variables applied to document / app-viewport */
  cssVars: {
    '--skin-viewport-bg': string;
    '--skin-stage-bg': string;
    '--skin-primary-start': string;
    '--skin-primary-end': string;
    '--skin-primary-shadow': string;
    '--skin-primary-glow': string;
    '--skin-accent': string;
    '--skin-accent-strong': string;
    '--skin-accent-soft': string;
    '--skin-accent-border': string;
    '--skin-card-stripe': string;
    '--skin-speed-start': string;
    '--skin-speed-end': string;
    '--skin-speed-shadow': string;
    '--skin-header-text': string;
    '--skin-header-sub': string;
    '--skin-glass-bg': string;
    '--skin-glass-border': string;
    '--skin-score-shadow': string;
  };
  /** Canvas renderer palettes (4 progressive normal phases + 4 speed-test phases) */
  canvas: {
    normalPhases: [CanvasPalette, CanvasPalette, CanvasPalette, CanvasPalette];
    speedTestPhases: [CanvasPalette, CanvasPalette, CanvasPalette, CanvasPalette];
    startTileNormal: [string, string, string];
    startTileSpeed: [string, string, string];
    holdRibbon: [string, string, string];
    holdHeadGlow: string;
    laneDivider: string;
    hitTint: [string, string];
    particleColors: string[];
  };
}

export const DEFAULT_SKIN_ID: SkinId = 'blue-pink';

export const SKIN_THEMES: SkinTheme[] = [
  {
    id: 'blue-pink',
    name: '蓝粉柔梦',
    subtitle: '晴空樱粉 · 默认',
    swatchGradient: 'linear-gradient(135deg, #9ad4ff 0%, #d9c8ff 52%, #fcb6d7 100%)',
    cssVars: {
      '--skin-viewport-bg':
        'radial-gradient(circle at 18% 15%, rgba(168, 218, 255, 0.72), transparent 52%), radial-gradient(circle at 82% 85%, rgba(255, 190, 224, 0.72), transparent 54%), linear-gradient(145deg, #b8dcff 0%, #dcd0ff 50%, #ffd0e6 100%)',
      '--skin-stage-bg':
        'linear-gradient(180deg, #98d3ff 0%, #c6d4ff 48%, #f8c1dc 100%)',
      '--skin-primary-start': '#74beff',
      '--skin-primary-end': '#f18ec3',
      '--skin-primary-shadow': '#c86fa0',
      '--skin-primary-glow': 'rgba(235, 146, 198, 0.42)',
      '--skin-accent': '#6aa8f8',
      '--skin-accent-strong': '#d66da8',
      '--skin-accent-soft': 'rgba(244, 178, 216, 0.18)',
      '--skin-accent-border': 'rgba(130, 184, 248, 0.34)',
      '--skin-card-stripe': 'linear-gradient(180deg, #86c8ff 0%, #f59fc8 100%)',
      '--skin-speed-start': '#ffab91',
      '--skin-speed-end': '#f472b6',
      '--skin-speed-shadow': '#c9528f',
      '--skin-header-text': '#2a3759',
      '--skin-header-sub': 'rgba(42, 55, 89, 0.68)',
      '--skin-glass-bg': 'rgba(255, 255, 255, 0.56)',
      '--skin-glass-border': 'rgba(255, 255, 255, 0.78)',
      '--skin-score-shadow': 'rgba(133, 108, 173, 0.45)',
    },
    canvas: {
      normalPhases: [
        {
          top: [152, 212, 255],
          mid: [204, 212, 255],
          bottom: [252, 200, 227],
          orb: [255, 245, 252],
          accent: [244, 152, 204],
        },
        {
          top: [176, 194, 255],
          mid: [223, 194, 252],
          bottom: [255, 206, 226],
          orb: [255, 242, 250],
          accent: [216, 148, 250],
        },
        {
          top: [246, 182, 218],
          mid: [220, 192, 252],
          bottom: [178, 220, 255],
          orb: [255, 244, 248],
          accent: [252, 162, 206],
        },
        {
          top: [130, 168, 232],
          mid: [198, 164, 232],
          bottom: [248, 188, 218],
          orb: [255, 242, 224],
          accent: [255, 214, 153],
        },
      ],
      speedTestPhases: [
        {
          top: [148, 210, 255],
          mid: [202, 208, 255],
          bottom: [252, 194, 224],
          orb: [255, 246, 252],
          accent: [120, 196, 255],
        },
        {
          top: [186, 178, 255],
          mid: [236, 186, 242],
          bottom: [255, 196, 214],
          orb: [255, 240, 248],
          accent: [246, 146, 206],
        },
        {
          top: [250, 174, 206],
          mid: [254, 196, 188],
          bottom: [255, 226, 194],
          orb: [255, 248, 234],
          accent: [255, 178, 146],
        },
        {
          top: [232, 134, 178],
          mid: [202, 148, 232],
          bottom: [146, 186, 248],
          orb: [255, 242, 218],
          accent: [255, 212, 132],
        },
      ],
      startTileNormal: ['#7ac2ff', '#a8b5ff', '#f39ac9'],
      startTileSpeed: ['#ffad97', '#f58bbf', '#c09bff'],
      holdRibbon: ['#82ccff', '#c9a6ff', '#f799cc'],
      holdHeadGlow: 'rgba(244, 152, 206, 0.85)',
      laneDivider: 'rgba(255, 255, 255, 0.52)',
      hitTint: ['rgba(255, 255, 255, 0.56)', 'rgba(248, 196, 228, 0.32)'],
      particleColors: ['#ffffff', '#bde4ff', '#ffc4e1', '#e4d4ff', '#ffe8f5'],
    },
  },
  {
    id: 'orange-green',
    name: '橙绿物语',
    subtitle: '暖杏蜜桃 · 清新青柠',
    swatchGradient: 'linear-gradient(135deg, #ffbe8f 0%, #f9e6a8 50%, #96e6bd 100%)',
    cssVars: {
      '--skin-viewport-bg':
        'radial-gradient(circle at 18% 16%, rgba(255, 198, 150, 0.72), transparent 52%), radial-gradient(circle at 82% 84%, rgba(154, 232, 192, 0.72), transparent 54%), linear-gradient(145deg, #ffd3b0 0%, #f8ecc0 50%, #bdeed5 100%)',
      '--skin-stage-bg':
        'linear-gradient(180deg, #ffc496 0%, #f7e9b5 48%, #9de4c1 100%)',
      '--skin-primary-start': '#ff9f68',
      '--skin-primary-end': '#52c79a',
      '--skin-primary-shadow': '#399e77',
      '--skin-primary-glow': 'rgba(82, 199, 154, 0.38)',
      '--skin-accent': '#e5874c',
      '--skin-accent-strong': '#2f9e73',
      '--skin-accent-soft': 'rgba(154, 232, 192, 0.22)',
      '--skin-accent-border': 'rgba(240, 168, 114, 0.34)',
      '--skin-card-stripe': 'linear-gradient(180deg, #ffaa75 0%, #6ed4ab 100%)',
      '--skin-speed-start': '#ff9d5c',
      '--skin-speed-end': '#f57c51',
      '--skin-speed-shadow': '#c95c38',
      '--skin-header-text': '#344136',
      '--skin-header-sub': 'rgba(52, 65, 54, 0.68)',
      '--skin-glass-bg': 'rgba(255, 255, 255, 0.56)',
      '--skin-glass-border': 'rgba(255, 255, 255, 0.78)',
      '--skin-score-shadow': 'rgba(116, 108, 72, 0.42)',
    },
    canvas: {
      normalPhases: [
        {
          top: [255, 196, 150],
          mid: [248, 234, 184],
          bottom: [162, 230, 196],
          orb: [255, 252, 240],
          accent: [110, 212, 168],
        },
        {
          top: [255, 206, 162],
          mid: [224, 240, 184],
          bottom: [148, 224, 198],
          orb: [252, 255, 244],
          accent: [255, 168, 112],
        },
        {
          top: [168, 230, 196],
          mid: [236, 238, 184],
          bottom: [255, 194, 152],
          orb: [255, 250, 236],
          accent: [250, 166, 110],
        },
        {
          top: [232, 166, 126],
          mid: [212, 206, 148],
          bottom: [122, 198, 168],
          orb: [255, 246, 220],
          accent: [255, 210, 128],
        },
      ],
      speedTestPhases: [
        {
          top: [255, 196, 148],
          mid: [248, 232, 182],
          bottom: [158, 228, 194],
          orb: [255, 252, 240],
          accent: [255, 164, 104],
        },
        {
          top: [255, 182, 132],
          mid: [254, 214, 160],
          bottom: [176, 232, 186],
          orb: [255, 250, 232],
          accent: [108, 212, 164],
        },
        {
          top: [252, 162, 124],
          mid: [255, 196, 142],
          bottom: [246, 228, 168],
          orb: [255, 248, 224],
          accent: [255, 148, 96],
        },
        {
          top: [230, 134, 112],
          mid: [244, 176, 124],
          bottom: [134, 206, 168],
          orb: [255, 244, 214],
          accent: [255, 212, 118],
        },
      ],
      startTileNormal: ['#ffaa73', '#96d9a8', '#52c79a'],
      startTileSpeed: ['#ff9c63', '#f58458', '#68cc9e'],
      holdRibbon: ['#ffaf7a', '#f5d98a', '#68d4a6'],
      holdHeadGlow: 'rgba(104, 212, 166, 0.85)',
      laneDivider: 'rgba(255, 255, 255, 0.54)',
      hitTint: ['rgba(255, 255, 255, 0.56)', 'rgba(168, 238, 204, 0.34)'],
      particleColors: ['#ffffff', '#ffd3b0', '#b8f2d4', '#fff0b8', '#ffbfa0'],
    },
  },
  {
    id: 'lavender-mint',
    name: '香芋薄荷',
    subtitle: '轻紫丁香 · 清透薄荷',
    swatchGradient: 'linear-gradient(135deg, #c6b6ff 0%, #d2e4ff 52%, #9eeede 100%)',
    cssVars: {
      '--skin-viewport-bg':
        'radial-gradient(circle at 18% 15%, rgba(198, 182, 255, 0.72), transparent 52%), radial-gradient(circle at 82% 85%, rgba(154, 238, 224, 0.7), transparent 54%), linear-gradient(145deg, #d5c9ff 0%, #dcebff 50%, #bcf3e8 100%)',
      '--skin-stage-bg':
        'linear-gradient(180deg, #c4b5ff 0%, #cfe4ff 48%, #9eece0 100%)',
      '--skin-primary-start': '#9d8df8',
      '--skin-primary-end': '#4ecdc4',
      '--skin-primary-shadow': '#37a69e',
      '--skin-primary-glow': 'rgba(126, 152, 236, 0.38)',
      '--skin-accent': '#8373e8',
      '--skin-accent-strong': '#2ea89f',
      '--skin-accent-soft': 'rgba(182, 170, 252, 0.2)',
      '--skin-accent-border': 'rgba(148, 156, 240, 0.34)',
      '--skin-card-stripe': 'linear-gradient(180deg, #a999ff 0%, #5fd8cd 100%)',
      '--skin-speed-start': '#a78bfa',
      '--skin-speed-end': '#38bdf8',
      '--skin-speed-shadow': '#258fc2',
      '--skin-header-text': '#2c3354',
      '--skin-header-sub': 'rgba(44, 51, 84, 0.68)',
      '--skin-glass-bg': 'rgba(255, 255, 255, 0.56)',
      '--skin-glass-border': 'rgba(255, 255, 255, 0.78)',
      '--skin-score-shadow': 'rgba(94, 92, 162, 0.44)',
    },
    canvas: {
      normalPhases: [
        {
          top: [196, 181, 255],
          mid: [208, 228, 255],
          bottom: [158, 236, 224],
          orb: [248, 248, 255],
          accent: [158, 146, 252],
        },
        {
          top: [176, 192, 255],
          mid: [192, 232, 248],
          bottom: [168, 240, 214],
          orb: [244, 255, 252],
          accent: [98, 216, 206],
        },
        {
          top: [212, 178, 252],
          mid: [232, 198, 248],
          bottom: [172, 228, 242],
          orb: [252, 246, 255],
          accent: [196, 148, 252],
        },
        {
          top: [134, 144, 224],
          mid: [162, 188, 234],
          bottom: [128, 216, 204],
          orb: [244, 252, 255],
          accent: [250, 218, 148],
        },
      ],
      speedTestPhases: [
        {
          top: [194, 180, 255],
          mid: [204, 228, 255],
          bottom: [152, 236, 222],
          orb: [248, 250, 255],
          accent: [152, 142, 252],
        },
        {
          top: [170, 164, 252],
          mid: [212, 188, 252],
          bottom: [156, 228, 238],
          orb: [248, 246, 255],
          accent: [110, 218, 226],
        },
        {
          top: [216, 166, 246],
          mid: [242, 188, 224],
          bottom: [176, 230, 232],
          orb: [255, 246, 252],
          accent: [238, 152, 216],
        },
        {
          top: [148, 134, 222],
          mid: [198, 154, 232],
          bottom: [126, 214, 210],
          orb: [252, 248, 232],
          accent: [255, 214, 134],
        },
      ],
      startTileNormal: ['#9f8ff8', '#78bce8', '#4ecdc4'],
      startTileSpeed: ['#a78bfa', '#67b8f6', '#45d0c4'],
      holdRibbon: ['#a898ff', '#7ed4f6', '#5de0d0'],
      holdHeadGlow: 'rgba(93, 224, 208, 0.85)',
      laneDivider: 'rgba(255, 255, 255, 0.54)',
      hitTint: ['rgba(255, 255, 255, 0.56)', 'rgba(176, 236, 234, 0.34)'],
      particleColors: ['#ffffff', '#d9d0ff', '#b2f5ec', '#cce4ff', '#eedcff'],
    },
  },
  {
    id: 'peach-cream',
    name: '蜜桃奶霜',
    subtitle: '柔粉蜜桃 · 暖光奶油',
    swatchGradient: 'linear-gradient(135deg, #ffb4c8 0%, #ffd0b5 52%, #ffeab8 100%)',
    cssVars: {
      '--skin-viewport-bg':
        'radial-gradient(circle at 20% 15%, rgba(255, 180, 200, 0.72), transparent 52%), radial-gradient(circle at 82% 85%, rgba(255, 228, 176, 0.74), transparent 54%), linear-gradient(145deg, #ffc8d7 0%, #ffe0cb 50%, #fff0ca 100%)',
      '--skin-stage-bg':
        'linear-gradient(180deg, #ffb6c9 0%, #ffd4ba 48%, #ffebb8 100%)',
      '--skin-primary-start': '#ff8fa8',
      '--skin-primary-end': '#f6b17a',
      '--skin-primary-shadow': '#cc8052',
      '--skin-primary-glow': 'rgba(255, 146, 168, 0.38)',
      '--skin-accent': '#e87893',
      '--skin-accent-strong': '#d9814c',
      '--skin-accent-soft': 'rgba(255, 186, 200, 0.22)',
      '--skin-accent-border': 'rgba(246, 168, 172, 0.36)',
      '--skin-card-stripe': 'linear-gradient(180deg, #ff99b4 0%, #ffc089 100%)',
      '--skin-speed-start': '#ff8a9e',
      '--skin-speed-end': '#ff9f63',
      '--skin-speed-shadow': '#cc6c44',
      '--skin-header-text': '#4a313a',
      '--skin-header-sub': 'rgba(74, 49, 58, 0.68)',
      '--skin-glass-bg': 'rgba(255, 255, 255, 0.56)',
      '--skin-glass-border': 'rgba(255, 255, 255, 0.78)',
      '--skin-score-shadow': 'rgba(156, 92, 108, 0.42)',
    },
    canvas: {
      normalPhases: [
        {
          top: [255, 184, 204],
          mid: [255, 214, 188],
          bottom: [255, 236, 190],
          orb: [255, 250, 245],
          accent: [255, 154, 178],
        },
        {
          top: [255, 190, 198],
          mid: [255, 204, 208],
          bottom: [255, 232, 196],
          orb: [255, 248, 244],
          accent: [255, 174, 134],
        },
        {
          top: [250, 172, 196],
          mid: [254, 196, 182],
          bottom: [255, 228, 178],
          orb: [255, 246, 236],
          accent: [255, 148, 168],
        },
        {
          top: [228, 144, 168],
          mid: [242, 176, 158],
          bottom: [250, 216, 162],
          orb: [255, 246, 224],
          accent: [255, 208, 136],
        },
      ],
      speedTestPhases: [
        {
          top: [255, 182, 202],
          mid: [255, 212, 186],
          bottom: [255, 236, 188],
          orb: [255, 250, 242],
          accent: [255, 150, 176],
        },
        {
          top: [255, 168, 186],
          mid: [255, 198, 172],
          bottom: [255, 228, 174],
          orb: [255, 248, 236],
          accent: [255, 162, 122],
        },
        {
          top: [248, 150, 174],
          mid: [254, 184, 156],
          bottom: [255, 220, 164],
          orb: [255, 246, 228],
          accent: [255, 136, 156],
        },
        {
          top: [226, 126, 152],
          mid: [238, 156, 142],
          bottom: [246, 204, 146],
          orb: [255, 242, 214],
          accent: [255, 204, 122],
        },
      ],
      startTileNormal: ['#ff92ad', '#ffa89e', '#f7b884'],
      startTileSpeed: ['#ff88a0', '#ff9878', '#f7b66e'],
      holdRibbon: ['#ff99b4', '#ffba98', '#ffd88e'],
      holdHeadGlow: 'rgba(255, 166, 178, 0.85)',
      laneDivider: 'rgba(255, 255, 255, 0.55)',
      hitTint: ['rgba(255, 255, 255, 0.58)', 'rgba(255, 214, 196, 0.36)'],
      particleColors: ['#ffffff', '#ffc6d5', '#ffdec2', '#fff0bf', '#ffb5c8'],
    },
  },
  {
    id: 'classic-sky',
    name: '柔蓝晴空',
    subtitle: '清透微风 · 经典柔化',
    swatchGradient: 'linear-gradient(135deg, #8fd3ff 0%, #b8e3ff 52%, #dff4ff 100%)',
    cssVars: {
      '--skin-viewport-bg':
        'radial-gradient(circle at 20% 15%, rgba(148, 214, 255, 0.72), transparent 52%), radial-gradient(circle at 82% 85%, rgba(196, 234, 255, 0.72), transparent 54%), linear-gradient(145deg, #a8dcff 0%, #cdeaff 50%, #e6f6ff 100%)',
      '--skin-stage-bg':
        'linear-gradient(180deg, #8ed2ff 0%, #bce4ff 50%, #e0f4ff 100%)',
      '--skin-primary-start': '#5cbcff',
      '--skin-primary-end': '#4d92f2',
      '--skin-primary-shadow': '#326fc4',
      '--skin-primary-glow': 'rgba(77, 146, 242, 0.36)',
      '--skin-accent': '#4a9af0',
      '--skin-accent-strong': '#2f78d6',
      '--skin-accent-soft': 'rgba(130, 198, 255, 0.2)',
      '--skin-accent-border': 'rgba(114, 186, 248, 0.34)',
      '--skin-card-stripe': 'linear-gradient(180deg, #6ec4ff 0%, #5898f5 100%)',
      '--skin-speed-start': '#ffb36b',
      '--skin-speed-end': '#ff8652',
      '--skin-speed-shadow': '#cc6134',
      '--skin-header-text': '#1f3b5c',
      '--skin-header-sub': 'rgba(31, 59, 92, 0.68)',
      '--skin-glass-bg': 'rgba(255, 255, 255, 0.56)',
      '--skin-glass-border': 'rgba(255, 255, 255, 0.8)',
      '--skin-score-shadow': 'rgba(62, 112, 168, 0.42)',
    },
    canvas: {
      normalPhases: [
        {
          top: [142, 210, 255],
          mid: [188, 228, 255],
          bottom: [226, 245, 255],
          orb: [255, 255, 255],
          accent: [108, 194, 255],
        },
        {
          top: [158, 194, 255],
          mid: [200, 218, 255],
          bottom: [232, 238, 255],
          orb: [252, 252, 255],
          accent: [142, 174, 252],
        },
        {
          top: [176, 206, 255],
          mid: [216, 214, 252],
          bottom: [244, 224, 242],
          orb: [255, 250, 255],
          accent: [198, 168, 246],
        },
        {
          top: [116, 166, 232],
          mid: [164, 198, 244],
          bottom: [224, 234, 252],
          orb: [255, 248, 228],
          accent: [252, 214, 140],
        },
      ],
      speedTestPhases: [
        {
          top: [140, 210, 255],
          mid: [186, 228, 255],
          bottom: [224, 244, 255],
          orb: [255, 255, 255],
          accent: [104, 192, 255],
        },
        {
          top: [148, 188, 255],
          mid: [194, 212, 255],
          bottom: [226, 234, 255],
          orb: [252, 254, 255],
          accent: [134, 168, 252],
        },
        {
          top: [176, 186, 252],
          mid: [218, 204, 248],
          bottom: [246, 224, 222],
          orb: [255, 250, 244],
          accent: [248, 182, 146],
        },
        {
          top: [122, 162, 228],
          mid: [176, 182, 236],
          bottom: [236, 212, 196],
          orb: [255, 246, 222],
          accent: [255, 210, 128],
        },
      ],
      startTileNormal: ['#6cc4ff', '#5ba5f7', '#4a88e8'],
      startTileSpeed: ['#ffad6b', '#ff8c5a', '#5aa8f7'],
      holdRibbon: ['#72caff', '#5ca6f8', '#8ad8ff'],
      holdHeadGlow: 'rgba(114, 202, 255, 0.85)',
      laneDivider: 'rgba(255, 255, 255, 0.56)',
      hitTint: ['rgba(255, 255, 255, 0.58)', 'rgba(176, 226, 255, 0.36)'],
      particleColors: ['#ffffff', '#bde6ff', '#d8f0ff', '#a8d8ff', '#e8f6ff'],
    },
  },
];

export function getSkinTheme(id: string | null | undefined): SkinTheme {
  return SKIN_THEMES.find((s) => s.id === id) ?? SKIN_THEMES[0];
}
