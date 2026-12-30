import React, { useRef, useState } from 'react';
import { playSound, speak } from '../../logic/audio';

const steps = [
  ['画一个圆圆的脸', 'M110 113 C40 160 60 278 200 278 S362 158 290 113 Q200 70 110 113'],
  ['两只耳朵朝哪边？', 'M102 120 L88 44 L157 94 M243 94 L312 44 L298 120'],
  ['小猫醒了，还是睡了？', 'M120 169 Q144 138 168 169 M232 169 Q256 138 280 169'],
  ['给它一个小鼻子', 'M188 194 L212 194 L200 206 Z M165 212 Q185 232 200 206 Q215 232 235 212'],
  ['胡子向两边伸', 'M122 196 L29 179 M122 212 L30 226 M278 196 L371 179 M278 212 L370 226'],
  ['添上你喜欢的花纹吧', ''],
];
const colors = ['#075985', '#009afc', '#fb7185', '#f59e0b', '#139c76', '#8b5cf6', '#ffffff'];
type Line = { d: string; color: string };
const key = 'shark.cat.v1';
function gallery(): Line[][] {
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
function Art({ lines }: { lines: Line[] }) {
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
  const [message, say] = useState('');
  const pointer = useRef<number | null>(null);
  const point = (e: React.PointerEvent<SVGSVGElement>) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(e.currentTarget.getScreenCTM()!.inverse());
    return Math.round(p.x) + ' ' + Math.round(p.y);
  };
  function guide(n: number) {
    setStep(n);
    say('');
    speak(steps[n][0]);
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
    setStep(5);
    say('喵！我住进画册啦');
    playSound('end');
    speak('喵，你画的小猫叫什么名字呀？');
  }
  return (
    <main className="h-full overflow-auto bg-gradient-to-b from-sky-200 to-blue-50 text-ocean-900 font-black p-3">
      <div className="max-w-4xl mx-auto">
        <header className="flex justify-between items-center text-xl">
          <button className="bg-white rounded-full p-4" onClick={back}>
            返回
          </button>
          小猫画画屋
          <button
            className="bg-ocean-800 text-white rounded-full p-4 disabled:opacity-50"
            disabled={!lines.length || album[0] === lines}
            onClick={save}
          >
            存画
          </button>
        </header>
        <div className="flex items-center justify-center gap-4 py-2">
          <button className="bg-white p-3 rounded-xl" onClick={() => guide(step === 5 ? 0 : 5)}>
            {step === 5 ? '跟着画' : '自由画'}
          </button>
          <button className="text-lg" onClick={() => speak(message || steps[step][0])}>
            {message || steps[step][0]}
          </button>
          <button className="bg-white p-3 rounded-xl" disabled={!step} onClick={() => guide(step - 1)}>
            上一步
          </button>
          <button
            className="bg-amber-300 p-3 rounded-xl"
            disabled={step === 5}
            onClick={() => guide(step + 1)}
          >
            下一步
          </button>
        </div>
        <div className="relative">
          <svg
            viewBox="0 0 400 320"
            aria-label="小猫画板"
            className="w-full h-[55dvh] bg-white rounded-[2.5rem] touch-none shadow-lg"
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
                prev.length ? [...prev.slice(0, -1), { ...prev.at(-1)!, d: prev.at(-1)!.d + 'L' + p }] : prev,
              );
            }}
            onLostPointerCapture={(e) => {
              if (pointer.current === e.pointerId) pointer.current = null;
            }}
          >
            {step < 5 &&
              steps
                .slice(0, step + 1)
                .map(([, d], i) => (
                  <path
                    key={i}
                    d={d}
                    fill="none"
                    stroke={i === step ? '#7dd3fc' : '#e0f2fe'}
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray="5 8"
                  />
                ))}
            <Art lines={lines} />
          </svg>
          {message.startsWith('喵') && (
            <div className="absolute bottom-4 right-6 text-6xl animate-bounce pointer-events-none">🐾</div>
          )}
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
                guide(5);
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
