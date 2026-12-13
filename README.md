# 🎹 Genshin-Pianotiles · 钢琴块 2（跨端柔系版）

一款参考 **钢琴块 2（Piano Tiles 2）** 页面结构与手感体验打造的 **Web 网页端 + App 移动端（Capacitor 原生封装 / PWA）** 跨端钢琴节奏游戏。

项目精简聚焦于最核心的 **关卡选择** 与 **关卡内演奏** 体验，内置 **离线 Web Audio 大钢琴合成器**、**专门的曲目节奏切分与四轨自动键位算法**、**5 套自选柔系皮肤（默认蓝粉柔梦）**、**三星 → 三冠 → 无尽三阶段速率递增机制**、**无尽模式手速测试**，并收录 **「纯音乐」** 与 **「原神七国」** 双歌单共计 **30 关完整可玩曲目**。

---

## ✨ 核心特性

- **🌸 柔系视觉 & 5 套自选皮肤**
  - 默认 **蓝粉柔梦（晴空浅蓝 × 樱花粉）** 柔系水彩配色，内置 **橙绿物语 / 香芋薄荷 / 蜜桃奶霜 / 柔蓝晴空** 共 5 套皮肤，在选曲顶栏 ⚙️ **全局设置** 中一键切换并实时联动选曲界面、按钮与关卡内 Canvas 渐变天空、长按光带和击打粒子。
- **🎼 专门的曲目节奏切分 & 四轨自动键位算法**
  - 独立实现 [rhythmChartGenerator.ts](src/songs/rhythmChartGenerator.ts)：
    - **节奏切分阶段**：对纯音乐事件流 `RawMusicEvent[]` 进行拍点量化、相邻起音间隔（IOI）计算与乐句边界检测，自动切分出 **短块（`single`）**、**长块（`hold`）** 与高潮 **双键和弦（`double`）**。
    - **四轨自动分配阶段**：依据全曲音高分位数（P25 / P50 / P75）自适应划分为 **低音 / 中低音 / 中高音 / 高音** 四轨，结合旋律上下行走向、手部交替防连点与长块锁轨约束（含循环首尾衔接校验），保证 0 同轨重叠与均衡四轨手感。
  - 支持在关卡外部的 ⚙️ **全局设置** 中自由修改桌面端 4 轨按键（默认 `D · F · J · K`，冲突自动互换，一键恢复默认）；移动端直接多指触控。
- **🌟 三星 → 三冠 → ∞ 无尽三阶段机制 & 差异化速率曲线**
  - 每首关卡拥有独立的 `SpeedProfile` 速率曲线（[speedProfiles.ts](src/songs/speedProfiles.ts)）：
    - **第 1 轮 · 三星闯关**：从初速 `3.00–4.05 块/秒` 平滑提速至三星目标 `4.65–5.55 块/秒`（依次解锁 ★ / ★★ / ★★★）。
    - **第 2–4 轮 · 三冠挑战**：持续提速至三冠目标 `6.00–7.30 块/秒`（依次解锁 ♛ / ♛♛ / ♛♛♛）。
    - **第 5 轮起 · ∞ 无尽模式**：达成三星三冠后自动进入无尽模式，按曲目专属增幅（`+0.28 ~ +0.54 块/秒·轮`）持续突破极限。
- **⚡ 无尽模式手速测试**
  - 独立快捷入口，持续平滑提速并配备实时 **块/秒手速仪表**、高速流光速度线与 **手速段位勋章**（轻盈起步 / 流畅指尖 / 疾风琴手 / 残影大师 / 光速魔手），历史最快手速自动持久化。
- **🎹 纯离线 Web Audio 大钢琴引擎**
  - [pianoEngine.ts](src/audio/pianoEngine.ts) 采用低/中/高音区谐波波形、微失谐双弦共鸣、琴槌击弦瞬态、动态压缩与立体声大厅混响实时合成钢琴音色，无需外链音频即可 100% 离线流畅演奏，并支持选曲页卡片内一键试听。

