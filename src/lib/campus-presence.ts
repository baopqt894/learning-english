import { canWalkSegment, nearbyPeerDetour, restoreCampusPosition, type CampusPosition, type MapPoint } from './campus-map.ts';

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
  turns?: (MapPoint & { distance: number })[];
};

export function peerTravelFraction(path: PeerTravel, now: number) {
  return path.duration ? Math.max(0, Math.min(1, (now - path.started) / path.duration)) : 1;
}

/** Write into the caller's point so rendering a crowd allocates nothing per frame. */
export function samplePeerTravel(path: PeerTravel, fraction: number, out: MapPoint) {
  let fromX = path.fromX, fromZ = path.fromZ, start = 0;
  let x = path.x, z = path.z, end = path.distance;
  const distance = fraction * path.distance;
  if (path.turns) {
    for (const turn of path.turns) {
      if (distance <= turn.distance) {
        x = turn.x; z = turn.z; end = turn.distance;
        break;
      }
      fromX = turn.x; fromZ = turn.z; start = turn.distance;
    }
  }
  const t = end > start ? (distance - start) / (end - start) : 1;
  out.x = fromX + (x - fromX) * t;
  out.z = fromZ + (z - fromZ) * t;
  if (path.turns && fraction < 1) return Math.atan2(x-fromX,z-fromZ);
}

export function nextPeerTravel(previous: PeerTravel | undefined, x: number, z: number, now: number, changedRoom = false, gait?:CampusTravelGait): PeerTravel {
  const jump = previous && gait === 'run' ? Math.max(12, Math.min(20, (now-previous.started)*.009+1)) : 12;
  const stationary = (): PeerTravel => ({fromX:x, fromZ:z, x,z, started:now, duration:0, distance:0});
  if (!previous || changedRoom || Math.hypot(x - previous.x, z - previous.z) > jump) {
    return stationary();
  }
  if (previous.x === x && previous.z === z) return previous;
  const from = {x:0, z:0}, to = {x,z};
  samplePeerTravel(previous, peerTravelFraction(previous, now), from);
  const duration = Math.max(150, Math.min(1500, now - previous.started));
  const path: PeerTravel = {fromX:from.x, fromZ:from.z, x,z, started:now, duration, distance:Math.hypot(x-from.x,z-from.z)};
  if (canWalkSegment(from, to)) return path;
  const route = nearbyPeerDetour(from, to);
  if (!route.length) return stationary();
  const turns = [];
  let last = from, distance = 0;
  for (const point of route) {
    distance += Math.hypot(point.x-last.x, point.z-last.z);
    if (distance > jump) return stationary();
    turns.push({...point, distance});
    last = point;
  }
  return {...path, turns, distance};
}
