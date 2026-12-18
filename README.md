# 🎹 Genshin-Pianotiles · 钢琴块 2（跨端柔系版）

一款参考 **钢琴块 2（Piano Tiles 2）** 极简页面结构与手感体验打造的 **Web 网页端 + App 移动端（Capacitor 原生封装 / PWA）** 跨端钢琴节奏游戏。

内置 **独立算法模块 `src/algorithms/`**（乐句归并无重叠网格、四轨随机化无碰撞分配、声学和声净音、等比例动态速率与三遍星冠节奏引擎）、**离线复音转谱与节奏选点（`scripts/process_audio_and_extract.py`）**、**双音频引擎（原曲原声直放 / 离线大钢琴合成）**、**5 套自选柔系皮肤（默认蓝粉柔梦）**、**严格防跨点判定**、**PC 全键盘操作** 与 **无尽模式手速测试**，收录 **「纯音乐（18 关真实音源）」** 与 **「原神七国（15 关）」** 双歌单共计 **33 关完整可玩曲目**。

---

## ✨ 核心特性

- **🌸 极简钢琴块 2 视觉 & 5 套柔系皮肤**
  - 默认 **蓝粉柔梦（晴空浅蓝 × 樱花粉）** 柔系水彩配色，内置 **橙绿物语 / 香芋薄荷 / 蜜桃奶霜 / 柔蓝晴空** 共 5 套皮肤。
  - 纯白极简曲目卡片（左侧关卡徽章在达成 **3★ 或皇冠** 时自动标金 + 曲名/作者 + 星冠进度 + 试听/开始）+ 底部极简三栏导航（`音乐` / `挑战` / `设置`）。
- **🎵 双音频模式（原曲音频直放 / 算法钢琴合成）**
  - **原曲音频模式（默认）**：[originalAudioEngine.ts](src/audio/originalAudioEngine.ts) + [audioStorage.ts](src/utils/audioStorage.ts) 直接播放 [public/audio/pure-music/](public/audio/pure-music/) 中 18 首 192 kbps MP3。第 1 遍严格锁定 **`1.00×` 原速**（彻底消除浏览器逐帧变速引起的 WSOLA 变调/发飘），仅在循环换圈边界阶梯提速（`1.00× → 1.12× → 1.24× → +0.10×/圈`）；同时支持在「设置」中导入本地音频（IndexedDB 持久化）或绑定直链，无原曲曲目自动平滑回退钢琴合成。
  - **算法模式（钢琴合成）**：通过 [process_audio_and_extract.py](scripts/process_audio_and_extract.py) 从 MP3 提取带有时长和力度的多声部谱面，交由 [pianoEngine.ts](src/audio/pianoEngine.ts)（A4=440Hz 纯音乐会音准、智能延音踏板换弦、大厅混响）100% 离线实时演奏。
- **🌟 还原钢琴块 2 三遍星冠机制 + ∞ 无尽手速测试**
  - **第 1 遍（0–3★）** → **第 2 遍（0–2♛，第 1 冠点与第 1 星点完全一致）** → **第 3 遍（2–3♛）** → **第 4 遍起无缝进入 ∞ 无尽模式** 持续提速。
  - 拿星/拿冠时仅在顶部进度条播放光效动画，**谱面全程连续不断档**。
  - 底部 `挑战` 栏提供独立 **无尽手速测试**，可自选任意曲目挑战实时 `块/秒` 峰值与手速段位勋章。
- **🎯 严格防跨点（顺序判定）**
  - 还原钢琴块 2 核心手感：只能按时间顺序击打当前最靠前的未击打音块（同拍双键可同时或任意先后击打），跨过前块点击上方音块直接判错。
- **⌨️ PC 全键盘免鼠标操作**
  - 选曲（`↑↓ / WS`、`←→ / Tab`、`Enter`、`P / Space`、`1/2/3`）、游玩（自定义 4 键，默认 `D F J K`）、暂停（`Space / R / Q`）、结算（`Enter / R / Esc / T`）与设置换肤（`1~5 / Esc`）全流程支持键盘操作。

---

## 🧠 核心算法设计（`src/algorithms/` & `scripts/`）

本项目将音频特征提取、谱面切分、轨道分配、和声净音与速率控制完全模块化：

```text
真实 MP3 音源 (public/audio/pure-music/1.*.mp3 .. 18.*.mp3)
   │
   ▼  scripts/process_audio_and_extract.py + scripts/transcription.py
   │  Basic Pitch 识别复音 → 原始波形校准起音 → 频谱复核 → 记录音高、时间、力度与时长
   │
   ▼  src/algorithms/recordingSegmenter.ts
   │  从完整谱面选择玩家击打的拍点，把其余音符带时间差地归入前一块
   │
   ▼  src/algorithms/laneAllocator.ts
   │  四轨分配、长块锁轨、双键配对
   │
   ▼  src/engine/GameEngine.ts
      原声随音频时钟播放，合成模式随击打播放。普通模式下录音谱首遍均为 1.00×
```

