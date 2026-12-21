import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import gsap from 'gsap';
import { SPIDER_PATH, SPIDER_VIEWBOX } from './SpiderMark';

interface SpiderOverlayProps {
  playIntro: boolean;
}

export const SpiderOverlay: React.FC<SpiderOverlayProps> = ({ playIntro }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cv = canvasRef.current;
    const rootEl = document.querySelector('.portfolio-root');
    if (reduce || !cv) {
      rootEl?.setAttribute('data-3d-mk', '0');
      return;
    }

    const T = THREE;
    let rd: THREE.WebGLRenderer;
    try {
      rd = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true });
    } catch {
      rootEl?.setAttribute('data-3d-mk', '0');
      return;
    }

    let W = window.innerWidth;
    let H = window.innerHeight;
    let SC = W < 700 ? 0.75 : 1.35;
    const cam = new T.PerspectiveCamera(30, 1, 1, 4000);
    const sc = new T.Scene();

    const size = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      SC = W < 700 ? 0.75 : 1.35;
      rd.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      rd.setSize(W, H, false);
      cam.aspect = W / H;
      cam.position.set(0, 0, 1000);
      cam.fov = (2 * Math.atan(H / 2000) * 180) / Math.PI;
      cam.updateProjectionMatrix();
    };
    size();
    window.addEventListener('resize', size);

    sc.add(new T.AmbientLight(0xffffff, 0.6));
    const kl = new T.DirectionalLight(0xffffff, 0.85);
    kl.position.set(-0.4, 0.8, 1);
    sc.add(kl);
    const rl = new T.DirectionalLight(0xff5b4d, 0.55);
    rl.position.set(0.6, -0.5, -0.8);
    sc.add(rl);

    const INK = new T.Color(0x16161a);
    const PAP = new T.Color(0xe9eaeb);
    const mat = new T.MeshStandardMaterial({ color: INK.clone(), roughness: 0.4, metalness: 0.3 });
    const red = new T.MeshBasicMaterial({ color: 0xdb3026 });
    const cyl = new T.CylinderGeometry(1, 0.75, 1, 8);
    const sph = new T.SphereGeometry(1, 16, 12);
    const body = new T.Group();
    sc.add(body);

    const part = (m: THREE.Material, sx: number, sy: number, sz: number, x: number) => {
      const o = new T.Mesh(sph, m);
      o.scale.set(sx, sy, sz);
      o.position.x = x;
      body.add(o);
    };
    part(mat, 22, 15, 13, -19);
    part(mat, 12, 10, 9, 8);
    [-1, 1].forEach((s) => {
      const e = new T.Mesh(sph, red);
      e.scale.setScalar(2);
      e.position.set(17, s * 4.5, 5);
      body.add(e);
      const e2 = new T.Mesh(sph, red);
      e2.scale.setScalar(1.2);
      e2.position.set(15, s * 8, 2);
      body.add(e2);
    });

    const thread = new T.Mesh(cyl, red);
    sc.add(thread);

    const HX = [12, 4, -5, -13];
    const RX = [42, 26, -14, -40];
    const L1 = 36;
    const L2 = 48;

    interface Leg {
      s: number;
      i: number;
      u: THREE.Mesh;
      l: THREE.Mesh;
      kn: THREE.Mesh;
      F: { x: number; y: number } | null;
      A: { x: number; y: number } | null;
      B: { x: number; y: number } | null;
      t: number;
      g: number;
      z: number;
    }

    const legs: Leg[] = [];
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const u = new T.Mesh(cyl, mat);
        const l = new T.Mesh(cyl, mat);
        const kn = new T.Mesh(sph, mat);
        sc.add(u, l, kn);
        legs.push({ s, i, u, l, kn, F: null, A: null, B: null, t: 1, g: (i + (s > 0 ? 0 : 1)) % 2, z: 0 });
      }
    }

    const sp = {
      x: 0,
      y: -300,
      th: Math.PI / 2,
      vx: 0,
      vy: 0,
      air: 0,
      thread: 0,
      free: true,
      hidden: false,
      wp: null as { x: number; y: number } | null,
      wait: 0,
    };
    const ptr = { x: -999, y: -999 };
    const onPtr = (e: PointerEvent) => {
      ptr.x = e.clientX;
      ptr.y = e.clientY;
    };
    window.addEventListener('pointermove', onPtr);
    window.addEventListener('pointerdown', onPtr);

    const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
    const Y = V(0, 1, 0);
    const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
    const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

    function seg(m: THREE.Mesh, P: THREE.Vector3, Q: THREE.Vector3, r: number) {
      const d = Q.clone().sub(P);
      const n = d.length() || 1;
      m.position.copy(P).addScaledVector(d, 0.5);
      m.quaternion.setFromUnitVectors(Y, d.multiplyScalar(1 / n));
      m.scale.set(r, n, r);
    }

    // Extruded 3D SVG spider emblem (visible -> 3D spin -> stop front -> shift right over face -> expand out)
    const emat = new T.MeshStandardMaterial({
      color: 0xe9eaeb,
      roughness: 0.35,
      metalness: 0.35,
      transparent: true,
      opacity: 1,
    });
    const em = new T.Group();
    em.visible = false;
    sc.add(em);

    {
      const loader = new SVGLoader();
      const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SPIDER_VIEWBOX.w} ${SPIDER_VIEWBOX.h}"><path d="${SPIDER_PATH}" /></svg>`;
      const svgData = loader.parse(svgMarkup);
      const inner = new T.Group();
      const normScale = 1 / SPIDER_VIEWBOX.h;

      svgData.paths.forEach((path) => {
        const shapes = SVGLoader.createShapes(path);
        shapes.forEach((shape) => {
          const geo = new T.ExtrudeGeometry(shape, {
            depth: 26,
            bevelEnabled: true,
            bevelThickness: 4,
            bevelSize: 3,
            bevelSegments: 2,
          });
          const mesh = new T.Mesh(geo, emat);
          inner.add(mesh);
        });
      });

      inner.scale.set(normScale, -normScale, normScale);
      inner.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(inner);
      const center = new T.Vector3();
      box.getCenter(center);
      inner.position.sub(center);
      em.add(inner);
    }

    const barMat = new T.MeshStandardMaterial({
      color: 0xdb3026,
      roughness: 0.35,
      metalness: 0.35,
      transparent: true,
      opacity: 1,
    });
    const barEm = em.clone();
    barEm.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).material = barMat;
      }
    });
    barEm.visible = false;
    sc.add(barEm);

    const settle = () => {
      sp.hidden = false;
      sp.free = false;
      sp.x = W - 30 * SC;
      sp.y = -120;
      cv.style.zIndex = '210';
    };

    let emDocked = false;

    if (playIntro) {
      sp.free = true;
      sp.hidden = true;
      sp.x = W / 2;
      sp.y = H * 0.58;
      cv.style.zIndex = '210';
      em.visible = true;
      em.position.set(0, -H * 0.05, 0);
      em.rotation.set(0, 0, 0);

      const baseSize = W < 700 ? H * 0.28 : H * 0.34;
      const redTarget = new T.Color(0xdb3026);
      const sS = em.scale;
      sS.setScalar(0);

      const mkEl = document.querySelector<HTMLElement>('.corner-brand .mk');

      const tl = gsap
        .timeline()
        // 1. Enters right as "Hey fellas." settles (0.25s) and holds briefly
        .to(sS, { x: baseSize, y: baseSize, z: baseSize, duration: 0.5, ease: 'back.out(1.4)' }, 0.25)
        // 2. Spins fast in 3D for ~2.2s (4 full revolutions) while growing larger, then locks front-facing
        .to(em.rotation, { y: Math.PI * 8, duration: 2.2, ease: 'power2.inOut' }, 1.35)
        .to(
          sS,
          { x: baseSize * 1.65, y: baseSize * 1.65, z: baseSize * 1.65, duration: 2.2, ease: 'power2.inOut' },
          1.35
        )
        // Mid-spin color shift from white (#e9eaeb) to signature red (#db3026)
        .to(
          emat.color,
          { r: redTarget.r, g: redTarget.g, b: redTarget.b, duration: 0.85, ease: 'power2.inOut' },
          2.1
        );

      // 3. Match-cut: as the iris opens at 3.65s, glide & dock the 3D spider 1:1 onto .corner-brand .mk and keep it in 3D
      const mkRect = mkEl?.getBoundingClientRect();
      if (mkEl && mkRect && mkRect.height > 0) {
        const targetX = mkRect.left + mkRect.width / 2 - W / 2;
        const targetY = H / 2 - (mkRect.top + mkRect.height / 2);
        const targetS = mkRect.height;

        tl.to(em.position, { x: targetX, y: targetY, duration: 0.85, ease: 'expo.inOut' }, 3.65)
          .to(sS, { x: targetS, y: targetS, z: targetS, duration: 0.85, ease: 'expo.inOut' }, 3.65)
          .add(() => {
            emDocked = true;
            settle();
          }, 4.5);
      } else {
        tl.to(
          sS,
          { x: baseSize * 4.5, y: baseSize * 4.5, z: baseSize * 4.5, duration: 0.8, ease: 'expo.in' },
          3.65
        )
          .to(emat, { opacity: 0, duration: 0.65, ease: 'power2.in' }, 3.75)
          .add(() => {
            emat.opacity = 1;
            emDocked = true;
            settle();
          }, 4.5);
      }
    } else {
      emat.color.setHex(0xdb3026);
      emat.opacity = 1;
      em.visible = true;
      emDocked = true;
      settle();
    }

    let last = performance.now();
    let fc = 0;
    let dark = false;
    let rafId = 0;
    let lastScrollY = window.scrollY;
    let scrollVel = 0;
    const heroDock = { x: -W * 0.42, y: H * 0.42, s: 64 };
    const railPos = { x: W * 0.3, y: 0, init: false };

    function frame(now: number) {
      rafId = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.05) || 0.016;
      last = now;
      fc++;
      if (!sp.free) {
        const dx = sp.x - ptr.x;
        const dy = sp.y - ptr.y;
        const dist = Math.hypot(dx, dy);
        let speed = 89 * SC;
        if (dist < 233 * SC) {
          const a = Math.atan2(dy, dx);
          sp.wp = {
            x: Math.max(55, Math.min(W - 55, sp.x + Math.cos(a) * 280)),
            y: Math.max(144, Math.min(H - 55, sp.y + Math.sin(a) * 280)),
          };
          speed = 480 * SC;
          sp.wait = 0;
        } else if (!sp.wp && sp.wait <= 0) {
          sp.wp = { x: 89 + Math.random() * (W - 178), y: 144 + Math.random() * (H - 233) };
        }
        let tvx = 0;
        let tvy = 0;
        if (sp.wait > 0) sp.wait -= dt;
        else if (sp.wp) {
          const ex = sp.wp.x - sp.x;
          const ey = sp.wp.y - sp.y;
          const dd = Math.hypot(ex, ey);
          if (dd < 13) {
            sp.wp = null;
            sp.wait = 0.6 + Math.random() * 2;
          } else {
            tvx = (ex / dd) * speed;
            tvy = (ey / dd) * speed;
          }
        }
        const k = Math.min(1, dt * 6);
        sp.vx += (tvx - sp.vx) * k;
        sp.vy += (tvy - sp.vy) * k;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
      } else {
        sp.vx = sp.vy = 0;
      }

      const spd = Math.hypot(sp.vx, sp.vy);
      if (!sp.free && spd > 20) {
        const turnRate = spd > 180 * SC ? 14 : 6;
        sp.th += wrap(Math.atan2(sp.vy, sp.vx) - sp.th) * Math.min(1, dt * turnRate);
      }
      const f = { x: Math.cos(sp.th), y: Math.sin(sp.th) };
      const bob = Math.sin(now / 260) * 1.5;
      const hz = 12 * SC;
      const stepping = [0, 0];
      legs.forEach((L) => {
        if (L.t < 1) stepping[L.g] = 1;
      });
      legs.forEach((L, k) => {
        const hx = sp.x + f.x * HX[L.i] * SC - f.y * L.s * 9 * SC;
        const hy = sp.y + f.y * HX[L.i] * SC + f.x * L.s * 9 * SC;
        const rx = sp.x + f.x * RX[L.i] * SC - f.y * L.s * 58 * SC;
        const ry = sp.y + f.y * RX[L.i] * SC + f.x * L.s * 58 * SC;
        if (!L.F) L.F = { x: rx, y: ry };
        if (sp.air) {
          L.F.x = rx + Math.sin(now / 300 + k) * 6;
          L.F.y = ry + Math.cos(now / 280 + k * 2) * 6;
          L.z = (22 + Math.sin(now / 250 + k) * 7) * SC;
          L.t = 1;
        } else {
          const footDist = Math.hypot(L.F.x - rx, L.F.y - ry);
          if (footDist > 68 * SC) {
            L.F.x = rx;
            L.F.y = ry;
            L.t = 1;
          } else if (L.t >= 1 && !stepping[1 - L.g] && footDist > 26 * SC) {
            const n = spd || 1;
            const m = Math.min(1, spd / 240) * 28 * SC;
            L.A = { x: L.F.x, y: L.F.y };
            L.B = { x: rx + (sp.vx / n) * m, y: ry + (sp.vy / n) * m };
            L.t = 0;
            stepping[L.g] = 1;
          }
          if (L.t < 1) {
            const stepDur = spd > 180 * SC ? 0.08 : 0.17;
            L.t = Math.min(1, L.t + dt / stepDur);
            const e = ease(L.t);
            L.F.x = L.A!.x + (L.B!.x - L.A!.x) * e;
            L.F.y = L.A!.y + (L.B!.y - L.A!.y) * e;
            L.z = Math.sin(Math.PI * L.t) * 18 * SC;
          } else L.z = 0;
        }
        const P = V(hx - W / 2, H / 2 - hy, hz + bob);
        const Q = V(L.F.x - W / 2, H / 2 - L.F.y, L.z);
        const d = Q.clone().sub(P);
        const l1 = L1 * SC;
        const l2 = L2 * SC;
        const len = Math.min(d.length(), l1 + l2 - 0.5);
        const dir = d.normalize();
        const a = (l1 * l1 - l2 * l2 + len * len) / (2 * len);
        const hh = Math.sqrt(Math.max(l1 * l1 - a * a, 0));
        const up = V(0, 0, 1).addScaledVector(dir, -dir.z);
        if (up.lengthSq() < 1e-3) up.set(0, 1, 0);
        up.normalize();
        const K = P.clone().addScaledVector(dir, a).addScaledVector(up, hh);
        const Qc = P.clone().addScaledVector(dir, len);
        seg(L.u, P, K, 1.9 * SC);
        seg(L.l, K, Qc, 1.35 * SC);
        L.kn.position.copy(K);
        L.kn.scale.setScalar(2.6 * SC);
      });

      body.position.set(sp.x - W / 2, H / 2 - sp.y, hz + bob);
      body.rotation.z = -sp.th;
      body.scale.setScalar(SC);
      if (sp.thread) {
        thread.visible = true;
        seg(thread, V(sp.x - W / 2, H / 2 + 30, hz), V(sp.x - W / 2, H / 2 - sp.y, hz + bob), 0.9);
      } else {
        thread.visible = false;
      }

      if (fc % 8 === 0) {
        const el = document.elementFromPoint(
          Math.max(1, Math.min(W - 1, sp.x - 30)),
          Math.max(1, Math.min(H - 1, sp.y))
        );
        dark = !!(el && el.closest('.i,.feat,.slide,.zoom,.intro'));
      }
      const hid = sp.hidden;
      body.visible = !hid;
      legs.forEach((L) => {
        L.u.visible = L.l.visible = L.kn.visible = !hid;
      });
      if (emDocked) {
        const curScrollY = window.scrollY;
        const dyScroll = Math.max(-120, Math.min(120, curScrollY - lastScrollY));
        lastScrollY = curScrollY;
        scrollVel += (dyScroll - scrollVel) * Math.min(1, dt * 10);

        em.rotation.y += dt * 0.4 + scrollVel * 0.0045;

        const aboutEl = document.getElementById('about');
        const leadEl = document.querySelector<HTMLElement>('#about .lead');
        const workEl = document.getElementById('work');
        const slidesEl = document.getElementById('slides');
        const processEl = document.getElementById('process');
        const skillsEl = document.getElementById('skills');
        const skhEl = document.querySelector<HTMLElement>('#sk .sk-h');
        const contactEl = document.getElementById('contact');
        const contactH2 = document.querySelector<HTMLElement>('#contact h2');
        const skEl = document.getElementById('sk');
        const sktEl = document.getElementById('skt');
        const skfEl = document.querySelector<HTMLElement>('#sk .sk-f');
        const plEl = document.querySelector<HTMLElement>('#process .pl');
        const ctaEl = document.querySelector<HTMLElement>('.wk-cta');
        const activeRail = document.querySelector<HTMLElement>('#slides .rail li.on');
        const cornerMk = document.querySelector<HTMLElement>('.corner-brand .mk');
        const barMk = document.querySelector<HTMLElement>('.bar .mk');

        if (cornerMk) {
          const r = cornerMk.getBoundingClientRect();
          if (r.height > 0) {
            heroDock.x = r.left + r.width / 2 - W / 2;
            heroDock.y = H / 2 - (r.top + r.height / 2);
            heroDock.s = r.height;
          }
        }

        const isMob = W < 760;
        const aboutX = isMob ? 0 : W * 0.18;
        let aboutY = isMob ? -H * 0.1 : 0;
        const aboutS = isMob ? Math.min(230, H * 0.26) : Math.min(W * 0.38, H * 0.68);
        let wAbout = 0;
        let wWork = 0;
        let wSlides = 0;
        let wProcess = 0;
        let wSkills = 0;
        let wContact = 0;
        let beforeAboutExit = true;

        if (aboutEl) {
          const ar = aboutEl.getBoundingClientRect();
          const enterAbout = Math.max(0, Math.min(1, (H - ar.top) / (H * 0.75)));
          const exitAbout = Math.max(0, Math.min(1, ar.bottom / (H * 0.65)));
          const rawA = Math.min(enterAbout, exitAbout);
          wAbout = rawA * rawA * (3 - 2 * rawA);
          const rawAboutY = H / 2 - (ar.top + ar.height * 0.5);
          if (isMob && leadEl) {
            const lr = leadEl.getBoundingClientRect();
            aboutY = H / 2 - (lr.bottom + aboutS * 0.92);
          } else {
            aboutY = isMob
              ? H / 2 - (ar.top + H * 0.58)
              : exitAbout < 1
                ? rawAboutY
                : Math.max(-H * 0.12, rawAboutY);
          }
          beforeAboutExit = ar.bottom > H * 0.65;

          const enterWork = Math.max(0, Math.min(1, (H * 0.65 - ar.bottom) / (H * 0.55)));
          let exitWork = 1;
          let enterSlides = 0;
          if (workEl) {
            const wr = workEl.getBoundingClientRect();
            exitWork = Math.max(0, Math.min(1, wr.bottom / (H * 0.5)));
            enterSlides = Math.max(0, Math.min(1, (H * 0.65 - wr.bottom) / (H * 0.55)));
          }
          const rawW = Math.min(enterWork, exitWork);
          wWork = rawW * rawW * (3 - 2 * rawW);

          let enterProcess = 0;
          if (slidesEl) {
            const sr = slidesEl.getBoundingClientRect();
            const exitSlides = Math.max(0, Math.min(1, sr.bottom / (H * 0.5)));
            enterProcess = Math.max(0, Math.min(1, (H * 0.65 - sr.bottom) / (H * 0.55)));
            if (activeRail) {
              const rr = activeRail.getBoundingClientRect();
              if (rr.height > 0) {
                const rawS = Math.min(enterSlides, exitSlides);
                wSlides = rawS * rawS * (3 - 2 * rawS);

                const tx = rr.left - 44 - W / 2;
                const ty = H / 2 - (rr.top + rr.height / 2);
                if (!railPos.init) {
                  railPos.x = tx;
                  railPos.y = ty;
                  railPos.init = true;
                } else {
                  const k = Math.min(1, dt * 12);
                  railPos.x += (tx - railPos.x) * k;
                  railPos.y += (ty - railPos.y) * k;
                }
              }
            }
            if (wSlides === 0 && isMob) {
              const rawS = Math.min(enterSlides, exitSlides);
              wSlides = rawS * rawS * (3 - 2 * rawS);
              railPos.x = W / 2 - 52;
              railPos.y = H * 0.28;
            }
          }

          let enterSkills = 0;
          if (processEl) {
            const pr = processEl.getBoundingClientRect();
            const exitProcess = Math.max(0, Math.min(1, pr.bottom / (H * 0.5)));
            const rawP = Math.min(enterProcess, exitProcess);
            wProcess = rawP * rawP * (3 - 2 * rawP);
            enterSkills = Math.max(0, Math.min(1, (H * 0.65 - pr.bottom) / (H * 0.55)));
          }

          if (!isMob && skillsEl && skEl && sktEl && skfEl) {
            const sktr = sktEl.getBoundingClientRect();
            const skfr = skfEl.getBoundingClientRect();
            if (sktr.height > 0 && skfr.top > sktr.bottom + 80) {
              const skr = skillsEl.getBoundingClientRect();
              const exitSkills = Math.max(0, Math.min(1, skr.bottom / (H * 0.5)));
              const rawSk = Math.min(enterSkills, exitSkills);
              wSkills = rawSk * rawSk * (3 - 2 * rawSk);
            }
          } else if (isMob && skillsEl && skhEl && sktEl) {
            const skr = skillsEl.getBoundingClientRect();
            const exitSkills = Math.max(0, Math.min(1, skr.bottom / (H * 0.5)));
            const rawSk = Math.min(enterSkills, exitSkills);
            wSkills = rawSk * rawSk * (3 - 2 * rawSk);
          }
        }

        const contactX = isMob ? W / 2 - (W < 420 ? 68 : 88) : W * 0.17;
        let contactY = 0;
        const contactS = isMob ? (W < 420 ? 78 : 104) : Math.min(W * 0.28, H * 0.48);
        if (contactEl) {
          const cr = contactEl.getBoundingClientRect();
          const enterContact = Math.max(0, Math.min(1, (H - cr.top) / (H * 0.65)));
          wContact = enterContact * enterContact * (3 - 2 * enterContact);
          if (isMob && contactH2) {
            const h2r = contactH2.getBoundingClientRect();
            contactY = H / 2 - (h2r.top + h2r.height * 0.5);
          } else if (!isMob) {
            contactY = Math.max(-H * 0.12, Math.min(H * 0.18, H / 2 - (cr.top + cr.height * 0.5)));
          }
        }

        const totalW = wAbout + wWork + wSlides + wProcess + wSkills + wContact;
        if (totalW > 1) {
          wAbout /= totalW;
          wWork /= totalW;
          wSlides /= totalW;
          wProcess /= totalW;
          wSkills /= totalW;
          wContact /= totalW;
        }
        const wBase = Math.max(0, 1 - wAbout - wWork - wSlides - wProcess - wSkills - wContact);

        let workX = heroDock.x;
        let workY = 0;
        const workS = isMob ? 58 : Math.max(92, heroDock.s * 1.35);
        if (ctaEl) {
          const cr = ctaEl.getBoundingClientRect();
          if (cr.height > 0) {
            workX = Math.min(W / 2 - workS * 0.6, cr.right + (isMob ? 40 : 68) - W / 2);
            workY = H / 2 - (cr.top + cr.height / 2);
          }
        }

        const slidesS = isMob ? 54 : 64;

        const processS = W < 700 ? 64 : Math.min(110, H * 0.14);
        const processX = W / 2 - Math.max(56, W * 0.08) - processS * 0.5;
        let processY = H * 0.22;
        if (plEl) {
          const plr = plEl.getBoundingClientRect();
          if (plr.height > 0) {
            processY = Math.max(-H * 0.35, Math.min(H * 0.35, H / 2 - (plr.top + plr.height * 0.5)));
          }
        }

        let skillsX = heroDock.x;
        let skillsY = 0;
        let skillsS = isMob ? 68 : 220;
        if (isMob && skhEl && sktEl) {
          const skhr = skhEl.getBoundingClientRect();
          const sktr = sktEl.getBoundingClientRect();
          if (sktr.height > 0) {
            skillsX = W / 2 - 74;
            skillsY = H / 2 - (skhr.top + sktr.bottom) * 0.5;
          }
        } else if (!isMob && sktEl && skfEl) {
          const sktr = sktEl.getBoundingClientRect();
          const skfr = skfEl.getBoundingClientRect();
          if (sktr.height > 0 && skfr.top > sktr.bottom + 80) {
            skillsS = Math.min(280, Math.max(160, (skfr.top - sktr.bottom) * 0.78));
            skillsX = sktr.left + skillsS * 0.45 - W / 2;
            skillsY = H / 2 - (sktr.bottom + skfr.top) * 0.5;
          }
        }

        const baseX = heroDock.x;
        const baseY = heroDock.y;
        const baseS = heroDock.s;
        const baseOp = beforeAboutExit ? 1 : 0;

        barEm.rotation.y += dt * 0.4 + scrollVel * 0.002;
        if (barMk) {
          const r = barMk.getBoundingClientRect();
          const navEl = barMk.closest('.nav') as HTMLElement | null;
          const navStyle = navEl ? getComputedStyle(navEl) : null;
          const navOp = navStyle ? parseFloat(navStyle.opacity) : 1;
          const navVis = navStyle ? navStyle.visibility !== 'hidden' : true;
          const showBarEm = navVis && r.height > 0 && r.bottom > 0 && r.top < H && navOp > 0.02;
          barEm.visible = showBarEm;
          if (showBarEm) {
            barEm.position.set(r.left + r.width / 2 - W / 2, H / 2 - (r.top + r.height / 2), 0);
            barEm.scale.setScalar(r.height);
            barMat.opacity = navOp;
          }
        } else {
          barEm.visible = false;
        }

        const ptrTilt = ((ptr.y > -100 ? ptr.y / H : 0.5) - 0.5) * 0.22;
        const tiltTarget = (ptrTilt + scrollVel * 0.003) * (wAbout + wSkills * 0.6 + wContact);
        em.rotation.x += (tiltTarget - em.rotation.x) * Math.min(1, dt * 6);
        em.rotation.z +=
          (-scrollVel * 0.0025 * (wAbout + wWork * 0.4 + wSkills * 0.4 + wContact) - em.rotation.z) *
          Math.min(1, dt * 6);

        const op = Math.min(1, baseOp * wBase + wAbout + wWork + wSlides + wProcess + wSkills + wContact);
        em.visible = op > 0.02;
        if (em.visible) {
          em.position.set(
            baseX * wBase +
              aboutX * wAbout +
              workX * wWork +
              railPos.x * wSlides +
              processX * wProcess +
              skillsX * wSkills +
              contactX * wContact,
            baseY * wBase +
              aboutY * wAbout +
              workY * wWork +
              railPos.y * wSlides +
              processY * wProcess +
              skillsY * wSkills +
              contactY * wContact,
            wAbout * 140 + wContact * 80
          );
          em.scale.setScalar(
            baseS * wBase +
              aboutS * wAbout +
              workS * wWork +
              slidesS * wSlides +
              processS * wProcess +
              skillsS * wSkills +
              contactS * wContact
          );
          emat.opacity = op;
        }
      }

      mat.color.lerp(dark ? PAP : INK, 0.1);
      rd.render(sc, cam);
    }

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', size);
      window.removeEventListener('pointermove', onPtr);
      window.removeEventListener('pointerdown', onPtr);
      rootEl?.removeAttribute('data-3d-mk');
      rd.dispose();
    };
  }, [playIntro]);

  return <canvas ref={canvasRef} id="sp" aria-hidden="true" />;
};
