import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch();
try {
  const p = await browser.newPage({ hasTouch: true, viewport: { width: 1194, height: 834 } });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 140));
  });
  p.setDefaultTimeout(4500);
  const click = (t) => p.getByText(t, { exact: true }).first().click();
  const state = (k) => p.evaluate((k) => JSON.parse(localStorage.getItem('sharkgame.' + k + '.v1')), k);
  const home = async () => {
    await p.reload();
    await p.getByText('写字乐园').waitFor();
  };
  const draw = async (paths) => {
    for (const points of paths) {
      await p.mouse.move(...points[0]);
      await p.mouse.down();
      for (const point of points.slice(1)) await p.mouse.move(...point);
      await p.mouse.up();
      await p.waitForTimeout(60);
    }
  };
  const strokes = async () => {
    await p.locator('canvas').waitFor();
    return p.evaluate(() => {
      const path = document.querySelector('#tracePath');
      const svg = path.ownerSVGElement;
      return path
        .getAttribute('d')
        .match(/[Mm][^Mm]*/g)
        .map((d) => {
          const part = path.cloneNode();
          part.setAttribute('d', d);
          return Array.from({ length: 15 }, (_, i) => {
            const pt = part
              .getPointAtLength((part.getTotalLength() * i) / 14)
              .matrixTransform(svg.getScreenCTM());
            return [pt.x, pt.y];
          });
        });
    });
  };
  await p.goto(process.env.TEST_URL || 'http://127.0.0.1:5176');
  await p.getByText('写字乐园').waitFor();
  await p.screenshot({ path: '/tmp/home-shark.png' });
  await click('动物画室');
  await click('小猫');
  await draw([
    [
      [450, 320],
      [545, 400],
      [610, 320],
    ],
  ]);
  await click('下一步');
  await click('存画');
  await home();
  await click('动物画室');
  await p.getByLabel('继续画').click();
  await click('返回');
  await click('动物餐厅');
  await click('分小鱼');
  for (const a of ['🐱', '🐶', '🐶', '🐱']) await click(a);
  await click('再分一次');
  await click('返回');
  await click('探索乐园');
  await click('汉字变魔术');
  await click('明');
  await click('林');
  await click('再来一个');
  await click('返回');
  await click('探索乐园');
  await click('翻牌找伙伴');
  await click('和猫比赛');
  await click('🐾');
  await click('🐾');
  await p.waitForTimeout(3650);
  assert.ok(await p.getByText('轮到你啦').count());
  console.log('art, fish, hanzi, turn taking passed');
  await home();
  await click('写字乐园');
  await click('字母');
  await click('开始');
  await click('大写');
  const a = await strokes();
  assert.equal(a.length, 3);
  const paths = await p.locator('#tracePath').evaluate((el) =>
    el
      .getAttribute('d')
      .match(/[Mm][^Mm]*/g)
      .map((d) => d.trim()),
  );
  const guide = p.locator('animateMotion[path]').first();
  assert.equal(await guide.getAttribute('path'), paths[0]);
  await draw([a[0]]);
  await click('示范这一笔');
  assert.equal(await guide.getAttribute('path'), paths[1]);
  await draw([a[1].slice(0, 5)]);
  assert.equal((await state('metrics')).attempts['letter:A'], undefined);
  await draw(a.slice(1));
  await p.waitForTimeout(650);
  assert.equal((await state('metrics')).attempts['letter:A'][0].retries, 1);
  assert.ok(JSON.stringify(await state('missions')).includes('letter:A'));
  console.log('A recovery and practice history passed');
  await home();
  await click('鲨鱼生活馆');
  for (const [width, height] of [
    [1194, 834],
    [834, 1194],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(250);
    await p.screenshot({ path: '/tmp/dress' + width + '.png' });
    const boots = await p.getByText('雨靴').boundingBox();
    assert.ok(boots && boots.y + boots.height < height);
    assert.equal(await p.evaluate(() => document.body.scrollWidth), width);
  }
  await click('雨衣');
  await click('稍后');
  assert.notEqual((await state('childState')).sharkConfig.accessories.clothes, 'raincoat');
  await click('雨衣');
  await click('开始书写');
  await draw(await strokes());
  await p.waitForTimeout(700);
  assert.equal((await state('childState')).sharkConfig.accessories.clothes, 'raincoat');
  assert.ok(JSON.stringify(await state('metrics')).includes('hanzi:水'));
  await home();
  await click('鲨鱼生活馆');
  await click('雨帽');
  assert.match(await p.locator('p.text-6xl').innerText(), /^[A-Z]$/);
  console.log('dress-up cancel, write and equip passed', errors);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
