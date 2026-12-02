import * as THREE from 'three';

const plaqueTextureCache = new Map<string, THREE.CanvasTexture>();

export function getWordPlaqueTexture(
  wordText: string,
  inkHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const key = `${wordText}_${inkHex}`;
  const cached = plaqueTextureCache.get(key);
  if (cached) {
    return cached;
  }

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = Math.round(size * 0.64);
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const w = canvas.width;
    const h = canvas.height;

    // Warm ceramic ivory tile background
    ctx.fillStyle = '#FAF9F5';
    ctx.fillRect(0, 0, w, h);

    // Subtle inset hairline frame
    ctx.strokeStyle = '#DFDDD4';
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, w - 28, h - 28);

    // Subtle corner alignment ticks
    ctx.fillStyle = '#C9C5B8';
    const tick = 10;
    ctx.fillRect(24, 24, tick, 3);
    ctx.fillRect(w - 24 - tick, 24, tick, 3);
    ctx.fillRect(24, h - 27, tick, 3);
    ctx.fillRect(w - 24 - tick, h - 27, tick, 3);

    // Bold uppercase color word in target Stroop ink color
    const label = wordText.toUpperCase();
    const fontSize = label.length >= 7 ? 88 : label.length >= 6 ? 98 : 112;
    ctx.font = `800 ${fontSize}px "Outfit", system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = inkHex;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w / 2, h / 2 + 4);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.max(1, maxAnisotropy);
  texture.needsUpdate = true;

  plaqueTextureCache.set(key, texture);
  return texture;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.08,
      size / 2,
      size / 2,
      size * 0.5,
    );
    grad.addColorStop(0, 'rgba(24, 24, 27, 0.34)');
    grad.addColorStop(0.55, 'rgba(24, 24, 27, 0.14)');
    grad.addColorStop(1, 'rgba(24, 24, 27, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createTraySurfaceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#EAE6DC';
    ctx.fillRect(0, 0, size, size);

    // Subtle matte stone grain speckles
    for (let i = 0; i < 2400; i += 1) {
      const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
      const px = Math.abs(x) * size;
      const py = Math.abs(y) * size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(24,24,27,0.035)' : 'rgba(255,255,255,0.28)';
      ctx.fillRect(px, py, 2, 2);
    }

    // Subtle architectural grid lines
    ctx.strokeStyle = 'rgba(24, 24, 27, 0.05)';
    ctx.lineWidth = 1;
    const step = size / 8;
    for (let p = step; p < size; p += step) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.anisotropy = Math.max(1, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}
