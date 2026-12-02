import type { QuantumBreakoutEngine } from '../engine/QuantumBreakoutEngine.js';

const BACKGROUND = '#070b19';

export function drawGame(ctx: CanvasRenderingContext2D, engine: QuantumBreakoutEngine, width: number, height: number, reducedMotion: boolean): void {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = BACKGROUND;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.strokeStyle = 'rgba(105, 142, 202, 0.055)';
  ctx.lineWidth = 1;
  const gridStep = Math.max(28, Math.min(44, width * 0.075));
  for (let x = 12; x < width; x += gridStep) {
    ctx.beginPath();
    ctx.moveTo(x, 44);
    ctx.lineTo(x, height - 28);
    ctx.stroke();
  }
  for (let y = 54; y < height; y += gridStep) {
    ctx.beginPath();
    ctx.moveTo(12, y);
    ctx.lineTo(width - 12, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(119, 160, 229, 0.28)';
  ctx.lineWidth = 1.5;
  roundedRect(ctx, 12, 44, width - 24, height - 72, 12);
  ctx.stroke();
  ctx.restore();

  const slitGate = engine.levels[engine.levelIndex]?.slitGate;
  if (slitGate && engine.cell) {
    const cell = engine.cell;
    const gateY = cell.top + slitGate.row * cell.height;
    ctx.save();
    ctx.strokeStyle = 'rgba(102, 222, 255, .78)';
    ctx.lineWidth = Math.max(2, cell.height * 0.12);
    ctx.shadowColor = '#55dcff'; ctx.shadowBlur = 8;
    for (let column = 0; column < cell.columns; column += 1) {
      if (slitGate.openings.includes(column)) continue;
      const x1 = cell.left + column * cell.width + cell.width * 0.06;
      const x2 = cell.left + (column + 1) * cell.width - cell.width * 0.06;
      ctx.beginPath(); ctx.moveTo(x1, gateY); ctx.lineTo(x2, gateY); ctx.stroke();
    }
    for (const column of slitGate.openings) {
      const center = cell.left + (column + 0.5) * cell.width;
      ctx.fillStyle = 'rgba(133, 245, 255, .18)';
      ctx.fillRect(center - cell.width * 0.28, gateY - cell.height * 0.44, cell.width * 0.56, cell.height * 0.88);
      ctx.strokeStyle = 'rgba(191, 250, 255, .85)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(center, gateY - cell.height * 0.4); ctx.lineTo(center, gateY + cell.height * 0.4); ctx.stroke();
    }
    ctx.restore();
  }

  for (const block of engine.blocks) {
    ctx.save();
    const x = block.x - block.width / 2;
    const y = block.y - block.height / 2;
    if (block.special === 'prism') {
      ctx.fillStyle = 'rgba(101, 223, 255, .22)';
      ctx.strokeStyle = 'rgba(151, 245, 255, .95)';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(block.x, y + 1); ctx.lineTo(x + block.width - 2, y + block.height - 1); ctx.lineTo(x + 2, y + block.height - 1); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d7fbff'; ctx.font = `700 ${Math.max(8, Math.min(12, block.height * 0.4))}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✦', block.x, block.y + block.height * 0.12);
    } else if (block.indestructible) {
      ctx.fillStyle = block.tunnelable ? '#555f70' : '#434b5a';
      roundedRect(ctx, x, y, block.width, block.height, Math.min(5, block.height * 0.24));
      ctx.fill();
      ctx.strokeStyle = block.tunnelable ? 'rgba(79, 224, 246, 0.82)' : 'rgba(210, 219, 236, 0.2)';
      ctx.lineWidth = block.tunnelable ? 1.5 : 1;
      ctx.stroke();
      if (block.tunnelable) {
        ctx.fillStyle = '#c1f6ff';
        ctx.font = `700 ${Math.max(8, Math.min(11, block.height * 0.42))}px system-ui`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('◇', block.x, block.y + 0.5);
      }
    } else {
      const damage = block.maxHp > 1 ? 1 - (block.hp - 1) / block.maxHp : 0;
      ctx.globalAlpha = 1 - damage * 0.28;
      ctx.fillStyle = block.color;
      roundedRect(ctx, x, y, block.width, block.height, Math.min(5, block.height * 0.24));
      ctx.fill();
      ctx.globalAlpha = 0.32;
      ctx.fillStyle = '#ffffff';
      roundedRect(ctx, x + 3, y + 2, block.width - 6, Math.max(2, block.height * 0.18), 2);
      ctx.fill();
      if (block.special) {
        ctx.globalAlpha = 1;
        ctx.fillStyle = block.special === 'radiation' ? '#fff4be' : '#d8fbff';
        ctx.font = `800 ${Math.max(12, Math.min(18, block.height * 0.62))}px system-ui`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(block.special === 'radiation' ? 'γ' : 'ν', block.x, block.y + 1);
      } else if (!block.indestructible && engine.levelIndex >= 30) {
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(5,12,27,.9)';
        ctx.font = `800 ${Math.max(9, Math.min(12, block.height * 0.5))}px ui-monospace`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(block.scoreValue), block.x, block.y + 1);
      }
    }
    ctx.restore();
  }

  ctx.save();
  const paddle = engine.paddle;
  ctx.fillStyle = '#4fd8f5';
  roundedRect(ctx, paddle.x - paddle.width / 2, paddle.y - paddle.height / 2, paddle.width, paddle.height, paddle.height / 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  roundedRect(ctx, paddle.x - paddle.width * 0.22, paddle.y - paddle.height / 2 + 2, paddle.width * 0.44, 2, 1);
  ctx.fill();
  ctx.restore();

  const criticalY = engine.paddle.y - engine.paddle.height / 2 - 14;
  if (engine.levels[engine.levelIndex]?.movingStones) {
    ctx.save(); ctx.strokeStyle = 'rgba(255,106,128,.28)'; ctx.setLineDash([5, 7]); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(12, criticalY); ctx.lineTo(width - 12, criticalY); ctx.stroke(); ctx.restore();
  }

  for (const powerup of engine.powerups) {
    ctx.save();
    ctx.fillStyle = powerup.color;
    roundedRect(ctx, powerup.x - 18, powerup.y - 12, 36, 24, 8);
    ctx.fill();
    ctx.fillStyle = '#07101c';
    ctx.font = '800 12px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(powerup.label, powerup.x, powerup.y + 0.5);
    ctx.restore();
  }

  ctx.save();
  const linkedPairs = new Map<number, { x: number; y: number }>();
  ctx.setLineDash([4, 5]);
  ctx.lineWidth = 1.2;
  for (const particle of engine.particles) {
    if (!particle.entangled || particle.pairId == null) continue;
    const linked = linkedPairs.get(particle.pairId);
    if (linked) {
      ctx.beginPath(); ctx.moveTo(linked.x, linked.y); ctx.lineTo(particle.x, particle.y);
      ctx.strokeStyle = 'rgba(112, 230, 255, .42)'; ctx.stroke();
      linkedPairs.delete(particle.pairId);
    } else linkedPairs.set(particle.pairId, particle);
  }
  ctx.setLineDash([]);
  for (const particle of engine.particles) {
    if (particle.entangled) {
      ctx.beginPath(); ctx.arc(particle.x, particle.y, particle.radius * 2, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(112, 247, 255, .82)'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.beginPath(); ctx.arc(particle.x, particle.y, particle.radius * 2.5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(107, 200, 255, .3)'; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.fillStyle = '#9ce8ff';
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(59, 174, 255, 0.95)';
    ctx.lineWidth = Math.max(1.2, particle.radius * 0.3);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(particle.x, particle.y, particle.radius + 3, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(64, 175, 255, 0.2)'; ctx.lineWidth = 2; ctx.stroke();
  }
  for (const photon of engine.photons) drawSpecialParticle(ctx, photon.x, photon.y, photon.radius, '#ffd54f');
  for (const neutrino of engine.neutrinos) drawSpecialParticle(ctx, neutrino.x, neutrino.y, 8, '#61efff');

  if (engine.cascade) {
    ctx.save();
    ctx.fillStyle = 'rgba(2, 7, 18, 0.17)'; ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';
    for (const neutrino of engine.neutrinos) {
      const radius = Math.min(width * 0.44, 76 + neutrino.generation * 28 + engine.neutrinos.length * 5);
      const focus = ctx.createRadialGradient(neutrino.x, neutrino.y, 4, neutrino.x, neutrino.y, radius);
      focus.addColorStop(0, 'rgba(88,230,255,.25)'); focus.addColorStop(0.35, 'rgba(70,200,255,.10)'); focus.addColorStop(1, 'rgba(40,130,220,0)');
      ctx.fillStyle = focus; ctx.beginPath(); ctx.arc(neutrino.x, neutrino.y, radius, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(120,244,255,.52)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(neutrino.x, neutrino.y); ctx.lineTo(neutrino.target.x, neutrino.target.y); ctx.stroke();
    }
    ctx.restore();
    for (const neutrino of engine.neutrinos) drawSpecialParticle(ctx, neutrino.x, neutrino.y, 8, '#61efff');
  }
  ctx.restore();

  for (const effect of engine.effects) {
    const progress = Math.min(1, effect.elapsed / effect.duration);
    const alpha = 1 - progress;
    const rise = reducedMotion ? 0 : progress * 36;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = effect.kind?.startsWith('neutrino') ? '#66efff' : effect.kind === 'radiation' ? '#ffd65d' : effect.kind === 'interference' ? '#e0a6ff' : '#55e9ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(effect.x, effect.y, 10 + progress * 35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = effect.kind === 'radiation' ? '#fff0ab' : effect.kind === 'interference' ? '#f4deff' : '#c9fbff';
    ctx.font = `700 ${Math.max(12, Math.min(16, width * 0.04))}px system-ui`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(effect.label ?? 'Tunelamento quântico!', effect.x, effect.y - 18 - rise);
    ctx.restore();
  }

  if (engine.status === 'ready') {
    ctx.save();
    ctx.fillStyle = 'rgba(220, 235, 255, 0.76)';
    ctx.font = `600 ${Math.max(12, Math.min(15, width * 0.04))}px system-ui`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Toque ou pressione Espaço para lançar', width / 2, engine.paddle.y - 48);
    ctx.restore();
  }
}

function drawSpecialParticle(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string): void {
  ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = radius * 2.5; ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(x, y, radius + 3, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number): void {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, r);
}
