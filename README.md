# 🎹 Genshin-Pianotiles · 钢琴块 2（跨端柔系版）

一款参考 **钢琴块 2（Piano Tiles 2）** 极简页面结构与手感体验打造的 **Web 网页端 + App 移动端（Capacitor 原生封装 / PWA）** 跨端钢琴节奏游戏。

内置 **独立算法模块 `src/algorithms/`**（曲目节奏切分与无重叠网格、四轨随机化无碰撞分配、基于歌曲 BPM 节奏的动态速率推导）、**离线 Web Audio 大钢琴合成器**、**5 套自选柔系皮肤（默认蓝粉柔梦）**、**严格防跨点判定**、**三星 → 三冠 → ∞ 无尽三阶段机制** 与 **无尽模式手速测试**，并收录 **「纯音乐」** 与 **「原神七国」** 双歌单共计 **30 关完整可玩曲目**。

---

## ✨ 核心特性

- **🌸 极简钢琴块 2 视觉 & 5 套柔系皮肤**
  - 默认 **蓝粉柔梦（晴空浅蓝 × 樱花粉）** 柔系水彩配色，内置 **橙绿物语 / 香芋薄荷 / 蜜桃奶霜 / 柔蓝晴空** 共 5 套皮肤。
  - 纯白极简曲目卡片（左侧关卡编号色块 + 曲名/作者 + 单行三星或三冠 + 试听/开始）+ 底部极简三栏导航（`音乐` / `挑战` / `设置`）。
- **🧠 独立节奏与分配算法（`src/algorithms/`）**
  - 完全依据曲目真实 `BPM` 与乐谱节奏切分，自动生成短块、长块与双键和弦，**从数学上杜绝相邻音块纵向错位重叠**，并实现每局实时随机四轨且相邻异轨。
- **🎯 严格防跨点（顺序判定）**
  - 还原钢琴块 2 核心手感：只能按时间顺序击打当前最靠前的未击打音块（同拍双键可同时或任意先后击打），跨过前块去点后方高处音块会直接判错。
- **🌟 三星 → 三冠 → ∞ 无尽 + 无尽手速测试**
  - 第 1 轮按歌曲原生节奏（`1.00×`）演奏并渐进至三星；第 2–4 轮进入三冠加速；达成三星三冠后自动衔接 **∞ 无尽模式** 持续提速。
  - 底部 `挑战` 栏提供独立 **无尽手速测试**，可自选任意曲目挑战实时 `块/秒` 峰值与手速段位勋章。
- **🎹 纯离线 Web Audio 大钢琴引擎**
  - [pianoEngine.ts](src/audio/pianoEngine.ts) 采用低/中/高音区谐波波形、微失谐双弦共鸣、琴槌击弦瞬态、动态压缩与立体声大厅混响，无需外链音频 100% 离线实时演奏，支持选曲页一键试听。

---

## 🧠 核心算法设计（`src/algorithms/`）

本项目将谱面生成、轨道分配与节奏速率控制完全抽离至独立目录 [src/algorithms/](src/algorithms/)，形成清晰的三阶段处理管线：

```text
纯音乐乐谱 RawMusicEvent[] (拍点 beat, 时值 duration, 音高 pitch, 伴奏, 乐句)
   │
   ▼  [Stage 1] src/algorithms/rhythmSegmenter.ts
   │  曲目节奏切分与无重叠网格算法（拍点量化 → 推导基元步长 gridUnit → 长/短/双键分类）
   │
   ▼  [Stage 2] src/algorithms/laneAllocator.ts
   │  四轨随机化无碰撞分配算法（相邻异轨 + 长块锁轨 + 双键配对 + 每局动态随机化）
   │
   ▼  [Stage 3] src/algorithms/tempoEngine.ts
   │  基于曲目节奏的动态速率推导算法（由 BPM + gridUnit + 音符密度自然推导，不强制硬编码速度）
   │
   ▼  [Runtime] src/engine/GameEngine.ts
      严格顺序防跨点判定（earliestBeat 校验）+ 60/120fps Canvas 渲染
```

### 1. 曲目节奏切分与无重叠网格算法 — [`src/algorithms/rhythmSegmenter.ts`](src/algorithms/rhythmSegmenter.ts)

