import { logPlay } from '../../logic/play';
import React, { useMemo, useRef, useState } from 'react';
import {
  DressupMissionPoolMode,
  RhythmGateIntensity,
  LetterConfig,
  SharkAccessoryId,
  SharkAccessorySlot,
  SharkColor,
  SharkConfig,
  SharkTheme,
} from '../../../types';
import { HANZI_CHARACTER_PAIRS, HANZI_NUMBER_CHARACTERS } from '../hanzi/hanziWritingData';
import { LETTER_ITEMS, NUMBER_ITEMS, LOWERCASE_LETTER_ITEMS } from '../../../constants';
import { LearningCategory } from '../../logic/tracing';
import { TraceAttempt, TraceMetricLevels } from '../../logic/metrics';
import { speak } from '../../logic/audio';
import FriendlyShark from '../../components/FriendlyShark';
import TracePracticeView from '../learn/TracePracticeView';
import {
  SHARK_ACCESSORY_OPTIONS_BY_SLOT,
  SHARK_ACCESSORY_SLOT_LABELS,
  SHARK_ACCESSORY_SLOT_ORDER,
  SHARK_COLOR_OPTIONS,
  SHARK_PALETTES,
  SHARK_THEME_ORDER,
  SHARK_THEME_PRESETS,
  SharkAccessoryOption,
} from './sharkStyle';

interface DressUpAdventureProps {
  onBack: () => void;
  onOpenSettings: () => void;
  sharkConfig: SharkConfig;
  theme: SharkTheme;
  themeUpgradeLevel: number;
  dressupMissionPool: DressupMissionPoolMode;
  onApplyTheme: (theme: SharkTheme) => void;
  onApplyColor: (color: SharkColor) => void;
  onApplyAccessory: (slot: SharkAccessorySlot, accessoryId: SharkAccessoryId | 'none') => void;
  onChallengeAttempt: (item: LetterConfig, category: LearningCategory, attempt: TraceAttempt) => void;
  onChallengeComplete: (item: LetterConfig, category: LearningCategory, minutesDelta: number) => void;
  getProgressLevels: (item: LetterConfig, category: LearningCategory) => TraceMetricLevels;
  customImages: Record<string, string>;
  customImageVoices: Record<string, string>;
  onUpdateImage: (char: string, image: string, voiceLabel?: string) => void;
  rhythmGateIntensity: RhythmGateIntensity;
}

interface PendingChallenge {
  source: 'slot';
  slot?: SharkAccessorySlot;
  selectionId?: SharkAccessoryId | 'none';
  category: LearningCategory;
  item: LetterConfig;
  title: string;
  hint: string;
}

const COLOR_LABELS: Record<SharkColor, string> = {
  blue: '蓝色',
  pink: '粉色',
  green: '绿色',
  purple: '紫色',
  orange: '橙色',
  teal: '青绿色',
  yellow: '黄色',
  coral: '浅珊瑚色',
  mint: '薄荷绿',
  sky: '天空蓝',
  peach: '蜜桃色',
  violet: '浅紫色',
};

