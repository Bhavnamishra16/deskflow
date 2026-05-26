import React, { useState, useEffect, useCallback } from 'react';
import AppShell       from './components/AppShell';
import MetricsBar     from './components/MetricsBar';
import CommandBar     from './components/CommandBar';
import KanbanBoard    from './components/KanbanBoard';
import NewTicketSheet from './components/NewTicketSheet';
import ToastRack      from './components/ToastRack';
import { useTickets } from './hooks/useTickets';
import { useToast }   from './hooks/useToast';
import './styles/index.css';
import './styles/App.css';

export default function App() {
  const [sheetOpen, setSheetOpen] = useState(false);

  const {
    tickets,
    boardStats,
    activeFilters,
    isFetching,
    statsLoading,
    fetchError,
    applyFilters,
    createTicket,
    updateTicket,
    deleteTicket,
  } = useTickets();

  const { toasts, pushToast, dismissToast } = useToast();

  // ── Keyboard shortcut: N → open new ticket sheet ───────────────────────────
  useEffect(() => {
    function onKey(e) {
      // Ignore when typing in an input / textarea / select
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (['input', 'textarea', 'select'].includes(tag)) return;
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setSheetOpen(true);
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleCreate = useCallback(async (payload) => {
    try {
      await createTicket(payload);
      pushToast('Ticket created successfully', 'ok');
    } catch (err) {
      // Let the sheet display its own inline error; also surface a toast
      pushToast(err.message || 'Could not create ticket', 'bad');
      throw err;
    }
  }, [createTicket, pushToast]);

  const handleMove = useCallback(async (id, payload) => {
    try {
      await updateTicket(id, payload);
      if (payload.status) {
        pushToast(`Moved to ${payload.status.replace(/_/g, ' ')}`, 'ok', 2500);
      }
    } catch (err) {
      pushToast(err.message || 'Could not update ticket', 'bad');
      throw err;
    }
  }, [updateTicket, pushToast]);

  const handleRemove = useCallback(async (id) => {
    try {
      await deleteTicket(id);
      pushToast('Ticket removed', 'warn', 2500);
    } catch (err) {
      pushToast(err.message || 'Could not delete ticket', 'bad');
      throw err;
    }
  }, [deleteTicket, pushToast]);

  const handleDropError = useCallback((msg) => {
    pushToast(msg, 'warn');
  }, [pushToast]);

  return (
    <div className="dsk-app">
      <AppShell />

      <div className="dsk-content">
        <MetricsBar stats={boardStats} isLoading={statsLoading} />
        <CommandBar
          activeFilters={activeFilters}
          onApplyFilters={applyFilters}
          onNewTicket={() => setSheetOpen(true)}
        />
        <KanbanBoard
          tickets={tickets}
          isLoading={isFetching}
          fetchError={fetchError}
          onMove={handleMove}
          onRemove={handleRemove}
          onDropError={handleDropError}
        />
      </div>

      {sheetOpen && (
        <NewTicketSheet
          onClose={() => setSheetOpen(false)}
          onCreate={handleCreate}
        />
      )}

      <ToastRack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
