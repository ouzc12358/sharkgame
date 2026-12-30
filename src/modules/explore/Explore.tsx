import React, { useEffect, useState } from 'react';
import { speak, playSound } from '../../logic/audio';

export const games = {
  share: '分小鱼',
  sound: '听听是谁',
  sort: '找朋友',
  pattern: '接着排',
  place: '藏猫猫',
  join: '汉字变魔术',
  match: '翻牌找伙伴',
};
export type Game = keyof typeof games;
type Question = [string, string, string[], string];
const bank: Record<Exclude<Game, 'match' | 'share'>, Question[]> = {
  sound: [
    ['喵呜，喵呜', '🐱', ['🐶', '🐤'], '小猫会喵喵叫'],
    ['汪，汪汪', '🐶', ['🐱', '🐸'], '小狗摇摇尾巴'],
    ['呱呱，呱呱', '🐸', ['🐶', '🐮'], '青蛙在池塘边唱歌'],
    ['哞，哞', '🐮', ['🐸', '🐱'], '奶牛在吃草'],
  ],
  sort: [
    ['谁也有翅膀？ 🦋', '🐦', ['🐕', '🐟'], '小鸟和蝴蝶都有翅膀'],
    ['谁也住在海里？ 🦈', '🐙', ['🐈', '🐰'], '章鱼和鲨鱼都是海里的伙伴'],
    ['哪个也能穿？ 👗', '🧥', ['🥕', '🚲'], '衣服能穿在身上'],
    ['谁和苹果一样是水果？ 🍎', '🍐', ['🌳', '🐟'], '梨和苹果都是水果'],
  ],
  pattern: [
    ['🐱 🐶 🐱 ？', '🐶', ['🐱', '🐰'], '小猫小狗轮流来'],
    ['🔵 🔵 🟡 🔵 🔵 ？', '🟡', ['🔵', '🟢'], '两个蓝，再来一个黄'],
    ['🌙 ⭐ ☀️ 🌙 ⭐ ？', '☀️', ['⭐', '🌙'], '月亮、星星、太阳，又排好一次'],
    ['🦈 🐟 🐟 🦈 🐟 ？', '🐟', ['🦈', '🐚'], '每条鲨鱼带两条小鱼'],
  ],
  place: [
    ['小猫在盒子的哪边？\n🐱 📦', '左边 ⬅️', ['右边 ➡️'], '小猫在左边'],
    ['小猫在盒子的哪边？\n📦 🐱', '右边 ➡️', ['左边 ⬅️'], '小猫在右边'],
    ['小猫在哪？\n🐱\n📦', '上面 ⬆️', ['下面 ⬇️'], '小猫在盒子上面'],
    ['小猫在哪？\n📦\n🐱', '下面 ⬇️', ['上面 ⬆️'], '小猫在盒子下面'],
  ],
  join: [
    ['两棵树站一起\n木 + 木', '林', ['明', '人'], '双木成林，树林里有小鸟'],
    ['太阳和月亮一起照\n日 + 月', '明', ['林', '山'], '日月明，亮起来啦'],
    ['树林又来一棵树\n木 + 林', '森', ['明', '人'], '三木森，大森林里真凉快'],
    ['人靠在树边\n亻 + 木', '休', ['明', '林'], '靠着大树休息一会儿'],
  ],
};

function shuffle<T>(items: T[]) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
const tile = 'bg-white rounded-3xl p-4 shadow-[0_6px_0_#7dd3fc] active:translate-y-1';
const action = 'bg-amber-300 rounded-full py-4 px-8 text-2xl shadow-md';

