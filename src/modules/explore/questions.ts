export type Question = [string, string, string[], string, string?, string?];
// Each row has distinct pictures within its comparison group. The spoken word
// clarifies which reading is meant, e.g. 月亮 rather than a calendar month.
const rows = [
  '日☀️日光 月🌙月亮 星⭐星星 云☁️白云 雨🌧️下雨',
  '山⛰️高山 水💧水滴 火🔥火焰 木🪵木头 石🪨石头',
  '花🌸花朵 草🌱小草 叶🍃叶子 树🌳大树 竹🎋竹子',
  '猫🐱小猫 狗🐶小狗 兔🐰兔子 马🐴小马 牛🐮小牛',
  '羊🐑绵羊 猪🐷小猪 鸡🐔公鸡 鸭🦆鸭子 鹅🪿大鹅',
  '鱼🐟小鱼 鸟🐦小鸟 虫🐛小虫 龙🐉飞龙 蛇🐍小蛇',
  '虎🐯老虎 猴🐒猴子 象🐘大象 熊🐻小熊 狮🦁狮子',
  '手✋手掌 足🦶足迹 目👁️目光 口👄开口 耳👂耳朵',
  '鼻👃鼻子 牙🦷牙齿 心❤️爱心 舌👅舌头 脑🧠大脑',
  '人🧍一个人 女👧女孩 男👦男孩 家🏠回家 门🚪大门',
  '车🚗汽车 船🚢轮船 飞✈️飞机 路🛣️马路 桥🌉大桥',
  '书📕图书 笔✏️铅笔 包🎒书包 纸📄白纸 钟🕐时钟',
  '衣👕上衣 帽🧢帽子 鞋👟鞋子 袜🧦袜子 裤👖裤子',
  '米🍚米饭 面🍜面条 蛋🥚鸡蛋 奶🥛牛奶 茶🍵绿茶',
  '桃🍑桃子 梨🍐梨子 瓜🍉西瓜 果🍎苹果 橘🍊橘子',
  '红🔴红色 黄🟡黄色 蓝🔵蓝色 绿🟢绿色 白⚪白色',
  '雪❄️雪花 风🌬️吹风 冰🧊冰块 雷⚡打雷了 伞☂️雨伞',
  '球⚽足球 画🎨画画 歌🎤唱歌 舞💃跳舞 鼓🥁打鼓',
  '笑😄大笑 哭😭哭泣 睡😴睡觉 跑🏃跑步 游🏊游泳',
  '灯💡电灯 床🛏️小床 椅🪑椅子 窗🪟窗户 锁🔒门锁',
  '肉🥩牛肉 菜🥬青菜 豆🫘豆子 玉🌽玉米 糖🍬糖果',
  '海🌊海浪 沙🏖️沙滩 岛🏝️小岛 贝🐚贝壳 鲨🦈鲨鱼',
];
const groups = rows.map((row) =>
  row.split(' ').map((token) => {
    const [, char, icon, word] = token.match(/^(.)(.+?)([\u4e00-\u9fff]+)$/u)!;
    return { char, icon, word };
  }),
);
export const pictureWords = groups.flat();
const defaultQuestions: Question[] = [];
const show: Question[] = [];
const sound: Question[] = [];
for (let j = 0; j < 5; j++)
  for (const group of groups) {
    const { char, icon, word } = group[j];
    const distract = [group[(j + 1) % 5], group[(j + 3) % 5]];
    defaultQuestions.push([
      '找一找，' + word + '的' + char + '\n' + icon,
      char,
      distract.map((d) => d.char),
      char + '，' + word,
      '看看图片，念一遍' + word,
      icon,
    ]);
    show.push([
      '帮这个字找到朋友：' + char + '\n' + char,
      icon,
      distract.map((d) => d.icon),
      char + '，' + word,
      '它是' + word,
      icon,
    ]);
    sound.push([
      '听一听，哪个词里面有“' + char + '”？',
      word,
      group
        .filter((d) => !d.word.includes(char))
        .slice(0, 2)
        .map((d) => d.word),
      word + '里藏着' + char,
      '看看谁里面有这个字：' + char,
      icon,
    ]);
  }
