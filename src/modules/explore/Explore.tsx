import { Directions } from './Directions';
import { World, Trail } from './World';
import React, { useEffect, useState } from 'react';
import { speak, playSound } from '../../logic/audio';

export const games = {
  world: '汉字造景',
  trail: '小猫回家',
  share: '分小鱼',
  sound: '听听是谁',
  sort: '找朋友',
  pattern: '接着排',
  place: '藏猫猫',
  join: '汉字变魔术',
  match: '翻牌找伙伴',
};
export type Game = keyof typeof games;
import { magic, patterns, places, Question } from './questions';
import { logPlay, complete, position } from '../../logic/play';
import { Art, gallery } from '../cat/CatStudio';
const bank: Record<Exclude<Game, 'match' | 'share' | 'world' | 'trail'>, Question[]> = {
  sound: [
    ['喵呜，喵呜', '🐱', ['🐶', '🐤'], '小猫会喵喵叫'],
    ['汪，汪汪', '🐶', ['🐱', '🐸'], '小狗摇摇尾巴'],
    ['呱呱，呱呱', '🐸', ['🐶', '🐮'], '青蛙在池塘边唱歌'],
    ['哞，哞', '🐮', ['🐸', '🐱'], '奶牛在吃草'],
    ['咩咩', '🐑', ['🐶', '🐸'], '小羊吃青草'],
    ['喔喔喔', '🐓', ['🐈', '🐳'], '公鸡叫早啦'],
    ['嘎嘎', '🦆', ['🐶', '🐈'], '鸭子下水啦'],
    ['呼噜噜', '🐷', ['🐝', '🐦'], '小猪的鼻子圆圆的'],
    ['嗡嗡', '🐝', ['🐶', '🐈'], '蜜蜂找花蜜'],
    ['嘶嘶', '🐍', ['🐷', '🐰'], '小蛇吐舌头'],
  ],
  sort: [
    ['谁也有翅膀？ 🦋', '🐦', ['🐕', '🐟'], '小鸟和蝴蝶都有翅膀'],
    ['谁也住在海里？ 🦈', '🐙', ['🐈', '🐰'], '章鱼和鲨鱼都是海里的伙伴'],
    ['哪个也能穿？ 👗', '🧥', ['🥕', '🚲'], '衣服能穿在身上'],
    ['谁和苹果一样是水果？ 🍎', '🍐', ['🌳', '🐟'], '梨和苹果都是水果'],
    ['谁也有长耳朵？ 🐇', '🐰', ['🐟', '🦀'], '兔子的长耳朵竖起来'],
    ['找一种交通工具', '🚢', ['🐌', '🌻'], '轮船载我们出海'],
    ['找一个会融化的东西', '🧊', ['🪨', '🥾'], '冰遇热会变成水'],
    ['谁会织网？', '🕷️', ['🐘', '🐶'], '蜘蛛织网'],
    ['什么能照亮夜路？', '🔦', ['🍞', '🥣'], '手电筒照亮前方'],
    ['谁的鼻子最长？', '🐘', ['🐱', '🐭'], '大象用长鼻子吸水'],
    ['谁背着壳？', '🐢', ['🐬', '🐥'], '龟壳保护小海龟'],
    ['哪一个可以挡雨？', '☂️', ['🍐', '🥛'], '撑开伞就能挡雨'],
  ],
  pattern: patterns,
  place: places,
  join: magic,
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
  const deck = bank[game];
  // Coprime strides vary the subjects instead of showing all four directions in sequence.
  const stride = game === 'place' ? 29 : game === 'pattern' ? 37 : 1;
  const [prompt, answer, others, why, clue, icon] = deck[(index * stride) % deck.length];
  const [tries, retry] = useState(0);
  const [help, show] = useState(false);
  const strategy = clue || (game === 'sound' ? '学一学这个声音：' + prompt : '先排除一个，再比较剩下的');
  const [choices] = useState(() => shuffle([answer, ...others]));
  const [more, setMore] = useState(false);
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
                complete(games[game], index);
                finish(true);
                playSound('end');
                speak((tries ? '你又试了一次！' : '') + why);
              } else {
                setHint(c);
                retry((n) => n + 1);
                logPlay(games[game], 'retry');
                if (tries) {
                  show(true);
                  speak(strategy);
                } else speak('再观察一下');
              }
            }}
          >
            {c}
          </button>
        ))}
      </div>
      {done ? (
        <>
          {icon && <div className="text-7xl animate-bounce-gentle">{icon}</div>}
          <p className="text-2xl">{why}</p>
          {game === 'join' && (
            <button
              className={tile}
              onClick={() => {
                setMore(true);
                speak(why + '。你能用它讲个小故事吗？');
              }}
            >
              {more ? '讲给小鲨鱼听' : '我当小老师'}
            </button>
          )}
          <button onClick={next} className={action}>
            再来一个
          </button>
        </>
      ) : (
        <div>
          {help && <p className="text-xl mb-4">{strategy}</p>}
          <button
            className={tile}
            onClick={() => {
              logPlay(games[game], 'help');
              show(true);
              speak(strategy);
            }}
          >
            一起想想
          </button>
        </div>
      )}
    </>
  );
}

