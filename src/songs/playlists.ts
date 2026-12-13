import type { PlaylistDefinition, PlaylistId } from '../types/game';

export const PLAYLISTS: PlaylistDefinition[] = [
  {
    id: 'pure-music',
    name: '纯音乐',
    subtitle: '世界经典轻音乐 · 18 关原声精选',
    badge: 'CLASSIC 18',
    description:
      '收录《小星星》《钢琴块之歌》《青石巷》《欢乐颂》《你的心河》《卡农》《橘色温度》《风居住的街道》《Snowdreams》等 18 关真实原声与算法双模式曲目',
    sourceUrl: 'https://www.bilibili.com/video/BV19cQPBfE6R/',
    sourceLabel: 'B站 纯音乐合集',
  },
  {
    id: 'genshin',
    name: '原神',
    subtitle: '提瓦特七国钢琴巡礼 · 15 关',
    badge: 'GENSHIN 15',
    description:
      '纵览蒙德、龙脊雪山、璃月、稻妻、须弥、枫丹、纳塔 15 首代表钢琴曲，由轻柔起步进阶至华丽华尔兹',
    sourceUrl: 'https://www.bilibili.com/video/BV1uHCmBdEhh/',
    sourceLabel: 'B站 原神七国钢琴盘点',
  },
];

export function getPlaylistById(id: PlaylistId): PlaylistDefinition {
  return PLAYLISTS.find((p) => p.id === id) ?? PLAYLISTS[0];
}
