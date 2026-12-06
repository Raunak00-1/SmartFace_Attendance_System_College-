import { API_URL } from '../config';

// Render ka free server so jata hai. App khulte hi use jaga do,
// taaki jab tak user email/password type kare, server ready ho jaye.
export function wakeBackend() {
  try {
    fetch(`${API_URL}/api/health`, { cache: 'no-store' }).catch(() => {});
  } catch {
    /* ignore */
  }
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
