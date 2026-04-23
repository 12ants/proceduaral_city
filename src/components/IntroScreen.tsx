import { useGameStore } from '../store';

export function IntroScreen() {
  const startGame = useGameStore(s => s.startGame);
  const settings = useGameStore(s => s.settings);
  const updateSetting = useGameStore(s => s.updateSetting);

  return (
    <div className="intro-screen">
      <div className="intro-panel">
        <div className="intro-kicker">v1.0.0 // Ready for deployment</div>
        <h1 className="intro-title">Terminal Delivery</h1>
        <p className="intro-subtitle">
          A stripped-back night delivery run through a dense procedural city. Tune the runtime, enter the world, and keep the car intact.
        </p>
        
        <div className="intro-settings">
          <label className="intro-setting">
            <span className="intro-setting__label">Shadow Rendering</span>
            <input type="checkbox" checked={settings.shadows} onChange={e => updateSetting('shadows', e.target.checked)} className="ui-checkbox" />
          </label>
          
          <label className="intro-setting">
            <span className="intro-setting__label">Post-Processing</span>
            <input type="checkbox" checked={settings.postProcessing} onChange={e => updateSetting('postProcessing', e.target.checked)} className="ui-checkbox" />
          </label>
          
          <label className="intro-setting">
            <span className="intro-setting__label">Dynamic Environment</span>
            <input type="checkbox" checked={settings.destructibles} onChange={e => updateSetting('destructibles', e.target.checked)} className="ui-checkbox" />
          </label>
          
          <label className="intro-setting">
            <span className="intro-setting__label">Time Cycle</span>
            <select 
              value={settings.timeOfDay} 
              onChange={e => updateSetting('timeOfDay', e.target.value as 'twilight' | 'dusk')}
              className="ui-select"
            >
              <option value="twilight">Twilight</option>
              <option value="dusk">Dusk</option>
            </select>
          </label>

          <label className="intro-setting">
            <span className="intro-setting__label">Developer Info</span>
            <input type="checkbox" checked={settings.devInfo} onChange={e => updateSetting('devInfo', e.target.checked)} className="ui-checkbox" />
          </label>
        </div>

        <button 
          onClick={() => void startGame()}
          className="ui-button ui-button--primary"
        >
          [ Initialize Sequence ]
        </button>
      </div>
    </div>
  );
}
