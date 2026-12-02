import { expect, test } from '@playwright/test';

test('home offers a playable game and the canvas can be paused and resumed', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: /Quebre blocos/i })).toBeVisible();
  await page.getByRole('button', { name: 'Jogar agora' }).click();
  const canvas = page.getByTestId('game-canvas');
  await expect(canvas).toBeVisible();
  const bounds = await canvas.boundingBox();
  expect(bounds?.width).toBeGreaterThan(280);
  expect(bounds?.height).toBeGreaterThan(300);
  await page.getByRole('button', { name: 'Pausar' }).click();
  await expect(page.getByRole('heading', { name: 'Respire e continue' })).toBeVisible();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByRole('heading', { name: 'Respire e continue' })).toBeHidden();
});

test('phase selection shows ten levels and only unlocked phases can start', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Fases', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Selecione uma fase' })).toBeVisible();
  await expect(page.locator('.level-card')).toHaveCount(10);
  await expect(page.getByRole('button', { name: /Fase 2 bloqueada/i })).toBeDisabled();
  await page.getByRole('button', { name: /Jogar fase 1/i }).click();
  await expect(page.getByTestId('game-canvas')).toBeVisible();
});

test('settings persist locally and the app uses only the complete Portuguese locale', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Configurações' }).click();
  await page.getByRole('checkbox', { name: 'Ativar efeitos sonoros' }).uncheck();
  await page.getByRole('checkbox', { name: 'Ativar trilha sonora' }).uncheck();
  await page.getByLabel('Volume da música').fill('0.4');
  await page.getByRole('button', { name: 'Silenciar tudo' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Configurações' }).click();
  await expect(page.getByRole('checkbox', { name: 'Ativar efeitos sonoros' })).not.toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'Ativar trilha sonora' })).not.toBeChecked();
  await expect(page.getByLabel('Volume da música')).toHaveValue('0.4');
  await expect(page.getByRole('button', { name: 'Ativar áudio' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: /Idioma ativo: português do Brasil/ })).toBeDisabled();
});

test('mobile canvas uses the available area without horizontal page overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await page.getByRole('button', { name: 'Jogar agora' }).click();
  const canvas = page.getByTestId('game-canvas');
  await expect(canvas).toBeVisible();
  const metrics = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
  expect(metrics.width).toBeLessThanOrEqual(metrics.innerWidth);
  const bounds = await canvas.boundingBox();
  expect(bounds?.width).toBeGreaterThan(350);
  expect(bounds?.height).toBeGreaterThan(500);
});
