import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { ArrowUpRight, Gamepad2 } from 'lucide-react';
import { SpiderMark } from './SpiderMark';
import {
  BILLBOARD_STEPS,
  MORE_PROJECTS,
  PROCESS_STEPS,
  PROFILE,
  SKILL_GROUPS,
  SKILL_PROJECTS,
} from '../data/portfolio';
import { LiquidPortrait } from './LiquidPortrait';
import { SpiderOverlay } from './SpiderOverlay';
import { BillboardDemo } from './BillboardDemo';
import { SlidesCanvas } from './SlidesCanvas';
import { CustomCursor, type CursorLensState } from './CustomCursor';
import '../styles/portfolio.css';

gsap.registerPlugin(ScrollTrigger);

interface PortfolioSiteProps {
  onPlayGame: () => void;
}

export const PortfolioSite: React.FC<PortfolioSiteProps> = ({ onPlayGame }) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const revealRef = useRef({ I: 0, gMoved: false });
  const demoTriggerRef = useRef<(() => void) | null>(null);
  const wkProgressRef = useRef({ t: 0 });
  const wkDrawRef = useRef<(() => void) | null>(null);
  const slidesProgressRef = useRef(0);
  const lensRef = useRef<CursorLensState>({ x: -999, y: -999, w: 0, h: 0, active: false });
  const lenisRef = useRef<Lenis | null>(null);

  const [playIntro] = useState(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return false;
    try {
      return !sessionStorage.getItem('seen');
    } catch {
      return false;
    }
  });
  const [introDone, setIntroDone] = useState(!playIntro);

  // Navbar state: corner header on hero; centered pill nav when idle from 2nd page onwards
  const [pastHero, setPastHero] = useState(false);
  const [isIdle, setIsIdle] = useState(false);
  const [barShown, setBarShown] = useState(false);
  const [activeNav, setActiveNav] = useState(-1);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);
  const indRef = useRef<HTMLSpanElement | null>(null);
  const progRef = useRef<HTMLDivElement | null>(null);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const idleTimerRef = useRef<number | undefined>(undefined);

  // Interactive chapter states
  const [workStep, setWorkStep] = useState(0);
  const [slideIndex, setSlideIndex] = useState(0);
  const [skillIndex, setSkillIndex] = useState(0);

  // Copy email button state
  const [copyState, setCopyState] = useState<'idle' | 'copying' | 'copied'>('idle');
  const copyLabelRef = useRef<HTMLSpanElement | null>(null);

  const openScene = useCallback(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      revealRef.current.I = 1;
      return;
    }
    const D = playIntro ? 3.65 : 0;
    const o = 0;
    const t = gsap.timeline({ delay: D, defaults: { ease: 'expo.out' } });
    t.fromTo('#zoom', { scale: 0.82 }, { scale: 1, duration: 0.9, ease: 'expo.out' }, o)
      .to(
        revealRef.current,
        {
          I: 1,
          duration: 0.75,
          ease: 'expo.out',
          onUpdate: () => {
            revealRef.current.gMoved = true;
          },
        },
        o
      )
      .from('.cl', { yPercent: 28, opacity: 0, stagger: 0.05, duration: 0.85 }, o + 0.05)
      .from('.mq1 .sl', { xPercent: -45, opacity: 0, duration: 0.85 }, o + 0.15)
      .from('.mq2 .sl', { xPercent: 45, opacity: 0, duration: 0.85 }, o + 0.2)
      .from('.corner-brand span, .hire-btn', { y: -12, opacity: 0, stagger: 0.05, duration: 0.55 }, o + 0.3)
      .add(() => demoTriggerRef.current?.(), o + 1.15);
    if (!D) t.timeScale(1.4);
  }, [playIntro]);

  // Intro overlay animation
  useEffect(() => {
    if (!playIntro) return;
    try {
      sessionStorage.setItem('seen', '1');
    } catch {
      // ignore
    }
    document.documentElement.style.overflow = 'hidden';
    const ctx = gsap.context(() => {
      gsap
        .timeline({
          onComplete: () => {
            setIntroDone(true);
            document.documentElement.style.overflow = '';
          },
        })
        .fromTo(
          '#intro p',
          { yPercent: 110, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.45, ease: 'expo.out' },
          0
        )
        .to('#intro p', { yPercent: -40, opacity: 0, duration: 0.25, ease: 'power2.in' }, 3.35)
        .to('#intro', { '--iris': '150%', duration: 0.95, ease: 'expo.inOut' }, 3.65);
    }, rootRef);

    return () => {
      ctx.revert();
      document.documentElement.style.overflow = '';
    };
  }, [playIntro]);

  // Lenis + GSAP ScrollTrigger chapters
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      revealRef.current.I = 1;
      return;
    }

    window.scrollTo(0, 0);

    const isTouch = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    const isMob = isTouch || window.innerWidth < 820;
    ScrollTrigger.config({ ignoreMobileResize: true });

    let lenis: Lenis | null = null;
    let rafFn: ((t: number) => void) | null = null;
    if (!isMob) {
      lenis = new Lenis({
        duration: 1.8,
        wheelMultiplier: 0.55,
        touchMultiplier: 1.25,
        syncTouch: false,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      });
      lenisRef.current = lenis;
      lenis.on('scroll', ScrollTrigger.update);
      rafFn = (t: number) => lenis!.raf(t * 1000);
      gsap.ticker.add(rafFn);
      gsap.ticker.lagSmoothing(0);
    } else {
      lenisRef.current = null;
      window.addEventListener('scroll', ScrollTrigger.update, { passive: true });
    }

    const onAnchorClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest('a[href^="#"]');
      if (!a) return;
      const href = a.getAttribute('href');
      if (!href) return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      if (lenis) {
        lenis.scrollTo(target as HTMLElement, { duration: 1.6 });
      } else {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    };
    document.addEventListener('click', onAnchorClick);

    const ctx = gsap.context(() => {
      const SU = () => window.innerHeight * (window.innerWidth < 820 ? 0.36 : 0.8);
      const chapter = (
        sel: string,
        build: (tl: gsap.core.Timeline) => void,
        pri: number,
        extra?: ScrollTrigger.Vars
      ) => {
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: sel,
            start: 'top top',
            end: () => '+=' + tl.duration() * SU(),
            pin: true,
            scrub: 0.6,
            invalidateOnRefresh: true,
            refreshPriority: pri,
            ...extra,
          },
        });
        build(tl);
        return tl;
      };

      // Hero parallax
      const LY: [string, number][] = [
        ['.cl1', 8],
        ['.cl2', 13],
        ['.cl3', 21],
      ];
      const qx = LY.map(([q]) => gsap.quickTo(q, 'x', { duration: 0.61, ease: 'power3.out' }));
      const qz = gsap.quickTo('.zoom', 'x', { duration: 0.61, ease: 'power3.out' });

      ScrollTrigger.create({
        trigger: '#stage',
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (s) => {
          const p = s.progress;
          const H = window.innerHeight / 100;
          LY.forEach(([q, v]) => gsap.set(q, { y: -p * v * H }));
          gsap.set('.zoom', { y: -p * 8 * H });
        },
      });

      const pinEl = document.querySelector('.pin') as HTMLElement | null;
      const onPinMove = (e: PointerEvent) => {
        const nx = e.clientX / window.innerWidth - 0.5;
        LY.forEach(([, v], i) => qx[i](-nx * v * 2));
        qz(nx * 8);
      };
      pinEl?.addEventListener('pointermove', onPinMove);

      gsap.utils.toArray<HTMLElement>('.rv > span').forEach((s) => {
        gsap.from(s, {
          yPercent: 108,
          duration: 1.1,
          ease: 'expo.out',
          scrollTrigger: { trigger: s.parentElement, start: 'top 88%', once: true },
        });
      });

      // About
      chapter(
        '#about',
        (tl) => {
          tl.fromTo('.w', { opacity: 0.16 }, { opacity: 1, duration: 0.5, stagger: { amount: 3.2 } }).to(
            {},
            { duration: 1.2 }
          );
        },
        7
      );

      // Work (Billboard)
      chapter(
        '#work',
        (tl) => {
          for (let i = 0; i < BILLBOARD_STEPS.length; i++) {
            tl.add(() => {
              setWorkStep(i);
              gsap.fromTo(
                ['#wks', '#wkp'],
                { y: 21, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.5, stagger: 0.1, ease: 'expo.out', overwrite: 'auto' }
              );
            }, i * 1.2);
          }
          tl.to(wkProgressRef.current, {
            t: 4,
            duration: 4.8,
            ease: 'none',
            onUpdate: () => wkDrawRef.current?.(),
          }, 0).to({}, { duration: 2 });
        },
        6
      );

      // More projects: anchored in-place reveal + 1,388-frame scrub
      let prevSlide = 0;
      chapter(
        '#slides',
        (tl) => {
          tl.to({}, { duration: MORE_PROJECTS.length });
        },
        5,
        {
          onUpdate: (s) => {
            slidesProgressRef.current = s.progress;
            const k = Math.min(MORE_PROJECTS.length - 1, Math.floor(s.progress * MORE_PROJECTS.length));
            if (k !== prevSlide) {
              prevSlide = k;
              setSlideIndex(k);
              gsap.fromTo(
                '#slides .slide .in h3, #slides .slide .in p, #slides .slide .in .stack',
                { y: 20, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.42, stagger: 0.05, ease: 'expo.out', overwrite: 'auto' }
              );
            }
          },
        }
      );

      // Process stacked cards
      chapter(
        '#process',
        (tl) => {
          const P = document.querySelector('#process');
          const cs = gsap.utils.toArray<HTMLElement>('#cards .card');
          P?.classList.add('pinned');
          gsap.set(cs.slice(1), { yPercent: 115 });
          tl.to({}, { duration: 1.2 });
          cs.forEach((c, i) => {
            if (!i) return;
            tl.to(c, { yPercent: 0, duration: 1, ease: 'power2.inOut' })
              .to(cs[i - 1], { scale: 0.94, filter: 'brightness(.82)', duration: 1, ease: 'power2.inOut' }, '<')
              .to({}, { duration: 1.2 });
          });
        },
        4
      );

      // Skills
      chapter(
        '#skills',
        (tl) => {
          const S = document.querySelector('#skills');
          S?.classList.add('stage-on');
          const T = SKILL_GROUPS.length * 0.9 + 1.2;
          SKILL_GROUPS.forEach((_, i) => {
            tl.add(() => {
              setSkillIndex(i);
              gsap.fromTo(
                '#skt',
                { yPercent: 34, opacity: 0 },
                { yPercent: 0, opacity: 1, duration: 0.61, ease: 'expo.out', overwrite: 'auto' }
              );
              gsap.fromTo(
                '#ski li',
                { y: 21, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.5, stagger: 0.08, ease: 'expo.out', overwrite: 'auto' }
              );
            }, i * 0.9);
          });
          tl.to('#skb', { scaleX: 1, duration: T, ease: 'none' }, 0);
        },
        3
      );

      // Contact
      chapter(
        '#contact',
        (tl) => {
          tl.fromTo('.acts>*', { opacity: 0, y: 21 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.5 }).to(
            {},
            { duration: 1 }
          );
        },
        2
      );

      // Section snap
      const CH = ['#stage', '#about', '#work', '#slides', '#process', '#skills', '#contact'];
      let pts: number[] = [];
      const calc = () => {
        pts = CH.map((s) => {
          const t = ScrollTrigger.create({ trigger: s, start: 'top top' });
          const v = t.start;
          t.kill();
          return v;
        });
      };
      ScrollTrigger.addEventListener('refresh', calc);
      calc();
      if (!isMob) {
        ScrollTrigger.create({
          snap: {
            snapTo: (v) => {
              const M = ScrollTrigger.maxScroll(window);
              const y = v * M;
              let best = y;
              let d = window.innerHeight * 0.382;
              pts.forEach((p) => {
                if (Math.abs(p - y) < d) {
                  d = Math.abs(p - y);
                  best = p;
                }
              });
              return best / M;
            },
            duration: { min: 0.377, max: 0.987 },
            delay: 0.12,
            ease: 'power2.inOut',
            onComplete: () => {
              lenis?.stop();
              setTimeout(() => lenis?.start(), 610);
            },
          },
        });
      }

      document.fonts?.ready.then(() => ScrollTrigger.refresh());
    }, rootRef);

    return () => {
      ctx.revert();
      ScrollTrigger.getAll().forEach((st) => st.kill());
      document.removeEventListener('click', onAnchorClick);
      if (rafFn) gsap.ticker.remove(rafFn);
      if (lenis) lenis.destroy();
      else window.removeEventListener('scroll', ScrollTrigger.update);
      lenisRef.current = null;
    };
  }, []);

  // Scroll progress + active section + idle pill nav from 2nd page onwards
  useEffect(() => {
    const T: [string, number][] = [
      ['#stage', -1],
      ['#about', -1],
      ['#work', 0],
      ['#slides', 0],
      ['#process', 1],
      ['#skills', 2],
      ['#contact', -1],
    ];
    const applyEdgeBg = (isDark: boolean) => {
      const bg = isDark ? '#0a0a0b' : '#e9eaeb';
      document.documentElement.style.backgroundColor = bg;
      document.body.style.backgroundColor = bg;
      if (rootRef.current) rootRef.current.style.backgroundColor = bg;
      const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
      if (meta) meta.content = bg;
    };
    applyEdgeBg(true);
    const io = new IntersectionObserver(
      (es) => {
        es.forEach((e) => {
          if (e.isIntersecting) {
            applyEdgeBg(e.target.classList.contains('i'));
            const match = T.find((t) => document.querySelector(t[0]) === e.target);
            if (match) setActiveNav(match[1]);
          }
        });
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    T.forEach((t) => {
      const el = document.querySelector(t[0]);
      if (el) io.observe(el);
    });

    const resetIdleTimer = (ev?: Event) => {
      if (ev?.type === 'pointerdown' && (ev.target as HTMLElement | null)?.closest?.('.nav')) {
        return;
      }
      const y = window.scrollY;
      const past = y > window.innerHeight * 0.85;
      setPastHero(past);
      window.clearTimeout(idleTimerRef.current);
      if (past) {
        if (!drawerOpen) setIsIdle(false);
        idleTimerRef.current = window.setTimeout(() => {
          setIsIdle(true);
          setBarShown(true);
        }, 6000);
      } else {
        setIsIdle(false);
        setBarShown(false);
      }
    };

    const onScroll = () => {
      const y = window.scrollY;
      const m = document.documentElement.scrollHeight - window.innerHeight;
      if (progRef.current) {
        progRef.current.style.transform = `scaleX(${m > 0 ? y / m : 0})`;
      }
      resetIdleTimer();
    };

    const onResizeTimer = () => resetIdleTimer();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', onResizeTimer, { passive: true });
    window.addEventListener('pointerdown', resetIdleTimer, { passive: true });
    window.addEventListener('keydown', onResizeTimer);
    onScroll();
    return () => {
      io.disconnect();
      window.clearTimeout(idleTimerRef.current);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', onResizeTimer);
      window.removeEventListener('pointerdown', resetIdleTimer);
      window.removeEventListener('keydown', onResizeTimer);
    };
  }, [drawerOpen]);

  // Update active nav indicator bar when pill nav is visible
  useEffect(() => {
    if (!pastHero || !isIdle) return;
    const nav = navRef.current;
    const ind = indRef.current;
    if (!nav || !ind) return;
    const links = [...nav.querySelectorAll('.links a')] as HTMLElement[];
    const a = links[activeNav];
    ind.style.width = a ? a.offsetWidth + 'px' : '0';
    ind.style.transform = a ? `translateX(${a.offsetLeft}px)` : 'none';
  }, [activeNav, pastHero, isIdle]);

  // Mobile drawer scroll lock & focus management
  useEffect(() => {
    document.documentElement.style.overflow = drawerOpen ? 'hidden' : '';
    if (lenisRef.current) {
      if (drawerOpen) lenisRef.current.stop();
      else lenisRef.current.start();
    }
    if (drawerOpen) {
      setIsIdle(true);
      setBarShown(true);
      (drawerRef.current?.querySelector('a') as HTMLElement | null)?.focus();
    }
    const onResize = () => {
      if (drawerOpen && window.innerWidth > 780) setDrawerOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (!drawerOpen) return;
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        menuBtnRef.current?.focus();
      }
      if (e.key === 'Tab') {
        const focusables = [
          menuBtnRef.current,
          ...(drawerRef.current?.querySelectorAll('a,button') || []),
        ].filter(Boolean) as HTMLElement[];
        const idx = focusables.indexOf(document.activeElement as HTMLElement);
        if (focusables.length) {
          e.preventDefault();
          focusables[(idx + (e.shiftKey ? -1 : 1) + focusables.length) % focusables.length].focus();
        }
      }
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = '';
    };
  }, [drawerOpen]);

  const handleCopyEmail = async () => {
    if (copyState !== 'idle') return;
    setCopyState('copying');
    let ok = false;
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      ok = true;
    } catch {
      try {
        const t = document.createElement('textarea');
        t.value = PROFILE.email;
        document.body.appendChild(t);
        t.select();
        ok = document.execCommand('copy');
        t.remove();
      } catch {
        ok = false;
      }
    }
    await new Promise((r) => setTimeout(r, 450));
    if (!ok) {
      setCopyState('idle');
      window.location.href = `mailto:${PROFILE.email}`;
      return;
    }
    setCopyState('copied');
    await new Promise((r) => setTimeout(r, 1700));
    setCopyState('idle');
  };

  const currentSkill = SKILL_GROUPS[skillIndex];

  return (
    <div className="portfolio-root" ref={rootRef}>
      {!introDone && (
        <div className="intro" id="intro" aria-hidden="true">
          <p>Hey fellas.</p>
        </div>
      )}

      <a className="skip" href="#work">
        Skip to work
      </a>
      <div className="prog" id="prog" ref={progRef} aria-hidden="true" />
      <SpiderOverlay playIntro={playIntro} />
      <CustomCursor lensRef={lensRef} progressRef={slidesProgressRef} />

      <header
        ref={navRef}
        className={`nav${pastHero ? ' bar-mode' : ''}${pastHero && !isIdle && !drawerOpen ? ' hide' : ''}`}
        style={pastHero && !barShown && !drawerOpen ? { visibility: 'hidden', transition: 'none' } : undefined}
        id="nav"
      >
        {!pastHero ? (
          <>
            <a className="corner-brand" href="#top" aria-label="Mohith Reddy, back to top">
              <SpiderMark />
              <span>{PROFILE.name}</span>
            </a>
            <a className="hire-btn" href="#contact">
              <span>Hire me</span>
              <ArrowUpRight size={21} aria-hidden="true" />
            </a>
          </>
        ) : (
          <div className="bar">
            <a className="brand" href="#top" aria-label="Mohith Reddy, back to top">
              <SpiderMark />
              {PROFILE.name}
            </a>
            <nav className="links" id="links" aria-label="Main">
              <a href="#work" aria-current={activeNav === 0 ? 'true' : undefined}>
                Work
              </a>
              <a href="#process" aria-current={activeNav === 1 ? 'true' : undefined}>
                Process
              </a>
              <a href="#skills" aria-current={activeNav === 2 ? 'true' : undefined}>
                Skills
              </a>
              <span className="ind" ref={indRef} aria-hidden="true" />
            </nav>
            <div className="bar-actions">
              <button type="button" className="game-btn" onClick={onPlayGame}>
                <Gamepad2 size={17} aria-hidden="true" />
                <span>Play 3D</span>
              </button>
              <a className="cta" href="#contact">
                <span>Hire me</span>
                <ArrowUpRight size={18} aria-hidden="true" />
              </a>
            </div>
            <button
              ref={menuBtnRef}
              className="menu"
              id="menu"
              type="button"
              aria-expanded={drawerOpen}
              aria-controls="drawer"
              aria-label={drawerOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setDrawerOpen((v) => !v)}
            >
              <i />
              <i />
            </button>
          </div>
        )}
      </header>

      <div
        ref={drawerRef}
        className={`drawer${drawerOpen ? ' open' : ''}`}
        id="drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        inert={!drawerOpen}
      >
        <nav aria-label="Mobile">
          <a href="#work" onClick={() => setDrawerOpen(false)}>
            Work
          </a>
          <a href="#process" onClick={() => setDrawerOpen(false)}>
            Process
          </a>
          <a href="#skills" onClick={() => setDrawerOpen(false)}>
            Skills
          </a>
          <a href="#contact" onClick={() => setDrawerOpen(false)}>
            Contact
          </a>
          <button
            type="button"
            onClick={() => {
              setDrawerOpen(false);
              onPlayGame();
            }}
          >
            Play 3D Game
          </button>
        </nav>
        <p>{PROFILE.email}</p>
      </div>

      <main id="top">
        <LiquidPortrait
          revealProgressRef={revealRef}
          onReady={openScene}
          demoTriggerRef={demoTriggerRef}
        />

        <section id="about" className="about i">
          <p className="lead" id="lead">
            {PROFILE.aboutLead.split(' ').map((word, idx) => (
              <React.Fragment key={idx}>
                <span className="w">{word}</span>{' '}
              </React.Fragment>
            ))}
          </p>
        </section>

        <section id="work" className="i wk">
          <div className="wk-l">
            <p className="sk-h">Things I have built and shipped</p>
            <h2 className="wk-t">The World’s Biggest Billboard</h2>
            <div className="wk-b">
              <h3 className="wk-s" id="wks">
                {BILLBOARD_STEPS[workStep].title}
              </h3>
              <p className="wk-p" id="wkp">
                {BILLBOARD_STEPS[workStep].description}
              </p>
            </div>
            <div className="sk-f">
              <p className="sk-n" id="wkn">
                0{workStep + 1} / 0{BILLBOARD_STEPS.length}
              </p>
              <div className="sk-d" id="wkd">
                {BILLBOARD_STEPS.map((_, j) => (
                  <i key={j} className={j <= workStep ? 'on' : ''} />
                ))}
              </div>
              <a
                className="btn solid wk-cta"
                href={PROFILE.billboardUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>Open the live canvas</span>
                <ArrowUpRight size={17} aria-hidden="true" />
              </a>
            </div>
          </div>
          <BillboardDemo
            wkProgressRef={wkProgressRef}
            stepIndex={workStep}
            drawTriggerRef={wkDrawRef}
          />
        </section>

        <div className="slides i" id="slides" role="group" aria-label="More projects">
          <SlidesCanvas progressRef={slidesProgressRef} lensRef={lensRef} />
          <div className="strip">
            <article
              className="slide"
              style={
                {
                  '--lx': MORE_PROJECTS[slideIndex].lightX,
                  '--ly': MORE_PROJECTS[slideIndex].lightY,
                } as React.CSSProperties
              }
            >
              <div className="in">
                <h3>{MORE_PROJECTS[slideIndex].title}</h3>
                <p>{MORE_PROJECTS[slideIndex].description}</p>
                <span className="stack">{MORE_PROJECTS[slideIndex].stack}</span>
              </div>
            </article>
          </div>
          <ol className="rail">
            <li className="rt">More projects</li>
            {MORE_PROJECTS.map((proj, idx) => (
              <li key={proj.title} className={idx === slideIndex ? 'on' : ''}>
                {proj.title}
              </li>
            ))}
          </ol>
        </div>

        <section id="process">
          <div className="pl">
            <h2 className="t">
              <span className="rv">
                <span>How I use AI,</span>
              </span>{' '}
              <span className="rv">
                <span>then check it</span>
              </span>
            </h2>
          </div>
          <div className="steps pr" id="cards">
            {PROCESS_STEPS.map((step, i) => (
              <div key={step.num} className="card" style={{ '--i': i } as React.CSSProperties}>
                <div className="n">{step.num}</div>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="skills">
          <h2 className="t">
            <span className="rv">
              <span>What I work with</span>
            </span>
          </h2>
          <dl className="skills">
            {SKILL_GROUPS.filter((g) => g.category !== 'Beyond code').map((group) => (
              <div key={group.category}>
                <dt>{group.category}</dt>
                <dd>
                  {group.items.join(', ')}
                  <span className="used">{group.usedInSummary}</span>
                </dd>
              </div>
            ))}
          </dl>
          <div className="sk" id="sk" aria-hidden="true">
            <div className="sk-l">
              <p className="sk-h">What I work with</p>
              <h3 className="sk-t" id="skt">
                {currentSkill.category}
              </h3>
              <div className="sk-f">
                <p className="sk-n" id="skn">
                  {String(skillIndex + 1).padStart(2, '0')} / {String(SKILL_GROUPS.length).padStart(2, '0')}
                </p>
                <div className="sk-d" id="skd">
                  {SKILL_GROUPS.map((_, j) => (
                    <i key={j} className={j <= skillIndex ? 'on' : ''} />
                  ))}
                </div>
              </div>
            </div>
            <div className="sk-r">
              <ul className="sk-items" id="ski">
                {currentSkill.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <p
                className="sk-c"
                style={{ visibility: currentSkill.usedInIndices.length ? 'visible' : 'hidden' }}
              >
                Used in
              </p>
              <ul
                className="sk-m"
                id="skm"
                style={{ visibility: currentSkill.usedInIndices.length ? 'visible' : 'hidden' }}
              >
                {SKILL_PROJECTS.map((projName, j) => (
                  <li key={projName} className={currentSkill.usedInIndices.includes(j) ? 'on' : ''}>
                    {projName}
                  </li>
                ))}
              </ul>
            </div>
            <i className="sk-bar" id="skb" />
          </div>
          <div className="also">
            <p>
              <b>Education</b>
              {PROFILE.education}
            </p>
            <p>
              <b>Spoken</b>
              {PROFILE.languages}
            </p>
          </div>
        </section>

        <section className="contact i" id="contact">
          <h2>
            <span className="rv">
              <span>Let’s build</span>
            </span>
            <span className="rv">
              <span>something.</span>
            </span>
          </h2>
          <div className="acts-rows">
            <div className="act-row">
              <span className="act-k">Email</span>
              <a className="act-v" href={`mailto:${PROFILE.email}`}>
                <span>{PROFILE.email}</span>
                <ArrowUpRight size={16} className="act-ic" aria-hidden="true" />
              </a>
              <button
                className="act-copy"
                id="copy"
                type="button"
                aria-live="polite"
                onClick={handleCopyEmail}
              >
                <span className="lb" ref={copyLabelRef}>
                  {copyState === 'copying' ? (
                    <>
                      <svg
                        className="sp"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        aria-hidden="true"
                      >
                        <path d="M12 3a9 9 0 1 0 9 9" strokeLinecap="round" />
                      </svg>
                      Copying
                    </>
                  ) : copyState === 'copied' ? (
                    <>
                      <svg
                        className="ck"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        aria-hidden="true"
                      >
                        <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      Copied
                    </>
                  ) : (
                    'Copy'
                  )}
                </span>
              </button>
            </div>

            <a
              className="act-row act-link"
              href={PROFILE.billboardUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="act-k">Live Shipped</span>
              <span className="act-v">
                <span>theworldsbiggestbillboard.com</span>
                <ArrowUpRight size={16} className="act-ic" aria-hidden="true" />
              </span>
            </a>

            <button type="button" className="act-row act-link" onClick={onPlayGame}>
              <span className="act-k">3D Chapter</span>
              <span className="act-v">
                <span>Play Night Shift 3D</span>
                <Gamepad2 size={16} className="act-ic" aria-hidden="true" />
              </span>
            </button>
          </div>
        </section>
      </main>

      <footer className="i">
        <p>{PROFILE.name}, Hyderabad</p>
        <p>
          {PROFILE.education} · {PROFILE.languages}
        </p>
      </footer>
    </div>
  );
};
