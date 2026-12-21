import React, { useEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { SpiderMark } from './SpiderMark';

interface LiquidPortraitProps {
  revealProgressRef: React.MutableRefObject<{ I: number; gMoved: boolean }>;
  onReady?: () => void;
  demoTriggerRef?: React.MutableRefObject<(() => void) | null>;
}

function generateCitySvg(top: number, op: number, hasWindows: boolean, seedStart: number): string {
  const FW = [34, 55, 89, 144, 233];
  let a = seedStart;
  const r = () => {
    a = (a * 1664525 + 1013904223) >>> 0;
    return a / 4294967296;
  };
  let x = 0;
  let s = '';
  while (x < 1700) {
    const w = FW[(r() * 4) | 0];
    const hh = top * (0.35 + 0.65 * r());
    s += `<rect x="${x}" y="${(400 - hh) | 0}" width="${w}" height="${hh | 0}"/>`;
    if (r() < 0.22) {
      s += `<rect x="${(x + w / 2 - 1) | 0}" y="${(400 - hh - 34) | 0}" width="2" height="34"/>`;
    }
    if (hasWindows) {
      for (let k = 0; k < (w * hh) / 1100; k++) {
        const cls = r() < 0.06 ? 'rw' : 'pw';
        const wx = (x + 8 + r() * (w - 21)) | 0;
        const wy = (400 - hh + 8 + r() * (hh - 21)) | 0;
        s += `<rect class="${cls}" x="${wx}" y="${wy}" width="5" height="8"/>`;
      }
    }
    x += w + (r() < 0.3 ? FW[(r() * 2) | 0] : 0);
  }
  return `<svg viewBox="0 0 1700 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g fill="var(--paper)" fill-opacity="${op}">${s}</g></svg>`;
}

export const LiquidPortrait: React.FC<LiquidPortraitProps> = ({
  revealProgressRef,
  onReady,
  demoTriggerRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pinRef = useRef<HTMLDivElement | null>(null);

  const cityLayers = useMemo(
    () => ({
      cl1: generateCitySvg(330, 0.045, false, 1618),
      cl2: generateCitySvg(300, 0.085, true, 2618),
      cl3: generateCitySvg(250, 0.14, true, 3618),
    }),
    []
  );

  useEffect(() => {
    const cv = canvasRef.current;
    const pin = pinRef.current;
    if (!cv || !pin) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: true });

    const loadImg = (src: string) =>
      new Promise<HTMLImageElement>((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.src = src;
      });

    if (!gl) {
      loadImg('/images/clean.webp').then((i) => {
        const ctx = cv.getContext('2d');
        if (ctx) {
          cv.width = cv.height = 1024;
          ctx.drawImage(i, 0, 0, 1024, 1024);
        }
      });
      revealProgressRef.current.I = 1;
      onReady?.();
      return;
    }

    const VS = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
    const FS = `precision highp float;varying vec2 v;uniform sampler2D uA,uB;uniform vec3 uP[8];uniform float uT,uI;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
 vec2 uv=vec2(v.x,1.-v.y);
 vec2 w=vec2(n(uv*5.+uT*.35),n(uv*5.-uT*.3+7.))-.5;
 vec2 p=uv+w*.035;
 float f=0.;
 for(int i=0;i<8;i++){vec2 d=p-uP[i].xy;f+=uP[i].z*uP[i].z/(dot(d,d)+.0005);}
 float b=smoothstep(.9,1.1,f);
 float rim=smoothstep(.82,.98,f)*(1.-smoothstep(.98,1.16,f));
 vec4 c=mix(texture2D(uA,uv),texture2D(uB,uv),b);
 c.rgb+=rim*vec3(.86,.19,.15)*c.a;
 vec2 dc=uv+w*.12-vec2(.5,.55);float r=uI*1.2;
 float rev=max(smoothstep(.9,1.1,(r*r)/(dot(dc,dc)+.0005)),step(.999,uI));
 gl_FragColor=c*rev;}`;

    const sh = (type: number, src: string) => {
      const o = gl.createShader(type)!;
      gl.shaderSource(o, src);
      gl.compileShader(o);
      return o;
    };
    const pr = gl.createProgram()!;
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    gl.useProgram(pr);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const al = gl.getAttribLocation(pr, 'a');
    gl.enableVertexAttribArray(al);
    gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);

    const U = (k: string) => gl.getUniformLocation(pr, k);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

    const tex = (img: HTMLImageElement, unit: number) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const BR = [0.11, 0.09, 0.072, 0.058, 0.045, 0.035, 0.026];
    const LAG = [0.3, 0.2, 0.15, 0.11, 0.085, 0.065, 0.05];
    const P = BR.map(() => ({ x: 0.45, y: 0.42 }));
    const tg = { x: 0.45, y: 0.42 };
    let S = 0;
    let last = -9;
    let active = false;
    let dirty = true;
    let ready = false;
    let used = false;
    let rafId = 0;

    const size = () => {
      const d = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = cv.height = Math.round(cv.clientWidth * d);
      gl.viewport(0, 0, cv.width, cv.height);
      dirty = true;
    };

    const poke = () => {
      last = performance.now() / 1000;
      active = true;
    };

    if (demoTriggerRef) {
      demoTriggerRef.current = () => {
        if (reduce || used) return;
        gsap
          .timeline({ onUpdate: poke })
          .fromTo(tg, { x: 0.3, y: 0.48 }, { x: 0.42, y: 0.4, duration: 0.987, ease: 'power2.out' })
          .to(tg, { x: 0.58, y: 0.42, duration: 1.597, ease: 'power2.inOut' })
          .to(tg, { x: 0.5, y: 0.3, duration: 0.987, ease: 'power2.inOut' });
      };
    }

    const frame = (t: number) => {
      rafId = requestAnimationFrame(frame);
      const now = t / 1000;
      S += ((active && now - last < 1.3 ? 1 : 0) - S) * 0.07;
      let pv = tg;
      for (let i = 0; i < P.length; i++) {
        P[i].x += (pv.x - P[i].x) * LAG[i];
        P[i].y += (pv.y - P[i].y) * LAG[i];
        pv = P[i];
      }
      if (ready && (S > 0.004 || dirty || revealProgressRef.current.I < 1 || revealProgressRef.current.gMoved)) {
        const a = new Float32Array(24);
        for (let i = 0; i < 7; i++) {
          a[i * 3] = P[i].x;
          a[i * 3 + 1] = P[i].y;
          a[i * 3 + 2] = BR[i] * S;
        }
        a[21] = 0.5;
        a[22] = 0.5;
        a[23] = 0;
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform3fv(U('uP[0]'), a);
        gl.uniform1f(U('uT'), now);
        gl.uniform1f(U('uI'), revealProgressRef.current.I);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        dirty = false;
        revealProgressRef.current.gMoved = false;
      }
    };

    let disposed = false;
    Promise.all([loadImg('/images/clean.webp'), loadImg('/images/mask.webp')]).then(([a, b]) => {
      if (disposed) return;
      tex(a, 0);
      tex(b, 1);
      gl.uniform1i(U('uA'), 0);
      gl.uniform1i(U('uB'), 1);
      size();
      ready = true;
      onReady?.();
    });

    const aim = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      tg.x = (e.clientX - r.left) / r.width;
      tg.y = (e.clientY - r.top) / r.height;
      poke();
      if (!used) used = true;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest('a,button')) aim(e);
    };

    window.addEventListener('resize', size);
    pin.addEventListener('pointermove', aim);
    pin.addEventListener('pointerdown', onPointerDown);
    rafId = requestAnimationFrame(frame);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', size);
      pin.removeEventListener('pointermove', aim);
      pin.removeEventListener('pointerdown', onPointerDown);
    };
  }, [onReady, revealProgressRef, demoTriggerRef]);

  return (
    <div className="stage i" id="stage">
      <div className="pin" ref={pinRef}>
        <h1 className="sr">Mohith Reddy, full-stack software engineer</h1>
        <div className="city" aria-hidden="true">
          <div className="cl cl1" dangerouslySetInnerHTML={{ __html: cityLayers.cl1 }} />
          <div className="cl cl2" dangerouslySetInnerHTML={{ __html: cityLayers.cl2 }} />
          <div className="cl cl3" dangerouslySetInnerHTML={{ __html: cityLayers.cl3 }} />
        </div>
        <div className="mq mq2" aria-hidden="true">
          <div className="sl">
            <div className="track">
              {[0, 1].map((half) => (
                <React.Fragment key={half}>
                  <span>
                    SOFTWARE ENGINEER<SpiderMark className="mq-spider" />FULL-STACK DEVELOPER
                    <SpiderMark className="mq-spider" />PRODUCT BUILDER
                    <SpiderMark className="mq-spider" />FOUNDER<SpiderMark className="mq-spider" />
                    HYDERABAD<SpiderMark className="mq-spider" />100M PIXEL CANVAS
                    <SpiderMark className="mq-spider" />AI-ASSISTED ENGINEERING
                    <SpiderMark className="mq-spider" />
                  </span>
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
        <div className="mq mq1" aria-hidden="true">
          <div className="sl">
            <div className="track">
              {[0, 1].map((half) => (
                <React.Fragment key={half}>
                  <span>
                    MOHITH REDDY<SpiderMark className="mq-spider" />
                    MOHITH REDDY<SpiderMark className="mq-spider" />
                    MOHITH REDDY<SpiderMark className="mq-spider" />
                  </span>
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
        <div className="zoom" id="zoom">
          <canvas
            ref={canvasRef}
            id="gl-portrait"
            role="img"
            aria-label="Cut-out portrait of Mohith Reddy in a fedora and trench coat. Moving the pointer over it opens a liquid blob that swaps his face for a masked noir hero."
          />
        </div>
      </div>
    </div>
  );
};
