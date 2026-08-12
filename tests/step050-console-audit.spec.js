import { expect, test } from '@playwright/test';

const attachAudit = (page) => {
  const events = [];
  const errors = [];
  const record = (kind, severity, detail) => {
    const entry = { kind, severity, detail };
    events.push(entry);
    if (severity === 'error') errors.push(entry);
  };

  page.on('console', (message) =>
    record('console', message.type() === 'error' ? 'error' : 'info', {
      type: message.type(),
      text: message.text(),
    }),
  );
  page.on('pageerror', (error) => record('pageerror', 'error', error.message));
  page.on('requestfailed', (request) =>
    record('requestfailed', 'error', {
      method: request.method(),
      url: request.url(),
      failure: request.failure()?.errorText ?? 'unknown',
    }),
  );
  page.on('response', (response) => {
    if (response.status() >= 400)
      record('http', 'error', { status: response.status(), url: response.url() });
  });
  page.on('crash', () => record('crash', 'error', 'page crashed'));
  page.on('dialog', (dialog) => {
    record('dialog', 'error', { type: dialog.type(), message: dialog.message() });
    void dialog.dismiss();
  });

  return { events, errors };
};

const recordState = async (page, states) => {
  const heading = await page.locator('#mission-title').textContent();
  if (heading) states.add(heading.trim());
};

// @MX:ANCHOR 모든 도달 상태의 브라우저 오류는 수정 패스 진입 전 구조화된 사건으로 수집한다. @MX:REASON 눈에 보이는 정상 화면만으로 비동기 실패를 놓치지 않게 한다.
test('모든 미션·거부·undo·재판단 상태의 오류가 0개다', async ({ page }) => {
  const audit = attachAudit(page);
  const states = new Set();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await recordState(page, states);

  await page.getByRole('button', { name: '연결 수 세어 보기' }).click();
  await page.getByRole('button', { name: '한 단계 되돌리기' }).click();
  await page.getByRole('button', { name: '연결 수 세어 보기' }).click();
  await page.getByRole('button', { name: '다음 미션' }).click();
  await recordState(page, states);

  await page.getByRole('button', { name: /거리 자/ }).click();
  await page.locator('[data-destination="stay"]').last().click();
  await expect(page.getByRole('status')).toContainText('전용 도구예요');
  for (const [item, destination] of [
    ['거리 자', 'together'],
    ['요금 도장', 'together'],
    ['모두의 주소록', 'stay'],
  ]) {
    await page.getByRole('button', { name: new RegExp(item) }).click();
    await page.locator(`[data-destination="${destination}"]`).last().click();
  }
  await page.getByRole('button', { name: '한 단계 되돌리기' }).click();
  await page.getByRole('button', { name: /모두의 주소록/ }).click();
  await page.locator('[data-destination="stay"]').last().click();
  await page.getByRole('button', { name: '다음 미션' }).click();
  await recordState(page, states);

  await page.getByRole('button', { name: '복사본 새 집에 놓기' }).click();
  await page.getByRole('button', { name: '한 단계 되돌리기' }).click();
  await page.getByRole('button', { name: '복사본 새 집에 놓기' }).click();
  await page.getByRole('button', { name: '다음 미션' }).click();
  await recordState(page, states);
  await page.getByRole('button', { name: '새 주소 전달판 달기' }).click();
  await page.getByRole('button', { name: '옛 주소로 시험 우편 보내기' }).click();
  await page.getByRole('button', { name: '다음 미션' }).click();
  await recordState(page, states);

  for (const request of ['저녁 주문', '소포 요청', '예약 배달']) {
    await page.getByRole('article').filter({ hasText: request }).getByRole('button').click();
  }
  await page.getByRole('button', { name: '다음 미션' }).click();
  await recordState(page, states);

  const sceneA = page.getByRole('article').filter({ hasText: '장면 A' });
  const sceneB = page.getByRole('article').filter({ hasText: '장면 B' });
  await sceneA.getByRole('button', { name: '직접 연결 후 제거' }).click();
  await expect(page.getByRole('status')).toContainText('전달판이 필요해요');
  await sceneA.getByRole('button', { name: '전달판 유지' }).click();
  await sceneB.getByRole('button', { name: '전달판 유지' }).click();
  await expect(page.getByRole('status')).toContainText('직접 찾아갈 수 있어요');
  await sceneB.getByRole('button', { name: '직접 연결 후 제거' }).click();
  await page.getByRole('button', { name: '완료 기록 보기' }).click();
  await recordState(page, states);
  await page.getByRole('button', { name: '바뀐 집 다시 살펴보기' }).click();
  await page.getByRole('button', { name: '전달판 다시 달기' }).click();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: '처음부터' }).click();
  await page.getByRole('tab', { name: '배달 집' }).click();
  await expect(page.getByRole('tab', { name: '배달 집' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await page.getByRole('tab', { name: '배달 집' }).press('ArrowLeft');
  await expect(page.getByRole('tab', { name: '주문 집' })).toHaveAttribute('aria-selected', 'true');
  await page.waitForTimeout(100);

  expect(states.size).toBe(7);
  expect(audit.errors).toEqual([]);
  console.log(`AUDIT all-states: states=${states.size}, events=${audit.events.length}, errors=0`);
});

// @MX:NOTE 저장소 거부와 손상 기록은 정상적인 복구 분기이며 브라우저 error 이벤트를 만들지 않는다.
test('저장 실패·손상 기록 복구 분기의 오류가 0개다', async ({ browser }) => {
  const deniedContext = await browser.newContext();
  const deniedPage = await deniedContext.newPage();
  const deniedAudit = attachAudit(deniedPage);
  await deniedPage.addInitScript(() => {
    const denied = () => {
      throw new DOMException('Denied by test policy', 'SecurityError');
    };
    Storage.prototype.getItem = denied;
    Storage.prototype.setItem = denied;
    Storage.prototype.removeItem = denied;
  });
  await deniedPage.goto('/');
  await expect(deniedPage.getByRole('status')).toContainText('진행 저장 없이 계속합니다');
  await deniedPage.getByRole('button', { name: '연결 수 세어 보기' }).click();
  await deniedPage.waitForTimeout(100);
  expect(deniedAudit.errors).toEqual([]);
  await deniedContext.close();

  const corruptContext = await browser.newContext();
  const corruptPage = await corruptContext.newPage();
  const corruptAudit = attachAudit(corruptPage);
  await corruptPage.addInitScript(() =>
    localStorage.setItem('move-function-progress-v1', '{broken'),
  );
  await corruptPage.goto('/');
  await expect(corruptPage.getByRole('status')).toContainText('안전하게 처음부터 시작합니다');
  await corruptPage.waitForTimeout(100);
  expect(corruptAudit.errors).toEqual([]);
  console.log(
    `AUDIT recovery: denied-events=${deniedAudit.events.length}, corrupt-events=${corruptAudit.events.length}, errors=0`,
  );
  await corruptContext.close();
});
