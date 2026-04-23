import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { useGameStore } from '../store';

function ExportHelper() {
  const { scene } = useThree();
  
  useEffect(() => {
    const handleExport = async () => {
      const exporter = new GLTFExporter();
      
      try {
        const result = await exporter.parseAsync(scene, {
          binary: true,
          trs: true,
          onlyVisible: true,
          maxTextureSize: 4096,
        }) as ArrayBuffer;
        
        const blob = new Blob([result], { type: 'application/octet-stream' });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `12city-${Date.now()}.glb`;
        link.click();
        
        URL.revokeObjectURL(url);
        console.log('World exported successfully!');
      } catch (error) {
        console.error('Export failed:', error);
      }
    };
    
    window.addEventListener('export-glb', handleExport);
    return () => window.removeEventListener('export-glb', handleExport);
  }, [scene]);
  
  return null;
}

export function GridHelper() {
  const showGrid = useGameStore(s => s.settings.showGrid);
  const showAxes = useGameStore(s => s.settings.showAxes);
  
  if (!showGrid && !showAxes) return null;
  
  return (
    <group>
      {showGrid && (
        <gridHelper 
          args={[2000, 200, '#4f6675', '#2f3e49']} 
          position={[0, 0.1, 0]}
        />
      )}
      {showAxes && (
        <axesHelper args={[50]} />
      )}
    </group>
  );
}

export function SceneExportHandler() {
  return (
    <>
      <ExportHelper />
      <GridHelper />
    </>
  );
}