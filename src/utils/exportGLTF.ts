import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

export async function exportSceneToGLTF(scene: THREE.Scene, filename: string = 'world.glb'): Promise<void> {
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
    link.download = filename;
    link.click();
    
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Export failed:', error);
    throw error;
  }
}

export function createExportableScene(objects: THREE.Object3D[]): THREE.Scene {
  const scene = new THREE.Scene();
  
  objects.forEach(obj => {
    const clone = obj.clone(true);
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    scene.add(clone);
  });
  
  return scene;
}