function Fish({ index, next }: { index: number; next: () => void }) {
  const order = index % 3 === 1;
  const dishes = index % 3 === 2 ? 3 : 2;
  const servings = 2 + (Math.floor(index / 3) % 3);
  const targets = Array.from({ length: dishes }, (_, i) => (order ? 1 + ((index + i) % 4) : servings));
  const total = targets.reduce((a, b) => a + b);
  const guests = ['🐱', '🐶', '🦈'].slice(0, dishes);
  const [plates, put] = useState(() => targets.map(() => 0));
  const left = total - plates.reduce((a, b) => a + b);
  const done = plates.every((n, i) => n === targets[i]);
  const prompt = done
    ? order
      ? '每一份都和点的一样！'
      : '你分得一样多，大家都吃饱啦'
    : left
      ? order
        ? '照着小圆点给伙伴分鱼'
        : '点小动物，分得一样多'
      : '哪盘多了？点小鱼放回来';
  useEffect(() => {
    speak(prompt);
    if (done) complete(games.share, index);
  }, [prompt]);
  return (
    <>
      <p className="text-2xl">{prompt}</p>
      <div className="text-4xl min-h-12">{'🐟'.repeat(left)}</div>
      <div className="grid grid-flow-col auto-cols-fr gap-3 w-full max-w-xl">
        {guests.map((animal, i) => (
          <div key={animal} className={tile}>
            <button
              disabled={!left}
              className="text-6xl w-full py-4"
              onClick={() => put(plates.map((v, j) => v + Number(i === j)))}
            >
              {animal}
              {order && <span className="block text-base text-sky-500">{'●'.repeat(targets[i])}</span>}
            </button>
            <button
              aria-label={'拿回' + animal + '的小鱼'}
              className="min-h-16 text-3xl w-full break-all"
              disabled={!plates[i] || done}
              onClick={() => {
                logPlay(games.share, 'retry');
                put(plates.map((v, j) => v - Number(i === j)));
              }}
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
function Memory({ mode, again, size }: { mode: string; again: () => void; size: number }) {
  const [art] = useState(() => gallery()[0]);
  const bestKey = size === 4 ? 'cat.pairs.best' : 'cat.pairs.best.' + size;
  const [cards] = useState(() => {
    const a = shuffle(['🐬', '🐈', '🐶', '🐰', '🐳', '🐸']).slice(0, size);
    if (art) a[0] = 'art';
    return shuffle([...a, ...a]);
  });
  const [open, flip] = useState<number[]>([]);
  const [seen, remember] = useState<number[]>([]);
  const [won, claim] = useState<Record<number, string>>({});
  const [cat, pass] = useState(false);
  const [misses, count] = useState(0);
  const [best] = useState(() => {
    try {
      return Number(localStorage.getItem(bestKey) ?? 100);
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
      : mine === size
        ? '打成平手啦'
        : mine > size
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
          localStorage.setItem(bestKey, String(misses));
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
        } else {
          if (!cat) logPlay(games.match, 'retry');
          count((n) => n + 1);
        }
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
      <div
        className="grid gap-3 w-full max-w-xl"
        style={{ gridTemplateColumns: 'repeat(' + (size === 3 ? 3 : 4) + ',1fr)' }}
      >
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
            {open.includes(i) || won[i] ? (
              animal === 'art' ? (
                <svg aria-label="我的画" viewBox="0 0 400 320">
                  <Art lines={art} />
                </svg>
              ) : (
                animal
              )
            ) : (
              '🐾'
            )}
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
  useEffect(() => {
    logPlay(games[game], 'try');
  }, [game]);
  const [round, set] = useState(() => position(games[game]));
  const [classic, classicMode] = useState(false);
  const [size, resize] = useState(4);
  const [mode, select] = useState('');
  const next = () => set((r) => r + 1);
  return (
    <main className="bg-gradient-to-b from-sky-200 to-cyan-50 h-full overflow-auto p-4 text-sky-950 font-black text-center">
      <header className="flex items-center max-w-3xl mx-auto text-xl">
        <button className={tile} onClick={() => (mode ? select('') : back())}>
          返回
        </button>
        <h1 className="mx-auto text-3xl">{games[game]}</h1>
        {game === 'place' && (
          <button className={tile} onClick={() => classicMode(!classic)}>
            {classic ? '互动方位' : '经典看图'}
          </button>
        )}
      </header>
      <div
        key={game === 'place' && !classic ? 'directions' : round}
        className="flex flex-col gap-8 items-center justify-center min-h-[78dvh] py-6"
      >
        {game === 'place' && !classic ? (
          <Directions round={round} next={next} />
        ) : game === 'world' ? (
          <World />
        ) : game === 'trail' ? (
          <Trail />
        ) : game === 'match' ? (
          mode ? (
            <Memory size={size} mode={mode} again={next} />
          ) : (
            <>
              <div className="flex gap-3">
                {['热身', '试一试', '挑战'].map((label, i) => (
                  <button
                    key={label}
                    className={tile + ' aria-pressed:ring-4'}
                    aria-pressed={size === [3, 4, 6][i]}
                    onClick={() => {
                      resize([3, 4, 6][i]);
                      if (i === 2) logPlay(games.match, 'challenge');
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {modes.map((m) => (
                <button key={m} className={tile + ' w-64 text-2xl'} onClick={() => select(m)}>
                  {m}
                </button>
              ))}
            </>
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
