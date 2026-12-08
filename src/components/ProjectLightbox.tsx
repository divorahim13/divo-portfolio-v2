import React, { useEffect } from 'react';
import type { I18nStrings } from '../data/i18n';
import type { ProjectItem } from '../data/projects';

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
  const idx = project ? items.findIndex((p) => p.id === project.id) : -1;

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
          <img src={project.image} alt={project.title} />
          <span className="viewer__status">
            {project.status} · {project.year}
          </span>
        </div>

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
                  {s}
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
