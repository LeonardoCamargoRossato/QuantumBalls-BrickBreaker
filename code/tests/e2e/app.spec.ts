import { expect, test } from '@playwright/test';

test('home offers a playable game and the canvas can be paused and resumed', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: /Quebre blocos/i })).toBeVisible();
  await page.getByRole('button', { name: 'Jogar agora' }).click();
  await expect(page.getByTestId('game-canvas')).toBeVisible();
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

test('tutorial can be skipped once and normal play opens the campaign afterward', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Jogar agora' }).click();
  await expect(page.getByTestId('game-canvas')).toBeVisible();
  await page.getByRole('button', { name: 'Pular tutorial' }).click();
  await expect(page.getByText('01')).toBeVisible();
  await page.getByRole('button', { name: 'Voltar ao menu' }).click();
  await page.getByRole('button', { name: 'Jogar agora' }).click();
  await expect(page.getByRole('heading', { name: 'Uma molécula em jogo' })).toBeHidden();
});

test('phase selection shows ten levels and only unlocked phases can start', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Fases', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Selecione uma fase' })).toBeVisible();
  await expect(page.locator('.level-card')).toHaveCount(10);
  await expect(page.getByRole('button', { name: 'TUTORIAL' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Fase 2 bloqueada/i })).toBeDisabled();
  await page.getByRole('button', { name: /Jogar fase 1/i }).click();
  await expect(page.getByTestId('game-canvas')).toBeVisible();
});

test('phase 31 defeat shows retry and initializes repeated attempts with one life', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('quantum-balls-progress-v1', JSON.stringify({ unlockedPhase: 30, lastPhase: 30 })));
  await page.goto('./');
  await page.getByRole('button', { name: 'Fases', exact: true }).click();
  for (let level = 0; level < 3; level += 1) await page.getByRole('button', { name: 'Próximo nível' }).click();
  await expect(page.getByRole('button', { name: 'TUTORIAL' })).toHaveCount(0);
  await page.getByRole('button', { name: /Jogar fase 31/i }).click();
  for (let attempt = 0; attempt < 2; attempt += 1) {
    await page.getByRole('button', { name: 'Forçar derrota de teste' }).click();
    await expect(page.getByRole('heading', { name: 'PERDEU!' })).toBeVisible();
    await expect(page.getByText('Você perdeu sua última partícula.')).toBeVisible();
    await expect(page.getByRole('button', { name: /Tentar de novo/i })).toBeVisible();
    if (attempt === 0) await page.screenshot({ path: 'artifacts/v42-phase31-defeat.png' });
    await page.getByRole('button', { name: /Tentar de novo/i }).click();
    await expect(page.getByRole('heading', { name: 'PERDEU!' })).toBeHidden();
    await expect(page.getByTestId('game-canvas')).toBeVisible();
    await expect(page.getByLabel('1 vidas')).toBeVisible();
  }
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

