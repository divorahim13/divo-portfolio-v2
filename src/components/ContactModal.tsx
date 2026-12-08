import React, { useEffect, useState } from 'react';
import type { I18nStrings } from '../data/i18n';
import { PROFILE } from '../data/projects';

interface ContactModalProps {
  t: I18nStrings;
  open: boolean;
  defaultScope: string;
  onClose: () => void;
}

const SCOPE_PRESETS = ['SaaS MVP', 'POS & F&B', 'AI / Automation', '3D Web / Blender', 'Ausbildung'];
const BUDGET_PRESETS = ['$1k–$3k', '$3k–$8k', 'Retainer', 'Ausbildung'];

interface SubmittedBrief {
  name: string;
  email: string;
  scope: string;
  budget: string;
  message: string;
  mailtoUrl: string;
}

export const ContactModal: React.FC<ContactModalProps> = ({ t, open, defaultScope, onClose }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [scope, setScope] = useState(defaultScope);
  const [budget, setBudget] = useState(BUDGET_PRESETS[0]);
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState('');
  const [copied, setCopied] = useState(false);
  const [submitted, setSubmitted] = useState<SubmittedBrief | null>(null);

  useEffect(() => {
    if (defaultScope) setScope(defaultScope);
  }, [defaultScope]);

  useEffect(() => {
    if (!open) {
      setFeedback('');
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      setFeedback(t.contactErrRequired);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFeedback(t.contactErrEmail);
      return;
    }

    setFeedback('');
    const chosenScope = scope.trim() || 'General Project';
    const subj = encodeURIComponent(`[Portfolio] ${chosenScope} (${budget}) — ${name.trim()}`);
    const body = encodeURIComponent(
      `From: ${name.trim()} (${email.trim()})\nScope: ${chosenScope}\nBudget / Track: ${budget}\n\n${message.trim()}`
    );
    setSubmitted({
      name: name.trim(),
      email: email.trim(),
      scope: chosenScope,
      budget,
      message: message.trim(),
      mailtoUrl: `mailto:${PROFILE.email}?subject=${subj}&body=${body}`,
    });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setFeedback(PROFILE.email);
    }
  };

  const handleReset = () => {
    setSubmitted(null);
    setMessage('');
    setFeedback('');
  };

  return (
    <div
      className="viewer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={t.contactTitle}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="contact-dialog">
        <button type="button" className="viewer__close" onClick={onClose} aria-label={t.modalClose}>
          &times;
        </button>
        <h3 className="viewer__title" style={{ paddingRight: 36 }}>
          {t.contactTitle}
        </h3>
        <p style={{ marginTop: 6, fontSize: 13.5, color: 'var(--muted)' }}>{t.contactSubtitle}</p>

        {submitted ? (
          <div className="contact-sent-card">
            <div className="contact-sent-badge">
              <span className="finale__avail-dot" aria-hidden="true" />
              <strong>{t.contactDemoSentTitle}</strong>
            </div>
            <p className="contact-sent-body">{t.contactDemoSentBody}</p>
            <div className="contact-sent-summary">
              <div>
                <span>{t.contactName}</span>
                <strong>{submitted.name} ({submitted.email})</strong>
              </div>
              <div>
                <span>{t.contactScope}</span>
                <strong>{submitted.scope} · {submitted.budget}</strong>
              </div>
              <div>
                <span>{t.contactMessage}</span>
                <p>{submitted.message}</p>
              </div>
            </div>
            <div style={{ marginTop: 18, display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <a href={submitted.mailtoUrl} className="btn-orange">
                <span className="btn-orange__dot" aria-hidden="true" />
                <span>{t.contactOpenMailto} &#8599;</span>
              </a>
              <button
                type="button"
                className="viewer__arrow"
                style={{ width: 'auto', borderRadius: 999, padding: '0 16px', fontSize: 12.5, height: 42 }}
                onClick={handleReset}
              >
                {t.contactResetForm}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className="contact-field">
              <label>{t.contactQuickScope}</label>
              <div className="contact-chips">
                {SCOPE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`contact-chip${scope === preset ? ' is-active' : ''}`}
                    onClick={() => setScope(preset)}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="contact-row-2">
              <div className="contact-field">
                <label htmlFor="c-name">{t.contactName}</label>
                <input
                  id="c-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ahmad / Lukas"
                />
              </div>
              <div className="contact-field">
                <label htmlFor="c-email">{t.contactEmail}</label>
                <input
                  id="c-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                />
              </div>
            </div>

            <div className="contact-field">
              <label htmlFor="c-scope">{t.contactScope}</label>
              <input
                id="c-scope"
                type="text"
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                placeholder="AI CRM / SaaS MVP / 3D Product Web / Ausbildung"
              />
            </div>

            <div className="contact-field">
              <label>{t.contactBudgetLabel}</label>
              <div className="contact-chips">
                {BUDGET_PRESETS.map((b) => (
                  <button
                    key={b}
                    type="button"
                    className={`contact-chip${budget === b ? ' is-active' : ''}`}
                    onClick={() => setBudget(b)}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>

            <div className="contact-field">
              <label htmlFor="c-msg">{t.contactMessage}</label>
              <textarea
                id="c-msg"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share deliverables, target timeline, or tech requirements..."
              />
            </div>

            {feedback && <div className="contact-feedback">{feedback}</div>}

            <div style={{ marginTop: 18, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              <button type="submit" className="btn-orange">
                <span className="btn-orange__dot" aria-hidden="true" />
                <span>{t.contactSend}</span>
              </button>
              <button
                type="button"
                className="viewer__arrow"
                style={{ width: 'auto', borderRadius: 999, padding: '0 16px', fontSize: 12.5, height: 42 }}
                onClick={handleCopy}
              >
                {copied ? t.contactCopied : `${t.contactCopyEmail}: ${PROFILE.email}`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