const scenes = [
  {
    name: '🌧 雨天',
    question: '去踩水坑，怎么挡雨？',
    keys: ['rainHat', 'raincoat', 'boots'],
    char: '水',
    win: '啪嗒啪嗒，雨滴滑走啦！',
    bg: 'bg-sky-200',
  },
  {
    name: '🏝 海边',
    question: '太阳好亮，怎么保护眼睛？',
    keys: ['sunglasses'],
    char: '日',
    win: '透过墨镜，看见蓝色的大海啦！',
    bg: 'bg-amber-100',
  },
  {
    name: '❄️ 雪地',
    question: '风好凉，穿什么暖和？',
    keys: ['scarf', 'beanie', 'jacket', 'hoodie'],
    char: '山',
    win: '暖烘烘的，可以去堆雪人啦！',
    bg: 'bg-indigo-100',
  },
  {
    name: '📚 读书',
    question: '给小猫讲故事，带什么？',
    keys: ['book'],
    char: '口',
    win: '翻开绘本，小猫靠过来听啦！',
    bg: 'bg-yellow-50',
  },
  {
    name: '🎉 舞会',
    question: '小狗的舞会，想戴什么装饰？',
    keys: ['bowtie', 'crown', 'topHat', 'starWand', 'medal'],
    char: '大',
    win: '小狗邀请你一起跳舞！',
    bg: 'bg-pink-100',
  },
  {
    name: '🎒 出游',
    question: '午饭装在哪里带走？',
    keys: ['backpackRed', 'backpackBlue', 'backpackGreen', 'backpackCoral'],
    char: '山',
    win: '午饭装好啦，去山上野餐！',
    bg: 'bg-emerald-100',
  },
  {
    name: '🤿 下潜',
    question: '想在水下看珊瑚，用什么保护脸？',
    keys: ['mask'],
    char: '水',
    win: '戴上面罩，发现一只小海龟！',
    bg: 'bg-cyan-200',
  },
  {
    name: '🛹 滑板',
    question: '出发前，怎么保护头？',
    keys: ['helmet'],
    char: '上',
    win: '头盔戴好啦，小猫来加油！',
    bg: 'bg-orange-100',
  },
];
const hanzi = [...HANZI_NUMBER_CHARACTERS, ...HANZI_CHARACTER_PAIRS.flatMap((pair) => pair.items)];

const SLOT_BODY_POSITIONS: Record<SharkAccessorySlot, string> = {
  hat: 'min-[700px]:col-start-1 min-[700px]:row-start-1',
  item: 'min-[700px]:col-start-3 min-[700px]:row-start-1',
  face: 'min-[700px]:col-start-1 min-[700px]:row-start-2',
  neck: 'min-[700px]:col-start-3 min-[700px]:row-start-2',
  clothes: 'min-[700px]:col-start-1 min-[700px]:row-start-3',
  shoes: 'min-[700px]:col-start-2 min-[700px]:row-start-3',
};

const getPointerXY = (event: PointerEvent | React.PointerEvent) => ({
  x: event.clientX,
  y: event.clientY,
});

const SLOT_SPEECH_VERBS: Record<SharkAccessorySlot, { equip: string; remove: string }> = {
  hat: { equip: '戴上', remove: '卸下' },
  face: { equip: '戴上', remove: '卸下' },
  neck: { equip: '戴上', remove: '卸下' },
  clothes: { equip: '穿上', remove: '脱下' },
  shoes: { equip: '穿上', remove: '脱下' },
  item: { equip: '拿起', remove: '放下' },
};

const getDressupCompletionMessage = (
  challenge: PendingChallenge,
  currentConfig: SharkConfig,
  optionLookup: Record<string, SharkAccessoryOption>,
) => {
  if (challenge.source === 'slot' && challenge.slot) {
    const slot = challenge.slot;
    const verbs = SLOT_SPEECH_VERBS[slot];
    const nextId = challenge.selectionId || 'none';

    if (nextId === 'none') {
      const currentId = currentConfig.accessories[slot];
      if (currentId && currentId !== 'none') {
        const currentOption = optionLookup[`${slot}:${currentId}`];
        const label = currentOption?.label || SHARK_ACCESSORY_SLOT_LABELS[slot];
        return `鲨鱼${verbs.remove}${label}了，你真棒`;
      }
      return '鲨鱼这次轻装上阵，你真棒';
    }

    const nextOption = optionLookup[`${slot}:${nextId}`];
    const label = nextOption?.label || SHARK_ACCESSORY_SLOT_LABELS[slot];
    return `鲨鱼${verbs.equip}${label}了，你真棒`;
  }

  return '鲨鱼新造型完成啦，你真棒';
};

