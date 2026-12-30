import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(process.env.TEST_URL || 'http://127.0.0.1:5176');
  const report = await page.evaluate(async () => {
    const { LETTERS, LOWERCASE_LETTER_ITEMS, SHAPE_ITEMS } = await import('/constants.ts');
    const { HANZI_WRITING_ITEMS } = await import('/src/modules/hanzi/hanziWritingData.ts');
    const { splitPathStrokes, getPathPoints, followsStroke } = await import('/src/logic/tracing.ts');
    const { computeTraceMetrics } = await import('/src/logic/metrics.ts');
    const items = [...LETTERS, ...LOWERCASE_LETTER_ITEMS, ...SHAPE_ITEMS, ...HANZI_WRITING_ITEMS];
    const failures = [];
    let strokes = 0;
    const straight = getPathPoints('M 0 0 L 80 0', 70);
    const four = Array(4).fill(straight);
    if (computeTraceMetrics(four, four).scores.continuity !== 1) failures.push('natural lifts');
    for (const item of items) {
      const paths = splitPathStrokes(item.svgPath);
      if (item.strokeGuides?.length && item.strokeGuides.length !== paths.length)
        failures.push(item.char + ' hints');
      for (const d of paths) {
        const points = getPathPoints(d, 70);
        strokes++;
        const matches = (p) => followsStroke(p, points, 1, 8);
        if (!matches(points) || matches([{ x: -50, y: -50 }])) failures.push(item.char + ' ' + d);
        if (
          points.length &&
          Math.hypot(points[0].x - points[70].x, points[0].y - points[70].y) > 18 &&
          (matches(points.slice(0, 30)) || matches(points.slice().reverse()))
        )
          failures.push(item.char + ' partial');
      }
    }
    return { items: items.length, strokes, failures };
  });
  console.log(report);
  assert.deepEqual(report.failures, []);
} finally {
  await browser.close();
}
