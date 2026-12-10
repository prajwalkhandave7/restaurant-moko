/**
 * Client-side studio background cutout & procedural pale-oak lazy-susan texture generator.
 * Produces soft, optically feathered edges with zero white halos or trapped handle holes.
 */

export async function processDishCutout(src: string, dishId?: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(src);
          return;
        }

        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;
        const total = w * h;

        // 1. Border-seeded BFS flood fill for connected white/light-grey studio backdrop
        const isBg = new Uint8Array(total);
        const visited = new Uint8Array(total);
        const queue = new Int32Array(total);
        let qHead = 0;
        let qTail = 0;

        const isWhitePorcelain = dishId === 'brulee' || dishId === 'souffle';
        const shadowLumFloor = isWhitePorcelain ? 162 : dishId === 'dimsum' ? 164 : 156;
        const maxGradShadow = isWhitePorcelain ? 16 : dishId === 'dimsum' ? 28 : 40;

        const isStudioPixel = (idx: number): boolean => {
          const p = idx * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
          const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
          const sat = maxC - minC;
          const lum = r * 0.299 + g * 0.587 + b * 0.114;

          // Pure white studio backdrop
          if (lum >= 240 && sat <= 14) return true;

          // Soft neutral grey studio cast shadow (stop cleanly at crisp plate/vessel rim gradient)
          if (lum >= shadowLumFloor && sat <= (isWhitePorcelain ? 12 : 16)) {
            const x = idx % w;
            const y = (idx - x) / w;
            if (x > 1 && x < w - 2 && y > 1 && y < h - 2) {
              const leftP = (idx - 1) * 4;
              const rightP = (idx + 1) * 4;
              const upP = (idx - w) * 4;
              const downP = (idx + w) * 4;
              const gx = Math.abs(data[rightP] - data[leftP]);
              const gy = Math.abs(data[downP] - data[upP]);
              if (gx + gy > maxGradShadow) return false;
            }
            return true;
          }
          return false;
        };

        const enqueue = (idx: number) => {
          if (!visited[idx]) {
            visited[idx] = 1;
            if (isStudioPixel(idx)) {
              isBg[idx] = 1;
              queue[qTail++] = idx;
            }
          }
        };

        for (let x = 0; x < w; x++) {
          enqueue(x);
          enqueue((h - 1) * w + x);
        }
        for (let y = 1; y < h - 1; y++) {
          enqueue(y * w);
          enqueue(y * w + (w - 1));
        }

        while (qHead < qTail) {
          const curr = queue[qHead++];
          const x = curr % w;
          const y = (curr - x) / w;
          if (x > 0) enqueue(curr - 1);
          if (x < w - 1) enqueue(curr + 1);
          if (y > 0) enqueue(curr - w);
          if (y < h - 1) enqueue(curr + w);
        }

        // 2. Enclosed loop-hole removal (inside Paella pan handles / outer loops)
        if (dishId === 'paella' || dishId === 'tagine' || dishId === 'tacos') {
          const cx = w * 0.5;
          const cy = h * 0.5;
          const coreR2 = Math.pow(Math.min(w, h) * 0.34, 2);
          const compVisited = new Uint8Array(total);
          const compQueue = new Int32Array(total);

          for (let i = 0; i < total; i++) {
            if (isBg[i] || compVisited[i]) continue;
            const p = i * 4;
            const r = data[p];
            const g = data[p + 1];
            const b = data[p + 2];
            const minC = Math.min(r, g, b);
            const maxC = Math.max(r, g, b);
            const lum = r * 0.299 + g * 0.587 + b * 0.114;
            if (lum < 205 || maxC - minC > 16) continue;

            // Flood this enclosed neutral pocket
            let head = 0;
            let tail = 0;
            compVisited[i] = 1;
            compQueue[tail++] = i;
            let outsideCore = true;

            while (head < tail) {
              const cur = compQueue[head++];
              const x = cur % w;
              const y = (cur - x) / w;
              const dx = x - cx;
              const dy = y - cy;
              if (dx * dx + dy * dy < coreR2) {
                outsideCore = false;
              }

              const neighbors = [
                x > 0 ? cur - 1 : -1,
                x < w - 1 ? cur + 1 : -1,
                y > 0 ? cur - w : -1,
                y < h - 1 ? cur + w : -1,
              ];
              for (const nb of neighbors) {
                if (nb < 0 || isBg[nb] || compVisited[nb]) continue;
                const np = nb * 4;
                const nr = data[np];
                const ng = data[np + 1];
                const nbVal = data[np + 2];
                const nLum = nr * 0.299 + ng * 0.587 + nbVal * 0.114;
                const nSat = Math.max(nr, ng, nbVal) - Math.min(nr, ng, nbVal);

                if (nLum >= 178 && nSat <= 18) {
                  compVisited[nb] = 1;
                  compQueue[tail++] = nb;
                }
              }
            }

            // Any enclosed bright neutral pocket outside the center pan/plate radius is a handle cutout
            if (outsideCore && tail >= 16 && tail < total * 0.08) {
              for (let k = 0; k < tail; k++) {
                isBg[compQueue[k]] = 1;
              }
            }
          }
        }

        // 3. Soft 5-pixel optical edge feathering + studio-white halo decontamination
        const edgeDist = new Uint8Array(total);
        edgeDist.fill(255);

        for (let i = 0; i < total; i++) {
          if (isBg[i]) {
            edgeDist[i] = 0;
            data[i * 4 + 3] = 0;
          }
        }

        const MAX_FEATHER = 5;
        for (let pass = 1; pass <= MAX_FEATHER; pass++) {
          for (let y = 1; y < h - 1; y++) {
            for (let x = 1; x < w - 1; x++) {
              const i = y * w + x;
              if (edgeDist[i] === 255) {
                if (
                  edgeDist[i - 1] === pass - 1 ||
                  edgeDist[i + 1] === pass - 1 ||
                  edgeDist[i - w] === pass - 1 ||
                  edgeDist[i + w] === pass - 1
                ) {
                  edgeDist[i] = pass;
                }
              }
            }
          }
        }

        // Smoothstep optical alpha ramp per distance
        const alphaCurve = [0, 0.14, 0.42, 0.72, 0.90, 0.98];

        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const i = y * w + x;
            const d = edgeDist[i];
            if (d >= 1 && d <= MAX_FEATHER) {
              const p = i * 4;
              const r = data[p];
              const g = data[p + 1];
              const b = data[p + 2];
              const sat = Math.max(r, g, b) - Math.min(r, g, b);
              const lum = r * 0.299 + g * 0.587 + b * 0.114;

              let a = alphaCurve[d];
              // Extra soft fade on light neutral studio shadow fringes so rims never look crusty
              if (lum > 218 && sat <= 14) {
                const neutralFade = Math.max(0.18, 1 - (lum - 218) / 40);
                a *= neutralFade;
              }

              data[p + 3] = Math.round(Math.max(0, Math.min(255, a * 255)));

              // Gentle white-studio color decontamination (un-blend white studio spill)
              if (d <= 4) {
                const decontamA = Math.max(0.38, a);
                const dr = Math.max(0, Math.min(255, (r - (1 - decontamA) * 248) / decontamA));
                const dg = Math.max(0, Math.min(255, (g - (1 - decontamA) * 246) / decontamA));
                const db = Math.max(0, Math.min(255, (b - (1 - decontamA) * 242) / decontamA));
                const blend = d === 1 ? 0.85 : d === 2 ? 0.65 : d === 3 ? 0.4 : 0.2;
                data[p] = Math.round(r * (1 - blend) + dr * blend);
                data[p + 1] = Math.round(g * (1 - blend) + dg * blend);
                data[p + 2] = Math.round(b * (1 - blend) + db * blend);
              }
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(URL.createObjectURL(blob));
            } else {
              resolve(src);
            }
          },
          'image/png',
          0.95
        );
      } catch {
        resolve(src);
      }
    };

    img.onerror = () => resolve(src);
    img.src = src;
  });
}

