import React, { useState, useEffect } from 'react';
import { speak, playSound } from '../../logic/audio';
import { complete, logPlay } from '../../logic/play';

const pairs = [
  ['左边', '右边'],
  ['上面', '下面'],
  ['前面', '后面'],
  ['里面', '外面'],
];
const friends = [
  ['🐱', '小猫'],
  ['🐶', '小狗'],
  ['🐰', '兔子'],
  ['🐼', '熊猫'],
  ['🐥', '小鸡'],
];
const modes = ['看图找位置', '听音摆一摆', '队伍掉头'];
export function Directions({ round, next }: { round: number; next: () => void }) {
  const [mode, select] = useState(0);
  const [turn, turnAround] = useState(false);
  const [hint, help] = useState(false);
  const [done, finish] = useState(false);
  const flip = React.useMemo(() => Math.random() < 0.5, [round]);
  const side = React.useMemo(() => (Math.random() < 0.5 ? 0 : 1), [round]);
  const [animal, name] = friends[round % friends.length];
  const type = mode === 2 ? 2 : round % 4;
  const vertical = type === 1;
  const inside = type === 3;
  const moving = mode === 1;
  const left = type === 2 && turn !== Boolean(round % 2);
  const answer = left ? 1 - side : side;
  const labels = pairs[type];
  const target = ['小树', '盒子', '小熊', '围栏'][type];
  const prompt = moving
    ? '把' + name + '放到' + target + '的' + labels[answer]
    : type === 2
      ? '看箭头，' + name + '排在小熊的前面还是后面？'
      : name + '在' + target + '的哪边？';
  const tip =
    type === 2
      ? '箭头指向队伍前面'
      : inside
        ? '蓝色围栏围住的地方是里面'
        : vertical
          ? '靠近天空的是上面'
          : '看看箭头指向哪边';
  const result = name + '在' + target + '的' + labels[answer];
  useEffect(() => {
    speak(prompt);
  }, [mode, turn, round]);
  function check(i: number) {
    if (done) return;
    if (i !== answer) {
      help(true);
      logPlay('藏猫猫', 'retry');
      speak(tip);
      return;
    }
    finish(true);
    playSound('end');
    speak(result);
    complete('藏猫猫', round);
  }
  const spot = (i: number) =>
    moving && !done ? (
      <button
        key={i}
        aria-label={'落脚点' + i}
        className="w-20 h-20 rounded-full border-4 border-dashed border-sky-500 bg-white text-4xl"
        onClick={() => check(left ? 1 - i : i)}
      >
        🐾
      </button>
    ) : (
      <span className="w-20 h-20 text-6xl flex items-center justify-center">{side === i ? animal : ''}</span>
    );
  return (
    <section className="flex flex-col items-center gap-4 w-full max-w-3xl">
      <div className="flex gap-2">
        {modes.map((label, i) => (
          <button
            key={label}
            disabled={done}
            aria-pressed={mode === i}
            className="p-3 rounded-2xl bg-white aria-pressed:bg-sky-800 aria-pressed:text-white"
            onClick={() => {
              select(i);
              turnAround(false);
              help(false);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <button className="text-xl md:text-2xl" onClick={() => speak(done ? result : prompt)}>
        🔊 {done ? result : prompt} {moving && !done ? animal : ''}
      </button>
      <div className="w-full bg-gradient-to-b from-sky-100 via-white to-green-100 border-4 border-white rounded-[2rem] p-3">
        {type === 2 && (
          <button
            disabled={done}
            className="rounded-xl bg-amber-200 p-3 text-xl mb-3"
            onClick={() => turnAround(!turn)}
          >
            {left ? '⬅️ 向左走' : '向右走 ➡️'} · 掉头
          </button>
        )}
        <div
          className={
            'flex justify-center items-center text-6xl min-h-40 ' + (vertical ? 'flex-col' : 'gap-4')
          }
        >
          {inside ? (
            <>
              <div className="p-6 border-[10px] border-sky-600 border-dashed rounded-3xl bg-sky-100">
                {spot(0)}
              </div>
              {spot(1)}
            </>
          ) : (
            <>
              {spot(0)}
              <span>{['🌳', '📦', '🐻'][type]}</span>
              {spot(1)}
            </>
          )}
        </div>
      </div>
      {hint && !done && (
        <p>
          {tip} {type === 0 ? '⬅️ 左　右 ➡️' : ''}
        </p>
      )}
      {done ? (
        <button
          className="rounded-full px-8 py-4 bg-yellow-300 text-2xl"
          onClick={() => {
            finish(false);
            help(false);
            turnAround(false);
            next();
          }}
        >
          再来一个
        </button>
      ) : (
        !moving && (
          <div className="flex gap-5">
            {(flip ? [1, 0] : [0, 1]).map((i) => (
              <button
                key={i}
                className="bg-white rounded-3xl p-5 text-3xl shadow-lg"
                onClick={() => check(i)}
              >
                {type < 2
                  ? [
                      ['⬅️', '➡️'],
                      ['⬆️', '⬇️'],
                    ][type][i]
                  : ''}
                {labels[i]}
              </button>
            ))}
          </div>
        )
      )}
    </section>
  );
}