- **解决什么问题**：若乐谱中既有 1.0 拍八分音符、又有 0.5 拍十六分音符（如前奏/高潮快跑动），直接把所有短块高度设为 1.0 会导致 0.5 拍间隔的相邻两块在纵向上发生 **50% 错位重叠**。
- **核心步骤**：
  1. **拍点量化与同拍和弦折叠（`normalizeAndFoldOnsets`）**：按 `gridQuantum = 0.5` 拍量化原始起音，将同一拍的多个音符自动折叠为主旋律 `melodyPitch` + 次和声 `harmonyPitch` + 左手伴奏 `accompaniment`。
  2. **基元节奏网格推导（`inferFundamentalGridUnit`）**：扫描全曲所有正起音间隔 $\text{IOI}_k = \text{beat}_{k+1} - \text{beat}_k$，自动识别最小主导细分步长 $\text{gridUnit} \in \{0.5, 1.0\}$，并将全曲投影至严格递增的整数网格槽位：
     $$\text{gridBeat}_i = \mathrm{round}\!\left(\frac{\text{rawBeat}_i}{\text{gridUnit}}\right), \quad \text{gridIOI}_i = \text{gridBeat}_{i+1} - \text{gridBeat}_i \ge 1$$
  3. **长块 / 短块 / 双键自动分类与零重叠不变量**：
     - **长块（`hold`）**：当音符持续时值满足 $\text{rawDur} \ge 1.6$ 且 $\text{rawIOI} \ge 1.5$（或处于乐句结尾 `phraseEnd` 且 $\text{rawDur} \ge 1.45$），且 $\text{gridIOI} \ge 2$ 时，自动切分为长块；其视觉长度被严格约束为：
       $$\text{durationGrid} = \min\!\left(\text{gridIOI}_i,\; \mathrm{clamp}\!\left(\frac{\text{rawDur}}{\text{gridUnit}},\; 2.0,\; 4.0\right)\right)$$
     - **双键（`double`）**：当重拍强调 `emphasis = true`、存在次和声 `harmonyPitch`、且前后间隔充足（$\text{rawIOI} \ge 0.75$）且不与上一拍双键连续时，生成同拍双键和弦（高度 `1.0`）。
     - **短块（`single`）**：其余旋律音符统一切分为标准短块（高度 `1.0`）。
  - **严格数学保证**：全曲任意相邻两拍恒满足 $\text{gridBeat}_i + \text{durationGrid}_i \le \text{gridBeat}_{i+1}$，实现 **30 首歌全部 0 纵向错位重叠**，且慢段落自然留白、快段落头尾相接，完全保留原曲节奏比例。

### 2. 四轨随机化无碰撞分配算法 — [`src/algorithms/laneAllocator.ts`](src/algorithms/laneAllocator.ts)

- **核心约束**：
  1. **相邻异轨**：当前拍音块轨道必须与上一拍不同（$\text{lane}_i \notin \text{prevLanes}$）。
  2. **长块锁轨**：维护四轨占用时间窗 `laneBusyUntil[0..3]`，长块未结束前绝不在同轨生成新块。
  3. **双键随机配对**：从 6 种双轨组合 `{[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]}` 中优先随机选择避开上一拍轨道且不与上一次双键重复的组合。
  4. **循环首尾安全**：确保尾拍轨道不与下一轮首拍轨道重叠或连击。
- **双模式实现**：
  - `allocateChartLanes`：采用确定性 Mulberry32 伪随机种子生成静态谱面与四轨统计；
  - `DynamicLaneAllocator`：供 `GameEngine` 在每次开局、重玩及无尽新循环中调用 `Math.random()` 实时随机分配四轨，每局手感自然多变。

### 3. 基于曲目节奏的动态速率推导算法 — [`src/algorithms/tempoEngine.ts`](src/algorithms/tempoEngine.ts)

- **核心理念**：不人为强制硬编码每关速度，而是由歌曲自身的 **真实 BPM**、**网格步长 `gridUnit`** 与 **平均音符密度 $\rho = \text{notesPerScoreBeat}$** 自动推导：
  $$\text{naturalScoreBps} = \frac{(\text{BPM} / 60) \times 2}{\max(1,\; \rho^{0.65})}, \quad \text{naturalGridBps} = \frac{\text{naturalScoreBps}}{\text{gridUnit}}$$
  $$\text{naturalNotesPerSec} = \text{naturalScoreBps} \times \rho$$
- **三阶段自然提速倍率（`evaluateTempoAtProgress`）**：设连续循环进度 $u = \text{elapsedGridBeats} / \text{totalGridBeats}$：
  - **三星闯关（$0 \le u \le 1$）**：以 `1.00×` 原曲自然节奏起步，平滑渐强至 `1.14× ~ 1.24×`（抒情慢曲增幅略宽、高 BPM 快曲增幅更克制）；
  - **三冠挑战（$1 < u \le 4$）**：平滑爬升至 `1.48× ~ 1.64×`；
  - **∞ 无尽模式（$u > 4$）**：达成三星三冠后每轮持续叠加 `+0.11× ~ +0.14×`（上限 `2.60×`）。
