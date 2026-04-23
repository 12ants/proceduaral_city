import { useState, useEffect } from 'react';
import { useGameStore } from '../store';
import { defaultSettings, defaultTreeParams, TreeGenerationParams } from '../settings';

const SECTION_GROUPS = [
  {
    id: 'graphics',
    title: 'Graphics',
    settings: [
      { key: 'shadows', label: 'Shadows', type: 'toggle' as const },
      { key: 'shadowQuality', label: 'Shadow Quality', type: 'select' as const, options: ['off', 'low', 'high'] },
      { key: 'postProcessing', label: 'Post Processing', type: 'toggle' as const },
      { key: 'fov', label: 'Field of View', type: 'fov' as const },
      { key: 'pixelRatioCap', label: 'DPR Cap', type: 'dpr' as const },
      { key: 'drawDistance', label: 'Draw Distance', type: 'range' as const },
    ],
  },
{
    id: 'world',
    title: 'World',
    settings: [
      { key: 'cityMap', label: 'City Map', type: 'toggle' as const },
      { key: 'destructibles', label: 'Destructibles', type: 'toggle' as const },
      { key: 'traffic', label: 'Traffic', type: 'traffic' as const },
      { key: 'buses', label: 'Buses', type: 'buses' as const },
      { key: 'weather', label: 'Weather', type: 'weather' as const },
      { key: 'timeOfDay', label: 'Time of Day', type: 'timeofday' as const },
      { key: 'worldSeed', label: 'World Seed', type: 'worldSeed' as const },
      { key: 'regenerateWorld', label: 'Regenerate World', type: 'regenerateWorld' as const },
      { key: 'exportWorld', label: 'Export GLTF', type: 'exportWorld' as const },
    ],
  },
  {
    id: 'display',
    title: 'Display',
    settings: [
      { key: 'showGrid', label: 'Show Grid', type: 'toggle' as const },
      { key: 'showAxes', label: 'Show Axes', type: 'toggle' as const },
      { key: 'freeCamera', label: 'Free Camera', type: 'toggle' as const },
      { key: 'satelliteView', label: 'Satellite View', type: 'toggle' as const },
    ],
  },
  {
    id: 'trees',
    title: 'Trees',
    settings: [
      { key: 'treeTrunkHeight', label: 'Trunk Height', type: 'treeSlider' as const, param: 'trunkHeight' as const, min: 1, max: 30, step: 1 },
      { key: 'treeTrunkThickness', label: 'Trunk Thickness', type: 'treeSlider' as const, param: 'trunkThickness' as const, min: 0.1, max: 2, step: 0.1 },
      { key: 'treeBranchCount', label: 'Branch Count', type: 'treeSlider' as const, param: 'branchCount' as const, min: 0, max: 20, step: 1 },
      { key: 'treeBranchLengthMin', label: 'Branch Min Length', type: 'treeSlider' as const, param: 'branchLengthMin' as const, min: 1, max: 20, step: 1 },
      { key: 'treeBranchLengthMax', label: 'Branch Max Length', type: 'treeSlider' as const, param: 'branchLengthMax' as const, min: 1, max: 30, step: 1 },
      { key: 'treeBranchThickness', label: 'Branch Thickness', type: 'treeSlider' as const, param: 'branchThickness' as const, min: 0.05, max: 0.5, step: 0.05 },
      { key: 'treeBranchAngle', label: 'Branch Angle', type: 'treeSlider' as const, param: 'branchAngle' as const, min: 10, max: 80, step: 5 },
      { key: 'treeRandomness', label: 'Randomness', type: 'treeSlider' as const, param: 'randomness' as const, min: 0, max: 1, step: 0.1 },
      { key: 'treeSeed', label: 'Seed', type: 'treeSeed' as const },
      { key: 'regenerateTrees', label: 'Regenerate', type: 'regenerateTrees' as const },
    ],
  },

  {
    id: 'debug',
    title: 'Debug',
    settings: [
      { key: 'debugPhysics', label: 'Physics Debug', type: 'toggle' as const },
      { key: 'devInfo', label: 'Performance Info', type: 'toggle' as const },
      { key: 'wireframe', label: 'Wireframe', type: 'toggle' as const },
    ],
  },
];

