import { expect, test } from '@playwright/test';

const capture = async (page, name) => {
  await page.screenshot({
    path: `step_archive/screenshots/mouse/${name}.png`,
    animations: 'disabled',
  });
};

// @MX:ANCHOR hover·click·drag·scroll은 각각 눈에 보이는 상태 변화와 검증 가능한 결과를 남긴다. @MX:REASON 마우스 조작이 장식적 반응에 그치지 않게 한다.
test('마우스 핵심 상호작용을 전후 시각 상태로 검증한다', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  const inspect = page.getByRole('button', { name: '연결 수 세어 보기' });
  const backgroundBefore = await inspect.evaluate((element) => getComputedStyle(element).backgroundColor);
  await capture(page, 'mf-hover-before');
  await inspect.hover();
  await expect(inspect).toHaveCSS('background-color', 'rgb(14, 82, 106)');
  const backgroundAfter = await inspect.evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(backgroundAfter).not.toBe(backgroundBefore);
  await capture(page, 'mf-hover-after');

  await capture(page, 'mf-click-before');
  await inspect.click();
  await expect(page.getByText('미션 완료', { exact: false })).toBeVisible();
  await capture(page, 'mf-click-after');
  await page.getByRole('button', { name: '다음 미션' }).click();

  const selectedCargo = page.getByRole('button', { name: /거리 자/ });
  await capture(page, 'mf-card-select-before');
  await selectedCargo.click();
  await expect(selectedCargo).toHaveAttribute('aria-pressed', 'true');
  await capture(page, 'mf-card-select-after');

  const draggable = page.getByRole('button', { name: /요금 도장/ });
  const dropZone = page.locator('[data-drop="together"]');
  const sourceBox = await draggable.boundingBox();
  const targetBox = await dropZone.boundingBox();
  expect(sourceBox).not.toBeNull();
  expect(targetBox).not.toBeNull();
  await capture(page, 'mf-drag-before');
  await page.mouse.move(sourceBox.x + sourceBox.width / 2, sourceBox.y + sourceBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2, {
    steps: 12,
  });
  await expect(page.locator('#app')).toHaveClass(/is-dragging/);
  await capture(page, 'mf-drag-during');
  await page.mouse.up();
  await expect(draggable).toContainText('함께 이사');
  await capture(page, 'mf-drag-after');

  await page.getByRole('button', { name: '처음부터' }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await capture(page, 'mf-scroll-before');
  await page.mouse.wheel(0, 560);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  const middleY = await page.evaluate(() => window.scrollY);
  await capture(page, 'mf-scroll-middle');
  await page.mouse.wheel(0, 5000);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(middleY);
  await expect(page.locator('footer')).toBeInViewport();
  await capture(page, 'mf-scroll-end');
});
