import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { TRANSLATIONS, type Lang } from './data/i18n';
import {
  DARK_GATE_IMAGES,
  PROJECTS,
  SERVICES,
  TIMELINE_CHAPTERS,
  localizeChapter,
  localizeProject,
  localizeService,
  type ProjectItem,
} from './data/projects';
import { soundEngine } from './utils/audio';
import { CustomCursor } from './components/CustomCursor';
import { IntroGate } from './components/IntroGate';
import { FlockTransition } from './components/FlockTransition';
import { Header, type NavSection } from './components/Header';
import { FixedDocks } from './components/FixedDocks';
import type { ScreenRect } from './components/HeroWorkFlock';
import { FullArchive } from './components/FullArchive';
import { FullModeTransition, type ModeTransitionSpec } from './components/FullModeTransition';
import { WorkSection } from './components/WorkSection';
import { AboutExact } from './components/AboutExact';
import { ContactFinale } from './components/ContactFinale';
import { ProjectLightbox } from './components/ProjectLightbox';
import { ContactModal } from './components/ContactModal';
import { LegalModal } from './components/LegalModal';

// Code-split the Three.js-heavy stations so initial JS stays lean (Core Web Vitals for DE users)
import { HeroWorkFlock } from './components/HeroWorkFlock';
import { WorkAboutFlock } from './components/WorkAboutFlock';

const HeroVault = React.lazy(() => import('./components/HeroVault').then((m) => ({ default: m.HeroVault })));

