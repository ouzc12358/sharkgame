import { Game, games } from '../explore/Explore';
import React from 'react';
import FriendlyShark from '../../components/FriendlyShark';
import { SharkConfig, SharkTheme } from '../../../types';

interface HomeScreenProps {
  onOpenShapes: () => void;
  onOpenNumbers: () => void;
  onOpenLetters: () => void;
  onOpenHanziWriting: () => void;
  onOpenHanzi: () => void;
  onOpenFeed: () => void;
  onOpenDressup: () => void;
  onOpenSkate: () => void;
  onOpenSettings: () => void;
  play: (game: Game) => void;
  onCat: () => void;
  todayCompleted: boolean;
  sharkConfig: SharkConfig;
  theme: SharkTheme;
  themeUpgradeLevel: number;
}

type Tile = [string, string, () => void, string];

export default function HomeScreen(p: HomeScreenProps) {
  const [section, open] = React.useState('');
  const activity = (icon: string, id: Game): Tile => [icon, games[id], () => p.play(id), 'bg-sky-100'];
  const groups: Record<string, Tile[]> = {
    写字乐园: [
      ['〰️', '线条形状', p.onOpenShapes, 'bg-sky-100'],
      ['123', '数字', p.onOpenNumbers, 'bg-amber-100'],
      ['Aa', '字母', p.onOpenLetters, 'bg-emerald-100'],
      ['山', '汉字书写', p.onOpenHanziWriting, 'bg-rose-100'],
    ],
    动物餐厅: [['🐟', '喂鲨鱼', p.onOpenFeed, 'bg-sky-100'], activity('🍽️', 'share')],
    探索乐园: [
      ['🌳', '汉字和拼音', p.onOpenHanzi, 'bg-emerald-100'],
      activity('🐈', 'sound'),
      activity('🐦', 'sort'),
      activity('🔵', 'pattern'),
      activity('📦', 'place'),
      activity('木', 'join'),
      activity('🐾', 'match'),
      activity('🌅', 'world'),
      activity('🏡', 'trail'),
    ],
  };
  const home: Tile[] = [
    ['✏️', '写字乐园', () => open('写字乐园'), 'bg-sky-100'],
    ['🐱', '动物画室', p.onCat, 'bg-amber-100'],
    ['🦈', '鲨鱼生活馆', p.onOpenDressup, 'bg-cyan-100'],
    ['🍱', '动物餐厅', () => open('动物餐厅'), 'bg-rose-100'],
    ['🔍', '探索乐园', () => open('探索乐园'), 'bg-emerald-100'],
    ['🛹', '运动冒险', p.onOpenSkate, 'bg-orange-100'],
  ];
  return (
    <main className="h-full overflow-auto bg-gradient-to-b from-sky-400 via-ocean-500 to-blue-700 text-ocean-900 font-black">
      <div className="mx-auto max-w-5xl p-5 md:p-8">
        <header className="flex items-center justify-between text-white mb-6">
          {section && (
            <button className="rounded-full bg-white/20 px-5 py-3 text-xl" onClick={() => open('')}>
              返回
            </button>
          )}
          <h1 className="text-3xl md:text-5xl drop-shadow">{section || '鲨鱼学习乐园'}</h1>
          <button
            onClick={p.onOpenSettings}
            className="bg-white rounded-full p-3 text-2xl"
            aria-label="装扮设置"
          >
            ⚙️
          </button>
        </header>
        <div className="grid grid-cols-2 landscape:md:grid-cols-3 gap-4 md:gap-6">
          {(groups[section] || home).map(([icon, label, go, bg]) => (
            <button
              key={label}
              onClick={go}
              className={
                'relative flex flex-col items-center justify-center rounded-[2.25rem] border-4 border-white shadow-[0_8px_0_#0369a1] active:translate-y-1 active:shadow-none ' +
                (section
                  ? 'h-[clamp(136px,16dvh,190px)] landscape:md:h-[23dvh] '
                  : 'h-[clamp(140px,25dvh,270px)] landscape:md:h-[31dvh] ') +
                bg
              }
            >
              {icon === '🦈' ? (
                <FriendlyShark
                  className="w-36 h-24 animate-float"
                  config={p.sharkConfig}
                  theme={p.theme}
                  upgradeLevel={p.themeUpgradeLevel}
                />
              ) : (
                <span aria-hidden className="text-6xl md:text-7xl mb-3 drop-shadow">
                  {icon}
                </span>
              )}
              <span className="text-xl md:text-3xl">{label}</span>
              {icon === '🛹' && p.todayCompleted && <span className="absolute top-4 right-5">🌟</span>}
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}