test('battle strategies reveal discovered mechanics and hide future details', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Estratégias de Batalha' }).click();
  await expect(page.getByRole('heading', { name: 'Estratégias de Batalha' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Controles' })).toBeVisible();
  await expect(page.getByText('Avance pela campanha para revelar este fenômeno.').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Lançador e emaranhamento' })).toHaveCount(0);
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

test('campaign exposes level 6, migrates a cleared legacy phase 60, and keeps a vertical canvas', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem('quantum-balls-progress-v1', JSON.stringify({
    unlockedPhase: 59,
    lastPhase: 59,
    bestScores: { 'phase-60': 180 },
    stars: { 'phase-60': 1 },
  })));
  await page.goto('./');
  await page.getByRole('button', { name: 'Fases', exact: true }).click();
  for (let level = 0; level < 6; level += 1) await page.getByRole('button', { name: 'Próximo nível' }).click();
  await expect(page.getByText('Fases 61–70')).toBeVisible();
  await expect(page.getByRole('button', { name: /Jogar fase 61/i })).toBeEnabled();
  await page.getByRole('button', { name: /Jogar fase 61/i }).click();
  const canvas = page.getByTestId('game-canvas');
  await expect(canvas).toBeVisible();
  await page.getByRole('button', { name: 'Sair da tela cheia' }).click();
  await page.setViewportSize({ width: 1024, height: 768 });
  const bounds = await canvas.boundingBox();
  expect(bounds?.height).toBeGreaterThan(bounds?.width ?? 0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('Hard phase 71 aims by drag and launches on release without a planning dialog', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('quantum-balls-progress-v1', JSON.stringify({ unlockedPhase: 70, lastPhase: 70, tutorialSeen: true, tutorialVersion: 2 })));
  await page.goto('./');
  await page.getByRole('button', { name: 'Fases', exact: true }).click();
  for (let level = 0; level < 7; level += 1) await page.getByRole('button', { name: 'Próximo nível' }).click();
  await page.getByRole('button', { name: /Jogar fase 71/i }).click();
  const canvas = page.getByTestId('game-canvas');
  await expect(canvas).toHaveAttribute('aria-label', /segure, arraste e solte para lançar/i);
  await expect(canvas).toHaveAttribute('data-launch-status', 'ready');
  const bounds = await canvas.boundingBox();
  const startPoint = { x: bounds!.x + 0.5 * bounds!.width, y: bounds!.y + 0.7 * bounds!.height };
  const aimPoint = { x: bounds!.x + 0.82 * bounds!.width, y: bounds!.y + 0.7 * bounds!.height };
  await page.mouse.move(startPoint.x, startPoint.y);
  await page.mouse.down();
  await expect(page.getByRole('status')).toContainText('solte para lançar');
  await page.mouse.move(aimPoint.x, aimPoint.y, { steps: 5 });
  await expect(canvas).not.toHaveAttribute('data-launch-angle', '0.00');
  await page.mouse.up();
  await expect(canvas).toHaveAttribute('data-launch-status', 'playing');
  await expect(page.getByRole('heading', { name: 'Mire o canhão' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Confirmar lançamento' })).toHaveCount(0);

  const entanglement = page.getByRole('button', { name: 'Emaranhamento · escolher número' });
  await expect(entanglement).toBeEnabled();
  await entanglement.click();
  await expect(page.getByRole('heading', { name: 'Escolha os blocos numéricos' })).toBeVisible();
  await expect(page.getByRole('timer')).toBeVisible();
  await expect(page.getByLabel('Símbolos dos blocos emaranhados')).toContainText('∞');
  const numberOne = page.getByRole('button', { name: /Número 1/ });
  await expect(numberOne).toHaveCSS('border-top-color', 'rgb(85, 184, 255)');
  await expect(page.getByRole('button', { name: /Número 2/ })).toHaveCSS('border-top-color', 'rgb(67, 217, 197)');
  await expect(page.getByRole('button', { name: /Número 3/ })).toHaveCSS('border-top-color', 'rgb(164, 236, 113)');
  await expect(page.getByRole('button', { name: /Número 5/ })).toHaveCSS('border-top-color', 'rgb(255, 159, 90)');
  await numberOne.click();
  await expect(numberOne).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Entender mais' }).click();
  await expect(page.getByText(/dobro da força do elétron é dividido/i)).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar emaranhamento' }).click();
  await expect(page.getByRole('heading', { name: 'Escolha os blocos numéricos' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Emaranhamento · usado' })).toBeDisabled();
});

test('Hard cannon launches on touch pointer release after updating its aim', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('quantum-balls-progress-v1', JSON.stringify({ unlockedPhase: 70, lastPhase: 70, tutorialSeen: true, tutorialVersion: 2 })));
  await page.goto('./');
  await page.getByRole('button', { name: 'Fases', exact: true }).click();
  for (let level = 0; level < 7; level += 1) await page.getByRole('button', { name: 'Próximo nível' }).click();
  await page.getByRole('button', { name: /Jogar fase 71/i }).click();
  const canvas = page.getByTestId('game-canvas');
  const bounds = await canvas.boundingBox();
  await page.evaluate(({ left, top, width, height }) => {
    const target = document.querySelector<HTMLCanvasElement>('[data-testid="game-canvas"]')!;
    const dispatch = (type: string, clientX: number, clientY: number, buttons: number) => target.dispatchEvent(new PointerEvent(type, {
      bubbles: true, pointerId: 17, pointerType: 'touch', isPrimary: true, clientX, clientY, button: 0, buttons,
    }));
    dispatch('pointerdown', left + width * 0.5, top + height * 0.7, 1);
    dispatch('pointermove', left + width * 0.8, top + height * 0.7, 1);
    dispatch('pointerup', left + width * 0.8, top + height * 0.7, 0);
  }, { left: bounds!.x, top: bounds!.y, width: bounds!.width, height: bounds!.height });
  await expect(canvas).toHaveAttribute('data-launch-status', 'playing');
  await expect(canvas).not.toHaveAttribute('data-launch-angle', '0.00');
});

test('entanglement help opens the Battle Strategies area', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('quantum-balls-progress-v1', JSON.stringify({ unlockedPhase: 70, lastPhase: 70, tutorialSeen: true, tutorialVersion: 2 })));
  await page.goto('./');
  await page.getByRole('button', { name: 'Fases', exact: true }).click();
  for (let level = 0; level < 7; level += 1) await page.getByRole('button', { name: 'Próximo nível' }).click();
  await page.getByRole('button', { name: /Jogar fase 71/i }).click();
  await page.getByRole('button', { name: 'Emaranhamento · escolher número' }).click();
  await page.getByRole('button', { name: 'Ver estratégias' }).click();
  await expect(page.getByRole('heading', { name: 'Estratégias de Batalha' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Lançador e emaranhamento' })).toBeVisible();
});

test('Hardcore saves a local ranking entry and the final field capture', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('quantum-balls-progress-v1', JSON.stringify({ unlockedPhase: 99, lastPhase: 99, tutorialSeen: true, tutorialVersion: 2 })));
  await page.goto('./');
  await page.getByRole('button', { name: 'Modo Hardcore' }).click();
  await page.getByRole('button', { name: 'Iniciar Hardcore' }).click();
  await expect(page.getByRole('button', { name: 'Forçar derrota de teste' })).toBeVisible();
  await page.getByRole('button', { name: 'Forçar derrota de teste' }).click();
  await expect(page.getByRole('heading', { name: 'Hardcore encerrado' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Captura final do campo Hardcore' })).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Voltar ao menu' }).click();
  await page.getByRole('button', { name: 'Modo Hardcore' }).click();
  await expect(page.getByText(/1 ondas/)).toBeVisible();
  await expect(page.getByText(/colisões/)).toBeVisible();
  await expect(page.getByText('Ver captura do recorde')).toBeVisible();
});
