import * as THREE from 'three';

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext('2d') };
}

function finalizeTexture(canvas, { isColor = true, repeatX = 1, repeatY = 1 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createDeskTextures(deskSurfaceType = 'walnut') {
  const { canvas: cAlb, ctx: ctxA } = makeCanvas(512, 512);
  const { canvas: cBmp, ctx: ctxB } = makeCanvas(512, 512);
  const { canvas: cRgh, ctx: ctxR } = makeCanvas(512, 512);

  if (ctxA && ctxB && ctxR) {
    if (deskSurfaceType === 'steel') {
      ctxA.fillStyle = '#334155';
      ctxA.fillRect(0, 0, 512, 512);
      ctxB.fillStyle = '#808080';
      ctxB.fillRect(0, 0, 512, 512);
      ctxR.fillStyle = '#555555';
      ctxR.fillRect(0, 0, 512, 512);

      for (let y = 0; y < 512; y += 2) {
        const streak = Math.sin(y * 0.3) * 8;
        ctxA.fillStyle = `rgb(${51 + streak}, ${65 + streak}, ${85 + streak})`;
        ctxA.fillRect(0, y, 512, 2);
      }
    } else if (deskSurfaceType === 'obsidian_hex') {
      ctxA.fillStyle = '#0F172A';
      ctxA.fillRect(0, 0, 512, 512);
      ctxB.fillStyle = '#808080';
      ctxB.fillRect(0, 0, 512, 512);
      ctxR.fillStyle = '#4A4A4A';
      ctxR.fillRect(0, 0, 512, 512);

      // Subtle hex / circuit grid traces
      ctxA.strokeStyle = 'rgba(56, 189, 248, 0.14)';
      ctxA.lineWidth = 1.5;
      for (let y = 0; y < 512; y += 32) {
        ctxA.beginPath();
        ctxA.moveTo(0, y);
        ctxA.lineTo(512, y);
        ctxA.stroke();
      }
      for (let x = 0; x < 512; x += 32) {
        ctxA.beginPath();
        ctxA.moveTo(x, 0);
        ctxA.lineTo(x, 512);
        ctxA.stroke();
      }
    } else {
      // Walnut Wood
      ctxA.fillStyle = '#3B2316';
      ctxA.fillRect(0, 0, 512, 512);
      ctxB.fillStyle = '#808080';
      ctxB.fillRect(0, 0, 512, 512);
      ctxR.fillStyle = '#707070';
      ctxR.fillRect(0, 0, 512, 512);

      for (let y = 0; y < 512; y += 2) {
        const wave = Math.sin(y * 0.045) * 0.5 + Math.sin(y * 0.13) * 0.35;
        const shade = Math.round(wave * 18);
        ctxA.fillStyle = `rgb(${59 + shade}, ${35 + Math.round(shade * 0.65)}, ${22 + Math.round(shade * 0.4)})`;
        ctxA.fillRect(0, y, 512, 2);

        const bumpVal = 128 + Math.round(wave * 32);
        ctxB.fillStyle = `rgb(${bumpVal}, ${bumpVal}, ${bumpVal})`;
        ctxB.fillRect(0, y, 512, 2);

        const roughVal = Math.max(88, Math.min(142, 112 - Math.round(wave * 16)));
        ctxR.fillStyle = `rgb(${roughVal}, ${roughVal}, ${roughVal})`;
        ctxR.fillRect(0, y, 512, 2);
      }
    }
  }

  return {
    walnutAlbedo: finalizeTexture(cAlb, { isColor: true, repeatX: 2, repeatY: 1 }),
    walnutBump: finalizeTexture(cBmp, { isColor: false, repeatX: 2, repeatY: 1 }),
    walnutRoughness: finalizeTexture(cRgh, { isColor: false, repeatX: 2, repeatY: 1 }),
  };
}

function createPlasterTextures(baseHex = '#171C28') {
  const { canvas: cAlb, ctx: ctxA } = makeCanvas(256, 256);
  const { canvas: cBmp, ctx: ctxB } = makeCanvas(256, 256);

  if (ctxA && ctxB) {
    ctxA.fillStyle = baseHex;
    ctxA.fillRect(0, 0, 256, 256);
    ctxB.fillStyle = '#808080';
    ctxB.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 1800; i++) {
      const x = (i * 73 + (i % 17) * 11) % 256;
      const y = (i * 41 + (i % 13) * 19) % 256;
      const size = 1 + (i % 3);
      const light = i % 2 === 0;
      ctxA.fillStyle = light ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.06)';
      ctxA.fillRect(x, y, size, size);

      const g = light ? 142 : 114;
      ctxB.fillStyle = `rgb(${g},${g},${g})`;
      ctxB.fillRect(x, y, size, size);
    }
  }

  return {
    plasterAlbedo: finalizeTexture(cAlb, { isColor: true, repeatX: 4, repeatY: 2 }),
    plasterBump: finalizeTexture(cBmp, { isColor: false, repeatX: 4, repeatY: 2 }),
  };
}

