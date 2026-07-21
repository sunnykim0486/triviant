import { expect, test } from "@playwright/test";

test.describe("TRIVIAN 핵심 플로우", () => {
  test("준비 → 미팅 → 추천 질문 선택 → 보안 경고 → 회의록", async ({ page }) => {
    // A. 미팅 준비: 샘플 데이터 로드 후 시작
    await page.goto("/");
    await page.getByRole("button", { name: "샘플 데이터 불러오기" }).click();
    await page.getByRole("button", { name: "미팅 시작" }).click();
    await expect(page).toHaveURL(/\/meeting/);
    await expect(page.getByText("데크카본", { exact: false }).first()).toBeVisible();

    // B. Mock Audio로 샘플 대화 진행 → 대화 기록 + 번역 표시
    const mockBtn = page.getByRole("button", { name: /Mock Audio/ });
    for (let i = 0; i < 4; i++) {
      await mockBtn.click();
      await page.waitForTimeout(150);
    }
    await expect(page.getByText("40 toneladas", { exact: false }).first()).toBeVisible();
    await expect(page.getByText("40톤", { exact: false }).first()).toBeVisible({ timeout: 15_000 });

    // 추천 질문 카드 등장 (mock provider는 결정적으로 최대 3개 반환)
    const selectBtn = page.getByRole("button", { name: "이 질문 선택" }).first();
    await expect(selectBtn).toBeVisible({ timeout: 15_000 });

    // C. 선택 질문 대형 표시 모드 → 질문함 → 대화 기록에 추가
    await selectBtn.click();
    const dialog = page.getByRole("dialog", { name: "선택한 질문 표시" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: /질문함/ }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText("추천 질문 사용").first()).toBeVisible();

    // 보안·협상 경고: 승인 필요 항목("독점권 부여") 발언 감지
    const input = page.getByLabel("발언 텍스트 입력");
    await input.fill("독점권 부여를 지금 약속드릴 수 있습니다");
    await input.press("Enter");
    await expect(page.getByText("대표 승인 없이 답변할 수 없는 항목", { exact: false }).first()).toBeVisible({
      timeout: 10_000,
    });

    // D. 미팅 종료 → 회의록 생성 + 내보내기 버튼
    await page.getByRole("button", { name: /미팅 종료/ }).click();
    await expect(page).toHaveURL(/\/summary/);
    await expect(page.getByRole("heading", { name: "미팅 개요" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: /Markdown/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /기록 즉시 삭제/ })).toBeVisible();
  });

  test("대외비 미팅은 외부 AI가 비활성화된다", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "샘플 데이터 불러오기" }).click();
    await page
      .locator("select", { has: page.locator('option[value="confidential"]') })
      .selectOption("confidential");
    await page.getByRole("button", { name: "미팅 시작" }).click();
    await expect(page).toHaveURL(/\/meeting/);
    await expect(page.getByText("외부 AI API 비활성화", { exact: false }).first()).toBeVisible();
    await expect(page.getByText("대외비").first()).toBeVisible();
  });

  test("기록 즉시 삭제 후 미팅 데이터가 남지 않는다", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "샘플 데이터 불러오기" }).click();
    await page.getByRole("button", { name: "미팅 시작" }).click();
    await page.getByRole("button", { name: /Mock Audio/ }).click();
    await page.getByRole("button", { name: /미팅 종료/ }).click();
    await expect(page.getByRole("button", { name: /기록 즉시 삭제/ })).toBeVisible();
    page.on("dialog", (d) => d.accept());
    await page.getByRole("button", { name: /기록 즉시 삭제/ }).click();
    await expect(page).toHaveURL(/\/$/);
    const stored = await page.evaluate(() =>
      Object.keys(window.localStorage).filter((k) => k.startsWith("trivian:"))
    );
    expect(stored).toHaveLength(0);
  });
});
