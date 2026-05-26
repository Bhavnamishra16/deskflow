import React, { useState } from 'react';
import { PRIORITIES } from '../utils/helpers';
import './CreateTicketModal.css';

const INITIAL = {
  subject: '',
  description: '',
  customerEmail: '',
  priority: 'medium',
};

export default function CreateTicketModal({ onClose, onCreate }) {
  const [form, setForm]     = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  function validate() {
    const errs = {};
    if (!form.subject.trim() || form.subject.trim().length < 3)
      errs.subject = 'Subject must be at least 3 characters';
    if (!form.description.trim() || form.description.trim().length < 10)
      errs.description = 'Description must be at least 10 characters';
    if (!form.customerEmail.trim())
      errs.customerEmail = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.customerEmail))
      errs.customerEmail = 'Enter a valid email address';
    return errs;
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setSubmitting(true);
    setServerError('');
    try {
      await onCreate({
        subject: form.subject.trim(),
        description: form.description.trim(),
        customerEmail: form.customerEmail.trim().toLowerCase(),
        priority: form.priority,
      });
      onClose();
    } catch (err) {
      setServerError(err.message || 'Failed to create ticket');
    } finally {
      setSubmitting(false);
    }
  }

  // Close on backdrop click
  function handleBackdrop(e) {
    if (e.target === e.currentTarget) onClose();
  }

  return (
    <div className="modal-backdrop" onClick={handleBackdrop} role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="modal fade-in">
        <div className="modal__header">
          <h2 className="modal__title" id="modal-title">Create Ticket</h2>
          <button className="modal__close" onClick={onClose} aria-label="Close modal" id="modal-close-btn">✕</button>
        </div>

        <form className="modal__form" onSubmit={handleSubmit} noValidate id="create-ticket-form">
          {serverError && (
            <div className="modal__server-error" role="alert">{serverError}</div>
          )}

          <div className="form-group">
            <label htmlFor="ticket-subject">Subject *</label>
            <input
              id="ticket-subject"
              name="subject"
              type="text"
              value={form.subject}
              onChange={handleChange}
              placeholder="Brief summary of the issue"
              className={errors.subject ? 'is-error' : ''}
              autoFocus
            />
            {errors.subject && <span className="form-error">{errors.subject}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="ticket-description">Description *</label>
            <textarea
              id="ticket-description"
              name="description"
              rows={4}
              value={form.description}
              onChange={handleChange}
              placeholder="Detailed description of the issue..."
              className={errors.description ? 'is-error' : ''}
            />
            {errors.description && <span className="form-error">{errors.description}</span>}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="ticket-email">Customer Email *</label>
              <input
                id="ticket-email"
                name="customerEmail"
                type="email"
                value={form.customerEmail}
                onChange={handleChange}
                placeholder="customer@example.com"
                className={errors.customerEmail ? 'is-error' : ''}
              />
              {errors.customerEmail && <span className="form-error">{errors.customerEmail}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="ticket-priority">Priority</label>
              <select
                id="ticket-priority"
                name="priority"
                value={form.priority}
                onChange={handleChange}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="modal__actions">
            <button
              type="button"
              className="modal__btn modal__btn--cancel"
              onClick={onClose}
              id="cancel-create-btn"
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="modal__btn modal__btn--submit"
              id="submit-create-btn"
              disabled={submitting}
            >
              {submitting
                ? <><span className="spinner" aria-hidden="true" /> Creating…</>
                : 'Create Ticket'
              }
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