- 选曲页试听播放器 `pianoEngine.startPreview` 与关卡第 1 轮共用 `naturalGridBps`，保证试听与开局演奏完全同速。

### 4. 严格防跨点顺序判定 — [`src/engine/GameEngine.ts`](src/engine/GameEngine.ts)

- 每次触控、鼠标点击或键盘按下时，实时计算屏幕上所有 `active` 音块的最小拍点 `earliestBeat`：
  - 仅允许击打满足 $|\text{tile.beat} - \text{earliestBeat}| \le 0.02$ 的最靠前音块（兼顾同拍双键可同时或任意先后点击）；
  - 若目标轨道不存在该最靠前音块（即便该轨道更高处已有后续黑块），直接判定为错块失败，彻底杜绝跨块抢点。

---

## 🎵 双歌单 · 共 30 关精选曲目

> 所有关卡按曲目自身难易度与原生节奏流速自然递增排列，第 1 轮完全按各自 BPM 原速起步。

### 歌单 1：纯音乐（第 1 关 ~ 第 15 关）
| 关卡 | 曲目 | 作曲 / 出处 | BPM | 原生节奏均值（块/秒） |
| :---: | :--- | :--- | :---: | :---: |
| 第 1 关 | Gymnopédie No. 1（裸体歌舞第一号） | Erik Satie | 72 | `1.86` |
| 第 2 关 | Clair de Lune（月光） | Debussy | 74 | `2.14` |
| 第 3 关 | Carrying You（天空之城） | 久石让 | 82 | `2.41` |
| 第 4 关 | Moonlight Sonata（月光奏鸣曲） | Beethoven | 76 | `2.60` |
| 第 5 关 | Always With Me（永远同在） | 木村弓 · 千与千寻 | 96 | `3.36` |
| 第 6 关 | Kiss The Rain（雨的印记） | Yiruma | 76 | `2.55` |
| 第 7 关 | Nocturne Op.9 No.2（降E大调夜曲） | Chopin | 80 | `2.69` |
| 第 8 关 | River Flows In You（你的心河） | Yiruma | 80 | `2.71` |
| 第 9 关 | Canon in D（D大调卡农） | Pachelbel | 84 | `2.95` |
| 第 10 关 | Ballade pour Adeline（水边的阿狄丽娜） | Richard Clayderman | 86 | `3.08` |
| 第 11 关 | Für Elise（致爱丽丝） | Beethoven | 96 | `3.53` |
| 第 12 关 | Summer（菊次郎的夏天） | 久石让 | 112 | `3.98` |
| 第 13 关 | Mariage d'Amour（梦中的婚礼） | Richard Clayderman | 92 | `3.37` |
| 第 14 关 | Flower Dance（花之舞） | DJ Okawari | 104 | `3.84` |
| 第 15 关 | Turkish March（土耳其进行曲） | Mozart | 122 | `4.58` |

### 歌单 2：原神 · 提瓦特七国钢琴巡礼（第 1 关 ~ 第 15 关）
| 关卡 | 曲目 | 地区 | BPM | 原生节奏均值（块/秒） |
| :---: | :--- | :--- | :---: | :---: |
| 第 1 关 | 轻策之夜（Mild Nights of Qingce） | 璃月 · 轻策庄 | 72 | `2.19` |
| 第 2 关 | 梦之咏叹（Genshin Main Theme） | 提瓦特 · 登录主旋律 | 76 | `2.32` |
| 第 3 关 | 皎洁的笑颜（Moonlike Smile） | 蒙德 · 龙脊雪山 | 78 | `2.37` |
| 第 4 关 | 晨曦酒庄（Dawn Winery） | 蒙德 · 晨曦酒庄 | 80 | `2.62` |
| 第 5 关 | 蒲公英的国度（A Day in Mondstadt） | 蒙德 · 风之城 | 84 | `2.72` |
| 第 6 关 | 鹤观的挽歌（Ruu's Melody） | 稻妻 · 阿瑠之歌 | 78 | `2.51` |
| 第 7 关 | 绀田日和（Konda Village） | 稻妻 · 绀田村 | 82 | `2.70` |
| 第 8 关 | 稻妻（Inazuma） | 稻妻 · 永恒群岛 | 82 | `2.79` |
| 第 9 关 | 璃月（Liyue） | 璃月 · 岩港山水 | 84 | `2.85` |
| 第 10 关 | 皎月云间之梦（Moon in One's Cup） | 璃月 · 绝云间 | 84 | `2.85` |
| 第 11 关 | 纳塔（Natlan） | 纳塔 · 炽火之原 | 100 | `3.54` |
| 第 12 关 | 轻涟（La vaguelette） | 枫丹 · 欧庇克歌剧院 | 88 | `3.02` |
| 第 13 关 | 净善的遐想（For Riddles, for Wonders） | 须弥 · 梦之树 | 90 | `3.12` |
| 第 14 关 | 须弥（Sumeru） | 须弥 · 智慧雨林 | 92 | `3.40` |
| 第 15 关 | 白露与黑潮的诗篇（Fontaine Waltz） | 枫丹 · 枫丹廷 | 108 | `3.88` |

