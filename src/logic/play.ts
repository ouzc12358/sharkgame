// Local, bounded observations. Don't infer motivation from a score.
export type EventKind = 'try' | 'retry' | 'help' | 'finish' | 'create' | 'challenge';
type Entry = { area: string; kind: EventKind; at: number };
const key = 'shark.play.v2';
export function readLocal<T>(name: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(name) || 'null') ?? fallback;
  } catch {
    return fallback;
  }
}
export function saveLocal(name: string, value: unknown) {
  try {
    localStorage.setItem(name, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export function events() {
  const list = readLocal<Entry[]>(key, []);
  return Array.isArray(list)
    ? list.filter((e) => e && typeof e.area === 'string' && Number.isFinite(e.at))
    : [];
}
export function logPlay(area: string, kind: EventKind) {
  saveLocal(key, [...events().slice(-199), { area, kind, at: Date.now() }]);
}
export function todayNote() {
  const list = events().filter((e) => new Date(e.at).toDateString() === new Date().toDateString());
  if (!list.length) return '';
  const count = (kind: EventKind) => list.filter((e) => e.kind === kind).length;
  return (
    '近期样本 · ' +
    [...new Set(list.map((e) => e.area))].join('、') +
    '。再试 ' +
    count('retry') +
    ' 次，提示 ' +
    count('help') +
    ' 次，存画 ' +
    count('create') +
    ' 次，主动加难 ' +
    count('challenge') +
    ' 次。'
  );
}

// Commit only after success. Abandoning a round keeps the same question.
export function position(area: string) {
  const n = readLocal<number>('shark.round.' + area, 0);
  return Number.isSafeInteger(n) && n >= 0 ? n : 0;
}
export function complete(area: string, index: number) {
  saveLocal('shark.round.' + area, index + 1);
  logPlay(area, 'finish');
}