### 0. 录音转谱和落块

- [transcription.py](scripts/transcription.py) 用 22,050 Hz 单声道波形和 256 采样点的帧间隔推理。相邻窗口保留中间 128 帧，按样本位置拼接，避免长曲累积偏移。结合起音概率、持续发声和起音前后的基频增量筛除弱泛音与踏板残响。
- 每次起音存为 `[毫秒时间, [MIDI 音高, 力度百分比, 时长毫秒], ...]`。第一个音为选定的主要声部。保留同拍的其他声部，遇到同音连击时截短前一个音。
- [recordingSegmenter.ts](src/algorithms/recordingSegmenter.ts) 用动态规划选择间距足够的强拍，优先保留乐句开头。快速经过音用 `delayBeats` 记录相对拍点，延音用 `durationBeats` 记录。双键只拆分起始和弦，后续连奏只触发一次。
- 录音谱直接使用提取的声部，手写谱继续经过下述乐句归并和和声处理。钢琴合成只重奏提取到的音符，原录音中的弦乐、打击乐和环境声不会完整保留。

### 1. 曲目节奏切分与乐句归并算法 — [`src/algorithms/rhythmSegmenter.ts`](src/algorithms/rhythmSegmenter.ts)

- **以原曲美感为主，不强行一音塞一块**：
  1. **拍点量化与同拍和弦折叠**：支持手写乐谱 `0.5` 拍量化，自动整合主旋律、次和声与伴奏。
  2. **快速装饰音 / 十六分乐句归并**：间距小于 `1.0` 拍的快速经过音不强行压成半高小方块，而是自动归并到前一个主拍音块并记录相对延迟 `delayBeats`，点下单个修长黑块即可顺滑连奏。
  3. **零重叠与统一视觉比例不变量**：所有短块与双键恒保持标准 `1.0` 高度，长块严格 `<= ioi`，全曲满足 $\text{beat}_i + \text{durationBeats}_i \le \text{beat}_{i+1}$。

### 2. 四轨随机化无碰撞分配算法 — [`src/algorithms/laneAllocator.ts`](src/algorithms/laneAllocator.ts)

- **相邻异轨**：当前拍轨道严格避开上一拍轨道（$\text{lane}_i \notin \text{prevLanes}$）。
- **长块锁轨**：维护 `laneBusyUntil[0..3]`，长块未结束前绝不在同轨生成新块。
- **双键对称配对**：同拍双键严格限定为 **`1+3 轨 ([0, 2])`** 或 **`2+4 轨 ([1, 3])`** 两种双手舒适组合，且不连续重复同组合。
- **双模式分配**：静态谱面采用 Mulberry32 确定性种子；实际开局/重玩/无尽新循环由 `DynamicLaneAllocator` 通过 `Math.random()` 实时随机生成。

### 3. 声学音准校正与和声净音算法 — [`src/algorithms/harmonicTuner.ts`](src/algorithms/harmonicTuner.ts) & [`pianoEngine.ts`](src/audio/pianoEngine.ts)

- **逐 `delayBeats` 切片和声净音**：保留最高声部主旋律不变，按每个时间切片独立消除小二度（1 半音）/ 近距大七度（11 半音）/ 小九度（13 半音）摩擦，并执行低于 C3 的低音界限（间距 $\ge 5$ 半音）。
- **纯音乐会级钢琴合成**：A4 = 440.00 Hz 十二平均律、`±0.35 音分` 对称双弦微失谐、纯正 `2.0000×` 八度谐波、低音换和弦自动抬踏板（110ms 释放）与同音连击 45ms 阻尼衰减。

### 4. 三遍星冠与动态速率推导引擎 — [`src/algorithms/tempoEngine.ts`](src/algorithms/tempoEngine.ts)

设连续循环进度 $u = \text{elapsedGridBeats} / \text{totalGridBeats}$：

| 阶段 | 循环进度 $u$ | 里程碑点 | 原声与录音转谱倍速 | 手写钢琴谱倍速 |
| :--- | :---: | :--- | :---: | :---: |
| **第 1 遍（0–3★）** | $0 \le u \le 1$ | 1★(`1/3`), 2★(`2/3`), 3★(`1.0`) | 锁定纯正 **`1.00×`**（零变调抖动） | `0.80×` 起步等比例渐进至 `1.03×` |
| **第 2 遍（0–2♛）** | $1 < u \le 2$ | 1♛(`1 + 1/3`, 与 1★ 同点), 2♛(`2.0`) | 换圈阶梯提速至 **`1.12×`** | 等比例平滑爬升 |
| **第 3 遍（2–3♛）** | $2 < u \le 3$ | 3♛(`3.0` 三冠满贯) | 换圈阶梯提速至 **`1.24×`** | 等比例爬升至 `1.44× ~ 1.56×` |
| **第 4 遍+（∞ 无尽）** | $u > 3$ | 持续提速挑战极限 | 每圈阶梯 **`+0.10×`**（上限 `2.00×`） | 每圈等比例 **`+0.12×`**（上限 `2.50×`） |