function createBoardTextures(boardSurfaceType = 'cork', boardColor = '#181C24') {
  const { canvas: cAlb, ctx: ctxA } = makeCanvas(256, 256);
  const { canvas: cBmp, ctx: ctxB } = makeCanvas(256, 256);

  if (ctxA && ctxB) {
    ctxA.fillStyle = boardColor;
    ctxA.fillRect(0, 0, 256, 256);
    ctxB.fillStyle = '#808080';
    ctxB.fillRect(0, 0, 256, 256);

    if (boardSurfaceType === 'whiteboard') {
      ctxA.strokeStyle = 'rgba(15, 23, 42, 0.08)';
      ctxA.lineWidth = 1;
      for (let x = 0; x < 256; x += 32) {
        ctxA.beginPath();
        ctxA.moveTo(x, 0);
        ctxA.lineTo(x, 256);
        ctxA.stroke();
      }
    } else if (boardSurfaceType === 'dark_glass') {
      ctxA.strokeStyle = 'rgba(56, 189, 248, 0.18)';
      ctxA.lineWidth = 1.5;
      for (let y = 16; y < 256; y += 32) {
        ctxA.beginPath();
        ctxA.moveTo(0, y);
        ctxA.lineTo(256, y);
        ctxA.stroke();
      }
    } else {
      for (let i = 0; i < 2200; i++) {
        const x = (i * 67) % 256;
        const y = (i * 89) % 256;
        const r = 1 + (i % 2);
        ctxA.fillStyle = i % 3 === 0 ? 'rgba(217,119,6,0.05)' : 'rgba(255,255,255,0.03)';
        ctxA.fillRect(x, y, r, r);

        const b = i % 2 === 0 ? 150 : 105;
        ctxB.fillStyle = `rgb(${b},${b},${b})`;
        ctxB.fillRect(x, y, r, r);
      }
    }
  }

  return {
    corkAlbedo: finalizeTexture(cAlb, { isColor: true, repeatX: 3, repeatY: 1.5 }),
    corkBump: finalizeTexture(cBmp, { isColor: false, repeatX: 3, repeatY: 1.5 }),
  };
}

function createFloorTextures(baseHex = '#121620') {
  const { canvas: cAlb, ctx: ctxA } = makeCanvas(512, 512);
  const { canvas: cRgh, ctx: ctxR } = makeCanvas(512, 512);

  if (ctxA && ctxR) {
    ctxA.fillStyle = baseHex;
    ctxA.fillRect(0, 0, 512, 512);
    ctxR.fillStyle = '#A6A6A6';
    ctxR.fillRect(0, 0, 512, 512);

    const step = 128;
    for (let x = 0; x < 512; x += step) {
      ctxA.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctxA.fillRect(x, 0, 3, 512);
      ctxR.fillStyle = '#E0E0E0';
      ctxR.fillRect(x, 0, 3, 512);
    }
    for (let y = 0; y < 512; y += step) {
      ctxA.fillStyle = 'rgba(0, 0, 0, 0.3)';
      ctxA.fillRect(0, y, 512, 2);
    }
  }

  return {
    floorAlbedo: finalizeTexture(cAlb, { isColor: true, repeatX: 4, repeatY: 4 }),
    floorRoughness: finalizeTexture(cRgh, { isColor: false, repeatX: 4, repeatY: 4 }),
  };
}

export function createProceduralTextureSet(theme) {
  return {
    ...createDeskTextures(theme?.deskSurfaceType || 'walnut'),
    ...createPlasterTextures(theme?.wallColor || '#171C28'),
    ...createBoardTextures(theme?.boardSurfaceType || 'cork', theme?.boardColor || '#181C24'),
    ...createFloorTextures(theme?.floorColor || '#121620'),
  };
}

export function disposeProceduralTextureSet(textures) {
  if (!textures) return;
  for (const tex of Object.values(textures)) {
    if (tex && typeof tex.dispose === 'function') {
      tex.dispose();
    }
  }
}