function Puzzle({ game, next, index }: { game: keyof typeof bank; next: () => void; index: number }) {
  const [prompt, answer, others, why] = bank[game][index % bank[game].length];
  const [choices] = useState(() => shuffle([answer, ...others]));
  const [hint, setHint] = useState('');
  const [done, finish] = useState(false);
  const voice =
    game === 'pattern'
      ? '猜猜下一个是谁？'
      : prompt.split('\n')[0].replace(/\p{Extended_Pictographic}/gu, '');
  useEffect(() => {
    speak(voice);
  }, [voice]);
  return (
    <>
      <button
        className="text-3xl md:text-4xl whitespace-pre-line leading-relaxed"
        onClick={() => speak(voice)}
      >
        {game === 'sound' ? '🔊 再听听 · ' + prompt : prompt}
      </button>
      <div className="flex flex-wrap justify-center gap-5">
        {choices.map((c) => (
          <button
            key={c}
            disabled={done}
            className={
              tile +
              ' min-w-24 md:min-w-36 min-h-28 ' +
              (c.length > 3 ? 'text-2xl' : 'text-6xl') +
              (done && c === answer ? ' ring-8 ring-emerald-400 animate-bounce-gentle' : '') +
              (c === hint ? ' opacity-40' : '')
            }
            onClick={() => {
              if (c === answer) {
                finish(true);
                playSound('end');
                speak(why);
              } else {
                setHint(c);
                speak(game === 'sound' ? voice : '再看看，还有谁？');
              }
            }}
          >
            {c}
          </button>
        ))}
      </div>
      {done ? (
        <>
          <p className="text-2xl">{why}</p>
          <button onClick={next} className={action}>
            再来一个
          </button>
        </>
      ) : (
        hint && (
          <button className={action} onClick={() => speak(voice)}>
            一起再想想
          </button>
        )
      )}
    </>
  );
}

function Fish({ index, next }: { index: number; next: () => void }) {
  const total = 4 + 2 * (index % 3);
  const [plates, put] = useState([0, 0]);
  const left = total - plates[0] - plates[1];
  const done = !left && plates[0] === plates[1];
  const prompt = done
    ? '你分得一样多，大家都吃饱啦'
    : left
      ? '点小动物，分得一样多'
      : '哪边多了？点小鱼放回来';
  useEffect(() => speak(prompt), [prompt]);
  return (
    <>
      <p className="text-2xl">{prompt}</p>
      <div className="text-4xl min-h-12">{'🐟'.repeat(left)}</div>
      <div className="grid grid-cols-2 gap-4 w-full max-w-xl">
        {['🐱', '🐶'].map((animal, i) => (
          <div key={animal} className={tile}>
            <button
              disabled={!left}
              className="text-6xl w-full py-4"
              onClick={() => put(plates.map((v, j) => v + Number(i === j)))}
            >
              {animal}
            </button>
            <button
              aria-label={'拿回' + animal + '的小鱼'}
              className="min-h-16 text-3xl w-full break-all"
              disabled={!plates[i] || done}
              onClick={() => put(plates.map((v, j) => v - Number(i === j)))}
            >
              {'🐟'.repeat(plates[i])}
            </button>
          </div>
        ))}
      </div>
      {done && (
        <button className={action} onClick={next}>
          再分一次
        </button>
      )}
    </>
  );
}