---

## 🎵 双歌单 · 共 30 关精选曲目

### 歌单 1：纯音乐（第 1 关 ~ 第 15 关）
| 关卡 | 曲目 | 作曲 / 出处 | 初速 → 三星 → 三冠（块/秒） |
| :---: | :--- | :--- | :---: |
| 第 1 关 | Gymnopédie No. 1（裸体歌舞第一号） | Erik Satie | `3.00 → 4.65 → 6.00` |
| 第 2 关 | Clair de Lune（月光） | Debussy | `3.08 → 4.72 → 6.08` |
| 第 3 关 | Carrying You（天空之城） | 久石让 | `3.15 → 4.78 → 6.16` |
| 第 4 关 | Always With Me（永远同在） | 木村弓 · 千与千寻 | `3.22 → 4.84 → 6.24` |
| 第 5 关 | Moonlight Sonata（月光奏鸣曲） | Beethoven | `3.28 → 4.90 → 6.32` |
| 第 6 关 | Kiss The Rain（雨的印记） | Yiruma | `3.35 → 4.96 → 6.40` |
| 第 7 关 | Nocturne Op.9 No.2（降E大调夜曲） | Chopin | `3.40 → 5.00 → 6.48` |
| 第 8 关 | River Flows In You（你的心河） | Yiruma | `3.46 → 5.06 → 6.56` |
| 第 9 关 | Ballade pour Adeline（水边的阿狄丽娜） | Richard Clayderman | `3.52 → 5.12 → 6.64` |
| 第 10 关 | Canon in D（D大调卡农） | Pachelbel | `3.60 → 5.18 → 6.72` |
| 第 11 关 | Für Elise（致爱丽丝） | Beethoven | `3.68 → 5.24 → 6.82` |
| 第 12 关 | Summer（菊次郎的夏天） | 久石让 | `3.78 → 5.32 → 6.92` |
| 第 13 关 | Flower Dance（花之舞） | DJ Okawari | `3.86 → 5.38 → 7.02` |
| 第 14 关 | Mariage d'Amour（梦中的婚礼） | Richard Clayderman | `3.95 → 5.46 → 7.15` |
| 第 15 关 | Turkish March（土耳其进行曲） | Mozart | `4.05 → 5.55 → 7.30` |

### 歌单 2：原神 · 提瓦特七国钢琴巡礼（第 1 关 ~ 第 15 关）
| 关卡 | 曲目 | 地区 | 初速 → 三星 → 三冠（块/秒） |
| :---: | :--- | :--- | :---: |
| 第 1 关 | 梦之咏叹（Genshin Main Theme） | 提瓦特 · 登录主旋律 | `3.00 → 4.65 → 6.00` |
| 第 2 关 | 轻策之夜（Mild Nights of Qingce） | 璃月 · 轻策庄 | `3.08 → 4.72 → 6.08` |
| 第 3 关 | 皎洁的笑颜（Moonlike Smile） | 蒙德 · 龙脊雪山 | `3.15 → 4.78 → 6.16` |
| 第 4 关 | 晨曦酒庄（Dawn Winery） | 蒙德 · 晨曦酒庄 | `3.22 → 4.84 → 6.24` |
| 第 5 关 | 蒲公英的国度（A Day in Mondstadt） | 蒙德 · 风之城 | `3.28 → 4.90 → 6.32` |
| 第 6 关 | 绀田日和（Konda Village） | 稻妻 · 绀田村 | `3.35 → 4.96 → 6.40` |
| 第 7 关 | 皎月云间之梦（Moon in One's Cup） | 璃月 · 绝云间 | `3.42 → 5.02 → 6.48` |
| 第 8 关 | 鹤观的挽歌（Ruu's Melody） | 稻妻 · 阿瑠之歌 | `3.48 → 5.08 → 6.56` |
| 第 9 关 | 璃月（Liyue） | 璃月 · 岩港山水 | `3.55 → 5.14 → 6.65` |
| 第 10 关 | 稻妻（Inazuma） | 稻妻 · 永恒群岛 | `3.62 → 5.20 → 6.74` |
| 第 11 关 | 净善的遐想（For Riddles, for Wonders） | 须弥 · 梦之树 | `3.70 → 5.26 → 6.84` |
| 第 12 关 | 纳塔（Natlan） | 纳塔 · 炽火之原 | `3.78 → 5.32 → 6.94` |
| 第 13 关 | 轻涟（La vaguelette） | 枫丹 · 欧庇克歌剧院 | `3.86 → 5.38 → 7.04` |
| 第 14 关 | 须弥（Sumeru） | 须弥 · 智慧雨林 | `3.95 → 5.46 → 7.16` |
| 第 15 关 | 白露与黑潮的诗篇（Fontaine Waltz） | 枫丹 · 枫丹廷 | `4.05 → 5.55 → 7.30` |