export const App: React.FC = () => {
  const initialHash =
    typeof window !== 'undefined' ? window.location.hash.replace('#', '') : '';
  const hasSectionHash = initialHash === 'work' || initialHash === 'about' || initialHash === 'contact';
  const skipGate =
    typeof window !== 'undefined' &&
    (new URLSearchParams(window.location.search).get('skip') === '1' || hasSectionHash);

  const [gateOpen, setGateOpen] = useState(!skipGate);
  const [gateTuned, setGateTuned] = useState(skipGate);
  const [flockActive, setFlockActive] = useState(false);
  const [viewMode, setViewMode] = useState<'featured' | 'full'>('featured');
  const [activeReel, setActiveReel] = useState(0);
  // Default DE: target audience is German HR / clients; EN/ID remain one click away.
  const [lang, setLang] = useState<Lang>('de');
  // Sound defaults ON like the skhiladze.com reference (its bundle reads `r.on` as enabled by
  // default and resumes the context on the first pointerdown/keydown/click).
  const [soundOn, setSoundOn] = useState(true);
  const [motionEnabled, setMotionEnabled] = useState(() =>
    typeof window === 'undefined' ? true : !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [contactScope, setContactScope] = useState('');
  const [contactChannel, setContactChannel] = useState('Email');
  const [pastHero, setPastHero] = useState(false);
  const [atContact, setAtContact] = useState(false);
  const [activeSection, setActiveSection] = useState<NavSection>('top');
  const [workFlockDone, setWorkFlockDone] = useState(false);
  const [heroEntrySeq, setHeroEntrySeq] = useState(0);
  const [modeTransition, setModeTransition] = useState<ModeTransitionSpec | null>(null);
  const [workExitingToAbout, setWorkExitingToAbout] = useState(false);
  const [aboutInbound, setAboutInbound] = useState(false);
  const [aboutPinnedEarly, setAboutPinnedEarly] = useState(false);
  const [aboutCardWiping, setAboutCardWiping] = useState(false);
  const gateOpenRef = useRef(true);
  const [audioSuspended, setAudioSuspended] = useState(true);

  const userMutedRef = useRef(false);
  const scrollEnergyRef = useRef({ y: 0, t: 0, idle: 0 });
  const prevSecRef = useRef<NavSection>('top');
  const heroWorkProgressRef = useRef(0);
  const heroCardRectRef = useRef<ScreenRect | null>(null);
  const workFrameRectRef = useRef<ScreenRect | null>(null);
  const workAboutProgressRef = useRef(0);
  const aboutStageRectRef = useRef<ScreenRect | null>(null);
  const aboutCardRectRef = useRef<ScreenRect | null>(null);
  const pendingViewModeRef = useRef<'featured' | 'full'>('featured');

  const t = TRANSLATIONS[lang];

  const localizedProjects = useMemo(
    () => PROJECTS.map((p) => localizeProject(p, lang)),
    [lang]
  );
  const localizedFeatured = useMemo(
    () => localizedProjects.filter((p) => p.featured),
    [localizedProjects]
  );
  const localizedServices = useMemo(
    () => SERVICES.map((s) => localizeService(s, lang)),
    [lang]
  );
  const localizedChapters = useMemo(
    () => TIMELINE_CHAPTERS.map((c) => localizeChapter(c, lang)),
    [lang]
  );

  const selectedProject = useMemo(
    () => localizedProjects.find((p) => p.id === selectedProjectId) ?? null,
    [localizedProjects, selectedProjectId]
  );

  const lastHeroImage = useMemo(
    () => localizedFeatured[localizedFeatured.length - 1]?.image ?? './renders/showreel_hero.png',
    [localizedFeatured]
  );

  const firstWorkImage = useMemo(() => {
    const id = localizedServices[0]?.previewId;
    return (localizedProjects.find((p) => p.id === id) ?? localizedProjects[0])?.image ?? './renders/deutschpintar_live.png';
  }, [localizedServices, localizedProjects]);

  const lastWorkImage = useMemo(() => {
    const id = localizedServices[localizedServices.length - 1]?.previewId;
    return (localizedProjects.find((p) => p.id === id) ?? localizedProjects[0])?.image ?? './renders/showreel_hero.png';
  }, [localizedServices, localizedProjects]);

  const gateRenders = useMemo(() => {
    const out: string[] = [];
    const src = DARK_GATE_IMAGES.length > 0 ? DARK_GATE_IMAGES : ['./renders/showreel_hero.png'];
    for (let i = 0; i < 12; i++) {
      out.push(src[i % src.length]);
    }
    return out;
  }, []);

  // Lock background page scroll while IntroGate, ProjectLightbox, or ContactModal is open
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const locked = gateOpen || Boolean(selectedProjectId) || contactOpen;
    if (locked) {
      html.style.overflow = 'hidden';
      body.style.overflow = 'hidden';
    } else {
      html.style.overflow = '';
      body.style.overflow = '';
    }
    return () => {
      html.style.overflow = '';
      body.style.overflow = '';
    };
  }, [gateOpen, selectedProjectId, contactOpen]);

  // Track active section spy + header compact + floating contact CTA state
  useEffect(() => {
    const updateScrollState = () => {
      const vh = window.innerHeight || 900;
      const workEl = document.getElementById('work');
      const aboutEl = document.getElementById('about');
      const contactEl = document.getElementById('contact');

      if (workEl && viewMode === 'featured') {
        setPastHero(workEl.getBoundingClientRect().top <= 40);
      } else {
        setPastHero(window.scrollY > vh * 0.35);
      }

      const contactTop = contactEl ? contactEl.getBoundingClientRect().top : Infinity;
      const aboutTop = aboutEl ? aboutEl.getBoundingClientRect().top : Infinity;
      const workTop = workEl ? workEl.getBoundingClientRect().top : Infinity;

      setAtContact(contactTop < vh * 0.62);

      let nextSec: NavSection = 'top';
      if (contactTop <= vh * 0.55) nextSec = 'contact';
      else if (aboutTop <= vh * 0.45) nextSec = 'about';
      else if (workTop <= vh * 0.35) nextSec = 'work';
      setActiveSection(nextSec);

      // Motion-reactive bed brightness from scroll velocity (decays when idle)
      const nowMs = performance.now();
      const dy = Math.abs(window.scrollY - scrollEnergyRef.current.y);
      const dt = Math.max(16, nowMs - scrollEnergyRef.current.t);
      scrollEnergyRef.current.y = window.scrollY;
      scrollEnergyRef.current.t = nowMs;
      soundEngine.setMotionEnergy(Math.min(1, dy / (dt * 0.9)));
      window.clearTimeout(scrollEnergyRef.current.idle);
      scrollEnergyRef.current.idle = window.setTimeout(() => soundEngine.setMotionEnergy(0), 220);
    };
    window.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState, { passive: true });
    updateScrollState();
    return () => {
      window.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
    };
  }, [viewMode]);

  // Soft air shift whenever the scroll spy crosses into a new section
  useEffect(() => {
    const order: NavSection[] = ['top', 'work', 'about', 'contact'];
    const prev = prevSecRef.current;
    if (prev !== activeSection) {
      soundEngine.playSectionShift(order.indexOf(activeSection) > order.indexOf(prev) ? 'down' : 'up');
      prevSecRef.current = activeSection;
    }
  }, [activeSection]);

  // Honor deep-link section hash on first load (after gate bypass)
  useEffect(() => {
    if (!hasSectionHash) return;
    const id = window.setTimeout(() => {
      const target = document.getElementById(initialHash);
      if (target) {
        const y = Math.ceil(target.getBoundingClientRect().top + window.scrollY) + (initialHash === 'contact' ? 0 : 2);
        window.scrollTo({ top: y, behavior: motionEnabled ? 'smooth' : 'auto' });
      }
    }, 60);
    return () => window.clearTimeout(id);
  }, []);

  const handleGateTransitionStart = () => {
    if (!userMutedRef.current && !soundOn) {
      setSoundOn(true);
      soundEngine.setEnabled(true);
    }
    soundEngine.playGateTuneClick();
    soundEngine.playGatePortalTransition();
    window.scrollTo({ top: 0, behavior: 'auto' });
    setModeTransition(null);
    setViewMode('featured');
    setActiveReel(0);
    heroWorkProgressRef.current = 0;
    workAboutProgressRef.current = 0;
    setWorkFlockDone(false);
    setWorkExitingToAbout(false);
    setAboutInbound(false);
    setAboutPinnedEarly(false);
    setAboutCardWiping(false);
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    setHeroEntrySeq((s) => s + 1);
    if (motionEnabled) setFlockActive(true);
  };

  const handleEnterGate = () => {
    setGateOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const unlockGateAudio = () => {
    userMutedRef.current = false;
    setSoundOn(true);
    soundEngine.setEnabled(true);
    setAudioSuspended(soundEngine.isContextSuspended());
    if (gateOpenRef.current) soundEngine.playGateIntroSweep();
    else soundEngine.playTick(720);
  };

  const handleToggleSound = () => {
    // When browser blocked cold-load autoplay (`audioSuspended`), clicking the Sound pill
    // wakes the AudioContext instead of muting it off.
    if (soundOn && soundEngine.isContextSuspended()) {
      unlockGateAudio();
      return;
    }
    const next = !soundOn;
    userMutedRef.current = !next;
    setSoundOn(next);
    soundEngine.setEnabled(next);
    setAudioSuspended(next ? soundEngine.isContextSuspended() : false);
    if (next) soundEngine.playTick(720);
  };

  // Mirror skhiladze.com's intro audio: prepare the context at load (starts suspended unless
  // autoplay is permitted) and resume on the first pointerdown/keydown/touchstart anywhere.
  useEffect(() => {
    gateOpenRef.current = gateOpen;
    if (gateOpen) {
      soundEngine.resetGateBoot();
    }
  }, [gateOpen]);

  useEffect(() => {
    if (!userMutedRef.current) soundEngine.setEnabled(true);
    setAudioSuspended(soundEngine.isContextSuspended());

    const unsubAudio = soundEngine.onAudioRunning(() => {
      setAudioSuspended(false);
      if (userMutedRef.current || !gateOpenRef.current) return;
      soundEngine.playGateIntroSweep();
    });

    const unlock = () => {
      if (userMutedRef.current || document.hidden) return;
      setSoundOn(true);
      soundEngine.setEnabled(true);
      setAudioSuspended(soundEngine.isContextSuspended());
    };
    const onVisChange = () => {
      if (document.hidden || userMutedRef.current) return;
      soundEngine.setEnabled(true);
      setAudioSuspended(soundEngine.isContextSuspended());
    };
    // Reference parity (skhiladze app.js): capture-phase wake on all user-activation & tab-focus events.
    window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
    window.addEventListener('mousedown', unlock, { capture: true, passive: true });
    window.addEventListener('keydown', unlock, { capture: true, passive: true });
    window.addEventListener('click', unlock, { capture: true, passive: true });
    window.addEventListener('touchstart', unlock, { capture: true, passive: true });
    window.addEventListener('touchend', unlock, { capture: true, passive: true });
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      unsubAudio();
      window.removeEventListener('pointerdown', unlock, { capture: true });
      window.removeEventListener('mousedown', unlock, { capture: true });
      window.removeEventListener('keydown', unlock, { capture: true });
      window.removeEventListener('click', unlock, { capture: true });
      window.removeEventListener('touchstart', unlock, { capture: true });
      window.removeEventListener('touchend', unlock, { capture: true });
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, []);

  const applyViewModeSwap = (mode: 'featured' | 'full') => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    setActiveReel(0);
    heroWorkProgressRef.current = mode === 'full' ? 1 : 0;
    workAboutProgressRef.current = 0;
    setWorkFlockDone(mode === 'full');
    setWorkExitingToAbout(false);
    setAboutInbound(false);
    setAboutPinnedEarly(false);
    setAboutCardWiping(false);
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    setViewMode(mode);
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    });
  };

  const handleSetViewMode = (mode: 'featured' | 'full') => {
    setSelectedProjectId(null);
    setContactOpen(false);
    soundEngine.playModeSwitch(mode);
    soundEngine.playModeWhoosh(mode === 'full' ? 'up' : 'down');
    if (mode === viewMode && !modeTransition) {
      window.scrollTo({ top: 0, behavior: motionEnabled ? 'smooth' : 'auto' });
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      return;
    }
    const targetDir: ModeTransitionSpec['dir'] = mode === 'full' ? 'to-full' : 'to-featured';
    if (modeTransition && modeTransition.dir === targetDir) return;

    pendingViewModeRef.current = mode;
    if (!motionEnabled) {
      applyViewModeSwap(mode);
      return;
    }
    setModeTransition((prev) => ({ dir: targetDir, seq: (prev?.seq ?? 0) + 1 }));
  };

  const handleOpenProject = (item: ProjectItem) => {
    soundEngine.playOpen();
    setSelectedProjectId(item.id);
  };

  const handleScrollTo = (id: string) => {
    soundEngine.playTick(500);
    setSelectedProjectId(null);
    setContactOpen(false);
    setModeTransition(null);
    if (gateOpen) setGateOpen(false);

    if (id === 'about' || id === 'contact') {
      workAboutProgressRef.current = 1;
      setWorkExitingToAbout(false);
      setAboutInbound(false);
      setAboutPinnedEarly(false);
      setAboutCardWiping(false);
    } else if (id === 'top' || id === 'work') {
      workAboutProgressRef.current = 0;
      setWorkExitingToAbout(false);
      setAboutInbound(false);
      setAboutPinnedEarly(false);
      setAboutCardWiping(false);
    }

    const applyScroll = () => {
      if (id === 'top') {
        window.scrollTo({ top: 0, behavior: motionEnabled ? 'smooth' : 'auto' });
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        return;
      }
      const el = document.getElementById(id);
      if (el) {
        const offset = id === 'work' || id === 'about' ? 2 : 0;
        const targetY = Math.max(0, Math.ceil(el.getBoundingClientRect().top + window.scrollY) + offset);
        window.scrollTo({ top: targetY, behavior: motionEnabled ? 'smooth' : 'auto' });
        window.history.replaceState(null, '', `#${id}`);
      }
    };

    if (gateOpen) {
      window.requestAnimationFrame(applyScroll);
    } else {
      applyScroll();
    }
  };

  const handleReplayIntro = () => {
    setSelectedProjectId(null);
    setContactOpen(false);
    setModeTransition(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
    setViewMode('featured');
    setActiveReel(0);
    heroWorkProgressRef.current = 0;
    workAboutProgressRef.current = 0;
    setWorkFlockDone(false);
    setWorkExitingToAbout(false);
    setAboutInbound(false);
    setAboutPinnedEarly(false);
    setAboutCardWiping(false);
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    setGateTuned(false);
    setGateOpen(true);
  };

  return (
    <>
      <CustomCursor enabled={motionEnabled && !gateOpen} />

      {gateOpen && (
        <IntroGate
          tuneInLabel={t.gateTuneIn}
          hintLabel={t.gateHint}
          audioHintLabel={t.gateAudioHint}
          renders={gateRenders}
          motionEnabled={motionEnabled}
          audioBlocked={soundOn && audioSuspended}
          onIntroStart={() => soundEngine.playGateIntroSweep()}
          onSectorUnlock={(idx) => soundEngine.playGateSectorUnlock(idx)}
          onTuneReady={() => {
            setGateTuned(true);
            soundEngine.playGateTuneReady();
          }}
          onUnlockAudio={unlockGateAudio}
          onWedgeHover={(idx) => soundEngine.playGateSweepTick(idx)}
          onTransitionStart={handleGateTransitionStart}
          onEnter={handleEnterGate}
        />
      )}

      <FlockTransition
        active={flockActive}
        onDone={() => {
          soundEngine.playFlockArrival();
          setFlockActive(false);
        }}
      />

      <FullModeTransition
        transition={modeTransition}
        motionEnabled={motionEnabled}
        onSwap={() => applyViewModeSwap(pendingViewModeRef.current)}
        onDone={() => setModeTransition(null)}
      />

      <Suspense fallback={null}>
        <HeroWorkFlock
          active={viewMode === 'featured' && !gateOpen && !workExitingToAbout}
          motionEnabled={motionEnabled}
          sourceImage={lastHeroImage}
          targetImage={firstWorkImage}
          progressRef={heroWorkProgressRef}
          srcRectRef={heroCardRectRef}
          dstRectRef={workFrameRectRef}
          onFlockDoneChange={setWorkFlockDone}
        />
      </Suspense>

      <Suspense fallback={null}>
        <WorkAboutFlock
        active={!gateOpen}
        motionEnabled={motionEnabled}
        sourceImage={lastWorkImage}
        progressRef={workAboutProgressRef}
        srcRectRef={workFrameRectRef}
        aboutStageRectRef={aboutStageRectRef}
        aboutCardRectRef={aboutCardRectRef}
        onPhaseChange={({
          hidingWork,
          aboutInbound: nextInbound,
          aboutPinnedEarly: nextPinned,
          aboutCardWiping: nextWiping,
        }) => {
          setWorkExitingToAbout(hidingWork);
          setAboutInbound(nextInbound);
          setAboutPinnedEarly(nextPinned);
          setAboutCardWiping(nextWiping);
        }}
        onPeelTrigger={() => soundEngine.playWorkToAboutPeel()}
      />
      </Suspense>

      <Header
        t={t}
        viewMode={viewMode}
        activeSection={activeSection}
        hidden={gateOpen}
        compact={pastHero || viewMode === 'full'}
        onSetViewMode={handleSetViewMode}
        onScrollTo={handleScrollTo}
      />

      <main>
        {viewMode === 'featured' ? (
          <Suspense fallback={null}>
          <HeroVault
            reels={localizedFeatured}
            activeIndex={activeReel}
            motionEnabled={motionEnabled}
            entrySeq={heroEntrySeq}
            transitionProgressRef={heroWorkProgressRef}
            lastCardRectRef={heroCardRectRef}
            onSelectIndex={(idx) => {
              setActiveReel(idx);
              soundEngine.playStationDolly(idx);
            }}
            onOpenProject={handleOpenProject}
            onRackHoverTick={(isTop) => soundEngine.playRackSlide(isTop)}
          />
          </Suspense>
        ) : (
          <FullArchive
            t={t}
            items={localizedProjects}
            leaving={modeTransition?.dir === 'to-featured'}
            onOpenProject={handleOpenProject}
            onTick={(idx) => soundEngine.playArchiveDetent(idx ?? 0)}
          />
        )}

        <WorkSection
          t={t}
          services={localizedServices}
          projects={localizedProjects}
          motionEnabled={motionEnabled}
          hasHeroAbove={viewMode === 'featured'}
          flockDone={workFlockDone}
          exitingToAbout={workExitingToAbout}
          transitionProgressRef={heroWorkProgressRef}
          frameRectRef={workFrameRectRef}
          onOpenProject={handleOpenProject}
          onTick={(idx) => soundEngine.playWorkMorph(idx ?? 0)}
        />

        <AboutExact
          t={t}
          chapters={localizedChapters}
          showcaseProjects={localizedFeatured.slice(0, 6)}
          motionEnabled={motionEnabled}
          inbound={aboutInbound}
          pinnedEarly={aboutPinnedEarly}
          cardWiping={aboutCardWiping}
          workAboutProgressRef={workAboutProgressRef}
          stageRectRef={aboutStageRectRef}
          firstCardRectRef={aboutCardRectRef}
          onOpenProject={handleOpenProject}
          onChapterChange={(idx) => soundEngine.playAboutNode(idx)}
        />

        <ContactFinale
          t={t}
          motionEnabled={motionEnabled}
          onOpenContact={() => {
            soundEngine.playOpen();
            setContactScope('');
            setContactChannel('Email');
            setContactOpen(true);
          }}
          onOpenContactChannel={(channelName) => {
            soundEngine.playOpen();
            setContactScope('');
            setContactChannel(channelName);
            setContactOpen(true);
          }}
          onCopyEmail={() => soundEngine.playTick(760)}
          onReplayIntro={handleReplayIntro}
          onToggleMotion={() => setMotionEnabled((m) => !m)}
          onOpenLegal={() => {
            soundEngine.playTick(620);
            setLegalOpen(true);
          }}
        />
      </main>

      <FixedDocks
        t={t}
        lang={lang}
        soundOn={soundOn}
        soundBlocked={soundOn && audioSuspended}
        hideDock={gateOpen && !gateTuned}
        hideFab={gateOpen || atContact || viewMode === 'full'}
        hideSideTab={gateOpen}
        atContact={atContact}
        onSetLang={(l) => {
          setLang(l);
          soundEngine.playTick(660);
        }}
        onToggleSound={handleToggleSound}
        onOpenContact={() => {
          soundEngine.playOpen();
          setContactScope('');
          setContactChannel('Email');
          setContactOpen(true);
        }}
        onScrollToContact={() => handleScrollTo('contact')}
        onScrollToTop={() => handleScrollTo('top')}
      />

      <ProjectLightbox
        t={t}
        items={localizedProjects}
        project={selectedProject}
        onClose={() => {
          soundEngine.playClose();
          setSelectedProjectId(null);
        }}
        onSelectProject={(item) => setSelectedProjectId(item.id)}
        onInquireProject={(item) => {
          soundEngine.playOpen();
          setSelectedProjectId(null);
          setContactScope(`${item.title} (${item.category})`);
          setContactChannel('Email');
          setContactOpen(true);
        }}
      />

      <ContactModal
        t={t}
        open={contactOpen}
        defaultScope={contactScope}
        defaultChannel={contactChannel}
        onTick={() => soundEngine.playTick(680)}
        onSubmitSound={() => soundEngine.playOpen()}
        onClose={() => {
          soundEngine.playClose();
          setContactOpen(false);
        }}
      />

      <LegalModal open={legalOpen} lang={lang} onClose={() => setLegalOpen(false)} />
    </>
  );
};

export default App;
