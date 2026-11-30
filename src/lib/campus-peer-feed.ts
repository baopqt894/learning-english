import { PRESENCE_TTL, type CampusPeer, type CampusPresencePoint } from './campus-presence';

export function watchCampusPeers(location: () => CampusPresencePoint | null, update: (peers: CampusPeer[]) => void) {
  let previous: CampusPresencePoint | null = null;
  let roster: CampusPeer[] = [];
  let away = false, disposed = false, timer = 0, expiry = 0, lastMovement = -Infinity;
  let pending: AbortController | undefined;
  update([]);

  async function poll() {
    if (disposed || pending) return;
    window.clearTimeout(timer);
    let delay = 1550, timeout: number | undefined;
    try {
      if (document.hidden) return;
      const point = location();
      if (!point && away) return;
      pending = new AbortController();
      const controller = pending;
      timeout = window.setTimeout(() => controller.abort(), 7000);
      const response = await fetch('/api/account', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({action:'presence',position:point}),
        signal: controller.signal,
      });
      if (!response.ok) throw Error('Presence unavailable');
      const {peers} = await response.json() as {peers:CampusPeer[]};
      if (disposed) return;
      const now = performance.now();
      if (point && previous && Math.hypot(point.x-previous.x,point.z-previous.z) > .05) lastMovement = now;
      let changed = peers.length !== roster.length;
      for (const peer of peers) {
        const old = roster.find(p => p.id === peer.id);
        if (!old || old.name !== peer.name || old.avatar !== peer.avatar || old.gait !== peer.gait || old.heading !== peer.heading || old.x !== peer.x || old.z !== peer.z) changed = true;
        if (old && Math.hypot(peer.x-old.x,peer.z-old.z) > .05) lastMovement = now;
      }
      if (changed) { roster = peers; update(peers); }
      window.clearTimeout(expiry);
      if (roster.length) expiry = window.setTimeout(() => { roster = []; update([]); }, PRESENCE_TTL);
      away = !point;
      previous = point;
      if (now-lastMovement < 1200) delay = 550;
    } catch {
      delay = 3000;
    } finally {
      window.clearTimeout(timeout);
      pending = undefined;
      if (!disposed) timer = window.setTimeout(poll,delay);
    }
  }

  timer = window.setTimeout(poll,0);
  document.addEventListener('visibilitychange',poll);
  return () => {
    disposed = true;
    pending?.abort();
    window.clearTimeout(timer);
    window.clearTimeout(expiry);
    document.removeEventListener('visibilitychange',poll);
  };
}