const modes = ['自己试试', '一起找', '和猫比赛'];
function Memory({ mode, again }: { mode: string; again: () => void }) {
  const [cards] = useState(() => {
    const a = shuffle(['🐬', '🐈', '🐶', '🐰', '🐳', '🐸']).slice(0, 4);
    return shuffle([...a, ...a]);
  });
  const [open, flip] = useState<number[]>([]);
  const [seen, remember] = useState<number[]>([]);
  const [won, claim] = useState<Record<number, string>>({});
  const [cat, pass] = useState(false);
  const [misses, count] = useState(0);
  const [best] = useState(() => {
    try {
      return Number(localStorage.getItem('cat.pairs.best') ?? 100);
    } catch {
      return 100;
    }
  });
  const done = Object.keys(won).length === cards.length;
  const solo = mode === modes[0],
    team = mode === modes[1];
  const mine = Object.values(won).filter((owner) => owner === '我').length;
  const outcome = solo
    ? misses < best && best !== 100
      ? '这回用更少的尝试找齐啦！'
      : '你自己找到所有伙伴啦！'
    : team
      ? '我们搭档，找齐啦！'
      : mine === 4
        ? '打成平手啦'
        : mine > 4
          ? '这次你赢了！'
          : '这次小猫赢了，再换个办法？';
  const prompt = done
    ? outcome
    : cat
      ? '轮到小猫了'
      : open.length === 2 && cards[open[0]] !== cards[open[1]]
        ? '记住它们的位置'
        : '轮到你啦';
  useEffect(() => {
    if (done) {
      speak(outcome);
      if (solo && misses < best)
        try {
          localStorage.setItem('cat.pairs.best', String(misses));
        } catch {}
      return;
    }
    const timer = window.setTimeout(() => {
      if (open.length === 2) {
        const [a, b] = open;
        if (cards[a] === cards[b]) {
          const owner = cat ? '猫' : '我';
          claim({ ...won, [a]: owner, [b]: owner });
          playSound('end');
        } else count((n) => n + 1);
        flip([]);
        if (!solo) pass(!cat);
      } else if (cat) {
        // Only previously revealed faces may influence the partner's choice.
        const available = cards.map((_, i) => i).filter((i) => !won[i] && !open.includes(i));
        const known = available.filter((i) => seen.includes(i));
        const pair = known.find((i) =>
          open.length ? cards[i] === cards[open[0]] : known.some((j) => i !== j && cards[i] === cards[j]),
        );
        const unknown = available.filter((i) => !seen.includes(i));
        const pick = pair ?? shuffle(unknown.length ? unknown : available)[0];
        flip([...open, pick]);
        remember([...new Set([...seen, pick])]);
      }
    }, 850);
    return () => clearTimeout(timer);
  }, [open, cat, done]);
  return (
    <>
      <p className="text-2xl" aria-live="polite">
        {prompt}
      </p>
      <div className="grid grid-cols-4 gap-3 w-full max-w-xl">
        {cards.map((animal, i) => (
          <button
            key={i}
            disabled={cat || open.length === 2 || !!won[i] || open.includes(i)}
            className={
              tile +
              ' relative text-4xl md:text-6xl aspect-square !p-1 ' +
              (won[i] ? 'ring-4 ring-emerald-300' : '')
            }
            onClick={() => {
              flip([...open, i]);
              remember([...new Set([...seen, i])]);
            }}
          >
            {open.includes(i) || won[i] ? animal : '🐾'}
            {won[i] && !team && !solo && (
              <span className="absolute bottom-0 right-1 text-base">{won[i]}</span>
            )}
          </button>
        ))}
      </div>
      {done && (
        <button className={action} onClick={again}>
          再玩一局
        </button>
      )}
    </>
  );
}

export default function Explore({ game, back }: { game: Game; back: () => void }) {
  const [round, set] = useState(0);
  const [mode, select] = useState('');
  const next = () => set((r) => r + 1);
  return (
    <main className="bg-gradient-to-b from-sky-200 to-cyan-50 h-full overflow-auto p-4 text-sky-950 font-black text-center">
      <header className="flex items-center max-w-3xl mx-auto text-xl">
        <button className={tile} onClick={() => (mode ? select('') : back())}>
          返回
        </button>
        <h1 className="mx-auto text-3xl">{games[game]}</h1>
      </header>
      <div key={round} className="flex flex-col gap-8 items-center justify-center min-h-[78dvh] py-6">
        {game === 'match' ? (
          mode ? (
            <Memory mode={mode} again={next} />
          ) : (
            modes.map((m) => (
              <button key={m} className={tile + ' w-64 text-2xl'} onClick={() => select(m)}>
                {m}
              </button>
            ))
          )
        ) : game === 'share' ? (
          <Fish index={round} next={next} />
        ) : (
          <Puzzle game={game} index={round} next={next} />
        )}
      </div>
    </main>
  );
}
