import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { CASE_FILES, GAME_BEATS, ROOFTOPS, type CaseFile } from '../data/portfolio';
import { SPIDER_PATH, SPIDER_VIEWBOX } from './SpiderMark';
import '../styles/game.css';

interface NightShiftGameProps {
  onReadPortfolio: () => void;
}

const cl = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ez = (p: number) => 1 - Math.pow(1 - p, 3);
const Rn = (seed: number) => {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
};

export const NightShiftGame: React.FC<NightShiftGameProps> = ({ onReadPortfolio }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const joyKnobRef = useRef<HTMLDivElement | null>(null);
  const touchCtrlRef = useRef<{
    jump: () => void;
    swingStart: () => void;
    swingEnd: () => void;
    inspect: () => void;
    setMove: (dx: number, dy: number) => void;
  } | null>(null);

  const [chapterText, setChapterText] = useState(ROOFTOPS[0].chapterName);
  const [caption, setCaption] = useState('');
  const [captionOn, setCaptionOn] = useState(false);
  const [hintOn, setHintOn] = useState(false);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [detectiveVision, setDetectiveVision] = useState(false);
  const [activeCase, setActiveCase] = useState<CaseFile | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Refs synced with React state for the 60fps loop
  const dqTargetRef = useRef(0);
  const openRef = useRef(false);
  const captionTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    openRef.current = activeCase !== null;
    if (activeCase) {
      closeBtnRef.current?.focus();
    } else {
      canvasRef.current?.focus();
    }
  }, [activeCase]);

  const toggleDQ = () => {
    setDetectiveVision((prev) => {
      const next = !prev;
      dqTargetRef.current = next ? 1 : 0;
      return next;
    });
    canvasRef.current?.focus();
  };

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;

    const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rnd: THREE.WebGLRenderer;
    try {
      rnd = new THREE.WebGLRenderer({
        canvas: cv,
        antialias: false,
        powerPreference: 'high-performance',
      });
    } catch (e) {
      setWebglError('Reason: ' + ((e instanceof Error ? e.message : String(e)) || 'WebGL unavailable'));
      return;
    }

    const say = (text: string) => {
      setCaption(text);
      setCaptionOn(true);
      window.clearTimeout(captionTimerRef.current);
      captionTimerRef.current = window.setTimeout(() => setCaptionOn(false), 6000);
    };

    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(55, 1, 0.1, 500);
    scene.background = new THREE.Color(0x0b1222);
    scene.fog = new THREE.FogExp2(0x0b1222, 0.008);
    rnd.setClearColor(0x0b1222);

    const GM = new THREE.DataTexture(new Uint8Array([45, 105, 175, 255]), 4, 1, THREE.LuminanceFormat);
    GM.minFilter = GM.magFilter = THREE.NearestFilter;
    GM.needsUpdate = true;

    scene.add(new THREE.HemisphereLight(0x8fa6e0, 0x1a2236, 1.25));
    const kl = new THREE.DirectionalLight(0xb9ceff, 1.25);
    kl.position.set(-30, 60, 20);
    scene.add(kl);
    const rl = new THREE.DirectionalLight(0xf4b942, 0.35);
    rl.position.set(40, 10, -30);
    scene.add(rl);

    function facade(seed: number): [THREE.CanvasTexture, THREE.CanvasTexture] {
      const r = Rn(seed);
      const w = 128;
      const h = 256;
      const c = document.createElement('canvas');
      const e = document.createElement('canvas');
      c.width = e.width = w;
      c.height = e.height = h;
      const g = c.getContext('2d')!;
      const k = e.getContext('2d')!;
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#252f44');
      gr.addColorStop(1, '#10151f');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
      k.fillStyle = '#000';
      k.fillRect(0, 0, w, h);

      for (let i = 0; i < 40; i++) {
        g.fillStyle = `rgba(0,0,0,${0.08 + r() * 0.16})`;
        g.fillRect(r() * w, 0, 1 + r() * 3, h * (0.3 + r() * 0.7));
      }
      for (let y = 10; y < h - 10; y += 28) {
        for (let x = 8; x < w - 8; x += 30) {
          g.fillStyle = '#070a11';
          g.fillRect(x, y, 18, 20);
          g.strokeStyle = '#3a4660';
          g.lineWidth = 1.5;
          g.strokeRect(x - 1, y - 1, 20, 22);
          if (r() < 0.22) {
            k.fillStyle = r() < 0.2 ? '#9fd4ff' : '#f4b942';
            k.fillRect(x + 1, y + 1, 16, 18);
          } else {
            g.fillStyle = 'rgba(120,150,200,.12)';
            g.fillRect(x + 2, y + 2, 6, 16);
          }
        }
      }
      const m = new THREE.CanvasTexture(c);
      const em = new THREE.CanvasTexture(e);
      [m, em].forEach((t) => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.anisotropy = 4;
      });
      return [m, em];
    }

    const [fm, fe] = facade(5);
    const [gm, ge] = facade(9);
    const wall = new THREE.MeshToonMaterial({
      map: fm,
      emissiveMap: fe,
      emissive: 0xffffff,
      emissiveIntensity: 0.9,
      gradientMap: GM,
    });
    const topM = new THREE.MeshToonMaterial({ color: 0x2c3752, gradientMap: GM });
    const dark = new THREE.MeshToonMaterial({ color: 0x232d45, gradientMap: GM });

    function bx(w: number, h: number, d: number, mats: THREE.Material | THREE.Material[]) {
      const g = new THREE.BoxGeometry(w, h, d);
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        const f = i >> 2;
        const su = f < 2 ? d / 5 : f > 3 ? w / 5 : 1;
        const sv = f === 2 || f === 3 ? 1 : h / 6;
        uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
      }
      return new THREE.Mesh(g, mats);
    }

    // World rooftops
    const rr = Rn(77);
    ROOFTOPS.forEach((o) => {
      const m = bx(o.w, o.top + 60, o.d, [wall, wall, topM, wall, wall, wall]);
      m.position.set(o.x, o.top - (o.top + 60) / 2, o.z);
      scene.add(m);
      for (let i = 0; i < 3; i++) {
        const v = new THREE.Mesh(
          new THREE.BoxGeometry(1.2 + rr() * 1.4, 1 + rr() * 1.2, 1.2 + rr() * 1.4),
          dark
        );
        v.position.set(
          o.x + (rr() - 0.5) * (o.w - 5),
          o.top + 0.6,
          o.z + (rr() < 0.5 ? -1 : 1) * (o.d / 2 - 1.6)
        );
        scene.add(v);
      }
      const lm = new THREE.MeshBasicMaterial({ color: 0x7f94c8 });
      [-1, 1].forEach((q) => {
        const l = new THREE.Mesh(new THREE.BoxGeometry(o.w, 0.3, 0.3), lm);
        l.position.set(o.x, o.top + 0.15, o.z + (q * o.d) / 2);
        scene.add(l);
        const k = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, o.d), lm);
        k.position.set(o.x + (q * o.w) / 2, o.top + 0.15, o.z);
        scene.add(k);
      });
    });

    const sky = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshToonMaterial({
        map: gm,
        emissiveMap: ge,
        emissive: 0xffffff,
        emissiveIntensity: 0.8,
        gradientMap: GM,
      }),
      110
    );
    const M4 = new THREE.Matrix4();
    const sr = Rn(3);
    for (let i = 0; i < 110; i++) {
      const hh = 22 + sr() * 70;
      const s = sr() < 0.5 ? -1 : 1;
      M4.makeScale(8 + sr() * 9, hh, 8 + sr() * 9).setPosition(
        -60 + sr() * 270,
        hh / 2 - 40,
        s * (30 + sr() * 110)
      );
      sky.setMatrixAt(i, M4);
    }
    scene.add(sky);

    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(14, 20, 16),
      new THREE.MeshBasicMaterial({ color: 0xe9e2cf, fog: false })
    );
    moon.position.set(220, 110, -170);
    scene.add(moon);

    // Water tower
    {
      const o = ROOFTOPS[2];
      const t = new THREE.Group();
      [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].forEach((a) => {
        const l = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4, 6), dark);
        l.position.set(a[0] * 1.2, 2, a[1] * 1.2);
        t.add(l);
      });
      const tk = new THREE.Mesh(
        new THREE.CylinderGeometry(2, 2, 3, 16),
        new THREE.MeshToonMaterial({ color: 0x2a3550, gradientMap: GM })
      );
      tk.position.y = 5.5;
      t.add(tk);
      const rf = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.4, 16), dark);
      rf.position.y = 7.7;
      t.add(rf);
      t.position.set(o.x - 3, o.top, o.z - 3.5);
      scene.add(t);
    }

    // Billboard prop
    {
      const o = ROOFTOPS[1];
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 256;
      const g = c.getContext('2d')!;
      const r = Rn(11);
      const pal = ['#e63946', '#f4b942', '#3a86ff', '#8338ec', '#06d6a0', '#ef476f', '#ffd166'];
      for (let y = 0; y < 256; y += 16) {
        for (let x = 0; x < 512; x += 16) {
          g.fillStyle = r() < 0.38 ? pal[(r() * 7) | 0] : '#0d121b';
          g.fillRect(x, y, 15, 15);
        }
      }
      g.fillStyle = 'rgba(5,7,11,.82)';
      g.fillRect(0, 70, 512, 116);
      g.textAlign = 'center';
      g.font = 'bold 40px Bangers,Impact,sans-serif';
      g.fillStyle = '#e63946';
      g.fillText('THE WORLD\u2019S BIGGEST BILLBOARD', 258, 124);
      g.fillStyle = '#efe6d2';
      g.fillText('THE WORLD\u2019S BIGGEST BILLBOARD', 256, 122);
      g.font = 'bold 20px system-ui,sans-serif';
      g.fillStyle = '#9aa6c0';
      g.fillText('10,000 × 10,000 logical pixels · 100 million', 256, 162);

      const bm = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) });
      const b = new THREE.Mesh(new THREE.BoxGeometry(7, 5, 0.5), [dark, dark, dark, dark, bm, dark]);
      b.rotation.y = -Math.PI / 2;
      b.position.set(o.x - 1.5, o.top + 5.5, o.z + 1.8);
      scene.add(b);
      [-2.4, 2.4].forEach((z) => {
        const l = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3, 0.4), dark);
        l.position.set(o.x - 1.5, o.top + 1.5, o.z + 1.8 + z);
        scene.add(l);
      });
    }

    // Grapple anchors
    const AN: { p: THREE.Vector3; m: THREE.Mesh }[] = [];
    for (let i = 0; i < 5; i++) {
      const a = ROOFTOPS[i];
      const b = ROOFTOPS[i + 1];
      const ex = a.x + a.w / 2;
      const ax = (ex + b.x - b.w / 2) / 2;
      const az = (a.z + b.z) / 2;
      const ay = Math.max(a.top, b.top) + 12;
      const px = ex - 0.8;
      const pz = a.z - a.d / 2 + 1.2;
      const pole = new THREE.Mesh(new THREE.BoxGeometry(0.4, ay - a.top, 0.4), dark);
      pole.position.set(px, a.top + (ay - a.top) / 2, pz);
      scene.add(pole);

      const hp = new THREE.Vector3(ax, ay - 0.3, az);
      const st = new THREE.Vector3(px, ay, pz);
      const dv = hp.clone().sub(st);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(dv.length(), 0.3, 0.3), dark);
      arm.position.copy(st).addScaledVector(dv, 0.5);
      arm.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dv.clone().normalize());
      scene.add(arm);

      const hk = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.7),
        new THREE.MeshBasicMaterial({ color: 0xf4b942 })
      );
      hk.position.copy(hp);
      scene.add(hk);
      const ha = new THREE.Mesh(
        new THREE.SphereGeometry(1.6, 12, 10),
        new THREE.MeshBasicMaterial({
          color: 0xf4b942,
          transparent: true,
          opacity: 0.18,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      hk.add(ha);
      AN.push({ p: hk.position, m: hk });
    }

    const MK = ROOFTOPS.map((o) => {
      const m = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.7),
        new THREE.MeshBasicMaterial({ color: 0xe63946 })
      );
      m.position.set(o.x + o.w / 2 - 3.2, o.top + 1.9, o.z);
      scene.add(m);
      const bm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 7, 6),
        new THREE.MeshBasicMaterial({ color: 0xe63946, transparent: true, opacity: 0.45 })
      );
      bm.position.set(m.position.x, o.top + 3.5, m.position.z);
      scene.add(bm);
      return { m, o, y: o.top + 1.9 };
    });

    // Hero (Spider-Man Noir)
    const hero = (() => {
      const g = new THREE.Group();
      const b = new THREE.Group();
      const webCv = document.createElement('canvas');
      webCv.width = webCv.height = 128;
      const wctx = webCv.getContext('2d')!;
      wctx.fillStyle = '#181920';
      wctx.fillRect(0, 0, 128, 128);
      wctx.strokeStyle = 'rgba(220,224,235,0.22)';
      wctx.lineWidth = 2;
      for (let i = 0; i < 128; i += 16) {
        wctx.beginPath();
        wctx.moveTo(i, 0);
        wctx.lineTo(i, 128);
        wctx.stroke();
        wctx.beginPath();
        wctx.moveTo(0, i);
        wctx.bezierCurveTo(32, i + 4, 96, i + 4, 128, i);
        wctx.stroke();
      }
      const webTex = new THREE.CanvasTexture(webCv);
      webTex.wrapS = webTex.wrapT = THREE.RepeatWrapping;
      webTex.repeat.set(2, 2);
      const M = new THREE.MeshToonMaterial({ color: 0xffffff, map: webTex, emissive: 0x050508, gradientMap: GM });
      const C = new THREE.MeshToonMaterial({ color: 0x22242c, emissive: 0x08080b, gradientMap: GM });
      const A = new THREE.MeshBasicMaterial({ color: 0xdb3026 });
      const W = new THREE.MeshBasicMaterial({ color: 0xf4f4f6 });
      g.add(b);
      const ad = (ge: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => {
        const e = new THREE.Mesh(ge, m);
        e.position.set(x, y, z);
        b.add(e);
        return e;
      };
      // Torso + Trench Coat + SVG Spider Logo
      ad(new THREE.BoxGeometry(0.72, 0.96, 0.4), M, 0, 1.35, 0);
      ad(new THREE.BoxGeometry(0.78, 0.56, 0.44), C, 0, 1.15, -0.02);

      const makeSpiderLogo = (h: number) => {
        const grp = new THREE.Group();
        const loader = new SVGLoader();
        const svgData = loader.parse(
          `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SPIDER_VIEWBOX.w} ${SPIDER_VIEWBOX.h}"><path d="${SPIDER_PATH}" /></svg>`
        );
        const inner = new THREE.Group();
        const s = h / SPIDER_VIEWBOX.h;
        svgData.paths.forEach((path) => {
          SVGLoader.createShapes(path).forEach((shape) => {
            inner.add(new THREE.Mesh(new THREE.ShapeGeometry(shape), A));
          });
        });
        inner.scale.set(s, -s, s);
        inner.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(inner);
        const center = new THREE.Vector3();
        box.getCenter(center);
        inner.position.sub(center);
        grp.add(inner);
        return grp;
      };

      const frontLogo = makeSpiderLogo(0.46);
      frontLogo.position.set(0, 1.46, 0.215);
      b.add(frontLogo);

      // Masked Head + White Noir Goggles
      ad(new THREE.SphereGeometry(0.26, 14, 12), M, 0, 1.98, 0);
      const gL = ad(new THREE.BoxGeometry(0.11, 0.065, 0.05), W, -0.095, 2.0, 0.24);
      gL.rotation.z = -0.18;
      const gR = ad(new THREE.BoxGeometry(0.11, 0.065, 0.05), W, 0.095, 2.0, 0.24);
      gR.rotation.z = 0.18;
      // Fedora Hat + Crimson Band
      ad(new THREE.CylinderGeometry(0.46, 0.46, 0.035, 18), C, 0, 2.18, 0);
      ad(new THREE.CylinderGeometry(0.24, 0.28, 0.23, 16), C, 0, 2.31, 0);
      ad(new THREE.CylinderGeometry(0.285, 0.285, 0.045, 16), A, 0, 2.21, 0);
      // Hanging Trench Coat Tail (pivots from upper back) + Back SVG Spider Logo
      const sc = new THREE.Group();
      sc.position.set(0, 1.68, -0.22);
      b.add(sc);
      const coatMesh = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.88, 0.06), C);
      coatMesh.position.set(0, -0.44, -0.01);
      sc.add(coatMesh);
      const backLogo = makeSpiderLogo(0.54);
      backLogo.position.set(0, -0.32, -0.05);
      backLogo.rotation.y = Math.PI;
      sc.add(backLogo);
      ad(new THREE.BoxGeometry(0.78, 0.1, 0.45), A, 0, 0.94, 0);
      const lm = (x: number, y: number, L: number, w: number) => {
        const p = new THREE.Group();
        p.position.set(x, y, 0);
        b.add(p);
        const e = new THREE.Mesh(new THREE.BoxGeometry(w, L, w), M);
        e.position.y = -L / 2;
        p.add(e);
        return p;
      };
      g.scale.setScalar(1.2);
      scene.add(g);
      return {
        g,
        b,
        sc,
        lL: lm(-0.18, 0.95, 0.95, 0.24),
        lR: lm(0.18, 0.95, 0.95, 0.24),
        aL: lm(-0.45, 1.75, 0.85, 0.2),
        aR: lm(0.45, 1.75, 0.85, 0.2),
      };
    })();

    const rope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 1, 5),
      new THREE.MeshBasicMaterial({ color: 0xefe6d2 })
    );
    rope.visible = false;
    scene.add(rope);

    // Post-processing
    const rt = new THREE.WebGLRenderTarget(4, 4, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthTexture: new THREE.DepthTexture(4, 4),
    });
    rt.depthTexture.type = THREE.UnsignedIntType;
    const U = {
      tC: { value: rt.texture },
      tD: { value: rt.depthTexture },
      px: { value: new THREE.Vector2() },
      T: { value: 0 },
      rift: { value: 0 },
      dq: { value: 0 },
      rain: { value: RM ? 0 : 1 },
      near: { value: 0.1 },
      far: { value: 500 },
      cell: { value: 4.5 },
    };
    const post = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: U,
        depthTest: false,
        vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: `uniform sampler2D tC,tD;uniform vec2 px;uniform float T,rift,dq,rain,near,far,cell;varying vec2 vUv;
float L(vec2 u){float d=texture2D(tD,u).x;return near*far/(far-d*(far-near));}
float H(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 c=vUv-.5;float r=length(c);vec2 uv=vUv+c*rift*(.22*sin(r*20.-T*9.)*.2+r*.2);float ca=rift*.014+.0014;
vec3 col=vec3(texture2D(tC,uv+vec2(ca,0.)).r,texture2D(tC,uv).g,texture2D(tC,uv-vec2(ca,0.)).b);
float l0=L(uv),e=(abs(l0-L(uv+vec2(px.x,0.)))+abs(l0-L(uv-vec2(px.x,0.)))+abs(l0-L(uv+vec2(0.,px.y)))+abs(l0-L(uv-vec2(0.,px.y))))/l0;float ink=smoothstep(.05,.15,e);
col*=1.15;float lum=dot(col,vec3(.3,.59,.11));col=floor(col*6.+.5)/6.;
vec2 g=(gl_FragCoord.xy*mat2(.707,-.707,.707,.707))/cell;float dd=length(fract(g)-.5),s=1.-smoothstep(.12,.55,lum);col*=1.-step(dd,s*.62)*.55*step(.03,s);
col=mix(col,vec3(.02,.03,.05),ink);
float rn=0.;for(int i=0;i<2;i++){float f=float(i),N=110.+f*70.,x=vUv.x+vUv.y*.2,cl=floor(x*N),q=H(vec2(cl,f+1.)),y=fract(vUv.y*2.+T*(1.4+q)+q*9.);rn+=step(.62,q)*step(abs(fract(x*N)-.5),.05)*smoothstep(0.,.15,y)*(1.-smoothstep(.15,.3,y));}
col+=rn*.2*rain*vec3(.6,.7,1.);col*=1.-.45*r*r;col+=(H(gl_FragCoord.xy+T)-.5)*.045;
col=mix(col,vec3(lum)*vec3(.3,.45,.85),dq*.6);col+=rift*vec3(.45,.3,.75)*(.75-r*.6);gl_FragColor=vec4(col,1.);}`,
      })
    );
    const sc2 = new THREE.Scene();
    sc2.add(post);
    const oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    let Q = 1;
    function rsz() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const pr = Math.min(window.devicePixelRatio || 1, 1.5) * Q;
      rnd.setPixelRatio(pr);
      rnd.setSize(w, h, false);
      const s = new THREE.Vector2();
      rnd.getDrawingBufferSize(s);
      rt.setSize(s.x, s.y);
      U.px.value.set(1 / s.x, 1 / s.y);
      U.cell.value = 4.5 * pr;
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    }
    window.addEventListener('resize', rsz);
    rsz();

    const K: Record<string, boolean> = {};
    const P = new THREE.Vector3(0, 10, 0);
    const V = new THREE.Vector3();
    const UP = new THREE.Vector3(0, 1, 0);

    let mode = 0;
    let gnd = false;
    let coy = 0;
    let jb = 0;
    let att: { p: THREE.Vector3; m: THREE.Mesh } | null = null;
    let Len = 0;
    let yaw = 0;
    let ph = 0;
    let T = 0;
    let cpI = 0;
    let roofI = 0;
    let dqv = 0;
    let snap = true;
    let fov = 55;
    let lane = 0;
    let mxs = 0;
    let camYaw = 0;
    let camPitch = 0.44;
    let camDragId: number | null = null;
    let dragLastX = 0;
    let dragLastY = 0;
    let bi = 0;
    const RFt = { ph: 0, t: 0, to: 0, a: 0 };

    function respawn() {
      const o = ROOFTOPS[cpI];
      P.set(o.x, o.top + 0.1, o.z);
      V.set(0, 0, 0);
      att = null;
      mode = o.mode;
      snap = true;
    }

    const act = () => !openRef.current;

    function grap() {
      if (att) {
        att = null;
        V.y += 2;
        return;
      }
      let best: { p: THREE.Vector3; m: THREE.Mesh } | null = null;
      let bs = -1e9;
      for (const a of AN) {
        const d = a.p.distanceTo(P);
        if (d < 6 || d > 27 || a.p.y < P.y + 3) continue;
        const s = -d + (a.p.x - P.x) * 0.6;
        if (s > bs) {
          bs = s;
          best = a;
        }
      }
      if (best) {
        att = best;
        Len = cl(best.p.distanceTo(P.clone().setY(P.y + 1.5)), 6, 26);
      } else {
        const yaw = camYaw + mxs * 0.85;
        const openP = new THREE.Vector3(
          P.x + Math.cos(yaw) * 12,
          Math.max(P.y + 13, 18),
          P.z + Math.sin(yaw) * 12
        );
        att = { p: openP, m: rope };
        Len = cl(openP.distanceTo(P.clone().setY(P.y + 1.5)), 9, 20);
      }
    }

    const onWheel = (e: WheelEvent) => e.preventDefault();
    window.addEventListener('wheel', onWheel, { passive: false });

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const t = (e.target as HTMLElement)?.tagName || '';
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (openRef.current) {
        if (k === 'escape') setActiveCase(null);
        return;
      }
      if (!act()) return;
      if (/BUTTON|A|INPUT/.test(t) && k === 'enter') return;
      if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) e.preventDefault();
      if (e.repeat) return;
      if (k === 'q') toggleDQ();
      else if (k === 'r') {
        if (document.pointerLockElement === cv) document.exitPointerLock?.();
        onReadPortfolio();
      } else if (k === ' ') {
        jb = 0.12;
        if (att) {
          att = null;
          V.y += 4;
        }
      } else if (k === 'f') grap();
      else if (k === 'e') {
        const m = MK.find(
          (mk) =>
            Math.hypot(mk.o.x + mk.o.w / 2 - 3.2 - P.x, mk.o.z - P.z) < 3.6 &&
            Math.abs(mk.y - P.y - 1) < 3.5
        );
        if (m) {
          if (document.pointerLockElement === cv) document.exitPointerLock?.();
          setActiveCase(CASE_FILES[m.o.id]);
        }
      }
      K[k] = true;
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      K[k] = false;
      if (k === 'f' && att) att = null;
    };

    const onBlur = () => {
      for (const k in K) K[k] = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!act()) return;
      if (e.pointerType === 'mouse' && e.button === 0) {
        cv.focus();
        if (document.pointerLockElement !== cv) {
          try {
            const res = cv.requestPointerLock?.() as unknown as Promise<void> | undefined;
            res?.catch?.(() => {});
          } catch {
            // ignore
          }
        }
        grap();
      } else if (e.pointerType !== 'mouse' || e.button === 2 || e.button === 1) {
        camDragId = e.pointerId;
        dragLastX = e.clientX;
        dragLastY = e.clientY;
        try {
          cv.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      if (camDragId === e.pointerId) {
        camDragId = null;
        return;
      }
      if (e.pointerType === 'mouse' && att) att = null;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (document.pointerLockElement === cv) {
        camYaw += e.movementX * 0.0032;
        camPitch = cl(camPitch + e.movementY * 0.0028, 0.12, 1.05);
        return;
      }
      if (camDragId === e.pointerId) {
        camYaw += (e.clientX - dragLastX) * 0.0065;
        camPitch = cl(camPitch + (e.clientY - dragLastY) * 0.005, 0.12, 1.05);
        dragLastX = e.clientX;
        dragLastY = e.clientY;
        return;
      }
      if (e.pointerType === 'mouse') {
        mxs = e.clientX / window.innerWidth - 0.5;
      }
    };

    touchCtrlRef.current = {
      setMove: (dx: number, dy: number) => {
        K['w'] = dy < -0.25;
        K['s'] = dy > 0.25;
        K['a'] = dx < -0.25;
        K['d'] = dx > 0.25;
      },
      swingStart: () => {
        if (act()) grap();
      },
      swingEnd: () => {
        if (att) att = null;
      },
      jump: () => {
        if (!act()) return;
        jb = 0.12;
        if (att) {
          att = null;
          V.y += 4;
        }
      },
      inspect: () => {
        if (!act()) return;
        const m = MK.find(
          (mk) =>
            Math.hypot(mk.o.x + mk.o.w / 2 - 3.2 - P.x, mk.o.z - P.z) < 3.6 &&
            Math.abs(mk.y - P.y - 1) < 3.5
        );
        if (m) {
          if (document.pointerLockElement === cv) document.exitPointerLock?.();
          setActiveCase(CASE_FILES[m.o.id]);
        }
      },
    };
    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    const onHeroPointerDown = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest('button,a')) cv.focus();
    };

    const onLockChange = () => {
      setPointerLocked(document.pointerLockElement === cv);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('pointerlockchange', onLockChange);
    cv.addEventListener('pointerdown', onPointerDown);
    cv.addEventListener('pointerup', onPointerUp);
    cv.addEventListener('pointercancel', onPointerUp);
    cv.addEventListener('pointermove', onPointerMove);
    cv.addEventListener('contextmenu', onContextMenu);
    const heroEl = heroRef.current;
    heroEl?.addEventListener('pointerdown', onHeroPointerDown);

    function coll(): number | null {
      let g: number | null = null;
      for (let i = 0; i < ROOFTOPS.length; i++) {
        const o = ROOFTOPS[i];
        const hx = o.w / 2;
        const hz = o.d / 2;
        const dx = P.x - o.x;
        const dz = P.z - o.z;
        if (Math.abs(dx) > hx + 0.4 || Math.abs(dz) > hz + 0.4) continue;
        if (P.y >= o.top - 0.7 && V.y <= 1) {
          if (Math.abs(dx) <= hx + 0.1 && Math.abs(dz) <= hz + 0.1) {
            P.y = o.top;
            if (V.y < 0) V.y = 0;
            g = i;
            continue;
          }
        }
        if (P.y < o.top - 0.01) {
          const ox = hx + 0.4 - Math.abs(dx);
          const oz = hz + 0.4 - Math.abs(dz);
          const into = ox < oz ? V.x * dx < -1.5 : V.z * dz < -1.5;
          if (into && P.y >= o.top - 1.9 && V.y <= 5) {
            if (ox < oz) P.x = o.x + Math.sign(dx) * (hx - 0.35);
            else P.z = o.z + Math.sign(dz) * (hz - 0.35);
            P.y = o.top;
            if (V.y < 0) V.y = 0;
            g = i;
            continue;
          }
          if (ox < oz) {
            P.x += Math.sign(dx) * ox;
            if (V.x * dx < 0) V.x = 0;
          } else {
            P.z += Math.sign(dz) * oz;
            if (V.z * dz < 0) V.z = 0;
          }
        }
      }
      return g;
    }

    function step(dt: number) {
      let wx = 0;
      let wz = 0;
      const Lf = K.a || K.arrowleft;
      const Rt = K.d || K.arrowright;
      const UKey = K.w || K.arrowup;
      const D = K.s || K.arrowdown;
      if (act()) {
        const fwd = (UKey ? 1 : 0) - (D ? 1 : 0);
        const side = (Rt ? 1 : 0) - (Lf ? 1 : 0);
        const yaw = camYaw + mxs * 0.85;
        wx = fwd * Math.cos(yaw) - side * Math.sin(yaw);
        wz = fwd * Math.sin(yaw) + side * Math.cos(yaw);
      }
      const m = Math.hypot(wx, wz);
      if (m) {
        wx /= m;
        wz /= m;
      }
      const sp = K.shift ? 11 : 7.5;
      if (att) {
        V.x += wx * 14 * dt;
        V.z += wz * 14 * dt;
        const q = V.length();
        if (q > 1 && q < 19) V.addScaledVector(V, (9 * dt) / q);
      } else {
        const ac = (gnd ? 60 : 20) * dt;
        V.x += cl(wx * sp - V.x, -ac, ac);
        V.z += cl(wz * sp - V.z, -ac, ac);
      }
      coy = gnd ? 0.1 : coy - dt;
      jb = Math.max(0, jb - dt);
      if (jb > 0 && coy > 0 && !att) {
        V.y = 10.5;
        gnd = false;
        coy = 0;
        jb = 0;
      }
      if (!K[' '] && V.y > 4 && !att) V.y = 4;
      V.y -= 26 * dt;
      P.addScaledVector(V, dt);
      if (att) {
        const hp = P.clone().setY(P.y + 1.5);
        const d = hp.distanceTo(att.p);
        if (d > Len) {
          const n = hp.sub(att.p).normalize();
          P.copy(att.p).addScaledVector(n, Len);
          P.y -= 1.5;
          V.addScaledVector(n, -Math.max(0, V.dot(n)));
        }
      }
      const g = coll();
      gnd = g !== null;
      if (gnd && g !== null) {
        if (g !== roofI) {
          roofI = g;
          cpI = g;
          setChapterText(ROOFTOPS[g].chapterName);
        }
        if (att && V.y <= 0) att = null;
      }
      if (mode === 1 && !att) {
        const o = ROOFTOPS[roofI];
        lane = o.z;
        P.z += (lane - P.z) * Math.min(1, 6 * dt);
      }
      if (P.y < -8) respawn();
    }

    const cp = new THREE.Vector3();
    const cL = new THREE.Vector3();
    const tp = new THREE.Vector3();
    const tl = new THREE.Vector3();
    const tu = new THREE.Vector3(0, 1, 0);
    let tf = 55;

    function camU(dt: number) {
      const sp = Math.hypot(V.x, V.z);
      const yaw = camYaw + mxs * 0.85;
      const dist = 11.5 + sp * 0.15 + (att ? 2.5 : 0);
      tp.set(
        P.x - Math.cos(yaw) * Math.cos(camPitch) * dist,
        P.y + 1.8 + Math.sin(camPitch) * dist,
        P.z - Math.sin(yaw) * Math.cos(camPitch) * dist
      );
      tl.set(P.x + Math.cos(yaw) * 4, P.y + 1.8, P.z + Math.sin(yaw) * 4);
      tf = 55 + (att ? 10 : 0) + sp * 0.4;
      tu.set(0, 1, 0);
      const a = 1 - Math.exp(-(snap ? 100 : 4.2) * dt);
      const b = 1 - Math.exp(-(snap ? 100 : 6) * dt);
      cp.lerp(tp, a);
      cL.lerp(tl, b);
      fov += (tf - fov) * (1 - Math.exp(-3 * dt));
      cam.up.lerp(tu, 1 - Math.exp(-5 * dt)).normalize();
      cam.position.copy(cp);
      cam.lookAt(cL);
      cam.fov = fov;
      cam.updateProjectionMatrix();
      snap = false;
    }

    const yq = new THREE.Quaternion();
    const tq = new THREE.Quaternion();
    const hq = new THREE.Quaternion();
    const id = new THREE.Quaternion();

    function anim(dt: number) {
      const sp = Math.hypot(V.x, V.z);
      const k = cl(sp / 7, 0, 1.3);
      ph += sp * dt * 1.15;
      if (sp > 0.6) {
        let d = Math.atan2(V.x, V.z) - yaw;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        yaw += d * (1 - Math.exp(-12 * dt));
      }
      yq.setFromAxisAngle(UP, yaw);
      if (att) {
        const n = att.p.clone().sub(P).normalize();
        tq.setFromUnitVectors(UP, n);
      } else tq.copy(id);
      hq.slerp(tq, 1 - Math.exp(-8 * dt));
      hero.g.quaternion.copy(hq).multiply(yq);
      hero.g.position.copy(P);
      const h = hero;
      if (att) {
        h.lL.rotation.x = 0.9;
        h.lR.rotation.x = -0.2;
        h.aL.rotation.x = h.aR.rotation.x = -2.7;
      } else if (!gnd) {
        const u = V.y > 0;
        h.lL.rotation.x = u ? 0.8 : 0.4;
        h.lR.rotation.x = u ? -0.7 : -0.3;
        h.aL.rotation.x = h.aR.rotation.x = u ? -2.3 : -1.4;
      } else {
        h.lL.rotation.x = Math.sin(ph) * 0.9 * k;
        h.lR.rotation.x = -h.lL.rotation.x;
        h.aL.rotation.x = -h.lL.rotation.x * 0.8;
        h.aR.rotation.x = -h.lR.rotation.x * 0.8;
      }
      h.b.position.y = gnd ? Math.abs(Math.sin(ph)) * 0.07 * k : 0;
      h.b.rotation.x = gnd ? k * 0.18 : 0;
      const targetCoatPitch =
        0.08 +
        k * 0.55 +
        (att ? 0.35 : 0) +
        cl(-V.y * 0.035, -0.15, 0.48) +
        Math.sin(T * (4 + k * 7)) * (0.03 + 0.07 * k);
      h.sc.rotation.x += (targetCoatPitch - h.sc.rotation.x) * Math.min(1, dt * 10);
      h.sc.rotation.z += (Math.sin(T * 7) * 0.08 * k - h.sc.rotation.z) * Math.min(1, dt * 10);
      if (att) {
        const a = P.clone().setY(P.y + 1.8);
        const d = att.p.clone().sub(a);
        const l = d.length();
        rope.visible = true;
        rope.position.copy(a).addScaledVector(d, 0.5);
        rope.scale.y = l;
        rope.quaternion.setFromUnitVectors(UP, d.normalize());
      } else rope.visible = false;
    }

    let last = performance.now();
    let acc = 0;
    let fa = 0;
    let fn = 0;
    let rafId = 0;
    let prevNear = false;

    function loop(now: number) {
      rafId = requestAnimationFrame(loop);
      if (document.hidden) {
        last = now;
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      T += dt;
      fa += dt;
      fn++;
      if (fa > 2) {
        if (fa / fn > 0.03 && Q > 0.6) {
          Q *= 0.85;
          rsz();
        }
        fa = 0;
        fn = 0;
      }
      acc += dt;
      while (acc >= 1 / 90) {
        step(1 / 90);
        acc -= 1 / 90;
      }
      if (RFt.ph === 1) {
        RFt.t += dt / 0.35;
        RFt.a = ez(cl(RFt.t, 0, 1));
        if (RFt.t >= 1) {
          mode = RFt.to;
          RFt.ph = 2;
          RFt.t = 0;
          setChapterText(ROOFTOPS[roofI].chapterName);
        }
      } else if (RFt.ph === 2) {
        RFt.t += dt / 0.7;
        RFt.a = 1 - ez(cl(RFt.t, 0, 1));
        if (RFt.t >= 1) {
          RFt.ph = 0;
          RFt.a = 0;
        }
      }
      while (bi < GAME_BEATS.length && P.x >= GAME_BEATS[bi][0]) {
        say(GAME_BEATS[bi][1]);
        bi++;
      }
      dqv += (dqTargetRef.current - dqv) * (1 - Math.exp(-6 * dt));
      const s = 1 + dqv * 0.9;
      AN.forEach((a, i) => {
        a.m.scale.setScalar(s);
        a.m.rotation.y = T * 1.5 + i;
      });
      let near = false;
      MK.forEach((m, i) => {
        m.m.position.y = m.y + Math.sin(T * 2 + i) * 0.25;
        m.m.rotation.y = T * 1.2;
        m.m.scale.setScalar(s);
        if (
          Math.hypot(m.o.x + m.o.w / 2 - 3.2 - P.x, m.o.z - P.z) < 3.6 &&
          Math.abs(m.y - P.y - 1) < 3.5
        ) {
          near = true;
        }
      });
      const showHint = near && !openRef.current;
      if (showHint !== prevNear) {
        prevNear = showHint;
        setHintOn(showHint);
      }

      anim(dt);
      camU(dt);
      U.T.value = T;
      U.rift.value = RFt.a;
      U.dq.value = dqv;
      rnd.setRenderTarget(rt);
      rnd.render(scene, cam);
      rnd.setRenderTarget(null);
      rnd.render(sc2, oc);
    }

    respawn();
    cp.copy(P).add(new THREE.Vector3(-9, 6, -7));
    cL.copy(P);
    rafId = requestAnimationFrame(loop);
    cv.focus();

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(captionTimerRef.current);
      window.removeEventListener('resize', rsz);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('pointerlockchange', onLockChange);
      cv.removeEventListener('pointerdown', onPointerDown);
      cv.removeEventListener('pointerup', onPointerUp);
      cv.removeEventListener('pointercancel', onPointerUp);
      cv.removeEventListener('pointermove', onPointerMove);
      cv.removeEventListener('contextmenu', onContextMenu);
      heroEl?.removeEventListener('pointerdown', onHeroPointerDown);
      rt.dispose();
      rnd.dispose();
    };
  }, []);

  return (
    <div className="game-root">
      <section
        ref={heroRef}
        className="hero"
        aria-label="Playable 3D comic chapter. A full portfolio website follows if you skip."
      >
        <canvas
          ref={canvasRef}
          id="gl-game"
          tabIndex={0}
          aria-label="3D game canvas. Move with W A S D, jump with Space, grapple with F or click, interact with E."
        />
        <header className="g-bar">
          <div id="chap" aria-live="polite">
            {chapterText}
          </div>
          <nav className="g-nav" aria-label="Game controls">
            <button
              type="button"
              className="g-btn"
              onClick={() => {
                if (document.pointerLockElement === canvasRef.current) document.exitPointerLock?.();
                onReadPortfolio();
              }}
            >
              Read without playing (R)
            </button>
            <button
              type="button"
              className="g-btn"
              id="dq"
              aria-pressed={detectiveVision}
              onClick={toggleDQ}
            >
              Detective vision (Q)
            </button>
          </nav>
        </header>

        <div className={`g-lock${pointerLocked ? ' locked' : ''}`} role="status" hidden={!!activeCase}>
          {pointerLocked ? 'Press Esc to get cursor' : 'Click on game for camera movement'}
        </div>

        <div id="hint" className={hintOn ? 'on' : ''}>
          E · Open case file
        </div>
        <div id="cap" className={captionOn ? 'on' : ''} role="status">
          {caption}
        </div>
        <div className="hud">
          W A S D move · Space jump · Shift sprint · F / Click swing · E interact · Q vision · R read portfolio
        </div>

        <div className="m-controls" hidden={!!activeCase}>
          <div
            className="m-joy"
            aria-label="Movement joystick"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              const r = e.currentTarget.getBoundingClientRect();
              const maxR = 36;
              let dx = e.clientX - (r.left + r.width / 2);
              let dy = e.clientY - (r.top + r.height / 2);
              const d = Math.hypot(dx, dy);
              if (d > maxR) {
                dx = (dx / d) * maxR;
                dy = (dy / d) * maxR;
              }
              if (joyKnobRef.current) joyKnobRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
              touchCtrlRef.current?.setMove(dx / maxR, dy / maxR);
            }}
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const r = e.currentTarget.getBoundingClientRect();
              const maxR = 36;
              let dx = e.clientX - (r.left + r.width / 2);
              let dy = e.clientY - (r.top + r.height / 2);
              const d = Math.hypot(dx, dy);
              if (d > maxR) {
                dx = (dx / d) * maxR;
                dy = (dy / d) * maxR;
              }
              if (joyKnobRef.current) joyKnobRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
              touchCtrlRef.current?.setMove(dx / maxR, dy / maxR);
            }}
            onPointerUp={() => {
              if (joyKnobRef.current) joyKnobRef.current.style.transform = 'translate(0px, 0px)';
              touchCtrlRef.current?.setMove(0, 0);
            }}
            onPointerCancel={() => {
              if (joyKnobRef.current) joyKnobRef.current.style.transform = 'translate(0px, 0px)';
              touchCtrlRef.current?.setMove(0, 0);
            }}
          >
            <div ref={joyKnobRef} className="m-knob" />
          </div>

          <div className="m-acts">
            <button
              type="button"
              className={`m-btn inspect${hintOn ? ' on' : ''}`}
              onClick={() => touchCtrlRef.current?.inspect()}
            >
              Inspect
            </button>
            <button
              type="button"
              className="m-btn"
              onPointerDown={(e) => {
                e.preventDefault();
                touchCtrlRef.current?.jump();
              }}
            >
              Jump
            </button>
            <button
              type="button"
              className="m-btn swing"
              onPointerDown={(e) => {
                e.preventDefault();
                touchCtrlRef.current?.swingStart();
              }}
              onPointerUp={() => touchCtrlRef.current?.swingEnd()}
              onPointerCancel={() => touchCtrlRef.current?.swingEnd()}
            >
              Swing
            </button>
          </div>
        </div>

        <div className="m-rotate" role="alert">
          <div className="m-rot-box">
            <span className="m-rot-ic" aria-hidden="true">
              ⟳
            </span>
            <h2>Rotate to landscape</h2>
            <p>Turn your phone sideways to swing and explore Night Shift 3D.</p>
            <button type="button" className="g-btn" onClick={onReadPortfolio}>
              Read portfolio instead
            </button>
          </div>
        </div>

        <div id="nogl" hidden={!webglError}>
          <div>
            <h2 style={{ fontFamily: 'var(--fd)', fontWeight: 400, fontSize: '40px' }}>
              3D is unavailable here
            </h2>
            <p>{webglError || 'Your browser could not start WebGL.'}</p>
            <button type="button" className="g-btn" onClick={onReadPortfolio}>
              Read the portfolio
            </button>
          </div>
        </div>
      </section>

      <aside
        id="case"
        className={activeCase ? 'on' : ''}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ct"
        inert={!activeCase}
      >
        <button
          ref={closeBtnRef}
          type="button"
          className="g-btn"
          id="cx"
          aria-label="Close case file"
          onClick={() => setActiveCase(null)}
        >
          Close
        </button>
        <div id="cb">
          {activeCase && (
            <>
              <span className="tag">{activeCase.tag}</span>
              <h2 id="ct">{activeCase.title}</h2>
              {activeCase.subtitle && <p className="stk">{activeCase.subtitle}</p>}
              <ul>
                {activeCase.lines.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
              {activeCase.links?.map((link) => (
                <p key={link.url}>
                  <a href={link.url} target="_blank" rel="noopener noreferrer">
                    {link.label} ↗
                  </a>
                </p>
              ))}
            </>
          )}
        </div>
      </aside>
    </div>
  );
};