const build: Question[] = [];
const split: Question[] = [];
for (const [a, b, c, word, icon] of [
  ['木', '木', '林', '树林', '🌳'],
  ['日', '月', '明', '明亮', '🌞'],
  ['木', '林', '森', '森林', '🌲'],
  ['亻', '木', '休', '休息', '🛏️'],
  ['女', '子', '好', '好朋友', '🤝'],
  ['人', '人', '从', '跟从', '🚶'],
  ['人', '从', '众', '众人', '👪'],
  ['⺌', '大', '尖', '笔尖', '✏️'],
  ['⺌', '土', '尘', '灰尘', '💨'],
  ['田', '力', '男', '男孩', '👦'],
  ['鱼', '羊', '鲜', '新鲜', '🐟'],
  ['门', '口', '问', '提问', '❓'],
  ['门', '日', '间', '房间', '🏠'],
  ['门', '人', '闪', '闪电', '⚡'],
  ['口', '鸟', '鸣', '鸟鸣', '🐦'],
  ['日', '生', '星', '星星', '⭐'],
  ['禾', '火', '秋', '秋天', '🍂'],
  ['口', '口', '吕', '姓吕', '🧒'],
  ['夕', '夕', '多', '许多', '🍇'],
  ['白', '水', '泉', '泉水', '💧'],
  ['火', '火', '炎', '炎热', '🔥'],
  ['日', '日', '昌', '昌盛', '🌻'],
  ['不', '正', '歪', '歪头', '🐣'],
  ['女', '马', '妈', '妈妈', '👩'],
  ['氵', '可', '河', '小河', '🏞️'],
  ['氵', '每', '海', '大海', '🌊'],
  ['亻', '本', '体', '身体', '🧍'],
  ['讠', '青', '请', '请坐', '🪑'],
  ['日', '青', '晴', '晴天', '☀️'],
  ['目', '青', '睛', '眼睛', '👁️'],
  ['氵', '青', '清', '清水', '💧'],
  ['忄', '青', '情', '心情', '😄'],
]) {
  const distract = (skip: string) =>
    ['山', '田', '瓜', '马'].filter((x) => x !== skip && x !== a && x !== b).slice(0, 2);
  build.push([
    '拼起来，变成哪个字？\n' + a + ' + ' + b,
    c,
    c === '林' ? ['明', '人'] : distract(c),
    word + '的' + c,
    '找一找，哪个字里有这两部分？',
    icon,
  ]);
  split.push([
    '还缺哪一块？\n' + a + ' + ？ → ' + c,
    b,
    distract(b),
    word + '的' + c + '拼好了',
    '看一看，遮住第一块还剩什么？',
    icon,
  ]);
}
const stroke: Question[] = [
  '一二三横',
  '二三王横',
  '十土人横',
  '日目田横',
  '日田白竖',
  '木本禾横',
  '人大个横',
  '大天太横',
  '大太天点',
  '口中日竖',
  '王玉花点',
  '白百鸟横',
].map(([a, b, c, type]) => [
  '给' + a + '加一' + type + '\n' + a + ' → ？',
  b,
  [c, '水'],
  a + '变成了' + b,
  '看看多出来的是哪一笔',
]);
const opposite: Question[] = [
  '大小',
  '上下',
  '多少',
  '左右',
  '前后',
  '长短',
  '高低',
  '远近',
  '冷热',
  '开关',
  '黑白',
  '快慢',
  '里外',
  '来去',
  '早晚',
  '轻重',
  '哭笑',
  '进出',
  '宽窄',
  '干湿',
].flatMap((pair) =>
  [pair, [...pair].reverse().join('')].map(
    ([a, b]) =>
      [
        '和' + a + '相反的是？\n' + a,
        b,
        ['多', '下', '热', '左', '早', '开']
          .filter((x) => x !== a && x !== b)
          .slice(pair.codePointAt(0)! % 3, (pair.codePointAt(0)! % 3) + 2),
        a + '和' + b + '是一对',
        '想一想：' + pair,
      ] as Question,
  ),
);
const radicals: Question[] = [
  '氵河海湖',
  '木树松板',
  '扌打拍拉',
  '口吃叫唱',
  '艹花草苗',
  '虫蚂蚁蛇',
  '讠说话读',
  '日晴晚明',
  '钅钟铁银',
].flatMap(([root, ...chars]) =>
  chars.map(
    (c) =>
      [
        '找带这个偏旁的字\n' + root,
        c,
        ['山', '人', '木', '虫', '日', '水']
          .filter((x) => x !== root)
          .slice(c.codePointAt(0)! % 3, (c.codePointAt(0)! % 3) + 2),
        c + '里有' + root,
        '看看左边或上面',
      ] as Question,
  ),
);
function weave(decks: Question[][]) {
  const result: Question[] = [];
  while (decks.some((d) => d.length))
    for (const d of decks) {
      const q = d.shift();
      if (q) result.push(q);
    }
  return result;
}
export const magic = weave([
  build,
  defaultQuestions,
  opposite,
  [...show.slice(37), ...show.slice(0, 37)],
  stroke,
  [...sound.slice(73), ...sound.slice(0, 73)],
  split,
  radicals,
]);
export const patterns: Question[] = [];
export const places: Question[] = [];
for (const set of ['🐱🐶🐰', '🦈🐟🐚', '🔵🟡🔴', '🍎🍐🍑', '🌞🌙🌟', '🐥🐸🐷', '🌳🌷🍄', '🚗🚲🚂']) {
  const icons = Array.from(set);
  for (const [i, icon] of icons.entries()) {
    const box = ['📦', '🏠', '🌲'][i];
    const answers = ['左边 ⬅️', '右边 ➡️', '上面 ⬆️', '下面 ⬇️'];
    [icon + ' ' + box, box + ' ' + icon, icon + '\n' + box, box + '\n' + icon].forEach((line, k) =>
      places.push([
        '找一找，它在哪边？ ' + icon + '\n' + line,
        answers[k],
        [answers[k ^ 1]],
        '它在' + answers[k],
        '从中间看向它',
      ]),
    );
    for (const seq of ['01', '001', '012', '011', '0121']) {
      const unit = Array.from(seq, (n) => icons[(Number(n) + i) % 3]);
      const answer = unit.at(-1)!;
      patterns.push([
        [...unit, ...unit.slice(0, -1), '？'].join(' '),
        answer,
        icons.filter((c) => c !== answer),
        '一组一组排好啦',
        '先看看这一组：' + unit.join(' '),
      ]);
    }
  }
}
