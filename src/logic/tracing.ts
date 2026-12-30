import { Point, StrokeGuide } from '../../types';
import { MissionItem } from './missions';
import { clampToViewBox, parseViewBox } from './viewBox';

export type LearningCategory = 'letters' | 'numbers' | 'shapes' | 'hanzi';

export const dist = (p1: Point, p2: Point) => {
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  return Math.sqrt(dx * dx + dy * dy);
};

export const getPathPoints = (svgPathString: string, numPoints = 100): Point[] => {
  if (!svgPathString) return [];
  try {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', svgPathString);
    const length = path.getTotalLength();
    if (!Number.isFinite(length) || length <= 0) return [];

    const points: Point[] = [];
    for (let i = 0; i <= numPoints; i++) {
      const p = path.getPointAtLength((i / numPoints) * length);
      points.push({ x: p.x, y: p.y });
    }
    return points;
  } catch {
    return [];
  }
};

export const splitPathStrokes = (d: string): string[] => {
  if (!d || !d.trim()) return [];
  const matches = d.match(/[Mm][^Mm]*/g);
  if (!matches || matches.length === 0) return [d];
  return matches.map((segment) => segment.trim()).filter(Boolean);
};

export const getStrokeGuides = (d: string, viewBox?: string): StrokeGuide[] => {
  if (!d) return [];
  const bounds = parseViewBox(viewBox);
  const segments = splitPathStrokes(d);

  try {
    const rawGuides = segments
      .map<StrokeGuide | null>((seg, i) => {
        try {
          const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          path.setAttribute('d', seg);
          const len = path.getTotalLength();
          if (!Number.isFinite(len) || len <= 0) return null;

          const start = path.getPointAtLength(0);
          const offset = Math.min(bounds.width * 0.08, len / 2);
          const end = path.getPointAtLength(offset);
          const angle = Math.atan2(end.y - start.y, end.x - start.x) * (180 / Math.PI);

          return {
            id: i + 1,
            x: start.x,
            y: start.y,
            angle,
          };
        } catch {
          return null;
        }
      })
      .filter((g): g is StrokeGuide => Boolean(g));

    const overlapDistance = Math.max(2.5, Math.min(bounds.width, bounds.height) * 0.04);
    const spreadOffset = Math.max(4.5, Math.min(bounds.width, bounds.height) * 0.07);
    const pad = Math.max(1, Math.min(bounds.width, bounds.height) * 0.06);

    return rawGuides.map((guide, index) => {
      const overlapping = rawGuides
        .slice(0, index)
        .filter((g) => dist({ x: g.x, y: g.y }, { x: guide.x, y: guide.y }) < overlapDistance).length;

      if (overlapping === 0) return guide;

      const radialAngle = (guide.angle + overlapping * 70) * (Math.PI / 180);
      const offset = spreadOffset * overlapping;
      const moved = clampToViewBox(
        guide.x + Math.cos(radialAngle) * offset,
        guide.y + Math.sin(radialAngle) * offset,
        bounds,
        pad,
      );
      return {
        ...guide,
        x: moved.x,
        y: moved.y,
      };
    });
  } catch {
    return [];
  }
};

export const getPracticeItemKey = (char: string, category: LearningCategory | MissionItem['type']) => {
  if (category === 'numbers' || category === 'number') return `number:${char}`;
  if (category === 'shapes' || category === 'shape') return `shape:${char}`;
  if (category === 'hanzi') return `hanzi:${char}`;
  return `letter:${char}`;
};

export const missionTypeToCategory = (type: MissionItem['type']): LearningCategory => {
  if (type === 'number') return 'numbers';
  if (type === 'shape') return 'shapes';
  return 'letters';
};

// Match the raw motion, not the magnetically corrected display stroke.
export function followsStroke(input: Point[], guide: Point[], scale: number, tolerance: number) {
  if (!input.length || !guide.length) return false;
  const length = (points: Point[]) => points.reduce((n, p, i) => (i ? n + dist(p, points[i - 1]) : 0), 0);
  const span = length(guide);
  const travel = length(input);
  const radius = scale * tolerance;
  if (dist(input[0], guide[0]) > radius || dist(input.at(-1)!, guide.at(-1)!) > radius) return false;
  if (span <= 2 * scale) return travel < 2 * radius;
  if (travel < span * 0.7 || travel > span * 1.85 + radius) return false;
  // Compare at equal fractions of distance so speed and event frequency don't matter.
  let i = 1,
    covered = 0,
    misses = 0;
  for (let j = 0; j < guide.length; j++) {
    const target = (travel * j) / (guide.length - 1);
    while (i < input.length - 1 && covered + dist(input[i - 1], input[i]) < target) {
      covered += dist(input[i - 1], input[i++]);
    }
    const a = input[i - 1],
      b = input[i];
    const t = (target - covered) / (dist(a, b) || 1);
    const gap = dist(guide[j], { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    if (gap > radius * 1.6) return false;
    if (gap > radius) misses++;
  }
  return misses < guide.length * 0.12;
}
