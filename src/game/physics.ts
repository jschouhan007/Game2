import * as THREE from 'three';
import { ColliderCircle } from '../types/game';

export interface GroundSample {
  groundY: number;
  slope: number; // positive when moving uphill along player forward vector
  isStair: boolean;
  isBridge: boolean;
  isPier: boolean;
  onSurface: boolean;
}

export interface WalkSurface {
  name: string;
  kind: 'bridge' | 'stairs' | 'ramp' | 'platform' | 'pier';
  sample: (x: number, z: number) => { y: number; gradX: number; gradZ: number } | null;
  clampInside?: (x: number, z: number) => { x: number; z: number } | null;
}

export interface WaterZone {
  cx: number;
  cz: number;
  radius: number;
  waterY: number;
}

export interface RiverZone {
  points: { x: number; z: number }[];
  halfWidth: number;
  waterY: number;
}

export interface WorldPhysics {
  surfaces: WalkSurface[];
  waterZones: WaterZone[];
  riverZones?: RiverZone[];
  terrainHeight?: (x: number, z: number) => number;
}

export function createEmptyPhysics(): WorldPhysics {
  return { surfaces: [], waterZones: [], riverZones: [] };
}

/**
 * Raised circular terrace or stone courtyard (e.g. cobble plaza at y = 0.08).
 */
export function createCylinderPlatformSurface(
  name: string,
  cx: number,
  cz: number,
  radius: number,
  yTop: number
): WalkSurface {
  return {
    name,
    kind: 'platform',
    sample(x, z) {
      const dx = x - cx;
      const dz = z - cz;
      if (dx * dx + dz * dz <= radius * radius) {
        return { y: yTop, gradX: 0, gradZ: 0 };
      }
      return null;
    },
  };
}

/**
 * Oriented rectangular ramp, staircase, or wooden pier.
 * Local Z runs from -length/2 (start, yStart) to +length/2 (end, yEnd).
 */
export function createBoxRampSurface(
  name: string,
  kind: 'stairs' | 'ramp' | 'pier',
  cx: number,
  cz: number,
  width: number,
  length: number,
  yaw: number,
  yStart: number,
  yEnd: number,
  clampSideRails = false
): WalkSurface {
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const halfW = width * 0.5;
  const halfL = length * 0.5;
  const dYdL = length > 0.001 ? (yEnd - yStart) / length : 0;
  // Direction of increasing local Z in world space is (sinY, cosY)
  const gradX = sinY * dYdL;
  const gradZ = cosY * dYdL;

  return {
    name,
    kind,
    sample(x, z) {
      const dx = x - cx;
      const dz = z - cz;
      // Rotate world offset into box local space
      const lx = dx * cosY - dz * sinY;
      const lz = dx * sinY + dz * cosY;
      if (Math.abs(lx) > halfW || Math.abs(lz) > halfL) return null;
      const t = (lz + halfL) / length;
      const y = yStart + t * (yEnd - yStart);
      return { y, gradX, gradZ };
    },
    clampInside: clampSideRails
      ? (x, z) => {
          const dx = x - cx;
          const dz = z - cz;
          const lx = dx * cosY - dz * sinY;
          const lz = dx * sinY + dz * cosY;
          if (Math.abs(lz) > halfL || Math.abs(lx) > halfW + 0.35) return null;
          const clampedLx = THREE.MathUtils.clamp(lx, -halfW + 0.25, halfW - 0.25);
          return {
            x: cx + clampedLx * cosY + lz * sinY,
            z: cz - clampedLx * sinY + lz * cosY,
          };
        }
      : undefined,
  };
}

/**
 * Arched sky-bridge rotated around origin (matches createDetailedStoneSkyBridge & addSkyBridge).
 * Local Z runs from startZ outward to startZ - spanLen.
 */
export function createRotatedBridgeSurface(
  name: string,
  angle: number,
  startZ: number,
  spanLen: number,
  halfWidth: number,
  heightFn: (t: number) => number,
  railMargin = 0.32
): WalkSurface {
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const clampedHalfW = Math.max(0.4, halfWidth - railMargin);
  const eps = 0.01;

  // World -> bridge local: inverse rotation around Y by angle
  const toLocal = (x: number, z: number) => ({
    lx: x * cosA - z * sinA,
    lz: x * sinA + z * cosA,
  });

  // Bridge local -> world
  const toWorld = (lx: number, lz: number) => ({
    x: lx * cosA + lz * sinA,
    z: -lx * sinA + lz * cosA,
  });

  return {
    name,
    kind: 'bridge',
    sample(x, z) {
      const { lx, lz } = toLocal(x, z);
      const t = (startZ - lz) / spanLen;
      if (t < -0.04 || t > 1.01) return null;
      if (Math.abs(lx) > halfWidth) return null;
      const tc = THREE.MathUtils.clamp(t, 0, 1);
      const y = heightFn(tc);
      const t0 = Math.max(0, tc - eps);
      const t1 = Math.min(1, tc + eps);
      // Local derivative dy/d(lz) = -(dy/dt)/spanLen
      const dYdLz = -(heightFn(t1) - heightFn(t0)) / ((t1 - t0) * spanLen);
      return {
        y,
        gradX: -sinA * dYdLz,
        gradZ: cosA * dYdLz,
      };
    },
    clampInside(x, z) {
      const { lx, lz } = toLocal(x, z);
      const t = (startZ - lz) / spanLen;
      if (t < 0 || t > 1.0 || Math.abs(lx) > halfWidth + 0.5) return null;
      const cLx = THREE.MathUtils.clamp(lx, -clampedHalfW, clampedHalfW);
      const cLz = THREE.MathUtils.clamp(lz, startZ - spanLen + 0.45, startZ);
      return toWorld(cLx, cLz);
    },
  };
}

