import { useState, useRef, useEffect, useCallback } from 'react';
import { useGameStore } from '../store';

interface JoystickState {
  x: number;
  y: number;
  active: boolean;
}

export function MobileControls() {
  const isMobile = useGameStore(s => s.settings.isMobile);
  const status = useGameStore(s => s.status);
  const [, forceUpdate] = useState(0);
  
  const [joystick, setJoystick] = useState<JoystickState>({ x: 0, y: 0, active: false });
  const [buttons, setButtons] = useState<{ [key: string]: boolean }>({});
  
  const joystickRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const touchIdRef = useRef<number | null>(null);

  const handleJoystickStart = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    const touch = e.touches[0];
    touchIdRef.current = touch.identifier;
    setJoystick(prev => ({ ...prev, active: true }));
  }, []);

  const handleJoystickMove = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    if (!joystickRef.current || touchIdRef.current === null) return;
    
    const touch = Array.from(e.touches).find(t => t.identifier === touchIdRef.current);
    if (!touch) return;
    
    const rect = joystickRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    
    let dx = touch.clientX - centerX;
    let dy = touch.clientY - centerY;
    
    const maxRadius = rect.width / 2 - 20;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance > maxRadius) {
      dx = (dx / distance) * maxRadius;
      dy = (dy / distance) * maxRadius;
    }
    
    setJoystick({
      x: dx / maxRadius,
      y: -dy / maxRadius, // Inverted Y
      active: true,
    });
    
    if (knobRef.current) {
      knobRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
    }
  }, []);

  const handleJoystickEnd = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    if (touchIdRef.current === null) return;
    
    // Check if any touch remains
    const remainingTouches = Array.from(e.touches);
    if (remainingTouches.length === 0 || !remainingTouches.find(t => t.identifier === touchIdRef.current)) {
      touchIdRef.current = null;
      setJoystick({ x: 0, y: 0, active: false });
      if (knobRef.current) {
        knobRef.current.style.transform = 'translate(0px, 0px)';
      }
    }
  }, []);

  const handleButtonPress = useCallback((action: string, pressed: boolean) => {
    setButtons(prev => ({ ...prev, [action]: pressed }));
  }, []);

  // Expose to window for game access
  useEffect(() => {
    (window as any).mobileControls = {
      getJoystick: () => joystick,
      getButton: (name: string) => buttons[name] || false,
    };
    return () => {
      delete (window as any).mobileControls;
    };
  }, [joystick, buttons]);

  if (!isMobile || status !== 'playing') return null;

  return (
    <div className="mobile-controls">
      {/* Virtual Joystick */}
      <div 
        className="mobile-joystick"
        ref={joystickRef}
        onTouchStart={handleJoystickStart}
        onTouchMove={handleJoystickMove}
        onTouchEnd={handleJoystickEnd}
      >
        <div className="mobile-joystick__knob" ref={knobRef} />
      </div>

      {/* Action Buttons */}
      <div className="mobile-buttons">
        <button 
          className={`mobile-button ${buttons.accelerate ? 'mobile-button--active' : ''}`}
          onTouchStart={() => handleButtonPress('accelerate', true)}
          onTouchEnd={() => handleButtonPress('accelerate', false)}
        >
          ▲
        </button>
        <button 
          className={`mobile-button ${buttons.brake ? 'mobile-button--active' : ''}`}
          onTouchStart={() => handleButtonPress('brake', true)}
          onTouchEnd={() => handleButtonPress('brake', false)}
        >
          ▼
        </button>
        <button 
          className={`mobile-button mobile-button--action ${buttons.horn ? 'mobile-button--active' : ''}`}
          onTouchStart={() => handleButtonPress('horn', true)}
          onTouchEnd={() => handleButtonPress('horn', false)}
        >
          🔊
        </button>
        <button 
          className={`mobile-button mobile-button--action ${buttons.lights ? 'mobile-button--active' : ''}`}
          onTouchStart={() => handleButtonPress('lights', true)}
          onTouchEnd={() => handleButtonPress('lights', false)}
        >
          💡
        </button>
      </div>

      {/* Camera Controls */}
      <div className="mobile-camera">
        <button 
          className="mobile-button mobile-button--camera"
          onTouchStart={() => handleButtonPress('camera', true)}
          onTouchEnd={() => handleButtonPress('camera', false)}
        >
          ⟲
        </button>
      </div>
    </div>
  );
}

// Hook for game to use mobile controls
export function useMobileInput() {
  return useGameStore(s => {
    const isMobile = s.settings.isMobile;
    if (!isMobile) return null;
    
    return {
      joystick: { x: 0, y: 0, active: false },
      buttons: {
        accelerate: false,
        brake: false,
        horn: false,
        lights: false,
        camera: false,
      },
    };
  });
}