# 音频资源目录 (`public/audio/`)

## 纯音乐歌单原声资源 (`public/audio/pure-music/`)
18 关的 MP3 按关卡编号命名。转谱脚本使用本机的 Basic Pitch 模型和波形分析生成带起音时间、力度和时长的多声部谱面。

替换 MP3 后请先按[项目说明](../../README.md)准备依赖，再在仓库根目录执行 `python scripts/process_audio_and_extract.py --extract-only`。

| 关卡 | 文件名 | 对应曲目 |
| :---: | :--- | :--- |
| 1 | `1.twinkle-star.mp3` | 小星星 |
| 2 | `2.piano-tiles-song.mp3` | 钢琴块之歌 |
| 3 | `3.qingshixiang.mp3` | 青石巷 |
| 4 | `4.always-with-me.mp3` | Always With Me（永远同在） |
| 5 | `5.carrying-you.mp3` | Carrying You（天空之城） |
| 6 | `6.ode-to-joy.mp3` | 欢乐颂 |
| 7 | `7.river-flows-in-you.mp3` | River Flows In You（你的心河） |
| 8 | `8.kiss-the-rain.mp3` | Kiss The Rain（雨的印记） |
| 9 | `9.canon-in-d.mp3` | Canon in D（D大调卡农） |
| 10 | `10.ballade-pour-adeline.mp3` | Ballade pour Adeline（水边的阿狄丽娜） |
| 11 | `11.fur-elise.mp3` | Für Elise（致爱丽丝） |
| 12 | `12.summer.mp3` | Summer（菊次郎的夏天） |
| 13 | `13.mariage-damour.mp3` | Mariage d'Amour（梦中的婚礼） |
| 14 | `14.flower-dance.mp3` | Flower Dance（花之舞） |
| 15 | `15.turkish-march.mp3` | Turkish March（土耳其进行曲） |
| 16 | `16.orange-temperature.mp3` | 橘色温度 |
| 17 | `17.street-where-wind-lives.mp3` | 风居住的街道 |
| 18 | `18.snowdreams.mp3` | Snowdreams（雪之梦） |

## 自定义替换或为原神歌单添加原声
- 可在游戏内 **底部「设置」→「音频模式」→「原曲音频」** 中直接导入本地 `.mp3 / .wav / .ogg / .m4a` 文件或绑定直链（IndexedDB 离线持久化保存）；
- 没有内置音源的曲目可将 `<songId>.mp3` 放入 `public/audio/`（例如 `public/audio/moonlike-smile.mp3`）。也支持同名 WAV，优先读取 MP3。
