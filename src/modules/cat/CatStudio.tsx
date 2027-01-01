import React, { useRef, useState } from 'react';
import { playSound, speak } from '../../logic/audio';

import { lessons } from './lessons';
import { logPlay } from '../../logic/play';

const styles = ['跟着画', '慢慢隐去', '看图画', '记忆画', '自由画'];
function Demo({ d, fade }: { d: string; fade: boolean }) {
  const paths = d.match(/M[^M]+/g) || [];
  const time = Math.min(1.6, 4 / paths.length);
  return (
    <g pointerEvents="none">
      {paths.map((path, i) => (
        <g key={i}>
          <path
            d={path}
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2.6"
            strokeLinecap="round"
            pathLength="1"
            strokeDasharray="1"
            strokeDashoffset="1"
          >
            <animate
              attributeName="stroke-dashoffset"
              from="1"
              to="0"
              begin={i * time + 's'}
              dur={time + 's'}
              fill="freeze"
            />
          </path>
          <circle r="4" fill="#ff9a35" stroke="white" opacity="0">
            <set attributeName="opacity" to="1" begin={i * time + 's'} dur={time + 's'} />
            <animateMotion path={path} begin={i * time + 's'} dur={time + 's'} />
          </circle>
        </g>
      ))}
      {fade && (
        <animate
          attributeName="opacity"
          from="1"
          to="0"
          begin={time * paths.length + 1 + 's'}
          dur="1s"
          fill="freeze"
        />
      )}
    </g>
  );
}
const colors = ['#075985', '#009afc', '#fb7185', '#f59e0b', '#139c76', '#8b5cf6', '#ffffff'];
type Line = { d: string; color: string };
const key = 'shark.cat.v1';
export function gallery(): Line[][] {
  try {
    const data = JSON.parse(localStorage.getItem(key) || '[]');
    if (Array.isArray(data))
      return data
        .filter(
          (a) => Array.isArray(a) && a.every((l) => typeof l?.d === 'string' && colors.includes(l.color)),
        )
        .slice(0, 6);
  } catch {
    /* Local storage may be disabled. */
  }
  return [];
}
export function Art({ lines }: { lines: Line[] }) {
  return (
    <>
      {lines.map(({ d, color }, i) => (
        <path
          key={i}
          d={d}
          stroke={color}
          strokeWidth={color === '#ffffff' ? 25 : 6}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      ))}
    </>
  );
}

