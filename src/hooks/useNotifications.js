import { useEffect, useSyncExternalStore } from "react";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "../api/notificationApi";

/* Student / Hall Authority / Maintenance Staff -- sobar jonno ek hook.
   Module-level store, tai navbar badge ar notification page ek-i data dekhe.
   Jotokkhon kono component hook use kore, 30s por por auto-refresh hoy. */

const POLL_MS = 30000;
const EMPTY = { items: [], loading: false, loaded: false, error: null, token: null };

let state = EMPTY;
const listeners = new Set();
let timer = null;

function setState(patch) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

async function load() {
  const token = localStorage.getItem("token");
  if (!token) return;
  // onno user login korle ager user er notification jeno na dekhay
  if (state.token !== token) state = { ...EMPTY, token };

  setState({ loading: !state.loaded, error: null });
  try {
    const items = await getNotifications();
    if (localStorage.getItem("token") === token) setState({ items, loaded: true, loading: false });
  } catch (err) {
    setState({ error: err.message, loading: false });
  }
}

function subscribe(listener) {
  listeners.add(listener);
  if (listeners.size === 1) {
    load();
    timer = setInterval(load, POLL_MS);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      clearInterval(timer);
      timer = null;
    }
  };
}

const getSnapshot = () => state;

export default function useNotifications() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot);

  // Login/logout er por token change hole notun kore load
  useEffect(() => {
    if (state.token !== localStorage.getItem("token")) load();
  }, []);

  const markOneRead = async (id) => {
    if (state.items.find((n) => n.id === id)?.read) return;
    setState({ items: state.items.map((n) => (n.id === id ? { ...n, read: true } : n)) });
    try {
      await markNotificationRead(id);
    } catch {
      load();
    }
  };

  const markAllRead = async () => {
    setState({ items: state.items.map((n) => ({ ...n, read: true })) });
    try {
      await markAllNotificationsRead();
    } catch {
      load();
    }
  };

  return {
    notifications: snapshot.items,
    loading: snapshot.loading && !snapshot.loaded,
    error: snapshot.error,
    unreadCount: snapshot.items.filter((n) => !n.read).length,
    reload: load,
    markOneRead,
    markAllRead,
  };
}
