import React, { useEffect, useState } from 'react';
import type { I18nStrings } from '../data/i18n';
import { PROFILE } from '../data/projects';

interface ContactModalProps {
  t: I18nStrings;
  open: boolean;
  defaultScope: string;
  onClose: () => void;
}

export const ContactModal: React.FC<ContactModalProps> = ({ t, open, defaultScope, onClose }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [scope, setScope] = useState(defaultScope);
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (defaultScope) setScope(defaultScope);
  }, [defaultScope]);

  useEffect(() => {
    if (!open) return;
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

    const subj = encodeURIComponent(`[Portfolio] ${scope || 'Project Inquiry'} — ${name.trim()}`);
    const body = encodeURIComponent(`From: ${name.trim()} (${email.trim()})\nScope: ${scope}\n\n${message.trim()}`);
    setFeedback(t.contactSuccess);
    window.location.href = `mailto:${PROFILE.email}?subject=${subj}&body=${body}`;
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

        <form onSubmit={handleSubmit} noValidate>
          <div className="contact-field">
            <label htmlFor="c-name">{t.contactName}</label>
            <input id="c-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ahmad / Lukas" />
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
            <label htmlFor="c-msg">{t.contactMessage}</label>
            <textarea
              id="c-msg"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="..."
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
      </div>
    </div>
  );
};
