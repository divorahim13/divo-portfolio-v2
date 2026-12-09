import React, { useEffect, useState } from 'react';
import type { I18nStrings } from '../data/i18n';
import { PROFILE } from '../data/projects';

interface ContactModalProps {
  t: I18nStrings;
  open: boolean;
  defaultScope: string;
  defaultChannel?: string;
  onTick?: () => void;
  onSubmitSound?: () => void;
  onClose: () => void;
}

const SCOPE_PRESETS = ['SaaS MVP', 'POS & F&B', 'AI / Automation', '3D Web / Blender', 'Ausbildung'];
const BUDGET_PRESETS = ['$1k–$3k', '$3k–$8k', 'Retainer', 'Ausbildung'];
const CHANNEL_PRESETS = ['Email', 'WhatsApp', 'Telegram', 'LinkedIn', 'Upwork'];
const DRAFT_KEY = 'divo_portfolio_contact_draft_v1';

interface SubmittedBrief {
  name: string;
  email: string;
  scope: string;
  budget: string;
  channel: string;
  message: string;
  formattedText: string;
  mailtoUrl: string;
  gmailUrl: string;
}

export const ContactModal: React.FC<ContactModalProps> = ({
  t,
  open,
  defaultScope,
  defaultChannel = 'Email',
  onTick,
  onSubmitSound,
  onClose,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [scope, setScope] = useState(defaultScope);
  const [budget, setBudget] = useState(BUDGET_PRESETS[0]);
  const [channel, setChannel] = useState(defaultChannel || 'Email');
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [submitted, setSubmitted] = useState<SubmittedBrief | null>(null);

  // Restore saved draft once on mount
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const d = JSON.parse(raw) as Partial<{
        name: string;
        email: string;
        scope: string;
        budget: string;
        channel: string;
        message: string;
      }>;
      if (d.name) setName(d.name);
      if (d.email) setEmail(d.email);
      if (d.scope && !defaultScope) setScope(d.scope);
      if (d.budget) setBudget(d.budget);
      if (d.channel && !defaultChannel) setChannel(d.channel);
      if (d.message) setMessage(d.message);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (defaultScope) {
      setScope(defaultScope);
      setSubmitted(null);
    }
  }, [defaultScope]);

  useEffect(() => {
    if (defaultChannel) {
      setChannel(defaultChannel);
      setSubmitted(null);
    }
  }, [defaultChannel]);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ name, email, scope, budget, channel, message })
      );
    } catch {
      // ignore
    }
  }, [name, email, scope, budget, channel, message]);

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
    onSubmitSound?.();
    const chosenScope = scope.trim() || 'General Project';
    const rawSubj = `[Portfolio] ${chosenScope} (${budget}) — ${name.trim()}`;
    const rawBody =
      `Name: ${name.trim()}\n` +
      `Email: ${email.trim()}\n` +
      `Reply via: ${channel}\n` +
      `Scope: ${chosenScope}\n` +
      `Budget / Track: ${budget}\n\n` +
      `Brief:\n${message.trim()}`;

    const subjEnc = encodeURIComponent(rawSubj);
    const bodyEnc = encodeURIComponent(rawBody);

    setSubmitted({
      name: name.trim(),
      email: email.trim(),
      scope: chosenScope,
      budget,
      channel,
      message: message.trim(),
      formattedText: `${rawSubj}\n\n${rawBody}`,
      mailtoUrl: `mailto:${PROFILE.email}?subject=${subjEnc}&body=${bodyEnc}`,
      gmailUrl: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(PROFILE.email)}&su=${subjEnc}&body=${bodyEnc}`,
    });
  };

  const handleCopyEmail = async () => {
    onTick?.();
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      setFeedback(PROFILE.email);
    }
  };

  const handleCopyBrief = async () => {
    if (!submitted) return;
    onTick?.();
    try {
      await navigator.clipboard.writeText(submitted.formattedText);
      setCopiedBrief(true);
      window.setTimeout(() => setCopiedBrief(false), 2400);
    } catch {
      setFeedback(PROFILE.email);
    }
  };

  const handleReset = () => {
    onTick?.();
    setSubmitted(null);
    setMessage('');
    setFeedback('');
    try {
      window.sessionStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignore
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
                <span>{t.contactScope} · {t.contactChannelLabel}</span>
                <strong>{submitted.scope} · {submitted.budget} · {submitted.channel}</strong>
              </div>
              <div>
                <span>{t.contactMessage}</span>
                <p>{submitted.message}</p>
              </div>
            </div>
            <div className="contact-sent-actions">
              <a
                href={submitted.gmailUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-orange"
              >
                <span className="btn-orange__dot" aria-hidden="true" />
                <span>{t.contactOpenGmail} &#8599;</span>
              </a>
              <a href={submitted.mailtoUrl} className="contact-ghost-btn">
                {t.contactOpenMailto} &#8599;
              </a>
              <button type="button" className="contact-ghost-btn" onClick={handleCopyBrief}>
                {copiedBrief ? `✓ ${t.contactBriefCopied}` : t.contactCopyBrief}
              </button>
              <button type="button" className="contact-ghost-btn" onClick={handleReset}>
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
                    onClick={() => {
                      onTick?.();
                      setScope(preset);
                    }}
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
                  placeholder={t.contactPlaceholderName}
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
                placeholder={t.contactPlaceholderScope}
              />
            </div>

            <div className="contact-row-2">
              <div className="contact-field">
                <label>{t.contactBudgetLabel}</label>
                <div className="contact-chips">
                  {BUDGET_PRESETS.map((b) => (
                    <button
                      key={b}
                      type="button"
                      className={`contact-chip${budget === b ? ' is-active' : ''}`}
                      onClick={() => {
                        onTick?.();
                        setBudget(b);
                      }}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>

              <div className="contact-field">
                <label>{t.contactChannelLabel}</label>
                <div className="contact-chips">
                  {CHANNEL_PRESETS.map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      className={`contact-chip${channel === ch ? ' is-active' : ''}`}
                      onClick={() => {
                        onTick?.();
                        setChannel(ch);
                      }}
                    >
                      {ch}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="contact-field">
              <label htmlFor="c-msg">{t.contactMessage}</label>
              <textarea
                id="c-msg"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t.contactPlaceholderMsg}
              />
            </div>

            {feedback && <div className="contact-feedback">{feedback}</div>}

            <div style={{ marginTop: 18, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              <button type="submit" className="btn-orange">
                <span className="btn-orange__dot" aria-hidden="true" />
                <span>{t.contactSend}</span>
              </button>
              <button type="button" className="contact-ghost-btn" onClick={handleCopyEmail}>
                {copiedEmail ? `✓ ${t.contactCopied}` : `${t.contactCopyEmail}: ${PROFILE.email}`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
