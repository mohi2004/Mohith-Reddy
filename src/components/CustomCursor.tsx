import React, { useEffect, useRef } from 'react';

export interface CursorLensState {
  x: number;
  y: number;
  w: number;
  h: number;
  active: boolean;
}

interface CustomCursorProps {
  lensRef: React.MutableRefObject<CursorLensState>;
  progressRef: React.MutableRefObject<number>;
}

const TOTAL_FRAMES = 1388;

export const CustomCursor: React.FC<CustomCursorProps> = ({ lensRef, progressRef }) => {
  const gateRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const gate = gateRef.current;
    const label = labelRef.current;
    if (!fine || reduce || !gate) return;

    let tx = -999;
    let ty = -999;
    let cx = -999;
    let cy = -999;
    let cw = 0;
    let ch = 0;
    let seen = false;
    let pressed = false;
    let clickFlash = 0;
    let lastFrameNum = -1;
    let rafId = 0;

    const onMove = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!seen) {
        cx = tx;
        cy = ty;
        seen = true;
      }
    };

    const onDown = () => {
      if (lensRef.current.active) {
        pressed = true;
        clickFlash = 1;
      }
    };

    const onUp = () => {
      pressed = false;
    };

    const onLeave = () => {
      seen = false;
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    let last = performance.now();
    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.05) || 0.016;
      last = now;

      const slidesEl = document.getElementById('slides');
      let inSlides = false;
      if (slidesEl && seen && window.innerWidth >= 760) {
        const sr = slidesEl.getBoundingClientRect();
        inSlides = ty >= sr.top && ty <= sr.bottom && sr.top < window.innerHeight && sr.bottom > 0;
      }

      const gateW = Math.min(860, Math.round(window.innerWidth * 0.62));
      const gateH = Math.min(Math.round(gateW * 0.62), Math.round(window.innerHeight * 0.72));
      const targetW = inSlides ? gateW : 0;
      const targetH = inSlides ? gateH : 0;
      const kPos = Math.min(1, dt * 16);
      const kSize = Math.min(1, dt * 12);
      cx += (tx - cx) * kPos;
      cy += (ty - cy) * kPos;
      cw += (targetW - cw) * kSize;
      ch += (targetH - ch) * kSize;

      clickFlash = Math.max(0, clickFlash - dt * 4);

      const show = seen && (inSlides || cw > 8);
      const scale = pressed ? 0.9 : clickFlash > 0.35 ? 1.04 : 1;

      gate.style.opacity = show ? '1' : '0';
      gate.style.width = `${cw}px`;
      gate.style.height = `${ch}px`;
      gate.style.transform = `translate3d(${cx - cw * 0.5}px, ${cy - ch * 0.5}px, 0) scale(${scale})`;
      gate.dataset.accent = pressed || clickFlash > 0.15 ? '1' : '0';

      if (label && inSlides) {
        const f = Math.max(1, Math.min(TOTAL_FRAMES, Math.round(progressRef.current * (TOTAL_FRAMES - 1)) + 1));
        if (f !== lastFrameNum) {
          lastFrameNum = f;
          label.textContent = `FRM ${String(f).padStart(4, '0')}`;
        }
      }

      lensRef.current.x = cx;
      lensRef.current.y = cy;
      lensRef.current.w = cw;
      lensRef.current.h = ch;
      lensRef.current.active = show && cw > 16;
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [lensRef, progressRef]);

  return (
    <div ref={gateRef} className="vf-gate" aria-hidden="true">
      <i className="vf-c tl" />
      <i className="vf-c tr" />
      <i className="vf-c bl" />
      <i className="vf-c br" />
      <span ref={labelRef} className="vf-lbl">
        FRM 0001
      </span>
      <span className="vf-lens" />
    </div>
  );
};
