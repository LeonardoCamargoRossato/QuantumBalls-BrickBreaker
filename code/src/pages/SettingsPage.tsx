import type { GameSettings } from '../storage/progress';

interface SettingsPageProps {
  settings: GameSettings;
  onChange: (settings: GameSettings) => void;
  onFullscreen: () => void;
  onBack: () => void;
}

export function SettingsPage({ settings, onChange, onFullscreen, onBack }: SettingsPageProps) {
  const update = (partial: Partial<GameSettings>) => onChange({ ...settings, ...partial });
  return (
    <main className="subpage page-narrow">
      <button className="back-link" type="button" onClick={onBack}>← Voltar ao início</button>
      <p className="eyebrow">PREFERÊNCIAS</p><h1>Configurações</h1>
      <div className="settings-list">
        <div className="setting-row"><span><strong>Áudio geral</strong><small>Silencia ou ativa a música e todos os efeitos.</small></span><button className="button button-secondary" type="button" aria-pressed={settings.muted} onClick={() => update({ muted: !settings.muted })}>{settings.muted ? 'Ativar áudio' : 'Silenciar tudo'}</button></div>
        <label className="setting-row"><span><strong>Trilha sonora chiptune</strong><small>Melodia original em onda quadrada, com estilo barroco.</small></span><input type="checkbox" aria-label="Ativar trilha sonora" checked={settings.musicOn} onChange={(event) => update({ musicOn: event.target.checked })} /></label>
        <label className="setting-row setting-volume"><span><strong>Volume da música</strong><small>{Math.round(settings.musicVolume * 100)}%</small></span><input type="range" min="0" max="1" step="0.05" value={settings.musicVolume} onChange={(event) => update({ musicVolume: Number(event.target.value) })} aria-label="Volume da música" /></label>
        <label className="setting-row"><span><strong>Efeitos sonoros</strong><small>Colisões, blocos, power-ups, tunelamento e vitória.</small></span><input type="checkbox" aria-label="Ativar efeitos sonoros" checked={settings.soundOn} onChange={(event) => update({ soundOn: event.target.checked })} /></label>
        <label className="setting-row setting-volume"><span><strong>Volume dos efeitos</strong><small>{Math.round(settings.soundVolume * 100)}%</small></span><input type="range" min="0" max="1" step="0.05" value={settings.soundVolume} onChange={(event) => update({ soundVolume: Number(event.target.value) })} aria-label="Volume dos efeitos sonoros" /></label>
        <label className="setting-row"><span><strong>Qualidade visual</strong><small>Alta usa resolução de tela maior; baixa reduz o trabalho gráfico</small></span><select value={settings.quality} onChange={(event) => update({ quality: event.target.value as GameSettings['quality'] })}><option value="high">Alta</option><option value="low">Baixa</option></select></label>
        <label className="setting-row"><span><strong>Movimento reduzido</strong><small>Remove o deslocamento da mensagem quântica</small></span><input type="checkbox" checked={settings.reducedMotion} onChange={(event) => update({ reducedMotion: event.target.checked })} /></label>
        <div className="setting-row"><span><strong>Tela cheia</strong><small>Expande a aplicação para a tela disponível</small></span><button className="button button-secondary" type="button" onClick={onFullscreen}>Alternar tela cheia</button></div>
        <div className="setting-row setting-static"><span><strong>Idioma</strong><small>Outros idiomas serão exibidos quando estiverem completos.</small></span><span className="locale-pill">🇧🇷 PT-BR</span></div>
      </div>
    </main>
  );
}
