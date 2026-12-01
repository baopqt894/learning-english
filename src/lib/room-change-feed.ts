type VersionedRoom = { _id: string; version: number };
type Subscriber<T> = { send(document: T | null): void; end(): void };
type Channel<T> = { version: number; readAfter: number; seats: Set<Subscriber<T>> };
type Version = { code: string; version: number };

// Local writes are delivered immediately. One short indexed read also covers
// rooms updated on other function instances, without holding a pool connection.
export function createRoomChangeFeed<T extends VersionedRoom>(
  readChanges: (versions: Version[]) => Promise<T[]>, intervalMs = 350, nextRead: (doc: T) => number = () => 0,
) {
  const rooms = new Map<string, Channel<T>>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let reading = false;

  function publish(code: string, doc: T | null) {
    const channel = rooms.get(code);
    if (!channel || (doc && doc.version <= channel.version)) return;
    if (doc) { channel.version = doc.version; channel.readAfter = nextRead(doc); }
    for (const seat of channel.seats) {
      try { seat.send(doc); } catch { seat.end(); }
    }
  }

  function schedule() {
    if (!rooms.size || timer || reading) return;
    timer = setTimeout(refresh, intervalMs);
  }

  async function refresh() {
    timer = undefined;
    reading = true;
    const snapshot = new Map(Array.from(rooms).filter(([,channel]) => channel.readAfter <= Date.now()));
    try {
      if (!snapshot.size) return;
      const versions = Array.from(snapshot, ([code, channel]) => ({code, version:channel.version}));
      for (const doc of await readChanges(versions)) {
        if (rooms.get(doc._id) === snapshot.get(doc._id)) publish(doc._id, doc);
      }
    } catch {
      // The authenticated seat heartbeat independently handles missing rooms and
      // connection failures. Keep the next refresh available after a transient error.
    } finally {
      reading = false;
      schedule();
    }
  }

  function subscribe(code: string, signal: AbortSignal, send: Subscriber<T>['send'], initial?: T) {
    if (signal.aborted) return;
    const channel = rooms.get(code) ?? { version: -1, readAfter: 0, seats: new Set<Subscriber<T>>() };
    const end = () => {
      signal.removeEventListener('abort', end);
      if (!channel.seats.delete(seat)) return;
      if (!channel.seats.size) rooms.delete(code);
      if (!rooms.size) { clearTimeout(timer); timer = undefined; }
    };
    const seat = { send, end };
    rooms.set(code, channel);
    channel.seats.add(seat);
    signal.addEventListener('abort', end, {once:true});
    if (initial) {
      if (initial.version > channel.version) publish(code, initial);
      else if (initial.version === channel.version) send(initial);
    }
    schedule();
  }
  return { subscribe, publish };
}
