import React, { useMemo, useState } from 'react';
import { TRANSLATIONS, type Lang } from './data/i18n';
import { FEATURED_REELS, PROJECTS, SERVICES, TIMELINE_CHAPTERS, type ProjectItem } from './data/projects';
import { soundEngine } from './utils/audio';
import { CustomCursor } from './components/CustomCursor';
import { IntroGate } from './components/IntroGate';
import { FlockTransition } from './components/FlockTransition';
import { Header } from './components/Header';
import { FixedDocks } from './components/FixedDocks';
import { HeroVault } from './components/HeroVault';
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
  const [flockActive, setFlockActive] = useState(false);
  const [viewMode, setViewMode] = useState<'featured' | 'full'>('featured');
  const [activeReel, setActiveReel] = useState(0);
  const [lang, setLang] = useState<Lang>('en');
  const [soundOn, setSoundOn] = useState(false);
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactScope, setContactScope] = useState('');

  const t = TRANSLATIONS[lang];

  const gateRenders = useMemo(
    () => [
      './renders/showreel_hero.png',
      './renders/div_lang.png',
      './renders/deutschpintar_cards.png',
      './renders/bg_remover.png',
      './renders/cafe_pos.png',
      './renders/lintas_dl.png',
      './renders/nusaforge.png',
      './renders/ronda_bareng.png',
      './renders/client_web.png',
      './renders/commerce_3d.png',
      './renders/deutschpintar_arch.png',
      './renders/deutschpintar_quiz.png',
    ],
    []
  );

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
    setSelectedProject(item);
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
    setGateOpen(true);
  };

  return (
    <>
      <CustomCursor enabled={motionEnabled} />

      {gateOpen && (
        <IntroGate
          tuneInLabel={t.gateTuneIn}
          hintLabel={t.gateHint}
          renders={gateRenders}
          motionEnabled={motionEnabled}
          onEnter={handleEnterGate}
        />
      )}

      <FlockTransition active={flockActive} onDone={() => setFlockActive(false)} />

      <Header t={t} viewMode={viewMode} onSetViewMode={handleSetViewMode} onScrollTo={handleScrollTo} />

      <main>
        {viewMode === 'featured' ? (
          <HeroVault
            reels={FEATURED_REELS}
            activeIndex={activeReel}
            motionEnabled={motionEnabled}
            onSelectIndex={(idx) => {
              setActiveReel(idx);
              soundEngine.playTick(620 + idx * 45);
            }}
            onOpenProject={handleOpenProject}
          />
        ) : (
          <FullArchive
            t={t}
            items={PROJECTS}
            onOpenProject={handleOpenProject}
            onTick={() => soundEngine.playTick(690)}
          />
        )}

        <WorkSection
          t={t}
          services={SERVICES}
          projects={PROJECTS}
          motionEnabled={motionEnabled}
          onOpenProject={handleOpenProject}
          onTick={() => soundEngine.playTick(580)}
        />

        <AboutTimeline
          t={t}
          chapters={TIMELINE_CHAPTERS}
          showcaseProjects={PROJECTS.slice(0, 6)}
          onOpenProject={handleOpenProject}
        />

        <ContactFinale
          t={t}
          motionEnabled={motionEnabled}
          onOpenContact={() => {
            setContactScope('');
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
        items={PROJECTS}
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
        onSelectProject={(item) => setSelectedProject(item)}
        onInquireProject={(item) => {
          setSelectedProject(null);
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
