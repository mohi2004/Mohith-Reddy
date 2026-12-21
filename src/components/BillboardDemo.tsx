import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

interface BillboardDemoProps {
  wkProgressRef: React.MutableRefObject<{ t: number }>;
  stepIndex: number;
  drawTriggerRef: React.MutableRefObject<(() => void) | null>;
}

export const BillboardDemo: React.FC<BillboardDemoProps> = ({
  wkProgressRef,
  stepIndex,
  drawTriggerRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const claimedRef = useRef<HTMLElement | null>(null);
  const [claimed, setClaimed] = useState(0);

  useEffect(() => {
    const pc = canvasRef.current;
    if (!pc) return;
    const px = pc.getContext('2d');
    if (!px) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const C = 89;
    const R_ = 55;
    const cells = new Uint8Array(C * R_);
    let claimedCount = 0;
    let cw = 0;
    let cell = 0;

    // Seed initial claimed clusters
    {
      let a = 20260101;
      const r = () => {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      for (let k = 0; k < 26; k++) {
        const w = (2 + r() * 9) | 0;
        const h = (2 + r() * 6) | 0;
        const x = (r() * (C - w)) | 0;
        const y = (r() * (R_ - h)) | 0;
        const v = r() < 0.22 ? 2 : 1;
        for (let j = 0; j < h; j++) {
          for (let i = 0; i < w; i++) {
            if (r() < 0.8) cells[(y + j) * C + x + i] = v;
          }
        }
      }
    }

    function ovl() {
      if (!px) return;
      const t = wkProgressRef.current.t;
      const st = Math.min(4, Math.floor(t));
      const p = Math.min(1, (t - st) / 0.7);
      const u = cell;
      const f = Math.max(11, u * 1.7);
      if (st > 3) return;
      px.save();
      px.font = `600 ${f}px Geist,system-ui,sans-serif`;
      px.textBaseline = 'top';

      const rect = (x: number, y: number, w: number, h: number, s: string, l?: number) => {
        px.strokeStyle = s;
        px.lineWidth = l || 2;
        px.strokeRect(x * u, y * u, w * u, h * u);
      };
      const fill = (x: number, y: number, w: number, h: number, c: string) => {
        px.fillStyle = c;
        px.fillRect(x * u, y * u, w * u, h * u);
      };

      if (st === 0) {
        const vw = 26;
        const vh = 15;
        const x0 = 2 + p * (C - vw - 4);
        const y0 = 8 + Math.sin(p * Math.PI) * 14;
        fill(0, 0, C, y0, 'rgba(11,11,12,.66)');
        fill(0, y0 + vh, C, R_ - y0 - vh, 'rgba(11,11,12,.66)');
        fill(0, y0, x0, vh, 'rgba(11,11,12,.66)');
        fill(x0 + vw, y0, C - x0 - vw, vh, 'rgba(11,11,12,.66)');
        rect(x0, y0, vw, vh, '#DB3026', 2.5);
        px.fillStyle = '#E9EAEB';
        px.fillText('what you see', x0 * u + u, y0 * u - f - 4);
      }
      if (st === 1) {
        const n = Math.floor(p * 30);
        let a = 7;
        for (let k = 0; k < n; k++) {
          a = (a * 9301 + 49297) % 233280;
          const x = 2 + (a % (C - 8));
          const y = 2 + ((a >> 3) % (R_ - 6));
          fill(x, y, 3, 2, '#DB3026');
        }
        px.fillStyle = '#E9EAEB';
        px.fillText('queue: ' + n + ' / 30', u * 2, u * 1.5);
      }
      if (st === 2) {
        const q = Math.min(p / 0.5, 1);
        const ax = 18 + q * 22;
        const bx = 74 - q * 28;
        rect(ax, 22, 8, 6, '#E9EAEB', 2);
        px.setLineDash([6, 5]);
        rect(bx, 22, 8, 6, '#DB3026', 2);
        px.setLineDash([]);
        px.fillStyle = '#E9EAEB';
        px.fillText('first', ax * u, 20 * u - f);
        px.fillText('second', bx * u, 20 * u - f);
        if (p >= 0.5) {
          fill(40, 22, 8, 6, '#DB3026');
          if (p > 0.65) {
            px.strokeStyle = '#DB3026';
            px.lineWidth = 3;
            px.beginPath();
            px.moveTo(bx * u, 22 * u);
            px.lineTo((bx + 8) * u, 28 * u);
            px.moveTo((bx + 8) * u, 22 * u);
            px.lineTo(bx * u, 28 * u);
            px.stroke();
            px.fillStyle = '#E9EAEB';
            px.fillText('blocked', bx * u, 29 * u);
          }
        }
      }
      if (st === 3) {
        const a = Math.min(1, p * 1.6);
        const w = 30;
        const h = 18;
        const x = (C - w) / 2;
        const y = (R_ - h) / 2 + (1 - a) * 6;
        px.globalAlpha = a;
        fill(x, y, w, h, '#E9EAEB');
        fill(x + 3, y + 3, 10, 7, '#DB3026');
        fill(x + 15, y + 4, 12, 1.2, '#0A0A0B');
        fill(x + 15, y + 7, 9, 1.2, '#9C9EA3');
        fill(x + 3, y + 12.5, 24, 1.2, '#9C9EA3');
        px.fillStyle = '#0A0A0B';
        px.fillText('My spot on the billboard', x * u + 3 * u, (y + 14.4) * u);
        px.globalAlpha = 1;
      }
      px.restore();
    }

    function pdraw() {
      if (!pc || !px) return;
      const d = Math.min(window.devicePixelRatio || 1, 2);
      cw = pc.clientWidth;
      cell = cw / C;
      const ch = cell * R_;
      pc.style.height = ch + 'px';
      pc.width = Math.round(cw * d);
      pc.height = Math.round(ch * d);
      px.setTransform(d, 0, 0, d, 0, 0);
      for (let j = 0; j < R_; j++) {
        for (let i = 0; i < C; i++) {
          const v = cells[j * C + i];
          px.fillStyle =
            v === 3
              ? '#DB3026'
              : v === 2
              ? 'rgba(255,91,77,.6)'
              : v === 1
              ? 'rgba(233,234,235,.22)'
              : 'rgba(233,234,235,.06)';
          px.fillRect(i * cell + 0.6, j * cell + 0.6, cell - 1.2, cell - 1.2);
        }
      }
      ovl();
    }

    function claim(e: PointerEvent) {
      if (wkProgressRef.current.t < 3.99) return;
      const b = pc!.getBoundingClientRect();
      const i = Math.floor((e.clientX - b.left) / cell);
      const j = Math.floor((e.clientY - b.top) / cell);
      if (i < 0 || j < 0 || i >= C || j >= R_) return;
      for (let dj = 0; dj < 2; dj++) {
        for (let di = 0; di < 2; di++) {
          const x = i + di;
          const y = j + dj;
          if (x < C && y < R_ && cells[y * C + x] !== 3) {
            if (cells[y * C + x] < 2) claimedCount++;
            cells[y * C + x] = 3;
          }
        }
      }
      setClaimed(claimedCount);
      if (!reduce && claimedRef.current) {
        gsap.fromTo(
          claimedRef.current,
          { scale: 1.4 },
          { scale: 1, duration: 0.45, ease: 'back.out(3)', overwrite: 'auto' }
        );
      }
      pdraw();
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') claim(e);
    };

    drawTriggerRef.current = pdraw;
    pdraw();
    pc.addEventListener('pointermove', onMove);
    pc.addEventListener('pointerdown', claim);
    window.addEventListener('resize', pdraw);

    return () => {
      pc.removeEventListener('pointermove', onMove);
      pc.removeEventListener('pointerdown', claim);
      window.removeEventListener('resize', pdraw);
    };
  }, [drawTriggerRef, wkProgressRef]);

  return (
    <div className="wk-r">
      <canvas
        ref={canvasRef}
        id="pix"
        aria-label="Demo of the billboard canvas. On the last step, move your pointer or tap to claim pixels."
      />
      <div className="pixnote">
        <span id="wkh">
          {stepIndex === 4
            ? 'Demo canvas. Move over it, or tap, to claim pixels.'
            : 'Demo canvas, not the live one.'}
        </span>
        <span>
          Claimed:{' '}
          <b ref={claimedRef} id="claimed">
            {claimed.toLocaleString('en-US')}
          </b>
        </span>
      </div>
    </div>
  );
};