### 5. 严格防跨点顺序判定 — [`src/engine/GameEngine.ts`](src/engine/GameEngine.ts)

- 每次击打实时计算所有 `active` 音块的最小拍点 `earliestBeat`，仅允许击打满足 $|\text{tile.beat} - \text{earliestBeat}| \le 0.02$ 的最靠前音块（同拍双键可同时或任意先后点击），跨过前块点击后方音块直接判错。

---

## 🎵 双歌单 · 共 33 关精选曲目

### 歌单 1：纯音乐（第 1 关 ~ 第 18 关 · 内置真实原曲 MP3 + 算法谱面）

> 18 首内置原声使用 MP3，共约 87 MB。第 15 关已按替换后的录音独立转谱。表中的谱面块数按玩家击打次数计算，同拍双键计两块。

| 关卡 | 曲目 | 作曲 / 艺人 | 时长 | BPM | 谱面块数 | 内置音源文件 |
| :---: | :--- | :--- | :---: | :---: | :---: | :--- |
| 第 1 关 | 小星星（Twinkle Twinkle Little Star） | 英国民谣 | 63.6s | 99 | 102 | `1.twinkle-star.mp3` |
| 第 2 关 | 钢琴块之歌（Piano Tiles Theme） | 经典主题曲 | 76.3s | 108 | 136 | `2.piano-tiles-song.mp3` |
| 第 3 关 | 青石巷（Bluestone Alley） | 魏琮霏 | 107.0s | 70 | 181 | `3.qingshixiang.mp3` |
| 第 4 关 | Always With Me（永远同在 · 千与千寻） | 木村弓 | 230.8s | 115 | 453 | `4.always-with-me.mp3` |
| 第 5 关 | Carrying You（天空之城） | 久石让 | 220.5s | 105 | 352 | `5.carrying-you.mp3` |
| 第 6 关 | 欢乐颂（Ode to Joy） | Beethoven · 贝多芬 | 180.9s | 92 | 319 | `6.ode-to-joy.mp3` |
| 第 7 关 | River Flows In You（你的心河） | Yiruma · 李闰珉 | 193.1s | 92 | 358 | `7.river-flows-in-you.mp3` |
| 第 8 关 | Kiss The Rain（雨的印记） | Yiruma · 李闰珉 | 252.1s | 133 | 544 | `8.kiss-the-rain.mp3` |
| 第 9 关 | Canon in D（D大调卡农） | Pachelbel · 帕赫贝尔 | 324.3s | 136 | 661 | `9.canon-in-d.mp3` |
| 第 10 关 | Ballade pour Adeline（水边的阿狄丽娜） | Richard Clayderman | 158.9s | 99 | 355 | `10.ballade-pour-adeline.mp3` |
| 第 11 关 | Für Elise（致爱丽丝） | Beethoven · 贝多芬 | 250.8s | 91 | 626 | `11.fur-elise.mp3` |
| 第 12 关 | Summer（菊次郎的夏天） | 久石让 | 153.1s | 91 | 416 | `12.summer.mp3` |
| 第 13 关 | Mariage d'Amour（梦中的婚礼） | Richard Clayderman | 174.9s | 76 | 410 | `13.mariage-damour.mp3` |
| 第 14 关 | Flower Dance（花之舞） | DJ Okawari | 262.0s | 99 | 795 | `14.flower-dance.mp3` |
| 第 15 关 | Turkish March（土耳其进行曲） | Mozart · 莫扎特 | 190.1s | 85 | 438 | `15.turkish-march.mp3` |
| 第 16 关 | 橘色温度（Orange Temperature） | 治愈纯音乐 | 208.3s | 94 | 562 | `16.orange-temperature.mp3` |
| 第 17 关 | 风居住的街道（The Street Where Wind Lives） | 矶村由纪子 | 280.7s | 74 | 589 | `17.street-where-wind-lives.mp3` |
| 第 18 关 | Snowdreams（雪之梦） | Bandari · 班得瑞 | 288.8s | 69 | 577 | `18.snowdreams.mp3` |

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
- **桌面端**：鼠标点击或键盘 `D / F / J / K`（可在底部「设置」中自定义），`Space` / `Esc` 暂停
- **移动端**：多指触控直接弹奏，支持长按滑条与双键和弦

### 生产构建
```bash
npm run build
npm run preview
```

