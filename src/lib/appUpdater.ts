import {registerSW} from 'virtual:pwa-register';

const UPDATE_EVENT = 'rini-app-update-ready';

let swRegistration: ServiceWorkerRegistration | null = null;
let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
let initialVersion: string | null = null;
let initialized = false;
let checkInFlight = false;

async function fetchServerVersion(): Promise<string | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
  try {
    const res = await fetch(`/api/version?t=${Date.now()}`, {
      cache: 'no-store',
      headers: {'Cache-Control': 'no-cache'},
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {version?: string};
    return data?.version ? String(data.version) : null;
  } catch {
    return null;
  }
}

function notifyUpdateReady() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT));
  }
}

export async function applyAppUpdate(): Promise<void> {
  try {
    if (updateSWFn) {
      await updateSWFn(true);
    }
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.includes('workbox') || k.includes('app-pages') || k.includes('precache'))
          .map((k) => caches.delete(k))
      );
    }
  } catch {
    // Fallback to direct reload below
  }
  window.location.reload();
}

export async function checkForAppUpdate(): Promise<'updated' | 'up-to-date' | 'offline'> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return 'offline';
  }
  if (checkInFlight) return 'up-to-date';
  checkInFlight = true;

  try {
    if (swRegistration) {
      await swRegistration.update().catch(() => undefined);
      if (swRegistration.waiting) {
        notifyUpdateReady();
        return 'updated';
      }
    }

    const latestVersion = await fetchServerVersion();
    if (latestVersion) {
      if (!initialVersion) {
        initialVersion = latestVersion;
      } else if (latestVersion !== initialVersion) {
        notifyUpdateReady();
        return 'updated';
      }
    }

    return 'up-to-date';
  } finally {
    checkInFlight = false;
  }
}

export function onAppUpdateReady(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(UPDATE_EVENT, listener);
  return () => window.removeEventListener(UPDATE_EVENT, listener);
}

export function initAppUpdater(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  void fetchServerVersion().then((v) => {
    if (v && !initialVersion) {
      initialVersion = v;
    }
  });

  if ('serviceWorker' in navigator) {
    let reloadingForController = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloadingForController) return;
      reloadingForController = true;
      notifyUpdateReady();
    });

    updateSWFn = registerSW({
      immediate: true,
      onNeedRefresh() {
        notifyUpdateReady();
      },
      onRegisteredSW(_swUrl, registration) {
        if (!registration) return;
        swRegistration = registration;

        setTimeout(() => {
          void checkForAppUpdate();
        }, 1500);

        setInterval(() => {
          if (document.visibilityState === 'visible') {
            void checkForAppUpdate();
          }
        }, 10 * 60 * 1000);
      },
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      void checkForAppUpdate();
    }
  });

  window.addEventListener('online', () => {
    void checkForAppUpdate();
  });
}
