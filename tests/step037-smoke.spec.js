import { expect, test } from "@playwright/test";

// @MX:NOTE 구현 smoke는 실제 Chromium에서 여섯 미션과 반복 정리를 직접 조작한다.
test("초보자 이사 흐름을 끝까지 완료한다", async ({ page }) => {
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByRole("heading", { name: "수상한 이삿짐 찾기" })).toBeVisible();
  await page.screenshot({ path: "step_archive/screenshots/step037-initial-mf.png", fullPage: true });

  await page.getByRole("button", { name: "연결 수 세어 보기" }).click();
  await expect(page.getByText("미션 완료", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "다음 미션" }).click();

  for (const [item, destination] of [
    ["거리 자", "together"],
    ["요금 도장", "together"],
    ["모두의 주소록", "stay"],
  ]) {
    await page.getByRole("button", { name: new RegExp(item) }).click();
    await page.locator(`.action-dock [data-destination="${destination}"]`).click();
  }
  await page.getByRole("button", { name: "다음 미션" }).click();
  await page.getByRole("button", { name: "복사본 새 집에 놓기" }).click();
  await page.getByRole("button", { name: "다음 미션" }).click();
  await page.getByRole("button", { name: "새 주소 전달판 달기" }).click();
  await page.getByRole("button", { name: "옛 주소로 시험 우편 보내기" }).click();
  await page.getByRole("button", { name: "다음 미션" }).click();

  for (const request of ["저녁 주문", "소포 요청", "예약 배달"]) {
    await page.getByRole("article").filter({ hasText: request }).getByRole("button").click();
  }
  await page.getByRole("button", { name: "다음 미션" }).click();
  await page.getByRole("article").filter({ hasText: "장면 A" }).getByRole("button", { name: "전달판 유지" }).click();
  await page.getByRole("article").filter({ hasText: "장면 B" }).getByRole("button", { name: "직접 연결 후 제거" }).click();
  await page.getByRole("button", { name: "완료 기록 보기" }).click();

  await expect(page.getByRole("heading", { name: "집은 계속 바뀝니다" })).toBeVisible();
  await expect(page.locator("#app")).not.toHaveClass(/is-keyboard-navigation/);
  await expect(page.locator("#mission-title")).toBeFocused();
  await page.setViewportSize({ width: 1280, height: 1200 });
  await page.screenshot({ path: "step_archive/screenshots/step037-complete-mf.png", fullPage: true });
  await page.getByRole("button", { name: "바뀐 집 다시 살펴보기" }).click();
  await page.getByRole("button", { name: "전달판 다시 달기" }).click();
  await expect(page.getByRole("button", { name: "새 판단 완료" })).toBeDisabled();

  expect(errors).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByRole("tab", { name: "주문 집" })).toBeVisible();
  await page.screenshot({ path: "step_archive/screenshots/step037-mobile-mf.png", fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
});
