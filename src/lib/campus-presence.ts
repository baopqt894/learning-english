import { restoreCampusPosition, type CampusPosition } from './campus-map.ts';

export type CampusTravelGait = 'walk' | 'run';
export type CampusPresencePoint = CampusPosition & {gait?:CampusTravelGait};

export function restorePresencePoint(value: unknown): CampusPresencePoint | undefined {
  const point = restoreCampusPosition(value);
  if (!point) return;
  const gait = (value as Partial<CampusPresencePoint>).gait;
  return gait === 'walk' || gait === 'run' ? {...point,gait} : point;
}

export type CampusPeer = CampusPresencePoint & { id: string; name: string; avatar: number };
export const PRESENCE_TTL = 15_000;
export const PRESENCE_RADIUS = 45;
export const MAX_VISIBLE_PEERS = 12;

/** The remote avatar moves between reported campus positions without predicting past them. */
export type PeerTravel = {
  fromX: number; fromZ: number; x: number; z: number;
  started: number; duration: number; distance: number;
};

export function peerTravelFraction(path: PeerTravel, now: number) {
  return path.duration ? Math.max(0, Math.min(1, (now - path.started) / path.duration)) : 1;
}

export function nextPeerTravel(previous: PeerTravel | undefined, x: number, z: number, now: number, changedRoom = false, gait?:CampusTravelGait): PeerTravel {
  const jump = previous && gait === 'run' ? Math.max(12, Math.min(20, (now-previous.started)*.009+1)) : 12;
  if (!previous || changedRoom || Math.hypot(x - previous.x, z - previous.z) > jump) {
    return {fromX:x, fromZ:z, x,z, started:now, duration:0, distance:0};
  }
  if (previous.x === x && previous.z === z) return previous;
  const fraction = peerTravelFraction(previous, now);
  const fromX = previous.fromX + fraction * (previous.x - previous.fromX);
  const fromZ = previous.fromZ + fraction * (previous.z - previous.fromZ);
  const duration = Math.max(150, Math.min(1500, now - previous.started));
  return {fromX, fromZ, x,z, started:now, duration, distance:Math.hypot(x-fromX,z-fromZ)};
}
