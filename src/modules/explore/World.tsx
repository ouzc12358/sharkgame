import React, { useState } from 'react';
import { Art, gallery } from '../cat/CatStudio';
import { speak, playSound } from '../../logic/audio';
import { complete, position, logPlay } from '../../logic/play';

const parts = [
  [
    ['日', '☀️', '太阳升起来了'],
    ['月', '🌙', '月亮出来了'],
    ['雨', '🌧️', '下雨了，小草在喝水'],
  ],
  [
    ['山', '⛰️', '高山立起来了'],
    ['木', '🌳', '一棵树长出来了'],
    ['海', '🌊', '海浪来了'],
  ],
  [
    ['鸟', '🐦', '小鸟飞来了'],
    ['鱼', '🐟', '小鱼游来了'],
    ['猫', '🐈', '小猫来做客'],
  ],
];
const jobs: [string, string][] = [
  ['谁能让小鱼在海里游？', '海鱼'],
  ['让小猫在月亮下看山', '月猫山'],
  ['给树浇水，再请小鸟来', '雨木鸟'],
  ['太阳出来，小猫爬树', '日木猫'],
  ['小鸟飞过月光下的大海', '月鸟海'],
  ['雨中的山上有只猫', '雨山猫'],
];
export function World() {
  const [round, next] = useState(() => position('造景'));
  const [scene, set] = useState(['', '', '']);
  const [art] = useState(() => gallery()[0]);
  const [free, create] = useState(false);
  const [help, hint] = useState(false);
  const [job, needs] = jobs[round % jobs.length];
  const missing = (values: string[]) => [...needs].filter((c) => !values.includes(c));
  const done = !free && !missing(scene).length;
  const night = scene[0] === '月';
  function add(index: number, char: string, voice: string) {
    const values = scene.map((v, i) => (i === index ? char : v));
    set(values);
    if (!free && !done && !missing(values).length) {
      complete('造景', round);
      playSound('end');
      speak(voice + '，故事里全都有啦！');
      hint(false);
    } else speak(voice);
  }
  return (
    <>
      <button className="text-xl p-2" onClick={() => speak(free ? '你想讲一个什么故事？' : job)}>
        🔊 {free ? '你来讲故事' : job}
      </button>
      <div
        className={
          'relative w-full max-w-xl h-[31dvh] rounded-[2rem] overflow-hidden bg-gradient-to-b ' +
          (night ? 'from-blue-950 to-indigo-500' : 'from-sky-400 to-emerald-100')
        }
      >
        {parts.map((row, i) => (
          <span
            key={scene[i] + i}
            className={
              'absolute animate-float ' +
              ['top-3 left-8 text-6xl', 'bottom-1 left-1/4 text-9xl', 'bottom-6 right-12 text-6xl'][i]
            }
          >
            {row.find((a) => a[0] === scene[i])?.[1]}
          </span>
        ))}
        {art && (
          <svg
            role="img"
            aria-label="我的画"
            className="absolute w-24 bottom-4 left-4 bg-white rounded-xl animate-float"
            viewBox="0 0 400 320"
          >
            <Art lines={art} />
          </svg>
        )}
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        {parts.map((row, i) => (
          <div key={i} className="rounded-2xl bg-white p-1">
            {row.map(([c, icon, voice]) => (
              <button
                key={c}
                disabled={done}
                aria-pressed={scene[i] === c}
                className="text-3xl p-3 rounded-xl aria-pressed:bg-amber-200"
                onClick={() => add(i, c, voice)}
              >
                {c}
                {help && <span className="text-xl block">{icon}</span>}
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="flex gap-3">
        {!done && (
          <button
            className="p-4 rounded-xl bg-white"
            onClick={() => {
              hint(!help);
              logPlay('造景', 'help');
              speak(help ? '看看字的样子' : '看看字下面的小图');
            }}
          >
            {help ? '藏起图片' : '看提示'}
          </button>
        )}
        {(done || free) && (
          <button
            className="p-4 rounded-xl bg-amber-300"
            onClick={() => {
              next(position('造景'));
              set(['', '', '']);
              create(false);
              hint(false);
            }}
          >
            下个故事
          </button>
        )}
        {!free && (
          <button className="p-4 rounded-xl bg-white" onClick={() => create(true)}>
            自由造景
          </button>
        )}
      </div>
    </>
  );
}

function maze() {
  const path = [0];
  const blocked = new Set<number>();
  while (path.at(-1) !== 24) {
    const last = path.at(-1)!;
    path.push(last + (last % 5 === 4 ? 5 : last >= 20 ? 1 : Math.random() < 0.5 ? 1 : 5));
  }
  for (let i = 1; i < 24; i++) if (!path.includes(i) && Math.random() < 0.55) blocked.add(i);
  return blocked;
}
export function Trail() {
  const [rocks, reset] = useState(maze);
  const [pos, move] = useState(0);
  const [steps, mark] = useState<number[]>([]);
  const [help, hint] = useState(false);
  function neighbors(a: number, b: number) {
    return Math.abs((a % 5) - (b % 5)) + Math.abs(Math.floor(a / 5) - Math.floor(b / 5)) === 1;
  }
  function go(i: number) {
    if (!neighbors(i, pos) || rocks.has(i)) {
      speak('试试上下左右，绕过石头');
      logPlay('小路', 'retry');
      return;
    }
    mark([...steps, pos]);
    move(i);
    if (i === 24) {
      playSound('end');
      speak('你带小猫找到了家！');
      complete('小路', position('小路'));
    }
  }
  return (
    <>
      <p className="text-xl">{pos === 24 ? '到家啦！' : '点旁边的草地，送小猫回家'}</p>
      <div className="grid grid-cols-5 gap-1 w-[min(62dvh,92vw)]">
        {Array.from({ length: 25 }, (_, i) => (
          <button
            key={i}
            disabled={pos === 24}
            aria-label={'格子' + i}
            onClick={() => go(i)}
            className={
              'rounded-xl aspect-square text-3xl ' +
              (help && neighbors(pos, i) && !rocks.has(i) ? 'bg-yellow-200' : 'bg-white')
            }
          >
            {pos === i ? '🐈' : i === 24 ? '🏠' : rocks.has(i) ? '🪨' : steps.includes(i) ? '🐾' : '🌱'}
          </button>
        ))}
      </div>
      {pos === 24 ? (
        <button
          className="rounded-full bg-amber-300 p-4"
          onClick={() => {
            reset(maze());
            mark([]);
            move(0);
            hint(false);
          }}
        >
          换条路
        </button>
      ) : (
        <button
          className="rounded-full bg-white p-4"
          onClick={() => {
            hint(!help);
            logPlay('小路', 'help');
          }}
        >
          {help ? '自己走' : '一起找路'}
        </button>
      )}
    </>
  );
}