/**
 * Generates a high-resolution circular pale-oak lazy-susan wooden table texture
 * with authentic plank grain, subtle pore noise, joinery seams, chamfered rim, and studio sheen.
 */
export function generateOakTableDataUrl(size = 1024): string {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.485;

  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  // Base warm European pale oak fill
  const baseGrad = ctx.createRadialGradient(cx * 0.82, cy * 0.78, radius * 0.05, cx, cy, radius);
  baseGrad.addColorStop(0, '#E7D5BA');
  baseGrad.addColorStop(0.55, '#D7BF9B');
  baseGrad.addColorStop(0.88, '#C3A47C');
  baseGrad.addColorStop(1, '#AC895E');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Butcher-block pale oak planks with subtle tonal shifts and grain fibers
  const plankCount = 10;
  const plankWidth = size / plankCount;

  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let p = 0; p < plankCount; p++) {
    const x0 = p * plankWidth;
    const toneShift = (rand() - 0.5) * 16;
    ctx.fillStyle =
      toneShift > 0
        ? `rgba(255, 245, 228, ${toneShift / 145})`
        : `rgba(105, 70, 36, ${Math.abs(toneShift) / 145})`;
    ctx.fillRect(x0, 0, plankWidth, size);

    // Organic longitudinal wood grain lines
    const grainLines = 44;
    for (let g = 0; g < grainLines; g++) {
      const gx = x0 + rand() * plankWidth;
      const alpha = 0.025 + rand() * 0.068;
      ctx.strokeStyle =
        rand() > 0.36 ? `rgba(118, 82, 44, ${alpha})` : `rgba(252, 240, 220, ${alpha})`;
      ctx.lineWidth = 0.7 + rand() * 2.1;
      ctx.beginPath();
      let curX = gx;
      ctx.moveTo(curX, 0);
      const segments = 14;
      for (let s = 1; s <= segments; s++) {
        const sy = (s / segments) * size;
        curX += (rand() - 0.5) * 5.5;
        ctx.lineTo(curX, sy);
      }
      ctx.stroke();
    }

    // Fine oak open pores & medullary flecks
    for (let f = 0; f < 36; f++) {
      const fx = x0 + 4 + rand() * (plankWidth - 8);
      const fy = rand() * size;
      ctx.fillStyle = `rgba(122, 86, 46, ${0.035 + rand() * 0.055})`;
      ctx.fillRect(fx, fy, 1.2, 4 + rand() * 14);
    }

    // Fine plank joinery seam
    if (p > 0) {
      ctx.strokeStyle = 'rgba(98, 66, 34, 0.19)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      ctx.lineTo(x0, size);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 248, 234, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x0 + 1.4, 0);
      ctx.lineTo(x0 + 1.4, size);
      ctx.stroke();
    }
  }

  // Subtle concentric lazy-susan edge groove
  ctx.strokeStyle = 'rgba(92, 60, 28, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.945, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 248, 232, 0.24)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.94, 0, Math.PI * 2);
  ctx.stroke();

  // Top-left diffused natural window-light falloff across the round wood
  const lightGrad = ctx.createLinearGradient(0, 0, size, size);
  lightGrad.addColorStop(0, 'rgba(255, 250, 238, 0.24)');
  lightGrad.addColorStop(0.52, 'rgba(255, 250, 238, 0.0)');
  lightGrad.addColorStop(1, 'rgba(48, 30, 12, 0.30)');
  ctx.fillStyle = lightGrad;
  ctx.fillRect(0, 0, size, size);

  // Outer chamfered rim darkening
  const rimGrad = ctx.createRadialGradient(cx, cy, radius * 0.85, cx, cy, radius);
  rimGrad.addColorStop(0, 'rgba(0,0,0,0)');
  rimGrad.addColorStop(0.84, 'rgba(58, 36, 14, 0.14)');
  rimGrad.addColorStop(1, 'rgba(38, 22, 8, 0.45)');
  ctx.fillStyle = rimGrad;
  ctx.fillRect(0, 0, size, size);

  ctx.restore();

  // Soft bevel highlight ring
  ctx.strokeStyle = 'rgba(255, 244, 224, 0.28)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 1, 0, Math.PI * 2);
  ctx.stroke();

  return canvas.toDataURL('image/png');
}
