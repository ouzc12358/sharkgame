import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { lessons } from '../src/modules/cat/lessons.ts';
const b = await chromium.launch();
try {
  const p = await b.newPage({ viewport: { width: 1194, height: 834 }, hasTouch: true });
  p.setDefaultTimeout(6000);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('ERR_TUNNEL_CONNECTION_FAILED')) errors.push(m.text());
  });
  p.on('requestfailed', (r) => {
    if (new URL(r.url()).hostname !== 'static.cloudflareinsights.com') errors.push(r.url());
  });
  await p.addInitScript(() => {
    window.spoken = [];
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        cancel() {},
        getVoices: () => [{ lang: 'zh-CN', name: 'Test' }],
        speak: (u) => window.spoken.push(u.text),
        addEventListener() {},
        removeEventListener() {},
      },
    });
    window.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text;
      }
    };
  });
  const click = (t) => p.getByText(t, { exact: true }).first().click();
  await p.goto(process.env.TEST_URL || 'http://127.0.0.1:5176');
  await click('动物画室');
  const board = p.getByLabel('动物画板');
  assert.equal(await board.count(), 0);
  await p.screenshot({ path: '/tmp/animals.png' });
  for (const [i, l] of lessons.entries()) {
    if (i) await p.getByText(/换伙伴/).click();
    await click(l.name);
    for (const [j, [cue, d]] of l.steps.entries()) {
      if (j) await click('下一步');
      await p.waitForFunction((c) => window.spoken.at(-1) === c, cue);
      const valid = await board.evaluate((el, d) => {
        const paths = [...el.querySelectorAll('animateMotion')];
        return (
          paths.map((p) => p.getAttribute('path')).join('') === d &&
          [...el.querySelectorAll('path[pathLength]')].every((p) => p.getTotalLength() > 0)
        );
      }, d);
      assert.ok(valid, l.name + cue);
    }
    await click('下一步');
    assert.equal(await board.locator('animateMotion').count(), 0);
  }
  console.log('all lessons: voice queue, animated paths, free mode');
  await p.getByText(/换伙伴/).click();
  await click('大鲨鱼');
  await p.waitForTimeout(450);
  const progress = await board.evaluate((el) => el.querySelector('circle').getCTM().e);
  await p.waitForTimeout(400);
  assert.notEqual(progress, await board.evaluate((el) => el.querySelector('circle').getCTM().e));
  await p.waitForTimeout(2350);
  assert.ok((await board.evaluate((el) => el.getCurrentTime())) < 1.5);
  await click('暂停循环');
  await p.getByLabel('再看一次').click();
  await click('记忆画');
  await click('看图画');
  await click('自由画');
  const box = await board.boundingBox();
  await p.touchscreen.tap(box.x + 120, box.y + 120);
  await click('存画');
  await click('返回');
  await click('探索乐园');
  await click('汉字造景');
  await p.getByLabel('我的画').waitFor();
  assert.equal(
    await p.getByLabel('我的画').locator('path').getAttribute('d'),
    await p.evaluate(() => JSON.parse(localStorage.getItem('shark.cat.v1'))[0][0].d),
  );
  await click('海');
  await click('鱼');
  await click('下个故事');
  await click('自由造景');
  await click('返回');
  await click('探索乐园');
  await click('汉字变魔术');
  await click('林');
  await p.reload();
  await click('探索乐园');
  await click('汉字变魔术');
  await click('日');
  await click('再来一个');
  await click('返回');
  await click('探索乐园');
  await click('翻牌找伙伴');
  await click('挑战');
  await click('一起找');
  assert.equal(await p.getByText('🐾', { exact: true }).count(), 12);
  await p.reload();
  await click('鲨鱼生活馆');
  await click('换一组');
  await click('换一组');
  await p.getByText(/滑板/).first().waitFor();
  await p.reload();
  await click('运动冒险');
  await click('抽一个新动作');
  await p.reload();
  await click('探索乐园');
  await click('藏猫猫');
  await click('队伍掉头');
  const direction = p.getByText(/掉头$/).last();
  const original = await direction.innerText();
  await direction.click();
  assert.notEqual(await direction.innerText(), original);
  await p.screenshot({ path: '/tmp/position.png' });
  await click('听音摆一摆');
  for (const pair of [
    ['左边', '右边'],
    ['上面', '下面'],
    ['前面', '后面'],
    ['里面', '外面'],
  ]) {
    const prompt = await p.locator('section button').nth(3).innerText();
    const side = pair.findIndex((word) => prompt.includes(word));
    assert.ok(side >= 0, prompt);
    const reverse = await p.getByText(/向左走/).count();
    await p.getByLabel('落脚点' + (reverse ? 1 - side : side)).click();
    await click('再来一个');
  }
  await click('返回');
  await click('探索乐园');
  await click('小猫回家');
  await click('一起找路');
  await p.screenshot({ path: '/tmp/trail.png' });
  assert.deepEqual(errors, []);
  console.log('re-entry, creation transfer, challenge, dress-up, skate and trail passed');
} finally {
  await b.close();
}