const DressUpAdventure: React.FC<DressUpAdventureProps> = ({
  onBack,
  onOpenSettings,
  sharkConfig,
  theme,
  themeUpgradeLevel,
  dressupMissionPool,
  onApplyTheme,
  onApplyColor,
  onApplyAccessory,
  onChallengeAttempt,
  onChallengeComplete,
  getProgressLevels,
  customImages,
  customImageVoices,
  onUpdateImage,
  rhythmGateIntensity,
}) => {
  const [pendingChallenge, setPendingChallenge] = useState<PendingChallenge | null>(null);
  const [isChallengeStarted, setIsChallengeStarted] = useState(false);
  const [dragging, setDragging] = useState<{
    slot: SharkAccessorySlot;
    id: SharkAccessoryId | 'none';
    icon: string;
    x: number;
    y: number;
  } | null>(null);
  const [isDropActive, setIsDropActive] = useState(false);
  const [successTip, setSuccessTip] = useState('');

  const applyActionRef = useRef<null | (() => void)>(null);
  const challengeStartRef = useRef<number>(Date.now());
  const lastChallengeCharRef = useRef<string | null>(null);
  const dropZoneRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const suppressClickRef = useRef(false);

  const optionsBySlot = SHARK_ACCESSORY_OPTIONS_BY_SLOT;

  const optionLookup = useMemo(() => {
    const map: Record<string, SharkAccessoryOption> = {};
    for (const slot of SHARK_ACCESSORY_SLOT_ORDER) {
      for (const option of optionsBySlot[slot]) {
        map[`${slot}:${option.id}`] = option;
      }
    }
    return map;
  }, [optionsBySlot]);

  const [page, turnPage] = useState(0);
  const [scene, select] = useState(scenes[0]);
  const [feedback, show] = useState('');
  const [actions, count] = useState(0);
  const [turn, advance] = useState(() => {
    try {
      return Number(localStorage.getItem('shark.dress.turn')) >>> 0;
    } catch {
      return 0;
    }
  });
  const ready = Object.values(sharkConfig.accessories).some((id) => scene.keys.includes(id));
  const openColorChallenge = (color: SharkColor) => {
    onApplyColor(color);
    speak('鲨鱼变成' + COLOR_LABELS[color] + '了');
  };

  const openSlotChallenge = (slot: SharkAccessorySlot, accessoryId: SharkAccessoryId | 'none') => {
    const option = optionLookup[`${slot}:${accessoryId}`];
    if (sharkConfig.accessories[slot] === accessoryId) return;
    show('');
    const interval = rhythmGateIntensity === 'light' ? 3 : 2;
    if (
      accessoryId === 'none' ||
      rhythmGateIntensity === 'off' ||
      (!scene.keys.includes(accessoryId) && actions + 1 < interval)
    ) {
      const verbs = SLOT_SPEECH_VERBS[slot];
      const removing = accessoryId === 'none';
      const label = removing ? optionLookup[slot + ':' + sharkConfig.accessories[slot]]?.label : option.label;
      speak('鲨鱼' + (removing ? verbs.remove : verbs.equip) + label + '了');
      onApplyAccessory(slot, accessoryId);
      if (!removing) count(actions + 1);
      return;
    }
    const pool =
      dressupMissionPool === 'letters'
        ? [LETTER_ITEMS, LOWERCASE_LETTER_ITEMS]
        : dressupMissionPool === 'numbers'
          ? [NUMBER_ITEMS]
          : [hanzi, LETTER_ITEMS, NUMBER_ITEMS, LOWERCASE_LETTER_ITEMS];
    const source = pool[turn % pool.length];
    const category: LearningCategory =
      source === hanzi ? 'hanzi' : source === NUMBER_ITEMS ? 'numbers' : 'letters';
    const preferred = category === 'hanzi' ? scene.char : option.preferredChallenge?.char;
    const choices = source.filter((i) => i.char !== lastChallengeCharRef.current);
    const weight = (i: LetterConfig) =>
      (getProgressLevels(i, category).fluent || 0) +
      (i.char.toUpperCase() === preferred && (category === 'hanzi' || turn < pool.length) ? -1 : 0);
    const min = Math.min(...choices.map(weight));
    const candidates = choices.filter((i) => weight(i) === min);
    const challenge = { category, item: candidates[Math.floor(Math.random() * candidates.length)] };

    const optionLabel = option?.label || SHARK_ACCESSORY_SLOT_LABELS[slot];

    applyActionRef.current = () => onApplyAccessory(slot, accessoryId);
    setPendingChallenge({
      source: 'slot',
      slot,
      selectionId: accessoryId,
      category: challenge.category,
      item: challenge.item,
      title: `${SHARK_ACCESSORY_SLOT_LABELS[slot]}：${optionLabel}`,
      hint: `先写 ${challenge.item.char}，再完成装扮`,
    });
    setIsChallengeStarted(false);
  };

  const beginDragOption = (
    event: React.PointerEvent,
    slot: SharkAccessorySlot,
    accessoryId: SharkAccessoryId | 'none',
    icon: string,
  ) => {
    event.preventDefault();
    if (event.currentTarget.setPointerCapture) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    const point = getPointerXY(event);
    dragStartRef.current = { x: point.x, y: point.y };
    suppressClickRef.current = false;
    setDragging({ slot, id: accessoryId, icon, x: point.x, y: point.y });
  };

  const handleOptionClick = (slot: SharkAccessorySlot, accessoryId: SharkAccessoryId | 'none') => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    openSlotChallenge(slot, accessoryId);
  };

  React.useEffect(() => {
    if (!dragging) return;

    const handlePointerMove = (event: PointerEvent) => {
      const point = getPointerXY(event);
      const start = dragStartRef.current;
      if (start && Math.hypot(point.x - start.x, point.y - start.y) > 8) {
        suppressClickRef.current = true;
      }

      setDragging((prev) => (prev ? { ...prev, x: point.x, y: point.y } : prev));

      const rect = dropZoneRef.current?.getBoundingClientRect();
      if (rect) {
        const inside =
          point.x >= rect.left && point.x <= rect.right && point.y >= rect.top && point.y <= rect.bottom;
        setIsDropActive(inside);
      }
    };

    const handlePointerUp = (event: PointerEvent) => {
      const point = getPointerXY(event);
      const rect = dropZoneRef.current?.getBoundingClientRect();
      const droppedOnShark =
        !!rect &&
        point.x >= rect.left &&
        point.x <= rect.right &&
        point.y >= rect.top &&
        point.y <= rect.bottom;

      if (droppedOnShark) {
        openSlotChallenge(dragging.slot, dragging.id);
      }

      setDragging(null);
      setIsDropActive(false);
      dragStartRef.current = null;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
    };

    const cancel = () => {
      setDragging(null);
      setIsDropActive(false);
    };
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });

    return () => {
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [dragging, dressupMissionPool, optionLookup]);

  if (pendingChallenge && isChallengeStarted) {
    return (
      <TracePracticeView
        item={pendingChallenge.item}
        category={pendingChallenge.category}
        onBack={() => {
          setPendingChallenge(null);
          setIsChallengeStarted(false);
        }}
        onComplete={() => {
          const minutesDelta = Math.min(5, (Date.now() - challengeStartRef.current) / 60000);
          onChallengeComplete(pendingChallenge.item, pendingChallenge.category, minutesDelta);
          const completionMessage = getDressupCompletionMessage(pendingChallenge, sharkConfig, optionLookup);
          lastChallengeCharRef.current = pendingChallenge.item.char;
          count(0);
          advance(turn + 1);
          try {
            localStorage.setItem('shark.dress.turn', String(turn + 1));
          } catch {
            /* Use this session. */
          }
          applyActionRef.current?.();
          setSuccessTip(completionMessage);
          speak(completionMessage, 'zh-CN', 0.9);
          setPendingChallenge(null);
          setIsChallengeStarted(false);
          window.setTimeout(() => setSuccessTip(''), 1300);
        }}
        sharkConfig={sharkConfig}
        customImage={customImages[pendingChallenge.item.char] || null}
        customImageVoice={customImageVoices[pendingChallenge.item.char] || null}
        onUpdateImage={(img, voiceLabel) => onUpdateImage(pendingChallenge.item.char, img, voiceLabel)}
        progressLevels={getProgressLevels(pendingChallenge.item, pendingChallenge.category)}
        onAttemptAnalyzed={(attempt) =>
          onChallengeAttempt(pendingChallenge.item, pendingChallenge.category, attempt)
        }
        difficultyMode="guide"
        theme={theme}
        themeUpgradeLevel={themeUpgradeLevel}
        skipDemo
      />
    );
  }

  return (
    <div className="h-full bg-ocean-500 overflow-y-auto">
      <div className="max-w-6xl mx-auto p-4 md:p-2 pb-3">
        <div className="flex justify-between items-center mb-1 sticky top-0 bg-ocean-500/90 backdrop-blur-sm z-20 py-2">
          <button
            onClick={onBack}
            className="bg-white/20 p-3 rounded-full text-white text-2xl active:scale-95"
          >
            🔙
          </button>
          <h1 className="text-3xl md:text-5xl font-black text-white">换装大冒险</h1>
          <button
            onClick={onOpenSettings}
            className="bg-white p-3 rounded-full shadow-lg active:scale-95 transition-transform"
          >
            <span className="text-3xl">⚙️</span>
          </button>
        </div>

        <div className="bg-white rounded-3xl p-2 md:p-3 shadow-[0_8px_0_rgba(0,0,0,0.12)]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-2">
            <div className="flex gap-2">
              {scenes.slice(page * 3, page * 3 + 3).map((x) => (
                <button
                  key={x.name}
                  aria-pressed={scene === x}
                  className="flex-1 rounded-2xl text-ocean-900 font-black bg-sky-50 aria-pressed:bg-amber-200 py-3"
                  onClick={() => {
                    select(x);
                    show('');
                    speak(x.question);
                  }}
                >
                  {x.name}
                </button>
              ))}
              <button
                className="bg-sky-100 p-3 rounded-xl font-black"
                onClick={() => {
                  const n = (page + 1) % Math.ceil(scenes.length / 3);
                  turnPage(n);
                  select(scenes[n * 3]);
                  show('');
                  speak(scenes[n * 3].question);
                }}
              >
                换一组
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {SHARK_THEME_ORDER.map((themeId) => (
                <button
                  key={themeId}
                  onClick={() => {
                    show('');
                    onApplyTheme(themeId);
                  }}
                  className={`rounded-xl border px-1 py-2 text-center ${
                    theme === themeId ? 'border-ocean-500 bg-ocean-50' : 'border-gray-200 bg-white'
                  }`}
                >
                  <p className="text-sm font-black text-ocean-900">
                    {SHARK_THEME_PRESETS[themeId].icon} {SHARK_THEME_PRESETS[themeId].label}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border-4 border-ocean-100 bg-gradient-to-b from-white to-ocean-50/60 p-1">
            <div className="grid grid-cols-1 min-[700px]:grid-cols-3 min-[700px]:grid-rows-3 gap-3">
              <div className="rounded-2xl border border-ocean-100 bg-white p-2 min-[700px]:col-start-2 min-[700px]:row-start-1">
                <p className="text-xs font-black text-ocean-800 mb-2">颜色</p>
                <div className="grid grid-cols-6 min-[700px]:grid-cols-4 gap-2">
                  {SHARK_COLOR_OPTIONS.map((color) => (
                    <button
                      key={color}
                      onClick={() => openColorChallenge(color)}
                      title={COLOR_LABELS[color]}
                      className={`w-8 h-8 md:w-9 md:h-9 rounded-full border-4 mx-auto ${
                        sharkConfig.color === color ? 'border-gray-800 scale-105' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: SHARK_PALETTES[color].body }}
                    />
                  ))}
                </div>
              </div>

              <div
                ref={dropZoneRef}
                className={`rounded-3xl border-4 p-3 min-[700px]:p-1 flex items-center justify-center transition-colors min-[700px]:col-start-2 min-[700px]:row-start-2 ${
                  isDropActive ? 'border-ocean-400 bg-ocean-50' : 'border-ocean-100 ' + scene.bg
                }`}
              >
                <div
                  className={
                    'w-72 h-52 min-[700px]:w-72 min-[700px]:h-36 ' +
                    (feedback === scene.win ? 'animate-bounce-gentle' : '')
                  }
                >
                  <FriendlyShark
                    className="w-full h-full"
                    config={sharkConfig}
                    theme={theme}
                    upgradeLevel={themeUpgradeLevel}
                  />
                </div>
              </div>

              <button
                className="bg-ocean-800 rounded-3xl text-white font-bold p-3 min-[700px]:row-start-3 min-[700px]:col-start-3"
                onClick={() => {
                  const msg = ready
                    ? scene.win
                    : '看看' +
                      SHARK_ACCESSORY_SLOT_LABELS[
                        SHARK_ACCESSORY_SLOT_ORDER.find((slot) =>
                          optionsBySlot[slot].some((o) => o.id === scene.keys[0]),
                        )!
                      ] +
                      '里有什么？';
                  logPlay('换装', ready ? 'finish' : 'help');
                  show(msg);
                  speak(msg);
                }}
              >
                <span className="block text-lg mb-2">{feedback || scene.question}</span>
                <span className="inline-block rounded-full px-5 py-2 text-sky-950 bg-amber-200">
                  {ready ? '出发！' : '听一听'}
                </span>
              </button>
              {SHARK_ACCESSORY_SLOT_ORDER.map((slot) => (
                <div
                  key={slot}
                  className={`rounded-2xl border border-ocean-100 bg-white p-2 ${SLOT_BODY_POSITIONS[slot]}`}
                >
                  <p className="text-xs font-black text-ocean-800 mb-2">
                    {SHARK_ACCESSORY_SLOT_LABELS[slot]}
                  </p>
                  <div className="grid grid-cols-4 gap-1">
                    {optionsBySlot[slot].map((option) => {
                      const isSelected = sharkConfig.accessories[slot] === option.id;
                      return (
                        <button
                          key={`${slot}:${option.id}`}
                          onPointerDown={(event) => beginDragOption(event, slot, option.id, option.icon)}
                          onClick={() => handleOptionClick(slot, option.id)}
                          className={`rounded-xl border p-1 min-h-[55px] w-full text-center active:scale-95 touch-none select-none ${
                            isSelected ? 'border-ocean-500 bg-ocean-50' : 'border-gray-200 bg-white'
                          }`}
                          style={{ touchAction: 'none' }}
                        >
                          <p className="text-xl leading-none">{option.icon}</p>
                          <p className="text-xs font-black text-gray-600 mt-1 leading-tight">
                            {option.label}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {dragging && (
        <div
          className="fixed z-[75] pointer-events-none text-4xl"
          style={{ left: dragging.x - 16, top: dragging.y - 24 }}
        >
          {dragging.icon}
        </div>
      )}

      {pendingChallenge && !isChallengeStarted && (
        <div className="fixed inset-0 z-[76] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl text-center">
            <p className="text-5xl mb-2">📝</p>
            <h2 className="text-2xl font-black text-ocean-900 mb-1">{pendingChallenge.title}</h2>
            <p className="text-sm font-bold text-gray-500 mb-4">{pendingChallenge.hint}</p>
            <div className="rounded-2xl bg-ocean-50 p-4 mb-4">
              <FriendlyShark
                className="mx-auto w-40 h-28"
                config={{
                  ...sharkConfig,
                  accessories: {
                    ...sharkConfig.accessories,
                    [pendingChallenge.slot!]: pendingChallenge.selectionId,
                  },
                }}
                theme={theme}
                upgradeLevel={themeUpgradeLevel}
              />
              <p className="text-6xl font-black text-ocean-900">{pendingChallenge.item.char}</p>
              <p className="text-xs font-black text-gray-500 mt-1">{pendingChallenge.item.word}</p>
            </div>
            <button
              onClick={() => {
                challengeStartRef.current = Date.now();
                setIsChallengeStarted(true);
              }}
              className="w-full bg-ocean-500 text-white text-xl font-black py-3 rounded-2xl mb-2"
            >
              开始书写
            </button>
            <button
              onClick={() => setPendingChallenge(null)}
              className="w-full bg-ocean-100 text-ocean-900 text-base font-black py-2 rounded-2xl"
            >
              稍后
            </button>
          </div>
        </div>
      )}

      {successTip && (
        <div className="fixed inset-x-0 bottom-5 flex justify-center z-[77] pointer-events-none">
          <div className="bg-white rounded-full px-6 py-3 shadow-xl text-ocean-900 font-black">
            {successTip}
          </div>
        </div>
      )}
    </div>
  );
};

export default DressUpAdventure;
