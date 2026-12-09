import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { Header } from './components/Header';
import { FixedDocks } from './components/FixedDocks';
import { HeroVault } from './components/HeroVault';
import { HeroWorkFlock, type ScreenRect } from './components/HeroWorkFlock';
import { FullArchive } from './components/FullArchive';
import { WorkSection } from './components/WorkSection';
import { AboutTimeline } from './components/AboutTimeline';
import { ContactFinale } from './components/ContactFinale';
import { ProjectLightbox } from './components/ProjectLightbox';
import { ContactModal } from './components/ContactModal';

export const App: React.FC = () => {
  const skipGate =
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('skip') === '1';

  const [gateOpen, setGateOpen] = useState(!skipGate);
  const [gateTuned, setGateTuned] = useState(skipGate);
  const [flockActive, setFlockActive] = useState(false);
  const [viewMode, setViewMode] = useState<'featured' | 'full'>('featured');
  const [activeReel, setActiveReel] = useState(0);
  const [lang, setLang] = useState<Lang>('en');
  const [soundOn, setSoundOn] = useState(false);
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactScope, setContactScope] = useState('');
  const [pastHero, setPastHero] = useState(false);
  const [atContact, setAtContact] = useState(false);
  const [workFlockDone, setWorkFlockDone] = useState(false);

  const heroWorkProgressRef = useRef(0);
  const heroCardRectRef = useRef<ScreenRect | null>(null);
  const workFrameRectRef = useRef<ScreenRect | null>(null);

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

  const gateRenders = useMemo(() => {
    const out: string[] = [];
    const src = DARK_GATE_IMAGES.length > 0 ? DARK_GATE_IMAGES : ['./renders/showreel_hero.png'];
    for (let i = 0; i < 12; i++) {
      out.push(src[i % src.length]);
    }
    return out;
  }, []);

  // Lock page scroll while IntroGate is open so no background scrollbar renders
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    if (gateOpen) {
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
  }, [gateOpen]);

  // Track scroll position to clean up fixed header & floating contact CTA on inner sections
  useEffect(() => {
    const updateScrollState = () => {
      const workEl = document.getElementById('work');
      if (workEl && viewMode === 'featured') {
        setPastHero(workEl.getBoundingClientRect().top <= 40);
      } else {
        setPastHero(window.scrollY > window.innerHeight * 0.52);
      }
      const contactEl = document.getElementById('contact');
      if (contactEl) {
        const rect = contactEl.getBoundingClientRect();
        setAtContact(rect.top < window.innerHeight * 0.62);
      } else {
        setAtContact(false);
      }
    };
    window.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState, { passive: true });
    updateScrollState();
    return () => {
      window.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
    };
  }, [viewMode]);

  const handleEnterGate = () => {
    setGateOpen(false);
    if (motionEnabled) setFlockActive(true);
    soundEngine.playTuneIn();
  };

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    soundEngine.setEnabled(next);
    if (next) soundEngine.playTick(720);
  };

  const handleSetViewMode = (mode: 'featured' | 'full') => {
    setViewMode(mode);
    soundEngine.playTick(540);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenProject = (item: ProjectItem) => {
    soundEngine.playOpen();
    setSelectedProjectId(item.id);
  };

  const handleScrollTo = (id: string) => {
    soundEngine.playTick(500);
    if (id === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleReplayIntro = () => {
    window.scrollTo({ top: 0, behavior: 'auto' });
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
          renders={gateRenders}
          motionEnabled={motionEnabled}
          onTuneReady={() => setGateTuned(true)}
          onEnter={handleEnterGate}
        />
      )}

      <FlockTransition active={flockActive} onDone={() => setFlockActive(false)} />

      <HeroWorkFlock
        active={viewMode === 'featured' && !gateOpen}
        motionEnabled={motionEnabled}
        sourceImage={lastHeroImage}
        targetImage={firstWorkImage}
        progressRef={heroWorkProgressRef}
        srcRectRef={heroCardRectRef}
        dstRectRef={workFrameRectRef}
        onFlockDoneChange={setWorkFlockDone}
      />

      <Header
        t={t}
        viewMode={viewMode}
        hidden={gateOpen}
        compact={pastHero || viewMode === 'full'}
        onSetViewMode={handleSetViewMode}
        onScrollTo={handleScrollTo}
      />

      <main>
        {viewMode === 'featured' ? (
          <HeroVault
            reels={localizedFeatured}
            activeIndex={activeReel}
            motionEnabled={motionEnabled}
            transitionProgressRef={heroWorkProgressRef}
            lastCardRectRef={heroCardRectRef}
            onSelectIndex={(idx) => {
              setActiveReel(idx);
              soundEngine.playTick(620 + idx * 45);
            }}
            onOpenProject={handleOpenProject}
          />
        ) : (
          <FullArchive
            t={t}
            items={localizedProjects}
            onOpenProject={handleOpenProject}
            onTick={() => soundEngine.playTick(690)}
          />
        )}

        <WorkSection
          t={t}
          services={localizedServices}
          projects={localizedProjects}
          motionEnabled={motionEnabled}
          hasHeroAbove={viewMode === 'featured'}
          flockDone={workFlockDone}
          transitionProgressRef={heroWorkProgressRef}
          frameRectRef={workFrameRectRef}
          onOpenProject={handleOpenProject}
          onTick={() => soundEngine.playTick(580)}
        />

        <AboutTimeline
          t={t}
          chapters={localizedChapters}
          showcaseProjects={localizedFeatured.slice(0, 6)}
          motionEnabled={motionEnabled}
          onOpenProject={handleOpenProject}
        />

        <ContactFinale
          t={t}
          motionEnabled={motionEnabled}
          onOpenContact={() => {
            setContactScope('');
            setContactOpen(true);
          }}
          onOpenContactChannel={(channelScope) => {
            setContactScope(channelScope);
            setContactOpen(true);
          }}
          onReplayIntro={handleReplayIntro}
          onToggleMotion={() => setMotionEnabled((m) => !m)}
        />
      </main>

      <FixedDocks
        t={t}
        lang={lang}
        soundOn={soundOn}
        hideDock={gateOpen && !gateTuned}
        hideFab={gateOpen || atContact || viewMode === 'full'}
        onSetLang={(l) => {
          setLang(l);
          soundEngine.playTick(660);
        }}
        onToggleSound={handleToggleSound}
        onOpenContact={() => {
          setContactScope('');
          setContactOpen(true);
        }}
        onScrollToContact={() => handleScrollTo('contact')}
      />

      <ProjectLightbox
        t={t}
        items={localizedProjects}
        project={selectedProject}
        onClose={() => setSelectedProjectId(null)}
        onSelectProject={(item) => setSelectedProjectId(item.id)}
        onInquireProject={(item) => {
          setSelectedProjectId(null);
          setContactScope(`${item.title} (${item.category})`);
          setContactOpen(true);
        }}
      />

      <ContactModal
        t={t}
        open={contactOpen}
        defaultScope={contactScope}
        onClose={() => setContactOpen(false)}
      />
    </>
  );
};

export default App;