---

## 🚀 快速开始

### 网页端运行
```bash
npm install
npm run dev
```
打开浏览器访问 `http://localhost:5173`：
- **桌面端**：鼠标点击 或 键盘 `D / F / J / K`（可在底部「设置」中自定义），`Space` / `Esc` 暂停
- **移动端**：多指触控直接弹奏，支持长按滑条与双键和弦

### 生产构建
```bash
npm run build
npm run preview
```

### 打包为移动端 App（Capacitor / PWA）
```bash
# 1. 原生 Android / iOS App（Capacitor）
npm install @capacitor/android @capacitor/ios
npx cap add android
npx cap add ios
npm run cap:sync
npm run cap:android   # 或 npm run cap:ios

# 2. 离线 PWA App
# 部署 dist/ 至 HTTPS 站点，在手机浏览器选择「添加到主屏幕」即可全屏离线运行
```

---

## 📁 项目结构

```text
├── public/
│   ├── manifest.webmanifest       # PWA 应用清单
│   ├── sw.js                      # 离线缓存 Service Worker
│   └── icons/icon.svg             # 应用图标
├── src/
│   ├── algorithms/                # 🧠 独立核心算法目录
│   │   ├── rhythmSegmenter.ts     # 曲目节奏切分与无重叠网格算法
│   │   ├── laneAllocator.ts       # 四轨随机化无碰撞分配算法（静态 + 每局动态）
│   │   ├── tempoEngine.ts         # 基于 BPM 与音符密度的动态速率推导算法
│   │   └── index.ts               # 统一算法管线入口
│   ├── audio/
│   │   └── pianoEngine.ts         # Web Audio 离线大钢琴合成器 & 音效
│   ├── engine/
│   │   ├── GameEngine.ts          # 60/120fps 核心引擎（防跨点/三星/三冠/无尽/测速）
│   │   └── PianoTilesRenderer.ts  # 钢琴块2 Canvas 渲染器（长短块/粒子/皮肤联动）
│   ├── songs/
│   │   ├── playlists.ts           # 纯音乐 & 原神双歌单元数据
│   │   ├── riverFlowsInYou.ts     # 《River Flows In You》乐谱
│   │   ├── pureMusicSongs.ts      # 纯音乐歌单（第 1 批）
│   │   ├── pureMusicWave2.ts      # 纯音乐歌单（第 2 批，合计 15 关）
│   │   ├── genshinSongs.ts        # 原神七国歌单（第 1 批）
│   │   ├── genshinWave2.ts        # 原神七国歌单（第 2 批，合计 15 关）
│   │   └── index.ts               # 曲库聚合、节奏模型推导与关卡排序
│   ├── theme/
│   │   └── skins.ts               # 5 套柔系皮肤色板（UI CSS 变量 + Canvas 主题）
│   ├── components/
│   │   ├── SongSelectScreen.tsx   # 极简钢琴块2选曲、歌单切换、挑战与底栏
│   │   ├── SettingsModal.tsx      # 关卡外部全局设置（5套皮肤 + 4轨改键）
│   │   ├── GameScreen.tsx         # 关卡内极简 HUD（进度条/实时块每秒/暂停）
│   │   └── ResultModal.tsx        # 三星三冠结算 & 无尽手速测试段位报告
│   ├── utils/
│   │   ├── storage.ts             # 最高分/星冠/手速/皮肤/键位本地持久化
│   │   └── nativeBridge.ts        # Capacitor 状态栏 & 震动反馈桥接
│   └── styles/
│       └── global.css             # 极简柔系跨端响应式样式
├── capacitor.config.ts            # Capacitor 打包配置
└── vite.config.ts                 # Vite 构建配置
```
