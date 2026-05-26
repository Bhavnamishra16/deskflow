/**
 * src/hooks/useTickets.js
 *
 * Central data hook for DeskFlow.
 * Manages tickets + stats, with optimistic updates and rollback.
 *
 * Renamed state variables:
 *   tickets       (was tickets)
 *   boardStats    (was stats)
 *   activeFilters (was filters)
 *   isFetching    (was loading)
 *   statsLoading  (was statsLoading)
 *   fetchError    (was error)
 */
import { useState, useCallback, useEffect, useRef } from 'react';
import {
  fetchTickets,
  fetchStats,
  createTicket as apiCreate,
  updateTicket as apiUpdate,
  deleteTicket as apiDelete,
} from '../api/tickets';

export function useTickets() {
  const [tickets,       setTickets]      = useState([]);
  const [boardStats,    setBoardStats]   = useState(null);
  const [activeFilters, setActiveFilters] = useState({ status: '', priority: '', breached: false });
  const [isFetching,    setIsFetching]   = useState(false);
  const [statsLoading,  setStatsLoading] = useState(false);
  const [fetchError,    setFetchError]   = useState(null);

  const mounted = useRef(true);
  useEffect(() => () => { mounted.current = false; }, []);

  // ── Internal fetch helpers ─────────────────────────────────────────────────
  const reloadTickets = useCallback(async (filters) => {
    setIsFetching(true);
    setFetchError(null);
    try {
      const data = await fetchTickets(filters ?? activeFilters);
      if (mounted.current) setTickets(data);
    } catch (err) {
      if (mounted.current) setFetchError(err.message || 'Could not load tickets');
    } finally {
      if (mounted.current) setIsFetching(false);
    }
  }, [activeFilters]);

  const reloadStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const data = await fetchStats();
      if (mounted.current) setBoardStats(data);
    } catch { /* stats are non-critical */ } finally {
      if (mounted.current) setStatsLoading(false);
    }
  }, []);

  // ── Initial load ───────────────────────────────────────────────────────────
  useEffect(() => {
    reloadTickets(activeFilters);
    reloadStats();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Apply filters ──────────────────────────────────────────────────────────
  const applyFilters = useCallback((nextFilters) => {
    setActiveFilters(nextFilters);
    reloadTickets(nextFilters);
    reloadStats();
  }, [reloadTickets, reloadStats]);

  // ── Create (optimistic) ────────────────────────────────────────────────────
  const createTicket = useCallback(async (payload) => {
    const tempId = `temp_${Date.now()}`;
    const stub = {
      _id: tempId,
      ...payload,
      status: 'open',
      createdAt: new Date().toISOString(),
      ageMinutes: 0,
      slaBreached: false,
      __optimistic: true,
    };
    setTickets((prev) => [stub, ...prev]);

    try {
      const saved = await apiCreate(payload);
      if (mounted.current) {
        setTickets((prev) => prev.map((t) => (t._id === tempId ? saved : t)));
        reloadStats();
      }
      return saved;
    } catch (err) {
      if (mounted.current) setTickets((prev) => prev.filter((t) => t._id !== tempId));
      throw err;
    }
  }, [reloadStats]);

  // ── Update (optimistic) ────────────────────────────────────────────────────
  const updateTicket = useCallback(async (id, payload) => {
    // Optimistic patch
    setTickets((prev) =>
      prev.map((t) => t._id === id ? { ...t, ...payload, __optimistic: true } : t)
    );

    try {
      const saved = await apiUpdate(id, payload);
      if (mounted.current) {
        setTickets((prev) => prev.map((t) => (t._id === id ? saved : t)));
        reloadStats();
      }
      return saved;
    } catch (err) {
      // Roll back to server state on failure
      if (mounted.current) await reloadTickets();
      throw err;
    }
  }, [reloadStats, reloadTickets]);

  // ── Delete (optimistic) ────────────────────────────────────────────────────
  const deleteTicket = useCallback(async (id) => {
    const removed = tickets.find((t) => t._id === id);
    setTickets((prev) => prev.filter((t) => t._id !== id));

    try {
      await apiDelete(id);
      if (mounted.current) reloadStats();
    } catch (err) {
      // Restore the card on failure
      if (mounted.current && removed) setTickets((prev) => [removed, ...prev]);
      throw err;
    }
  }, [tickets, reloadStats]);

  return {
    tickets,
    boardStats,
    activeFilters,
    isFetching,
    statsLoading,
    fetchError,
    reloadTickets,
    reloadStats,
    applyFilters,
    createTicket,
    updateTicket,
    deleteTicket,
  };
}
