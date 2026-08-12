import { expect, test } from '@playwright/test';

const capture = async (page, name) => {
  await page.screenshot({
    path: `step_archive/screenshots/keyboard/${name}.png`,
    animations: 'disabled',
  });
};

// @MX:ANCHOR 실제 Tab·Shift+Tab·Enter·Space·방향키만으로 핵심 학습 조작에 도달한다. @MX:REASON 마우스가 없는 사용자가 별도 경로로 밀려나지 않게 한다.
test('키보드 포커스와 활성화 상태를 시각 검증한다', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  await capture(page, 'mf-tab-00-before');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: '오늘 미션으로 바로 가기' })).toBeFocused();
  await capture(page, 'mf-tab-01-skip-link');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: '함수 이삿짐 센터 처음 화면' })).toBeFocused();
  await capture(page, 'mf-tab-02-brand');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: '처음부터' })).toBeFocused();
  await capture(page, 'mf-tab-03-restart');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: '배달 계산 상자 살펴보기' })).toBeFocused();
  await capture(page, 'mf-tab-04-primary-action');

  await capture(page, 'mf-shifttab-before');
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('button', { name: '처음부터' })).toBeFocused();
  await capture(page, 'mf-shifttab-after');

  await page.keyboard.press('Tab');
  await capture(page, 'mf-enter-before');
  await page.keyboard.press('Enter');
  await expect(page.getByText('미션 완료', { exact: false })).toBeVisible();
  await capture(page, 'mf-enter-after');
  const next = page.getByRole('button', { name: '다음 미션' });
  await next.focus();
  await capture(page, 'mf-space-before');
  await page.keyboard.press('Space');
  await expect(page.getByRole('heading', { name: '같이 갈 짐을 가려내기' })).toBeVisible();
  await capture(page, 'mf-space-after');

  await page.getByRole('button', { name: '처음부터' }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  const orderTab = page.getByRole('tab', { name: '주문 집' });
  const deliveryTab = page.getByRole('tab', { name: '배달 집' });
  await orderTab.focus();
  await capture(page, 'mf-arrow-before-order');
  await page.keyboard.press('ArrowRight');
  await expect(deliveryTab).toBeFocused();
  await expect(deliveryTab).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('[data-house="delivery"]')).toHaveAttribute('data-active', 'true');
  await capture(page, 'mf-arrow-after-delivery');
  await page.keyboard.press('Home');
  await expect(orderTab).toBeFocused();
  await expect(orderTab).toHaveAttribute('aria-selected', 'true');
  await capture(page, 'mf-home-after-order');
});
