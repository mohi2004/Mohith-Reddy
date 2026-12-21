import React, { useEffect, useRef } from 'react';
import type { CursorLensState } from './CustomCursor';

interface SlidesCanvasProps {
  progressRef: React.MutableRefObject<number>;
  lensRef?: React.MutableRefObject<CursorLensState>;
}

const TOTAL_FRAMES = 1388;
const ANCHOR_STEP = 20;
const WINDOW_BACK = 40;
const WINDOW_AHEAD = 70;
const EVICT_RADIUS = 150;

const frameSrc = (idx: number) =>
  `/frames/portfolio/frame_${String(idx + 1).padStart(4, '0')}.jpg`;

export const SlidesCanvas: React.FC<SlidesCanvasProps> = ({ progressRef, lensRef }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const cache = new Map<number, HTMLImageElement>();
    const loading = new Set<number>();
    let started = false;
    let lastDrawn = -1;
    let lastLensKey = '';
    let rafId = 0;
    let disposed = false;

    const size = () => {
      const parent = cv.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      if (w > 0 && h > 0) {
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
        lastDrawn = -1;
      }
    };

    const loadFrame = (idx: number) => {
      if (disposed || idx < 0 || idx >= TOTAL_FRAMES || cache.has(idx) || loading.has(idx)) return;
      loading.add(idx);
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        loading.delete(idx);
        if (disposed) return;
        cache.set(idx, img);
        if (idx === Math.round(progressRef.current * (TOTAL_FRAMES - 1))) {
          lastDrawn = -1;
        }
      };
      img.onerror = () => {
        loading.delete(idx);
      };
      img.src = frameSrc(idx);
    };

    const primeAnchors = () => {
      if (started) return;
      started = true;
      for (let i = 0; i < TOTAL_FRAMES; i += ANCHOR_STEP) {
        loadFrame(i);
      }
      loadFrame(TOTAL_FRAMES - 1);
    };

    const findBestFrame = (target: number): { idx: number; img: HTMLImageElement } | null => {
      const exact = cache.get(target);
      if (exact) return { idx: target, img: exact };
      let bestIdx = -1;
      let bestDist = Infinity;
      for (const [k] of cache) {
        const d = Math.abs(k - target);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = k;
        }
      }
      return bestIdx >= 0 ? { idx: bestIdx, img: cache.get(bestIdx)! } : null;
    };

    const drawCover = (img: HTMLImageElement) => {
      const cw = cv.width;
      const ch = cv.height;
      if (!cw || !ch || !img.naturalWidth || !img.naturalHeight) return;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      const dx = (cw - dw) * 0.5;
      const dy = (ch - dh) * 0.5;
      ctx.drawImage(img, dx, dy, dw, dh);
    };

    const drawScene = (img: HTMLImageElement) => {
      const cw = cv.width;
      const ch = cv.height;
      if (!cw || !ch || !img.naturalWidth || !img.naturalHeight) return;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      ctx.save();
      ctx.filter = 'grayscale(1) contrast(1.16) brightness(0.14)';
      drawCover(img);
      ctx.restore();

      const grad = ctx.createLinearGradient(0, 0, cw * 0.48, 0);
      grad.addColorStop(0, 'rgba(10, 10, 11, 0.66)');
      grad.addColorStop(1, 'rgba(10, 10, 11, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cw, ch);

      const lens = lensRef?.current;
      if (lens && lens.active && lens.w > 16 && lens.h > 16) {
        const rect = cv.getBoundingClientRect();
        const dpr = cw / (rect.width || cw);
        const lx = (lens.x - rect.left) * dpr;
        const ly = (lens.y - rect.top) * dpr;
        const lr = Math.min(lens.w, lens.h) * 0.46 * dpr;

        ctx.save();
        ctx.beginPath();
        ctx.arc(lx, ly, lr, 0, Math.PI * 2);
        ctx.clip();
        ctx.filter = 'contrast(1.06) saturate(1.08)';
        drawCover(img);
        ctx.restore();
      }
    };

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      if (!started) return;

      const target = Math.max(
        0,
        Math.min(TOTAL_FRAMES - 1, Math.round(progressRef.current * (TOTAL_FRAMES - 1)))
      );

      for (let i = target - WINDOW_BACK; i <= target + WINDOW_AHEAD; i++) {
        if (i >= 0 && i < TOTAL_FRAMES) loadFrame(i);
      }

      if (cache.size > 160) {
        for (const k of cache.keys()) {
          if (k % ANCHOR_STEP !== 0 && k !== TOTAL_FRAMES - 1 && Math.abs(k - target) > EVICT_RADIUS) {
            cache.delete(k);
          }
        }
      }

      const lens = lensRef?.current;
      const lensKey =
        lens && lens.active
          ? `${Math.round(lens.x)}:${Math.round(lens.y)}:${Math.round(lens.w)}:${Math.round(lens.h)}`
          : 'off';

      const best = findBestFrame(target);
      if (best && (best.idx !== lastDrawn || lensKey !== lastLensKey)) {
        drawScene(best.img);
        lastDrawn = best.idx;
        lastLensKey = lensKey;
      }
    };

    size();
    window.addEventListener('resize', size);

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          primeAnchors();
          io.disconnect();
        }
      },
      { rootMargin: '900px 0px' }
    );
    io.observe(cv);

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener('resize', size);
      cache.clear();
      loading.clear();
    };
  }, [progressRef, lensRef]);

  return (
    <div className="slides-bg" aria-hidden="true">
      <canvas ref={canvasRef} className="slides-cv" />
      <div className="slides-scrim" />
    </div>
  );
};