/**
 * Curved sky-bridge following an exact THREE.CatmullRomCurve3 (matches Welcome Garden's sky-bridge).
 */
export function createCurvedBridgeSurface(
  name: string,
  curve: THREE.CatmullRomCurve3,
  halfWidth: number,
  yTopOffset = 0.21,
  samples = 40
): WalkSurface {
  const pts: THREE.Vector3[] = [];
  const tangents: THREE.Vector3[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    pts.push(curve.getPointAt(t));
    tangents.push(curve.getTangentAt(t));
  }

  const findNearest = (x: number, z: number) => {
    let bestIdx = 0;
    let bestD2 = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const dx = x - pts[i].x;
      const dz = z - pts[i].z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestIdx = i;
      }
    }
    const p = pts[bestIdx];
    const tg = tangents[bestIdx];
    const horizLen = Math.hypot(tg.x, tg.z) || 1;
    const tx = tg.x / horizLen;
    const tz = tg.z / horizLen;
    // Perpendicular vector in XZ plane
    const nx = -tz;
    const nz = tx;
    const dx = x - p.x;
    const dz = z - p.z;
    const along = dx * tx + dz * tz;
    const lateral = dx * nx + dz * nz;
    return { bestIdx, p, tg, tx, tz, nx, nz, along, lateral, dist: Math.sqrt(bestD2) };
  };

  const clampedHalfW = Math.max(0.5, halfWidth - 0.34);

  return {
    name,
    kind: 'bridge',
    sample(x, z) {
      const n = findNearest(x, z);
      if (Math.abs(n.lateral) > halfWidth) return null;
      if ((n.bestIdx === 0 && n.along < -0.5) || (n.bestIdx === samples && n.along > 0.5)) {
        return null;
      }
      const horizLen = Math.hypot(n.tg.x, n.tg.z) || 1;
      const dYdH = n.tg.y / horizLen;
      return {
        y: n.p.y + yTopOffset + n.along * dYdH,
        gradX: n.tx * dYdH,
        gradZ: n.tz * dYdH,
      };
    },
    clampInside(x, z) {
      const n = findNearest(x, z);
      if (Math.abs(n.lateral) > halfWidth + 0.65) return null;
      if ((n.bestIdx === 0 && n.along < 0) || (n.bestIdx === samples && n.along > 0.2)) {
        return null;
      }
      const cLat = THREE.MathUtils.clamp(n.lateral, -clampedHalfW, clampedHalfW);
      const cAlong = n.bestIdx === samples ? Math.min(n.along, 0) : n.along;
      return {
        x: n.p.x + n.tx * cAlong + n.nx * cLat,
        z: n.p.z + n.tz * cAlong + n.nz * cLat,
      };
    },
  };
}

/**
 * Computes exact ground height, slope along movement vector, and surface flags.
 */
export function sampleWorldGround(
  physics: WorldPhysics,
  x: number,
  z: number,
  currentY: number,
  dirX = 0,
  dirZ = 0,
  maxStepUp = 1.05
): GroundSample {
  let bestY = physics.terrainHeight ? physics.terrainHeight(x, z) : 0;
  let gradX = 0;
  let gradZ = 0;
  if (physics.terrainHeight) {
    const eps = 0.45;
    gradX = (physics.terrainHeight(x + eps, z) - physics.terrainHeight(x - eps, z)) / (eps * 2);
    gradZ = (physics.terrainHeight(x, z + eps) - physics.terrainHeight(x, z - eps)) / (eps * 2);
  }
  let isStair = false;
  let isBridge = false;
  let isPier = false;
  let onSurface = false;

  for (const s of physics.surfaces) {
    const hit = s.sample(x, z);
    if (!hit) continue;
    // Allow stepping smoothly onto surfaces up to maxStepUp above current feet
    if (hit.y <= currentY + maxStepUp && hit.y >= bestY) {
      bestY = hit.y;
      gradX = hit.gradX;
      gradZ = hit.gradZ;
      isStair = s.kind === 'stairs';
      isBridge = s.kind === 'bridge';
      isPier = s.kind === 'pier';
      onSurface = true;
    }
  }

  const slope = gradX * dirX + gradZ * dirZ;
  return { groundY: bestY, slope, isStair, isBridge, isPier, onSurface };
}

/**
 * Resolves island boundary, bridge guardrail clamping, pond water blocking,
 * and circle colliders while allowing smooth crossing over bridges & wooden piers.
 */