export default function CatStudio({ back }: { back: () => void }) {
  const [album, saveAlbum] = useState(gallery);
  const [lines, draw] = useState<Line[]>([]);
  const [color, choose] = useState(colors[1]);
  const [step, setStep] = useState(0);
  const [animal, pick] = useState(0);
  const [menu, browse] = useState(true);
  const [started, start] = useState(false);
  const [loop, toggle] = useState(true);
  const board = useRef<SVGSVGElement>(null);
  const drafts = useRef(new Map<number, Line[]>());
  const [style, change] = useState(0);
  const [version, replay] = useState(0);
  const lesson = lessons[animal];
  const steps = lesson.steps;
  const free = style === 4 || step >= steps.length;
  const [message, say] = useState('');
  const cue = free ? '现在轮到你啦！添个朋友，还是画个家？' : steps[step][0];
  React.useEffect(() => {
    if (menu) speak('想画哪位小伙伴？');
    else if (!message) speak(cue);
  }, [cue, version, menu]);
  React.useEffect(() => {
    if (menu || free || !loop || style !== 0) return;
    const timer = window.setInterval(
      () => {
        board.current?.setCurrentTime(0);
      },
      Math.min(4000, 1600 * (steps[step][1].match(/M/g)?.length || 1)) + 1250,
    );
    return () => window.clearInterval(timer);
  }, [menu, version, free, style, loop]);

  const pointer = useRef<number | null>(null);
  const point = (e: React.PointerEvent<SVGSVGElement>) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(e.currentTarget.getScreenCTM()!.inverse());
    return Math.round(p.x) + ' ' + Math.round(p.y);
  };
  function guide(n: number) {
    pointer.current = null;
    setStep(n);
    say('');
    replay((v) => v + 1);
  }
  function save() {
    const next = [lines, ...album].slice(0, 6);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      say('画册满啦，这张先留在画板上');
      return;
    }
    saveAlbum(next);
    setStep(0);
    change(4);
    logPlay('画室', 'create');
    say('我住进画册啦');
    playSound('end');
    speak('你的画动起来了！给它取个名字吧');
  }
  if (menu)
    return (
      <div className="h-full text-sky-950 font-black bg-gradient-to-b from-sky-200 to-blue-50 p-5 overflow-auto">
        <header className="flex items-center justify-between max-w-5xl mx-auto gap-3">
          <button className="p-4 rounded-full bg-white" onClick={() => (started ? browse(false) : back())}>
            {started ? '回画板' : '返回'}
          </button>
          <h1 className="text-2xl md:text-4xl">今天画谁？</h1>
          <button
            className="bg-amber-200 rounded-full p-4"
            onClick={() => {
              start(true);
              browse(false);
              change(4);
            }}
          >
            自由画
          </button>
        </header>
        {album.length > 0 && (
          <div className="flex gap-2 justify-center items-center my-3">
            画册
            {album.map((a, i) => (
              <button
                key={i}
                aria-label="继续画"
                className="bg-white rounded-xl w-20"
                onClick={() => {
                  start(true);
                  browse(false);
                  draw(a);
                  change(4);
                  say('');
                }}
              >
                <svg viewBox="0 0 400 320">
                  <Art lines={a} />
                </svg>
              </button>
            ))}
          </div>
        )}
        <div className="grid grid-cols-3 md:grid-cols-5 max-w-5xl mx-auto gap-3 py-4">
          {lessons.map((l, i) => (
            <button
              key={l.name}
              className="rounded-3xl bg-white p-2 shadow-md text-lg active:scale-95"
              onClick={() => {
                drafts.current.set(animal, lines);
                draw(drafts.current.get(i) || []);
                start(true);
                pick(i);
                choose(colors[1]);
                browse(false);
                change(0);
                guide(0);
                logPlay('画室', 'try');
              }}
            >
              <svg viewBox="0 0 200 160" className="h-24 mx-auto max-w-full">
                {l.steps.map(([, d], j) => (
                  <path key={j} d={d} fill="none" stroke="#0369a1" strokeWidth="3" />
                ))}
              </svg>
              {l.name}
            </button>
          ))}
        </div>
      </div>
    );
  return (
    <main className="h-full overflow-auto bg-gradient-to-b from-sky-200 to-blue-50 text-ocean-900 font-black p-3">
      <div className="max-w-4xl mx-auto">
        <header className="flex justify-between items-center text-xl">
          <button className="bg-white rounded-full p-4" onClick={back}>
            返回
          </button>
          <button className="bg-amber-200 p-3 rounded-2xl" onClick={() => browse(true)}>
            {lesson.icon} {lesson.name} · 换伙伴
          </button>
          <button
            className="bg-ocean-800 text-white rounded-full p-4 disabled:opacity-50"
            disabled={!lines.length || album[0] === lines}
            onClick={save}
          >
            存画
          </button>
        </header>
        <div className="flex justify-center flex-wrap gap-2 py-2">
          {!free && style === 0 && (
            <button
              className="bg-yellow-200 rounded-xl px-3"
              aria-pressed={loop}
              onClick={() => toggle(!loop)}
            >
              {loop ? '暂停循环' : '循环示范'}
            </button>
          )}
          {styles.map((label, i) => (
            <button
              key={label}
              className="rounded-xl bg-white p-3 aria-pressed:bg-sky-800 aria-pressed:text-white"
              aria-pressed={free ? i === 4 : i === style}
              onClick={() => {
                change(i);
                guide(step >= steps.length ? 0 : step);
                if (i === 3) logPlay('画室', 'challenge');
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex justify-between items-center gap-1 mb-2">
          <button
            className="bg-white p-3 rounded-xl shrink-0"
            disabled={!step}
            onClick={() => {
              if (style === 4) change(0);
              guide(step - 1);
            }}
          >
            上一步
          </button>
          <button
            aria-label="再看一次"
            className="text-lg"
            onClick={() => {
              if (pointer.current !== null) return;
              if (message) {
                speak(message);
                return;
              }
              logPlay('画室', 'help');
              replay((v) => v + 1);
            }}
          >
            🔊 {message || cue} {free ? '' : ' · 再看一次 ↻'}
          </button>
          <button
            className="bg-amber-300 p-3 rounded-xl shrink-0"
            disabled={free}
            onClick={() => guide(step + 1)}
          >
            下一步
          </button>
        </div>
        <div className="flex justify-center gap-2">
          {!free && style === 2 && (
            <svg className="w-1/4" viewBox="0 0 200 160">
              {steps.map(([, d], i) => (
                <path key={i} d={d} stroke="#075985" fill="none" strokeWidth="3" />
              ))}
            </svg>
          )}
          <div className="relative flex-1 min-w-0">
            <svg
              ref={board}
              key={version}
              viewBox="0 0 400 320"
              aria-label="动物画板"
              className="w-full aspect-[5/4] max-w-[66dvh] mx-auto bg-white rounded-[2.5rem] touch-none shadow-lg"
              onPointerDown={(e) => {
                if (pointer.current !== null || !e.isPrimary) return;
                pointer.current = e.pointerId;
                e.currentTarget.setPointerCapture(e.pointerId);
                const d = 'M' + point(e) + 'l.1 .1';
                draw((prev) => [...prev, { d, color }]);
                say('');
              }}
              onPointerMove={(e) => {
                if (pointer.current !== e.pointerId) return;
                const p = point(e);
                draw((prev) =>
                  prev.length
                    ? [...prev.slice(0, -1), { ...prev.at(-1)!, d: prev.at(-1)!.d + 'L' + p }]
                    : prev,
                );
              }}
              onPointerCancel={(e) => {
                if (pointer.current === e.pointerId) pointer.current = null;
              }}
              onLostPointerCapture={(e) => {
                if (pointer.current === e.pointerId) pointer.current = null;
              }}
            >
              {!free &&
                style < 2 &&
                steps
                  .slice(0, step)
                  .map(([, d], i) => (
                    <path key={i} d={d} transform="scale(2)" stroke="#e0f2fe" fill="none" strokeWidth="2" />
                  ))}
              {!free && (
                <svg key={version} viewBox="0 0 200 160" width="400" height="320">
                  <Demo d={steps[step][1]} fade={style === 1 || style === 3} />
                </svg>
              )}
              <g className={message.startsWith('我') ? 'animate-bounce-gentle' : ''}>
                <Art lines={lines} />
              </g>
            </svg>
          </div>
        </div>
        <div className="flex flex-wrap justify-center items-center gap-3 my-4">
          {colors.map((c, i) => (
            <button
              key={c}
              aria-label={['深蓝', '天蓝', '粉红', '橙色', '绿色', '紫色', '橡皮'][i]}
              aria-pressed={color === c}
              style={{ background: c }}
              className="rounded-full w-12 h-12 aria-pressed:ring-4 ring-offset-2 ring-sky-800"
              onClick={() => choose(c)}
            >
              {i === 6 ? '橡皮' : ''}
            </button>
          ))}
          <button
            className="bg-white rounded-xl p-3"
            onClick={() => {
              draw(lines.slice(0, -1));
              say('');
            }}
          >
            撤一笔
          </button>
          <button
            className="bg-white rounded-xl p-3"
            onClick={() => {
              draw([]);
              change(0);
              guide(0);
              choose(colors[1]);
            }}
          >
            新画纸
          </button>
        </div>
        <div className="grid grid-cols-6 gap-2">
          {album.map((a, i) => (
            <button
              key={i}
              aria-label="继续画"
              className="bg-white rounded-2xl"
              onClick={() => {
                draw(a);
                setStep(0);
                change(4);
                say('');
              }}
            >
              <svg viewBox="0 0 400 320">
                <Art lines={a} />
              </svg>
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}
