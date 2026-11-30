import { useEffect, useSyncExternalStore } from "react";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "../api/adminApi";

let state = { items: [], loading: false, loaded: false, error: null };
const listeners = new Set();

function setState(patch) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getSnapshot = () => state;

async function load() {
  setState({ loading: true, error: null });
  try {
    const items = await getNotifications();
    setState({ items, loaded: true, loading: false });
  } catch (err) {
    setState({ error: err.message, loading: false });
  }
}

export default function useAdminNotifications() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot);

  useEffect(() => {
    if (!state.loaded && !state.loading) load();
  }, []);

  const markOneRead = async (id) => {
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