---

## 🚀 快速开始

### 网页端运行
```bash
npm install
npm run dev
```
打开浏览器访问 `http://localhost:5173`：
- **桌面端**：鼠标点击 或 键盘 `D / F / J / K`（可在右上角 ⚙️ 设置中自定义），`Space` / `Esc` 暂停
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
│   ├── audio/
│   │   └── pianoEngine.ts         # Web Audio 离线大钢琴合成器 & 音效
│   ├── engine/
│   │   ├── GameEngine.ts          # 60/120fps 核心引擎（三星/三冠/无尽/手速测试）
│   │   └── PianoTilesRenderer.ts  # 钢琴块2 Canvas 渲染器（长短块/粒子/皮肤联动）
│   ├── songs/
│   │   ├── rhythmChartGenerator.ts# 曲目节奏切分 & 四轨自动分配算法
│   │   ├── speedProfiles.ts       # 30 关差异化速率曲线配置
│   │   ├── playlists.ts           # 纯音乐 & 原神双歌单元数据
│   │   ├── riverFlowsInYou.ts     # 《River Flows In You》乐谱
│   │   ├── pureMusicSongs.ts      # 纯音乐歌单（第 1 批）
│   │   ├── pureMusicWave2.ts      # 纯音乐歌单（第 2 批，凑齐 15 关）
│   │   ├── genshinSongs.ts        # 原神七国歌单（第 1 批）
│   │   ├── genshinWave2.ts        # 原神七国歌单（第 2 批，凑齐 15 关）
│   │   └── index.ts               # 曲库聚合、按初速排序与关卡编号分配
│   ├── theme/
│   │   └── skins.ts               # 5 套柔系皮肤色板（UI CSS 变量 + Canvas 主题）
│   ├── components/
│   │   ├── SongSelectScreen.tsx   # 歌单切换、15 关列表、试听与手速测试入口
│   │   ├── SettingsModal.tsx      # 关卡外部全局设置（皮肤选择 + 4 轨改键）
│   │   ├── GameScreen.tsx         # 关卡内 HUD（进度条/实时块每秒/暂停）
│   │   └── ResultModal.tsx        # 三星三冠结算 & 无尽手速测试段位报告
│   ├── utils/
│   │   ├── storage.ts             # 最高分/星冠/手速/皮肤/键位本地持久化
│   │   └── nativeBridge.ts        # Capacitor 状态栏 & 震动反馈桥接
│   └── styles/
│       └── global.css             # 柔系跨端响应式样式
├── capacitor.config.ts            # Capacitor 打包配置
└── vite.config.ts                 # Vite 构建配置
```

---

## 🛠️ 技术栈

- **前端框架**：React 18 + TypeScript 5 + Vite 5
- **游戏渲染**：HTML5 Canvas 2D（DPR 自适应、60/120fps `requestAnimationFrame`）
- **音频引擎**：Web Audio API（全离线物理启发式钢琴音色合成）
- **跨端封装**：Capacitor 6（Android / iOS 原生桥接）+ PWA Service Worker
