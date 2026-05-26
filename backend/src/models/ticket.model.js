'use strict';

/**
 * FILE: src/models/ticket.model.js
 *
 * Mongoose schema for the Ticket collection.
 *
 * Fields:
 *   subject        String  required, 3–200 chars
 *   description    String  required, 10–5000 chars
 *   customerEmail  String  required, validated as email
 *   priority       Enum    low | medium | high | urgent  (default: medium)
 *   status         Enum    open | in_progress | resolved | closed  (default: open)
 *   resolvedAt     Date    null unless status === 'resolved' or 'closed'
 *   createdAt      Date    auto (timestamps: true)
 *   updatedAt      Date    auto (timestamps: true)
 *
 * Pre-save hook:
 *   - Sets resolvedAt = now  when status transitions TO 'resolved'
 *   - Clears resolvedAt      when status transitions AWAY from resolved/closed
 *     (e.g. resolved → in_progress steps back → resolvedAt must become null)
 */

const mongoose = require('mongoose');
const validator = require('validator');

// ─── Constants ─────────────────────────────────────────────────────────────────
const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
const STATUSES   = ['open', 'in_progress', 'resolved', 'closed'];

// ─── Schema ────────────────────────────────────────────────────────────────────
const ticketSchema = new mongoose.Schema(
  {
    subject: {
      type:      String,
      required:  [true, 'subject is required'],
      trim:      true,
      minlength: [3,   'subject must be at least 3 characters'],
      maxlength: [200, 'subject cannot exceed 200 characters'],
    },

    description: {
      type:      String,
      required:  [true, 'description is required'],
      trim:      true,
      minlength: [10,   'description must be at least 10 characters'],
      maxlength: [5000, 'description cannot exceed 5000 characters'],
    },

    customerEmail: {
      type:      String,
      required:  [true, 'customerEmail is required'],
      trim:      true,
      lowercase: true,
      validate: {
        validator: (v) => validator.isEmail(v),
        message:   (props) => `"${props.value}" is not a valid email address`,
      },
    },

    priority: {
      type:    String,
      enum: {
        values:  PRIORITIES,
        message: `priority must be one of: ${PRIORITIES.join(', ')}`,
      },
      default: 'medium',
    },

    status: {
      type:    String,
      enum: {
        values:  STATUSES,
        message: `status must be one of: ${STATUSES.join(', ')}`,
      },
      default: 'open',
    },

    resolvedAt: {
      type:    Date,
      default: null,
    },
  },
  {
    timestamps: true,           // adds createdAt + updatedAt automatically
    toJSON:     { virtuals: true },
    toObject:   { virtuals: true },
  }
);

// ─── Indexes ───────────────────────────────────────────────────────────────────
// Speeds up filter queries on status and priority; sorted list by creation date.
ticketSchema.index({ status: 1 });
ticketSchema.index({ priority: 1 });
ticketSchema.index({ createdAt: -1 });

// ─── Pre-save hook: manage resolvedAt ─────────────────────────────────────────
// This hook fires every time ticket.save() is called (including new documents).
// We only act when the `status` field has actually changed.
ticketSchema.pre('save', function (next) {
  // `this.isModified('status')` is true whenever the status field changed value
  if (!this.isModified('status')) return next();

  if (this.status === 'resolved') {
    // Ticket just moved to resolved → stamp resolvedAt if not already set
    if (!this.resolvedAt) {
      this.resolvedAt = new Date();
    }
  } else if (this.status !== 'closed') {
    // Ticket moved to open or in_progress → clear resolvedAt
    // (closed inherits resolvedAt from when it was resolved)
    this.resolvedAt = null;
  }
  // If status === 'closed' we do NOT touch resolvedAt — it stays from when it
  // was resolved. This preserves the original SLA measurement point.

  next();
});

// ─── Model ────────────────────────────────────────────────────────────────────
const Ticket = mongoose.model('Ticket', ticketSchema);

module.exports = { Ticket, PRIORITIES, STATUSES };