export function resolveWorldPosition(
  physics: WorldPhysics,
  colliders: ColliderCircle[],
  islandRadius: number,
  x: number,
  z: number,
  y: number,
  playerRadius = 0.52
): { x: number; z: number; onBridgeOrPier: boolean } {
  let rx = x;
  let rz = z;
  let onBridgeOrPier = false;

  // Check if player is currently on a bridge, pier, or walled staircase
  for (const s of physics.surfaces) {
    if (s.kind !== 'bridge' && s.kind !== 'pier' && s.kind !== 'stairs') continue;
    const hit = s.sample(rx, rz);
    if (hit && y >= hit.y - 1.1) {
      if (s.kind === 'bridge' || s.kind === 'pier') {
        onBridgeOrPier = true;
      }
      if (s.clampInside) {
        const clamped = s.clampInside(rx, rz);
        if (clamped) {
          rx = clamped.x;
          rz = clamped.z;
        }
      }
      if (onBridgeOrPier) break;
    }
  }

  // If NOT safely walking along a bridge deck, clamp smoothly inside island cliff boundary
  const maxR = Math.max(2, islandRadius - 1.45);
  const distSq = rx * rx + rz * rz;
  if (!onBridgeOrPier && distSq > maxR * maxR) {
    // Before clamping to island edge, check if player is stepping onto the start of a bridge
    let enteredBridge = false;
    for (const s of physics.surfaces) {
      if (s.kind !== 'bridge') continue;
      const hit = s.sample(rx, rz);
      if (hit && hit.y <= y + 1.1) {
        enteredBridge = true;
        onBridgeOrPier = true;
        if (s.clampInside) {
          const clamped = s.clampInside(rx, rz);
          if (clamped) {
            rx = clamped.x;
            rz = clamped.z;
          }
        }
        break;
      }
    }
    if (!enteredBridge) {
      const d = Math.sqrt(distSq);
      rx = (rx / d) * maxR;
      rz = (rz / d) * maxR;
    }
  }

  // Prevent walking underwater inside pond zones or the winding river (bridge/pier decks stay walkable!)
  if (!onBridgeOrPier) {
    for (const wz of physics.waterZones) {
      const dx = rx - wz.cx;
      const dz = rz - wz.cz;
      const minD = wz.radius + playerRadius * 0.35;
      const d2 = dx * dx + dz * dz;
      if (d2 < minD * minD && d2 > 0.0001) {
        let overDeck = false;
        for (const s of physics.surfaces) {
          if (s.kind !== 'pier' && s.kind !== 'bridge') continue;
          const hit = s.sample(rx, rz);
          if (hit && hit.y > wz.waterY + 0.05) {
            overDeck = true;
            break;
          }
        }
        if (!overDeck) {
          const d = Math.sqrt(d2);
          rx = wz.cx + (dx / d) * minD;
          rz = wz.cz + (dz / d) * minD;
        }
      }
    }

    if (physics.riverZones && physics.riverZones.length > 0) {
      for (const rv of physics.riverZones) {
        const pts = rv.points;
        const minBank = rv.halfWidth + playerRadius * 0.25;
        let bestD2 = Infinity;
        let bestPx = rx;
        let bestPz = rz;
        for (let i = 0; i < pts.length - 1; i++) {
          const ax = pts[i].x;
          const az = pts[i].z;
          const bx = pts[i + 1].x;
          const bz = pts[i + 1].z;
          const abx = bx - ax;
          const abz = bz - az;
          const abLen2 = abx * abx + abz * abz;
          const t = abLen2 > 0.0001 ? THREE.MathUtils.clamp(((rx - ax) * abx + (rz - az) * abz) / abLen2, 0, 1) : 0;
          const px = ax + abx * t;
          const pz = az + abz * t;
          const dx = rx - px;
          const dz = rz - pz;
          const d2 = dx * dx + dz * dz;
          if (d2 < bestD2) {
            bestD2 = d2;
            bestPx = px;
            bestPz = pz;
          }
        }
        if (bestD2 < minBank * minBank && bestD2 > 0.0001) {
          let overDeck = false;
          for (const s of physics.surfaces) {
            if (s.kind !== 'bridge' && s.kind !== 'pier') continue;
            const hit = s.sample(rx, rz);
            if (hit && hit.y > rv.waterY + 0.08) {
              overDeck = true;
              break;
            }
          }
          if (!overDeck) {
            const d = Math.sqrt(bestD2);
            const nx = (rx - bestPx) / d;
            const nz = (rz - bestPz) / d;
            rx = bestPx + nx * minBank;
            rz = bestPz + nz * minBank;
          }
        }
      }
    }
  }

  // Smooth circle collision resolution against trees, cottages, boulders, lamps, benches
  for (const col of colliders) {
    const dx = rx - col.x;
    const dz = rz - col.z;
    const minD = col.radius + playerRadius;
    const d2 = dx * dx + dz * dz;
    if (d2 < minD * minD && d2 > 0.0001) {
      const d = Math.sqrt(d2);
      rx = col.x + (dx / d) * minD;
      rz = col.z + (dz / d) * minD;
    }
  }

  return { x: rx, z: rz, onBridgeOrPier };
}