interface SettingOption {
  key: string;
  label: string;
  type: 'toggle' | 'select' | 'dpr' | 'fov' | 'range' | 'traffic' | 'buses' | 'weather' | 'timeofday' | 'treeSlider' | 'treeSeed' | 'regenerateTrees' | 'worldSeed' | 'regenerateWorld' | 'exportWorld';
  options?: string[];
  param?: keyof TreeGenerationParams;
  min?: number;
  max?: number;
  step?: number;
}

interface SectionGroup {
  id: string;
  title: string;
  settings: SettingOption[];
}

function SettingControl({ setting }: { setting: SettingOption }) {
  const settings = useGameStore(s => s.settings);
  const updateSetting = useGameStore(s => s.updateSetting);
  const value = settings[setting.key as keyof typeof settings];

  if (setting.type === 'toggle') {
    return (
      <label className="settings-toggle">
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={e => updateSetting(setting.key as any, e.target.checked)}
        />
        <span className="settings-toggle__track">
          <span className="settings-toggle__thumb" />
        </span>
      </label>
    );
  }

  if (setting.type === 'fov') {
    const fovOptions = [35, 45, 50, 55, 60, 70, 80];
    return (
      <select
        value={value as number}
        onChange={e => updateSetting(setting.key as any, Number(e.target.value))}
        className="settings-select"
      >
        {fovOptions.map(v => (
          <option key={v} value={v}>{v}°</option>
        ))}
      </select>
    );
  }

  if (setting.type === 'dpr') {
    const dprOptions = [0.75, 1, 1.25, 1.5, 1.75, 2];
    return (
      <select
        value={value as number}
        onChange={e => updateSetting(setting.key as any, Number(e.target.value))}
        className="settings-select"
      >
        {dprOptions.map(v => (
          <option key={v} value={v}>{v}x</option>
        ))}
      </select>
    );
  }

  if (setting.type === 'range') {
    const options = [120, 150, 180, 210, 240, 270, 300];
    return (
      <select
        value={value as number}
        onChange={e => updateSetting(setting.key as any, Number(e.target.value))}
        className="settings-select"
      >
        {options.map(v => (
          <option key={v} value={v}>{v}m</option>
        ))}
      </select>
    );
  }

  if (setting.type === 'traffic') {
    return (
      <select
        value={settings.traffic ? String(settings.trafficVehicleCount) : 'off'}
        disabled={!settings.cityMap}
        onChange={e => {
          const v = e.target.value;
          if (v === 'off') {
            updateSetting('traffic', false);
            updateSetting('trafficVehicleCount', 0);
          } else {
            updateSetting('traffic', true);
            updateSetting('trafficVehicleCount', Number(v));
          }
        }}
        className="settings-select"
      >
        <option value="off">Off</option>
        {[10, 20, 35, 50, 65, 80].map(v => (
          <option key={v} value={v}>{v}</option>
        ))}
      </select>
    );
  }

  if (setting.type === 'buses') {
    return (
      <select
        value={String(settings.busCount)}
        disabled={!settings.cityMap}
        onChange={e => updateSetting('busCount', Number(e.target.value))}
        className="settings-select"
      >
        <option value="0">Off</option>
        {[2, 4, 6, 8, 10].map(v => (
          <option key={v} value={v}>{v}</option>
        ))}
      </select>
    );
  }

  if (setting.type === 'weather') {
    const options = ['low', 'medium', 'high'];
    return (
      <select
        value={settings.weather ? settings.weatherParticleDensity : 'off'}
        disabled={!settings.cityMap}
        onChange={e => {
          const v = e.target.value as string;
          updateSetting('weather', v !== 'off');
          if (v !== 'off') {
            updateSetting('weatherParticleDensity', v as any);
          }
        }}
        className="settings-select"
      >
        <option value="off">Off</option>
        {options.map(v => (
          <option key={v} value={v}>{v}</option>
        ))}
      </select>
    );
  }

  if (setting.type === 'timeofday') {
    return (
      <select
        value={value as string}
        onChange={e => updateSetting('timeOfDay', e.target.value as 'twilight' | 'dusk')}
        className="settings-select"
      >
        <option value="twilight">Twilight</option>
        <option value="dusk">Dusk</option>
      </select>
    );
  }

  if (setting.type === 'treeSlider' && setting.param) {
    const treeParams = settings.treeGeneration;
    const paramValue = treeParams[setting.param] as number;
    return (
      <input
        type="range"
        min={setting.min}
        max={setting.max}
        step={setting.step}
        value={paramValue}
        onChange={e => {
          const newParams = { ...treeParams, [setting.param]: Number(e.target.value) };
          updateSetting('treeGeneration', newParams);
        }}
        className="settings-range"
      />
    );
  }

  if (setting.type === 'treeSeed') {
    return (
      <input
        type="number"
        value={settings.treeGeneration.seed}
        onChange={e => {
          const newParams = { ...settings.treeGeneration, seed: Number(e.target.value) };
          updateSetting('treeGeneration', newParams);
        }}
        className="settings-number"
      />
    );
  }

  if (setting.type === 'regenerateTrees') {
    return (
      <button
        className="settings-button-small"
        onClick={() => {
          updateSetting('regenerateTrees', Date.now());
        }}
      >
        Regenerate
      </button>
    );
  }

  if (setting.type === 'worldSeed') {
    return (
      <input
        type="number"
        value={settings.worldSeed}
        onChange={e => updateSetting('worldSeed', Number(e.target.value))}
        className="settings-number"
      />
    );
  }

  if (setting.type === 'regenerateWorld') {
    return (
      <button
        className="settings-button-small"
        onClick={() => {
          updateSetting('worldSeed', Math.floor(Math.random() * 999999));
          updateSetting('regenerateTrees', Date.now());
        }}
      >
        New World
      </button>
    );
  }

  if (setting.type === 'exportWorld') {
    return (
      <button
        className="settings-button-small"
        onClick={() => {
          window.dispatchEvent(new CustomEvent('export-glb'));
        }}
      >
        Export
      </button>
    );
  }

  return null;
}

