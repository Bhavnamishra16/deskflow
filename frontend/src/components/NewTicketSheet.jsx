import React, { useState, useEffect, useRef } from 'react';
import { TICKET_PRIORITIES, labelForPriority } from '../utils/helpers';
import './NewTicketSheet.css';

/**
 * NewTicketSheet — a slide-in drawer from the right.
 * Renamed from CreateTicketModal; now uses a sidebar layout instead of a
 * centred overlay, which keeps the board visible for context while creating.
 *
 * Keyboard: Escape closes the sheet.
 */

const EMPTY_FORM = {
  subject:       '',
  description:   '',
  customerEmail: '',
  priority:      'medium',
};

export default function NewTicketSheet({ onClose, onCreate }) {
  const [fields, setFields]     = useState(EMPTY_FORM);
  const [fieldErrs, setFieldErrs] = useState({});
  const [serverErr, setServerErr] = useState('');
  const [saving, setSaving]     = useState(false);
  const firstRef = useRef(null);

  // Focus first input when sheet opens
  useEffect(() => { firstRef.current?.focus(); }, []);

  // Close on Escape
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose(); }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  function handleChange(e) {
    const { name, value } = e.target;
    setFields((prev) => ({ ...prev, [name]: value }));
    // Clear field-level error as the user types
    if (fieldErrs[name]) setFieldErrs((prev) => ({ ...prev, [name]: '' }));
  }

  function validate() {
    const errs = {};
    const { subject, description, customerEmail } = fields;

    if (!subject.trim() || subject.trim().length < 3)
      errs.subject = 'At least 3 characters required';
    if (!description.trim() || description.trim().length < 10)
      errs.description = 'At least 10 characters required';
    if (!customerEmail.trim())
      errs.customerEmail = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim()))
      errs.customerEmail = 'Enter a valid email address';

    return errs;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setFieldErrs(errs); return; }

    setSaving(true);
    setServerErr('');
    try {
      await onCreate({
        subject:       fields.subject.trim(),
        description:   fields.description.trim(),
        customerEmail: fields.customerEmail.trim().toLowerCase(),
        priority:      fields.priority,
      });
      onClose();
    } catch (err) {
      setServerErr(err.message || 'Failed to create ticket');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {/* Dim overlay — click to close */}
      <div
        className="sheet-overlay"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <aside
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-title"
      >
        <div className="sheet__header">
          <div className="sheet__title-wrap">
            <span className="sheet__title-accent" aria-hidden="true">✦</span>
            <h2 className="sheet__title" id="sheet-title">New Ticket</h2>
          </div>
          <button
            className="sheet__close"
            onClick={onClose}
            aria-label="Close drawer"
            id="sheet-close-btn"
          >
            ✕
          </button>
        </div>

        <form
          className="sheet__form"
          onSubmit={handleSubmit}
          noValidate
          id="new-ticket-form"
        >
          {serverErr && (
            <div className="sheet__server-err" role="alert">
              <span aria-hidden="true">⚠</span> {serverErr}
            </div>
          )}

          {/* Subject */}
          <div className="sheet__field">
            <label className="sheet__label" htmlFor="nt-subject">
              Subject <span aria-hidden="true" className="sheet__req">*</span>
            </label>
            <input
              ref={firstRef}
              id="nt-subject"
              name="subject"
              type="text"
              value={fields.subject}
              onChange={handleChange}
              placeholder="One-line summary of the issue"
              className={fieldErrs.subject ? 'sheet__input sheet__input--err' : 'sheet__input'}
              maxLength={200}
            />
            {fieldErrs.subject && (
              <span className="sheet__field-err" role="alert">{fieldErrs.subject}</span>
            )}
          </div>

          {/* Description */}
          <div className="sheet__field">
            <label className="sheet__label" htmlFor="nt-desc">
              Description <span aria-hidden="true" className="sheet__req">*</span>
            </label>
            <textarea
              id="nt-desc"
              name="description"
              rows={5}
              value={fields.description}
              onChange={handleChange}
              placeholder="What happened? Steps to reproduce, environment, impact…"
              className={fieldErrs.description ? 'sheet__input sheet__input--err' : 'sheet__input'}
              maxLength={5000}
            />
            {fieldErrs.description && (
              <span className="sheet__field-err" role="alert">{fieldErrs.description}</span>
            )}
          </div>

          {/* Email + Priority side by side */}
          <div className="sheet__row">
            <div className="sheet__field">
              <label className="sheet__label" htmlFor="nt-email">
                Customer Email <span aria-hidden="true" className="sheet__req">*</span>
              </label>
              <input
                id="nt-email"
                name="customerEmail"
                type="email"
                value={fields.customerEmail}
                onChange={handleChange}
                placeholder="customer@example.com"
                className={fieldErrs.customerEmail ? 'sheet__input sheet__input--err' : 'sheet__input'}
              />
              {fieldErrs.customerEmail && (
                <span className="sheet__field-err" role="alert">{fieldErrs.customerEmail}</span>
              )}
            </div>

            <div className="sheet__field sheet__field--narrow">
              <label className="sheet__label" htmlFor="nt-priority">Priority</label>
              <select
                id="nt-priority"
                name="priority"
                value={fields.priority}
                onChange={handleChange}
                className="sheet__input sheet__select"
              >
                {TICKET_PRIORITIES.map((p) => (
                  <option key={p} value={p}>{labelForPriority(p)}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Priority swatch hint */}
          <div className="sheet__priority-swatches" aria-hidden="true">
            {TICKET_PRIORITIES.map((p) => (
              <span
                key={p}
                className={`sheet__swatch sheet__swatch--${p}${fields.priority === p ? ' sheet__swatch--active' : ''}`}
                onClick={() => setFields((f) => ({ ...f, priority: p }))}
              >
                {labelForPriority(p)}
              </span>
            ))}
          </div>

          <div className="sheet__footer">
            <button
              type="button"
              className="sheet__btn sheet__btn--cancel"
              onClick={onClose}
              disabled={saving}
              id="nt-cancel"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="sheet__btn sheet__btn--submit"
              disabled={saving}
              id="nt-submit"
            >
              {saving
                ? <><span className="spin" aria-hidden="true" /> Creating…</>
                : <>✦ Create Ticket</>
              }
            </button>
          </div>
        </form>
      </aside>
    </>
  );
}
