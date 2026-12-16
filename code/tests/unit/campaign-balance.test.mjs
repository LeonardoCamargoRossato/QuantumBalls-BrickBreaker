import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { CAMPAIGN_BALANCE, isDestructibleSymbol, resistanceForSymbol } from '../../src/game/levels/balance.js';
import levels from '../../src/game/levels/levels.json' with { type: 'json' };

const destructibleBlocks = (level) => level.layout.join('').split('').filter(isDestructibleSymbol);

test('all campaign phases meet the density and resistance limits', () => {
  assert.equal(levels.length, 100);
  for (const level of levels) {
    const blocks = destructibleBlocks(level);
    const max = Math.max(...blocks.map(resistanceForSymbol));
    const cap = level.campaignLevel <= 2
      ? CAMPAIGN_BALANCE.beginner.maximumResistance
      : CAMPAIGN_BALANCE.intermediate.maximumResistance;
    assert.ok(blocks.length >= CAMPAIGN_BALANCE.minimumDestructibleBlocks, `${level.id}: ${blocks.length} blocks`);
    assert.ok(max <= cap, `${level.id}: resistance ${max} exceeds ${cap}`);
  }
  const beginner = levels.filter((level) => level.campaignLevel <= 2);
  const intermediate = levels.filter((level) => level.campaignLevel >= 3 && level.campaignLevel <= 6);
  const average = (items) => items.reduce((sum, level) => sum + destructibleBlocks(level).length, 0) / items.length;
  assert.ok(average(beginner) >= 28, `beginner average ${average(beginner)}`);
  assert.ok(average(intermediate) >= 30, `intermediate average ${average(intermediate)}`);
  assert.equal(destructibleBlocks(levels[30]).length, 24);
  assert.equal(destructibleBlocks(levels[40]).length, 24);
  assert.ok(levels[40].layout.join('').includes('M'), 'phase 41 keeps descending stones');
});

test('tutorial skip stays outside the playfield and fullscreen uses the internal mode', async () => {
  const canvas = await readFile(new URL('../../src/game/components/GameCanvas.tsx', import.meta.url), 'utf8');
  const app = await readFile(new URL('../../src/App.tsx', import.meta.url), 'utf8');
  const styles = await readFile(new URL('../../src/styles/global.css', import.meta.url), 'utf8');
  assert.ok(canvas.indexOf('tutorial-action-bar') < canvas.indexOf('<div className="canvas-wrap">'));
  assert.match(styles, /\.tutorial-skip[^}]*background:#df772b/);
  assert.doesNotMatch(`${canvas}\n${app}`, /requestFullscreen\(|exitFullscreen\(/);
  assert.match(`${canvas}\n${app}`, /game-expanded/);
});
