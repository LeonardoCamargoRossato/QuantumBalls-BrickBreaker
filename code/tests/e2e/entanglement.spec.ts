import { test, expect } from '@playwright/test';

for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
  test(`V5.2 subset, atomic preview and integrated detonation at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => localStorage.setItem('quantum-balls-progress-v1', JSON.stringify({ unlockedPhase: 99, lastPhase: 90, tutorialSeen: true, tutorialVersion: 2 })));
    await page.goto('./');
    await page.getByRole('button', { name: 'Fases', exact: true }).click();
    for (let level = 0; level < 9; level++) await page.getByRole('button', { name: 'Próximo nível' }).click();
    await page.getByRole('button', { name: /Jogar fase 91/i }).click();
    await page.getByRole('button', { name: 'Emaranhamento · escolher número' }).click();
    await page.getByRole('button', { name: /Número 5/ }).click();
    const members = page.getByRole('button', { name: /Bloco linha/ });
    const count = await members.count();
    expect(count).toBeGreaterThanOrEqual(2);
    for (let i = 1; i < count; i++) await members.nth(i).click();
    await expect(page.getByRole('button', { name: 'Confirmar emaranhamento' })).toBeDisabled();
    await members.nth(1).click();
    await expect(page.getByText('2 blocos selecionados · mínimo 2')).toBeVisible();
    const label = await members.first().getAttribute('aria-label');
    const [, rowText, columnText] = label!.match(/linha (\d+), coluna (\d+)/)!;
    await page.screenshot({ path: `artifacts/v52-selection-${viewport.width}.png` });
    await page.getByRole('button', { name: 'Confirmar emaranhamento' }).click();
    await page.getByRole('button', { name: 'Bomba atômica: 2 usos' }).click();
    const canvas = page.getByTestId('game-canvas');
    const bounds = (await canvas.boundingBox())!;
    // Same declarative grid geometry as the production renderer; no test-only game mutation.
    const cellWidth = Math.min(bounds.width * 0.92 / 12, 84);
    const cellHeight = Math.max(22, Math.min(34, bounds.height * 0.034));
    const left = (bounds.width - cellWidth * 12) / 2;
    const top = Math.max(66, bounds.height * 0.105);
    await canvas.click({ position: { x: left + (Number(columnText) - 0.5) * cellWidth, y: top + (Number(rowText) - 0.5) * cellHeight } });
    await expect(page.getByText('COMBO QUÂNTICO · Emaranhamento + Bomba Atômica: 2 blocos')).toBeVisible();
    await page.screenshot({ path: `artifacts/v52-combo-preview-${viewport.width}.png` });
    await page.getByRole('button', { name: 'Confirmar detonação' }).click();
    await expect(page.getByRole('button', { name: 'Confirmar detonação' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Bomba recarrega em 10 ciclos/ })).toBeDisabled();
    await page.screenshot({ path: `artifacts/v52-combo-impact-${viewport.width}.png` });
    expect(await page.locator('video').count()).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(errors).toEqual([]);
  });
}
