import { expect, test } from '@playwright/test';

const viewports = [
  { name: 'desktop', width: 1440, height: 1000, fullPage: true },
  { name: 'tablet', width: 768, height: 1600, fullPage: false },
  { name: 'mobile', width: 390, height: 1800, fullPage: false },
];

const capture = async (page, viewport, scene) => {
  await page.waitForTimeout(50);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.screenshot({
    path: `step_archive/screenshots/design/mf-r1-${viewport.name}-${scene}.png`,
    fullPage: viewport.fullPage,
    animations: 'disabled',
  });
};

const classifyDependencies = async (page) => {
  for (const [item, destination] of [
    ['거리 자', 'together'],
    ['요금 도장', 'together'],
    ['모두의 주소록', 'stay'],
  ]) {
    await page.getByRole('button', { name: new RegExp(item) }).click();
    await page.locator(`[data-destination="${destination}"]`).last().click();
  }
};

const expectConnectionLabelInsideLane = async (page, viewport) => {
  if (viewport.width <= 720) return;

  const lane = page.locator('.connection-lane');
  const label = lane.locator('strong');
  const [laneBox, labelBox] = await Promise.all([lane.boundingBox(), label.boundingBox()]);

  expect(laneBox).not.toBeNull();
  expect(labelBox).not.toBeNull();
  expect(labelBox.x).toBeGreaterThanOrEqual(laneBox.x);
  expect(labelBox.x + labelBox.width).toBeLessThanOrEqual(laneBox.x + laneBox.width);
  expect(laneBox.y + laneBox.height - (labelBox.y + labelBox.height)).toBeCloseTo(8, 0);
};

// @MX:NOTE 세 반응형 구조에서 같은 다섯 정보 밀도 상태를 교차 비교한다.
for (const viewport of viewports) {
  test(`${viewport.name} 주요 디자인 상태`, async ({ page }) => {
    const errors = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(error.message));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    await expectConnectionLabelInsideLane(page, viewport);
    await capture(page, viewport, 'mission1');
    await page.getByRole('button', { name: '연결 수 세어 보기' }).click();
    await page.getByRole('button', { name: '다음 미션' }).click();
    await capture(page, viewport, 'mission2');
    await classifyDependencies(page);
    await page.getByRole('button', { name: '다음 미션' }).click();
    await page.getByRole('button', { name: '복사본 새 집에 놓기' }).click();
    await page.getByRole('button', { name: '다음 미션' }).click();
    await page.getByRole('button', { name: '새 주소 전달판 달기' }).click();
    await page.getByRole('button', { name: '옛 주소로 시험 우편 보내기' }).click();
    await page.getByRole('button', { name: '다음 미션' }).click();

    for (const request of ['저녁 주문', '소포 요청']) {
      await page.getByRole('article').filter({ hasText: request }).getByRole('button').click();
    }
    await capture(page, viewport, 'mission5');
    await page.getByRole('article').filter({ hasText: '예약 배달' }).getByRole('button').click();
    await page.getByRole('button', { name: '다음 미션' }).click();
    await capture(page, viewport, 'mission6');
    await page
      .getByRole('article')
      .filter({ hasText: '장면 A' })
      .getByRole('button', { name: '전달판 유지' })
      .click();
    await page
      .getByRole('article')
      .filter({ hasText: '장면 B' })
      .getByRole('button', { name: '직접 연결 후 제거' })
      .click();
    await page.getByRole('button', { name: '완료 기록 보기' }).click();
    await expect(page.getByRole('heading', { name: '집은 계속 바뀝니다' })).toBeVisible();
    await capture(page, viewport, 'complete');

    expect(errors).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      ),
    ).toBe(false);
  });
}
