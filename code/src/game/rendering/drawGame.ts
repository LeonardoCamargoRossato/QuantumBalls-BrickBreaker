import type { QuantumBreakoutEngine } from '../engine/QuantumBreakoutEngine.js';
import { paddleBounceVelocity } from '../physics/frame.js';

const BACKGROUND = '#070b19';

type AtomicBlastFrame = { x: number; y: number; stage: 'fall' | 'blast'; progress: number };

export function drawGame(ctx: CanvasRenderingContext2D, engine: QuantumBreakoutEngine, width: number, height: number, reducedMotion: boolean, atomicBlast?: AtomicBlastFrame): void {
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

  const slitGates = engine.slitGates ?? [];
  if (slitGates.length && engine.cell) {
    const cell = engine.cell;
    ctx.save();
    ctx.strokeStyle = 'rgba(102, 222, 255, .78)';
    ctx.lineWidth = Math.max(2, cell.height * 0.12);
    ctx.shadowColor = '#55dcff'; ctx.shadowBlur = 8;
    for (let index = 0; index < slitGates.length; index += 1) {
      const gate = slitGates[index];
      const gateY = cell.top + engine.slitGateRows[index] * cell.height;
      ctx.strokeStyle = gate.mode === 'boss' ? 'rgba(173,184,204,.9)' : 'rgba(102, 222, 255, .78)';
      ctx.shadowColor = gate.mode === 'boss' ? 'rgba(160,175,197,.35)' : '#55dcff';
      for (const [segmentFirst, segmentLast] of gate.segments ?? [[0, cell.columns - 1]]) {
        const first = Math.max(0, segmentFirst);
        const last = Math.min(cell.columns - 1, segmentLast);
        for (let column = first; column <= last; column += 1) {
          if ((gate.openings ?? []).includes(column)) continue;
          const x1 = cell.left + column * cell.width + cell.width * 0.06;
          const x2 = cell.left + (column + 1) * cell.width - cell.width * 0.06;
          ctx.beginPath(); ctx.moveTo(x1, gateY); ctx.lineTo(x2, gateY); ctx.stroke();
        }
      }
      for (const column of gate.openings ?? []) {
        const center = cell.left + (column + 0.5) * cell.width;
        ctx.fillStyle = 'rgba(133, 245, 255, .18)';
        ctx.fillRect(center - cell.width * 0.28, gateY - cell.height * 0.44, cell.width * 0.56, cell.height * 0.88);
        ctx.strokeStyle = 'rgba(191, 250, 255, .85)'; ctx.lineWidth = gate.mode === 'boss' ? 2 : 1.4;
        ctx.beginPath(); ctx.moveTo(center, gateY - cell.height * 0.4); ctx.lineTo(center, gateY + cell.height * 0.4); ctx.stroke();
      }
    }
    ctx.restore();
  }

  const level = engine.levels[engine.levelIndex];
  if (level?.moleculeBonds && engine.cell) {
    ctx.save(); ctx.strokeStyle = 'rgba(182,225,255,.56)'; ctx.lineWidth = 2;
    for (const [from, to] of level.moleculeBonds) {
      const [r1,c1] = from.split(',').map(Number); const [r2,c2] = to.split(',').map(Number);
      const atomExists = (row: number, column: number) => engine.blocks.some((block) => block.row === row && block.column === column && !block.indestructible);
      if (!atomExists(r1, c1) || !atomExists(r2, c2)) continue;
      let blockedBond = false;
      const samples = Math.max(Math.abs(r2 - r1), Math.abs(c2 - c1)) * 3;
      for (let step = 1; step < samples; step += 1) {
        const t = step / samples;
        const row = Math.round(r1 + (r2 - r1) * t), column = Math.round(c1 + (c2 - c1) * t);
        if ((row === r1 && column === c1) || (row === r2 && column === c2)) continue;
        if (engine.blocks.some((block) => block.row === row && block.column === column)) { blockedBond = true; break; }
      }
      if (blockedBond) continue;
      ctx.beginPath(); ctx.moveTo(engine.cell.left+(c1+.5)*engine.cell.width, engine.cell.top+(r1+.5)*engine.cell.height); ctx.lineTo(engine.cell.left+(c2+.5)*engine.cell.width, engine.cell.top+(r2+.5)*engine.cell.height); ctx.stroke();
    }
    ctx.restore();
  }

  const atomicTarget = engine.blocks.find((candidate) => candidate.id === engine.atomicPreviewBlockId);
  for (const block of engine.blocks) {
    ctx.save();
    const x = block.x - block.width / 2;
    const y = block.y - block.height / 2;
    if (block.special === 'prism') {
      ctx.fillStyle = 'rgba(101, 223, 255, .22)';
      ctx.strokeStyle = 'rgba(151, 245, 255, .95)';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(block.x, y); ctx.lineTo(x + block.width, y + block.height); ctx.lineTo(x, y + block.height); ctx.closePath(); ctx.fill(); ctx.stroke();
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
        ctx.fillStyle = block.special === 'radiation' ? '#fff4be' : block.special === 'cafe-letter' ? '#fff4ff' : '#d8fbff';
        ctx.font = `800 ${Math.max(12, Math.min(18, block.height * 0.62))}px system-ui`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(block.special === 'radiation' ? 'γ' : block.cafeLabel ?? 'ν', block.x, block.y + 1);
      } else if (block.atomLabel) {
        ctx.globalAlpha = 1; ctx.fillStyle = '#eef8ff'; ctx.font = `800 ${Math.max(9, Math.min(13, block.height * 0.5))}px ui-monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(block.atomLabel, block.x, block.y + 1);
      } else if (block.wordLabel) {
        ctx.globalAlpha = 1; ctx.fillStyle = '#fff7ff'; ctx.font = `900 ${Math.max(10, Math.min(15, block.height * 0.56))}px ui-monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(block.wordLabel, block.x, block.y + 1);
      } else if (!block.indestructible && engine.levelIndex >= 30) {
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(5,12,27,.9)';
        ctx.font = `800 ${Math.max(9, Math.min(12, block.height * 0.5))}px ui-monospace`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(Number.isInteger(block.hp) ? block.hp : block.hp.toFixed(1)), block.x, block.y + 1);
      }
    }
    const previewResistance = engine.entanglementPreviewResistance;
    const preview = previewResistance != null && engine.entanglementSelectedIds.has(block.id);
    const combo = atomicTarget?.entanglementGroupId && atomicTarget.entanglementGroupId === block.entanglementGroupId;
    if (preview || block.entanglementGroupId || block.id === engine.atomicPreviewBlockId) {
      ctx.globalAlpha = 1;
      ctx.shadowColor = '#c48cff'; ctx.shadowBlur = reducedMotion ? 0 : combo ? 9 + Math.sin(performance.now() / 160) * 5 : 7;
      ctx.strokeStyle = '#c48cff'; ctx.lineWidth = combo ? 3 : 2;
      roundedRect(ctx, x - 1, y - 1, block.width + 2, block.height + 2, 6); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#e7fdff'; ctx.font = `900 ${Math.max(7, Math.min(9, block.height * 0.3))}px system-ui`;
      ctx.textAlign = 'right'; ctx.textBaseline = 'top';
      const markers = ['∞', 'Ψ', '↔'];
      ctx.fillText(block.entanglementSymbol ?? markers[(block.row * 7 + block.column) % markers.length], x + block.width - 3, y + 2);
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

  if ((level?.campaignLevel ?? 0) >= 7) {
    if (['ready', 'planning'].includes(engine.status) && engine.particles.some((particle) => particle.attached)) {
      const pivotY = paddle.y - paddle.height / 2 + 1;
      const angle = engine.launchAngle ?? 0;
      ctx.save();
      ctx.translate(paddle.x, pivotY);
      ctx.rotate(angle);
      ctx.shadowColor = '#69e8ff'; ctx.shadowBlur = 10;
      ctx.fillStyle = '#2c5978';
      roundedRect(ctx, -6, -36, 12, 32, 5); ctx.fill();
      ctx.fillStyle = '#a8f2ff';
      roundedRect(ctx, -3, -41, 6, 9, 3); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(211,250,255,.95)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#53d9f5'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      ctx.save(); ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(190,235,255,.66)'; ctx.fillStyle = 'rgba(190,235,255,.78)';
      const muzzleX = paddle.x + Math.sin(angle) * 36;
      const muzzleY = pivotY - Math.cos(angle) * 36;
      for (const offset of [-0.13, 0, 0.13]) {
        const dx = Math.sin(angle + offset), dy = -Math.cos(angle + offset);
        const sx = muzzleX + dx * 4, sy = muzzleY + dy * 4;
        const ex = sx + dx * (offset === 0 ? 20 : 15), ey = sy + dy * (offset === 0 ? 20 : 15);
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex - dx * 4 - dy * 3, ey - dy * 4 + dx * 3); ctx.lineTo(ex - dx * 4 + dy * 3, ey - dy * 4 - dx * 3); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
  } else if ((level?.campaignLevel ?? 0) >= 3) {
    const speed = engine.ballSpeed();
    ctx.save(); ctx.strokeStyle = 'rgba(211,222,238,.38)'; ctx.fillStyle = 'rgba(211,222,238,.52)'; ctx.lineWidth = 1.1;
    for (let index = 0; index < 11; index += 1) {
      const offset = index / 5 - 1;
      const originX = paddle.x + offset * paddle.width * 0.47;
      const bounce = paddleBounceVelocity(originX, paddle.x, paddle.width, speed);
      const dx = bounce.vx / speed; const dy = bounce.vy / speed;
      const startX = originX + dx * 8; const startY = paddle.y - paddle.height / 2 - 7 + dy * 8;
      const endX = startX + dx * 13; const endY = startY + dy * 13;
      ctx.beginPath(); ctx.moveTo(startX,startY); ctx.lineTo(endX,endY); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(endX,endY); ctx.lineTo(endX-dx*4-dy*3,endY-dy*4+dx*3); ctx.lineTo(endX-dx*4+dy*3,endY-dy*4-dx*3); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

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

  const wormholes: Array<{ row: number; column: number }> = engine.hardPowerState?.wormholes ?? [];
  if (engine.cell && wormholes.length) {
    ctx.save();
    const cellSize = Math.min(engine.cell.width, engine.cell.height);
    const rotation = reducedMotion ? 0 : (engine.simulationTime ?? 0) * 1.8;
    for (const portal of wormholes) {
      const x = engine.cell.left + (portal.column + 0.5) * engine.cell.width;
      const y = engine.cell.top + (portal.row + 0.5) * engine.cell.height;
      const holeRadius = cellSize * 0.37;
      const spiralRadius = cellSize * 0.72;

      // The dark event horizon stays compact; the rotating arms spread beyond one block.
      const shadow = ctx.createRadialGradient(x, y, 1, x, y, spiralRadius);
      shadow.addColorStop(0, 'rgba(0, 0, 0, .98)');
      shadow.addColorStop(0.42, 'rgba(5, 2, 14, .88)');
      shadow.addColorStop(1, 'rgba(56, 18, 91, 0)');
      ctx.fillStyle = shadow;
      ctx.beginPath();
      ctx.arc(x, y, spiralRadius, 0, Math.PI * 2);
      ctx.fill();

      for (let arm = 0; arm < 5; arm += 1) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotation + arm * (Math.PI * 2 / 5));
        const armGradient = ctx.createLinearGradient(holeRadius * 0.45, 0, spiralRadius, 0);
        armGradient.addColorStop(0, '#a846ff');
        armGradient.addColorStop(0.55, '#da64ff');
        armGradient.addColorStop(1, '#6dffcf');
        ctx.fillStyle = armGradient;
        ctx.shadowColor = '#ae4cff';
        ctx.shadowBlur = 9;
        ctx.beginPath();
        ctx.moveTo(holeRadius * 0.72, -holeRadius * 0.52);
        ctx.bezierCurveTo(spiralRadius * 0.52, -spiralRadius * 0.84, spiralRadius * 0.88, -spiralRadius * 0.55, spiralRadius, spiralRadius * 0.04);
        ctx.bezierCurveTo(spiralRadius * 0.73, spiralRadius * 0.18, holeRadius * 1.02, holeRadius * 0.56, holeRadius * 0.58, holeRadius * 0.9);
        ctx.bezierCurveTo(holeRadius * 0.83, holeRadius * 0.34, holeRadius * 0.57, -holeRadius * 0.16, holeRadius * 0.72, -holeRadius * 0.52);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(x, y, holeRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d17aff';
      ctx.lineWidth = Math.max(1.6, cellSize * 0.045);
      ctx.shadowColor = '#b84cff';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(x, y, holeRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.restore();
    }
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

  if (atomicBlast) {
    const cellSize = engine.cell ? Math.min(engine.cell.width, engine.cell.height) : 40;
    if (atomicBlast.stage === 'fall') drawFallingAtomicBomb(ctx, atomicBlast, cellSize);
    else drawAtomicBlast(ctx, atomicBlast, cellSize, reducedMotion, width, height);
  }

  for (const effect of engine.effects) {
    if (effect.kind === 'entanglement') {
      ctx.save();
      const progress = effect.elapsed / effect.duration;
      ctx.strokeStyle = '#d5a0ff'; ctx.lineWidth = 2;
      ctx.globalAlpha = 1 - progress;
      for (const member of effect.members ?? []) {
        const live = engine.blocks.find((block) => block.id === member.id) ?? member;
        const spread = reducedMotion ? 2 : 2 + progress * 12;
        roundedRect(ctx, live.x - member.width / 2 - spread, live.y - member.height / 2 - spread, member.width + 2 * spread, member.height + 2 * spread, 6);
        ctx.stroke();
      }
      ctx.restore();
      continue;
    }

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
    const letterSize = Math.max(24, Math.min(44, width * 0.11)) * (1 + Math.sin(progress * Math.PI) * 0.42);
    ctx.font = effect.kind === 'tutorial-letter' ? `900 ${letterSize}px system-ui` : `700 ${Math.max(12, Math.min(16, width * 0.04))}px system-ui`;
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
    const launcher = engine.levels[engine.levelIndex]?.campaignLevel === 7;
    ctx.fillText(launcher ? 'Segure e arraste para mirar · solte para lançar' : 'Toque ou pressione Espaço para lançar', width / 2, engine.paddle.y - 48);
    ctx.restore();
  }
}

function drawAtomicBlast(ctx: CanvasRenderingContext2D, blast: AtomicBlastFrame, cellSize: number, reducedMotion: boolean, width: number, height: number): void {
  const progress = Math.max(0, Math.min(1, blast.progress));
  const easeOut = 1 - (1 - progress) ** 3;
  const radius = cellSize * (0.25 + easeOut * 2.25);
  const fade = (1 - progress) ** 0.72;
  const rotation = reducedMotion ? 0 : progress * Math.PI * 5;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = fade;

  const flash = ctx.createRadialGradient(blast.x, blast.y, Math.max(1, radius * 0.06), blast.x, blast.y, radius);
  flash.addColorStop(0, 'rgba(255,255,225,.9)');
  flash.addColorStop(.12, 'rgba(255,232,130,.66)');
  flash.addColorStop(.42, 'rgba(255,128,43,.26)');
  flash.addColorStop(1, 'rgba(255,74,27,0)');
  ctx.fillStyle = flash;
  ctx.beginPath(); ctx.arc(blast.x, blast.y, radius, 0, Math.PI * 2); ctx.fill();

  const reach = Math.hypot(Math.max(blast.x, width - blast.x), Math.max(blast.y, height - blast.y));
  for (let wave = 0; wave < 3; wave += 1) {
    const waveProgress = Math.max(0, Math.min(1, (progress - wave * .12) / .7));
    const waveRadius = reducedMotion ? cellSize * (1 + wave * .4) : cellSize * .18 + waveProgress * reach;
    ctx.globalAlpha = fade * (1 - waveProgress) * .8;
    ctx.strokeStyle = wave === 1 ? '#fff0a1' : '#ff8f39';
    ctx.lineWidth = Math.max(1.5, cellSize * (.075 - waveProgress * .018));
    ctx.shadowColor = wave === 1 ? '#fff2a5' : '#ff7a31';
    ctx.shadowBlur = cellSize * .32;
    ctx.beginPath(); ctx.arc(blast.x, blast.y, waveRadius, 0, Math.PI * 2); ctx.stroke();
  }

  // Small deterministic dust particles share the real impact origin.
  for (let mote = 0; mote < 16; mote += 1) {
    const angle = mote * Math.PI * 2 / 16;
    const drift = cellSize * (0.3 + (reducedMotion ? 0.5 : progress * (1.8 + mote % 3)));
    ctx.globalAlpha = fade * .4;
    ctx.shadowBlur = 0; ctx.fillStyle = mote % 2 ? '#c4b5a3' : '#ffd599';
    ctx.beginPath(); ctx.arc(blast.x + Math.cos(angle) * drift, blast.y + Math.sin(angle) * drift + progress * cellSize, 1.5 + mote % 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = fade * .82;
  ctx.translate(blast.x, blast.y);
  ctx.rotate(rotation);
  for (let ray = 0; ray < 12; ray += 1) {
    ctx.save();
    ctx.rotate(ray * Math.PI / 6);
    const inner = cellSize * (.28 + easeOut * .16);
    const outer = radius * (.72 + (ray % 3) * .1);
    const rayGlow = ctx.createLinearGradient(inner, 0, outer, 0);
    rayGlow.addColorStop(0, 'rgba(255,255,205,.9)');
    rayGlow.addColorStop(.32, 'rgba(255,178,62,.72)');
    rayGlow.addColorStop(1, 'rgba(255,95,35,0)');
    ctx.strokeStyle = rayGlow;
    ctx.lineWidth = ray % 3 === 0 ? 2.5 : 1.2;
    ctx.shadowColor = '#ffb34b';
    ctx.shadowBlur = cellSize * .2;
    ctx.beginPath(); ctx.moveTo(inner, 0); ctx.lineTo(outer, 0); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawFallingAtomicBomb(ctx: CanvasRenderingContext2D, bomb: AtomicBlastFrame, cellSize: number): void {
  const progress = Math.max(0, Math.min(1, bomb.progress));
  const startY = Math.max(28, cellSize * 0.6);
  const y = startY + (bomb.y - startY) * progress;
  const radius = Math.max(8, cellSize * 0.2);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const trail = ctx.createLinearGradient(bomb.x, y - radius * 5, bomb.x, y - radius);
  trail.addColorStop(0, 'rgba(255,120,35,0)');
  trail.addColorStop(1, 'rgba(255,185,71,.68)');
  ctx.strokeStyle = trail; ctx.lineWidth = radius * 0.8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(bomb.x, y - radius * 5); ctx.lineTo(bomb.x, y - radius); ctx.stroke();
  ctx.shadowColor = '#ff9a36'; ctx.shadowBlur = radius * 1.5;
  ctx.fillStyle = '#20283a'; ctx.strokeStyle = '#ffe4a0'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(bomb.x, y, radius * 0.72, radius, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffb746';
  ctx.beginPath(); ctx.moveTo(bomb.x - radius * 0.52, y + radius * 0.62); ctx.lineTo(bomb.x, y + radius * 1.6); ctx.lineTo(bomb.x + radius * 0.52, y + radius * 0.62); ctx.closePath(); ctx.fill();
  ctx.restore();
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