### 重新运行音频谱面提取管线（可选）
仓库已包含生成的谱面，直接运行游戏和 `npm test` 都无需下载转谱模型。仅重新生成时需要 Python 3.10+ 和可通过命令行调用的 FFmpeg。下面的命令在仓库根目录运行，建议使用虚拟环境。

```bash
python -m pip install numpy scipy onnxruntime
# 只读取 Spotify Basic Pitch 0.4.0 安装包中的 ONNX 权重，脚本会核对 SHA-256
python -m pip download --only-binary=:all: --no-deps basic-pitch==0.4.0 -d .audio-tools
# 读取 public/audio/pure-music/ 中的 MP3，更新 src/songs/extractedPureMusicData.ts
python scripts/process_audio_and_extract.py --extract-only
python -m unittest discover -s scripts
npm test
```

模型文件只保存在本机的 `.audio-tools/` 中。省略 `--extract-only` 会从 `gedan/` 读取原文件（同名 WAV 优先，其次 MP3），裁切首尾后覆盖对应 MP3。游戏内绑定的其他音频只替换播放来源，谱面仍对应生成时使用的版本。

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
│   ├── audio/
│   │   ├── pure-music/                # 18 首裁切标准化后的原曲 MP3（1.twinkle-star.mp3 ~ 18.snowdreams.mp3）
│   │   └── README.md                  # 音频资源清单与自定义导入说明
│   ├── manifest.webmanifest           # PWA 应用清单
│   ├── sw.js                          # 离线缓存 Service Worker
│   └── icons/icon.svg                 # 应用图标
├── scripts/
│   ├── process_audio_and_extract.py   # 音频裁切与谱面生成
│   └── transcription.py               # 复音识别、起音校准与频谱复核
├── src/
│   ├── algorithms/                    # 🧠 独立核心算法目录
│   │   ├── recordingSegmenter.ts      # 录音谱选点与定时连奏
│   │   ├── rhythmSegmenter.ts         # 曲目节奏切分、乐句归并与无重叠网格算法
│   │   ├── laneAllocator.ts           # 四轨随机化无碰撞分配（含 1+3 / 2+4 双键规则）
│   │   ├── harmonicTuner.ts           # 声学音准校正与逐切片和声净音算法
│   │   ├── tempoEngine.ts             # 三遍星冠节奏模型与动态速率推导引擎
│   │   └── index.ts                   # 统一算法管线入口
│   ├── audio/
│   │   ├── pianoEngine.ts             # Web Audio 离线大钢琴合成器 & 音效
│   │   └── originalAudioEngine.ts     # 原曲音频直放引擎（1.00×原速锁定 + 阶梯换圈变速）
│   ├── engine/
│   │   ├── GameEngine.ts              # 60/120fps 核心引擎（防跨点/三星/三冠/无尽/测速/时钟锁相）
│   │   └── PianoTilesRenderer.ts      # 钢琴块2 Canvas 渲染器（长短块/粒子/皮肤联动）
│   ├── songs/
│   │   ├── playlists.ts               # 纯音乐(18关) & 原神(15关)双歌单元数据
│   │   ├── extractedPureMusicData.ts  # 18 关录音的复音转谱数据
│   │   ├── pureMusicPlaylist.ts       # 纯音乐 18 关组装器（挂载 audioUrl + 谱面管线）
│   │   ├── genshinSongs.ts            # 原神七国歌单（第 1 批）
│   │   ├── genshinWave2.ts            # 原神七国歌单（第 2 批，合计 15 关）
│   │   └── index.ts                   # 33 关曲库聚合与排序
│   ├── theme/
│   │   └── skins.ts                   # 5 套柔系皮肤色板（UI CSS 变量 + Canvas 主题）
│   ├── components/
│   │   ├── SongSelectScreen.tsx       # 极简钢琴块2选曲、歌单切换、三星标金与底栏
│   │   ├── SettingsModal.tsx          # 全局设置（5套皮肤 + 音频模式 + 原曲导入 + 4轨改键）
│   │   ├── GameScreen.tsx             # 关卡内极简 HUD（顶部星冠光效/实时块每秒/暂停）
│   │   └── ResultModal.tsx            # 三星三冠结算 & 无尽手速测试段位报告
│   ├── utils/
│   │   ├── storage.ts                 # 最高分/星冠/手速/皮肤/键位/音频模式本地持久化
│   │   ├── audioStorage.ts            # IndexedDB 原曲音频 Blob / URL 持久存储
│   │   └── nativeBridge.ts            # Capacitor 状态栏 & 震动反馈桥接
│   └── styles/
│       └── global.css                 # 极简柔系跨端响应式样式
├── capacitor.config.ts                # Capacitor 打包配置
└── vite.config.ts                     # Vite 构建配置
```
