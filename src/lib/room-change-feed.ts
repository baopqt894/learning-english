// All seats on a function instance share one change-stream cursor. An idle
// cursor can hold a MongoDB pool connection for the entire getMore interval.
type Cursor<T> = AsyncIterable<T> & { close(): Promise<void> };
type Subscription<T> = { send(event: T): void; end(error?: unknown): void };

export function createRoomChangeFeed<T>(open: () => Cursor<T>, roomCode: (event: T) => string) {
  const rooms = new Map<string, Set<Subscription<T>>>();
  let active: Cursor<T> | undefined;

  async function dispatch(cursor: Cursor<T>) {
    let failure: unknown;
    try {
      for await (const event of cursor) {
        if (cursor !== active) break;
        const seats = rooms.get(roomCode(event));
        if (!seats) continue;
        for (const seat of seats) {
          try { seat.send(event); } catch (error) { seat.end(error); }
        }
      }
    } catch (error) {
      failure = error;
    } finally {
      if (cursor === active) {
        active = undefined;
        for (const seats of rooms.values()) {
          for (const seat of seats) seat.end(failure ?? new Error('Room updates interrupted.'));
        }
      }
    }
  }

  return function subscribe(code: string, signal: AbortSignal, send: (event: T) => void) {
    if (signal.aborted) return Promise.resolve();
    return new Promise<void>((resolve, reject) => {
      const cursor = active ?? open();
      const seats = rooms.get(code) ?? new Set<Subscription<T>>();
      const abort = () => end();
      const end = (error?: unknown) => {
        if (!seats.delete(seat)) return;
        signal.removeEventListener('abort', abort);
        if (!seats.size) rooms.delete(code);
        if (!rooms.size && active === cursor) {
          active = undefined;
          void cursor.close().catch(() => {});
        }
        if (error === undefined) resolve();
        else reject(error);
      };
      const seat = { send, end };
      seats.add(seat);
      rooms.set(code, seats);
      signal.addEventListener('abort', abort, { once: true });
      if (!active) {
        active = cursor;
        void dispatch(cursor);
      }
    });
  };
}
