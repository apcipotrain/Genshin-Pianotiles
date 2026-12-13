import type { PlaylistDefinition, PlaylistId } from '../types/game';

export const PLAYLISTS: PlaylistDefinition[] = [
  {
    id: 'pure-music',
    name: '纯音乐',
    subtitle: '世界经典轻音乐 · 15 关精选',
    badge: 'CLASSIC',
    description: '15 关递进手速编排，收录《月光》《致爱丽丝》《你的心河》《卡农》《梦中的婚礼》《土耳其进行曲》等传世钢琴名曲',
    sourceUrl: 'https://www.bilibili.com/video/BV19cQPBfE6R/',
    sourceLabel: 'B站 200首纯音乐合集',
  },
  {
    id: 'genshin',
    name: '原神',
    subtitle: '提瓦特七国钢琴巡礼 · 15 关',
    badge: 'GENSHIN',
    description: '15 关提瓦特旅途巡礼，从《原神主题曲》《轻策之夜》《皎洁的笑颜》一路奏响至《须弥》《枫丹圆舞曲》',
    sourceUrl: 'https://www.bilibili.com/video/BV1uHCmBdEhh/',
    sourceLabel: 'B站 原神七国钢琴盘点',
  },
];

export function getPlaylistById(id: PlaylistId): PlaylistDefinition {
  return PLAYLISTS.find((p) => p.id === id) ?? PLAYLISTS[0];
}
