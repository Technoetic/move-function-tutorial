import { expect, test } from '@playwright/test';

const screenshot = async (page, name, fullPage = true) => {
  await page.screenshot({
    path: `step_archive/screenshots/e2e/${name}.png`,
    fullPage,
    animations: 'disabled',
  });
};

// @MX:ANCHOR 각 시각 checkpoint는 저장 복원 뒤에도 같은 미션 의미를 보여야 한다. @MX:REASON 스크린샷이 일시 DOM이 아닌 사용자 경험을 증명하게 한다.
test('모든 Move Function checkpoint를 시각 기록하고 복원한다', async ({ page }) => {
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  await expect(page.getByRole('heading', { name: '수상한 이삿짐 찾기' })).toBeVisible();
  await screenshot(page, 'mf-desktop-01-inspect');
  await page.getByRole('button', { name: '연결 수 세어 보기' }).click();
  await screenshot(page, 'mf-desktop-02-references-found');
  await page.getByRole('button', { name: '다음 미션' }).click();

  for (const [item, destination] of [
    ['거리 자', 'together'],
    ['요금 도장', 'together'],
    ['모두의 주소록', 'stay'],
  ]) {
    await page.getByRole('button', { name: new RegExp(item) }).click();
    await page.locator(`[data-destination="${destination}"]`).last().click();
  }
  await screenshot(page, 'mf-desktop-03-dependencies-sorted');
  await page.getByRole('button', { name: '다음 미션' }).click();
  await page.getByRole('button', { name: '복사본 새 집에 놓기' }).click();
  await screenshot(page, 'mf-desktop-04-copy-keeps-origin');
  await page.getByRole('button', { name: '다음 미션' }).click();

  await page.getByRole('button', { name: '새 주소 전달판 달기' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: '옛 주소로 시험 우편 보내기' })).toBeVisible();
  await screenshot(page, 'mf-desktop-05-forwarding-restored');
  await page.getByRole('button', { name: '옛 주소로 시험 우편 보내기' }).click();
  await page.getByRole('button', { name: '다음 미션' }).click();

  for (const request of ['저녁 주문', '소포 요청']) {
    await page.getByRole('article').filter({ hasText: request }).getByRole('button').click();
  }
  await screenshot(page, 'mf-desktop-06-behavior-two-of-three');
  await page.reload();
  await expect(page.getByText('동작 동일 2 / 3', { exact: false })).toBeVisible();
  await page.getByRole('article').filter({ hasText: '예약 배달' }).getByRole('button').click();
  await screenshot(page, 'mf-desktop-07-behavior-preserved');
  await page.getByRole('button', { name: '다음 미션' }).click();

  const sceneA = page.getByRole('article').filter({ hasText: '장면 A' });
  await sceneA.getByRole('button', { name: '직접 연결 후 제거' }).click();
  await expect(page.getByRole('status')).toContainText('전달판이 필요해요');
  await screenshot(page, 'mf-desktop-08-unsafe-removal-blocked');
  await sceneA.getByRole('button', { name: '전달판 유지' }).click();
  await page
    .getByRole('article')
    .filter({ hasText: '장면 B' })
    .getByRole('button', { name: '직접 연결 후 제거' })
    .click();
  await page.getByRole('button', { name: '완료 기록 보기' }).click();
  await screenshot(page, 'mf-desktop-09-complete');

  await page.setViewportSize({ width: 390, height: 1800 });
  await page.reload();
  await expect(page.getByRole('heading', { name: '집은 계속 바뀝니다' })).toBeVisible();
  await screenshot(page, 'mf-mobile-01-complete-restored', false);
  await page.getByRole('button', { name: '바뀐 집 다시 살펴보기' }).click();
  await page.getByRole('button', { name: '전달판 다시 달기' }).click();
  await page.setViewportSize({ width: 390, height: 2200 });
  await screenshot(page, 'mf-mobile-02-reassessed', false);

  expect(errors).toEqual([]);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth),
  ).toBe(false);
});