function Section({ group, defaultOpen }: { group: SectionGroup; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen ?? false);

  return (
    <div className={`settings-section ${open ? 'settings-section--open' : ''}`}>
      <button
        className="settings-section__header"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        <span className="settings-section__title">{group.title}</span>
        <span className="settings-section__arrow">{open ? '−' : '+'}</span>
      </button>
      {open && (
        <div className="settings-section__content">
          {group.settings.map(setting => (
            <div key={setting.key} className="settings-row">
              <span className="settings-row__label">{setting.label}</span>
              <SettingControl setting={setting} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function SettingsScreen() {
  const isOpen = useGameStore(s => s.settingsUIOpen);
  const toggleSettingsUI = useGameStore(s => s.toggleSettingsUI);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') toggleSettingsUI();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, toggleSettingsUI]);

  if (!isOpen) {
    return (
      <button className="settings-button" onClick={toggleSettingsUI}>
        Settings
      </button>
    );
  }

  return (
    <div className="settings-overlay" onClick={e => {
      if (e.target === e.currentTarget) toggleSettingsUI();
    }}>
      <div className="settings-modal">
        <div className="settings-header">
          <h2 className="settings-title">Settings</h2>
          <button className="settings-close" onClick={toggleSettingsUI}>×</button>
        </div>
        <div className="settings-sections">
          {SECTION_GROUPS.map((group, i) => (
            <Section key={group.id} group={group} defaultOpen={i === 0} />
          ))}
        </div>
        <div className="settings-footer">
          <button
            className="settings-reset"
            onClick={() => {
              Object.entries(defaultSettings).forEach(([k, v]) => {
                useGameStore.getState().updateSetting(k as any, v);
              });
            }}
          >
            Reset to Defaults
          </button>
        </div>
      </div>
    </div>
  );
}