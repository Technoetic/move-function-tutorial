import { expect, test } from '@playwright/test';

// @MX:ANCHOR 키보드와 pointer는 같은 분류 checkpoint를 통과한다. @MX:REASON 입력 장치에 따라 학습 결과가 갈라지지 않게 한다.
test('키보드 진행과 pointer 분류가 같은 미션 상태를 만든다', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  await page.keyboard.press('Tab');
  await expect(page.locator('#app')).toHaveClass(/is-keyboard-navigation/);
  const inspect = page.getByRole('button', { name: '연결 수 세어 보기' });
  await inspect.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('미션 완료', { exact: false })).toBeVisible();

  const next = page.getByRole('button', { name: '다음 미션' });
  await next.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: '같이 갈 짐을 가려내기' })).toBeVisible();

  const cargo = page.getByRole('button', { name: /거리 자/ });
  const destination = page.locator('[data-drop="together"]');
  await cargo.click();
  await destination.click();
  await expect(cargo).toContainText('함께 이사');
});

// @MX:WARN Storage API 전체가 거부돼도 첫 미션은 시작되어야 한다. @MX:REASON 사생활 보호 모드가 학습 자체를 막아서는 안 된다.
test('저장소 접근 거부 시 저장 없이 학습을 계속한다', async ({ page }) => {
  await page.addInitScript(() => {
    const denied = () => {
      throw new DOMException('Denied by test policy', 'SecurityError');
    };
    Storage.prototype.getItem = denied;
    Storage.prototype.setItem = denied;
    Storage.prototype.removeItem = denied;
  });

  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');

  await expect(page.getByRole('heading', { name: '수상한 이삿짐 찾기' })).toBeVisible();
  await expect(page.getByRole('status')).toContainText('진행 저장 없이 계속합니다');
  await page.getByRole('button', { name: '연결 수 세어 보기' }).click();
  await expect(page.getByText('미션 완료', { exact: false })).toBeVisible();
  expect(errors).toEqual([]);
});

// @MX:NOTE 손상된 이전 기록은 폐기하고 안전한 첫 checkpoint를 렌더한다.
test('손상된 저장 snapshot은 첫 미션으로 복구한다', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('move-function-progress-v1', '{broken'));
  await page.goto('/');

  await expect(page.getByRole('heading', { name: '수상한 이삿짐 찾기' })).toBeVisible();
  await expect(page.getByRole('status')).toContainText('안전하게 처음부터 시작합니다');
  await expect(page.getByRole('button', { name: '연결 수 세어 보기' })).toBeEnabled();
});
