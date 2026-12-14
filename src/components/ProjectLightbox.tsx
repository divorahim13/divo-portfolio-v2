import React, { useEffect, useState } from 'react';
import type { I18nStrings } from '../data/i18n';
import type { ProjectItem } from '../data/projects';
import { TechIcon } from './TechIcon';

interface ProjectLightboxProps {
  t: I18nStrings;
  items: ProjectItem[];
  project: ProjectItem | null;
  onClose: () => void;
  onSelectProject: (item: ProjectItem) => void;
  onInquireProject: (item: ProjectItem) => void;
}

export const ProjectLightbox: React.FC<ProjectLightboxProps> = ({
  t,
  items,
  project,
  onClose,
  onSelectProject,
  onInquireProject,
}) => {
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const idx = project ? items.findIndex((p) => p.id === project.id) : -1;

  useEffect(() => {
    setActiveImgIdx(0);
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && items.length > 0) {
        onSelectProject(items[(idx + 1) % items.length]);
      }
      if (e.key === 'ArrowLeft' && items.length > 0) {
        onSelectProject(items[(idx - 1 + items.length) % items.length]);
      }
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [project, idx, items, onClose, onSelectProject]);

  if (!project) return null;

  const prevItem = items[(idx - 1 + items.length) % items.length];
  const nextItem = items[(idx + 1) % items.length];
  const gallery = project.gallery && project.gallery.length > 0 ? project.gallery : [project.image];
  const activeImg = gallery[activeImgIdx] ?? project.image;

  return (
    <div
      className="viewer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={project.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="viewer">
        <button type="button" className="viewer__close" onClick={onClose} aria-label={t.modalClose}>
          &times;
        </button>

        <div className="viewer__media">
          <img src={activeImg} alt={project.title} />
          <span className="viewer__status">
            {project.status} · {project.year}
          </span>
        </div>

        {gallery.length > 1 && (
          <div className="viewer__thumbs" role="group" aria-label={t.modalGalleryLabel}>
            {gallery.map((src, gIdx) => (
              <button
                key={`${src}-${gIdx}`}
                type="button"
                className={`viewer__thumb${gIdx === activeImgIdx ? ' is-active' : ''}`}
                onClick={() => setActiveImgIdx(gIdx)}
                aria-label={`${project.title} preview ${gIdx + 1}`}
              >
                <img src={src} alt={`${project.title} frame ${gIdx + 1}`} />
              </button>
            ))}
          </div>
        )}

        <div className="viewer__head">
          <div className="viewer__title-meta">
            <span className="viewer__idx">
              {String(idx + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
            </span>
            <h3 className="viewer__title">{project.title}</h3>
            <span className="viewer__cat">
              {project.category} · {project.year}
            </span>
          </div>

          <div className="viewer__arrows-wrap">
            <span className="viewer__key-hint">{t.modalKeyHint}</span>
            <div className="viewer__arrows">
              <button
                type="button"
                className="viewer__arrow"
                onClick={() => onSelectProject(prevItem)}
                aria-label="Previous project"
              >
                &#8249;
              </button>
              <button
                type="button"
                className="viewer__arrow"
                onClick={() => onSelectProject(nextItem)}
                aria-label="Next project"
              >
                &#8250;
              </button>
            </div>
          </div>
        </div>

        <div className="viewer__meta-strip">
          <div>
            <span>{t.modalClientLabel}</span>
            <strong>{project.client}</strong>
          </div>
          <div>
            <span>{t.modalRoleLabel}</span>
            <strong>{project.role}</strong>
          </div>
          <div>
            <span>{t.modalDurationLabel}</span>
            <strong>{project.duration}</strong>
          </div>
        </div>

        {project.kpis && project.kpis.length > 0 && (
          <div className="viewer__kpis" aria-label={t.modalMetricsTitle}>
            {project.kpis.map((kpi) => (
              <div key={kpi.label} className="viewer__kpi">
                <strong>{kpi.value}</strong>
                <span>{kpi.label}</span>
              </div>
            ))}
          </div>
        )}

        <div className="viewer__grid">
          <div className="viewer__box">
            <h4>{t.modalArchTitle}</h4>
            <p>{project.summary}</p>
            <p style={{ marginTop: 10, color: 'var(--muted)' }}>{project.architecture}</p>
            <ul className="viewer__bullets">
              {project.highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </div>

          <div className="viewer__box">
            <h4>{t.modalStackTitle}</h4>
            <div className="viewer__tags">
              {project.stack.map((s) => (
                <span key={s} className="viewer__tag">
                  <TechIcon name={s} size={15} />
                  <span>{s}</span>
                </span>
              ))}
            </div>

            <div className="viewer__links">
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-orange"
                  style={{ height: 38 }}
                >
                  <span>{t.modalVisitSite} &#8599;</span>
                </a>
              )}
              {project.githubUrl && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="viewer__arrow"
                  style={{ width: 'auto', borderRadius: 999, padding: '0 16px', fontSize: 13 }}
                >
                  {t.modalViewGithub} &#8599;
                </a>
              )}
              <button
                type="button"
                className="viewer__arrow"
                style={{ width: 'auto', borderRadius: 999, padding: '0 16px', fontSize: 13 }}
                onClick={() => onInquireProject(project)}
              >
                {t.modalDiscussProject}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
