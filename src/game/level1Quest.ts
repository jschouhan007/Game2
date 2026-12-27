import * as THREE from 'three';
import { LevelQuestConfig } from '../data/guideQuestsConfig';

export interface ObjectiveScreenState {
  active: boolean;
  label: string;
  /** Normalized screen coords in pixels relative to viewport */
  x: number;
  y: number;
  /** Rotation in degrees for an arrow pointing right at 0° */
  angleDeg: number;
  distance: number;
  onScreen: boolean;
}

export interface QuestOverlayHandle {
  group: THREE.Group;
  update: (
    dt: number,
    time: number,
    camera: THREE.PerspectiveCamera,
    viewportW: number,
    viewportH: number,
    playerPos: THREE.Vector3,
    terrainHeight: (x: number, z: number) => number,
    activeStepIndex: number,
    completed: boolean
  ) => ObjectiveScreenState;
  dispose: () => void;
}

function createFootprintPair(
  soleMat: THREE.MeshStandardMaterial,
  glowMat: THREE.MeshBasicMaterial
): THREE.Group {
  const pair = new THREE.Group();

  const addPrint = (sx: number, sz: number) => {
    const print = new THREE.Group();
    print.position.set(sx, 0, sz);

    const sole = new THREE.Mesh(new THREE.CircleGeometry(0.18, 12), soleMat);
    sole.scale.set(0.76, 1.32, 1);
    sole.rotation.x = -Math.PI / 2;
    sole.position.y = 0.04;

    const heel = new THREE.Mesh(new THREE.CircleGeometry(0.13, 10), soleMat);
    heel.scale.set(0.78, 0.85, 1);
    heel.rotation.x = -Math.PI / 2;
    heel.position.set(0, 0.04, -0.32);

    print.add(sole, heel);
    pair.add(print);
  };

  addPrint(-0.22, 0.14);
  addPrint(0.22, -0.18);

  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 24), glowMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.045;
  ring.name = 'step_ring';
  pair.add(ring);

  return pair;
}

function createTornNoteProp(): {
  group: THREE.Group;
  noteMesh: THREE.Group;
  ringMat: THREE.MeshBasicMaterial;
  beaconMat: THREE.MeshBasicMaterial;
} {
  const group = new THREE.Group();
  const noteMesh = new THREE.Group();
  noteMesh.position.y = 0.95;

  // Jagged torn parchment silhouette
  const shape = new THREE.Shape();
  shape.moveTo(-0.34, 0.42);
  shape.lineTo(0.32, 0.42);
  shape.lineTo(0.34, -0.22);
  shape.lineTo(0.18, -0.38);
  shape.lineTo(0.05, -0.27);
  shape.lineTo(-0.1, -0.44);
  shape.lineTo(-0.25, -0.29);
  shape.lineTo(-0.36, -0.38);
  shape.closePath();

  const paperGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: false });
  paperGeo.center();
  const paperMat = new THREE.MeshStandardMaterial({
    color: '#fff1cc',
    emissive: '#f5b951',
    emissiveIntensity: 0.45,
    roughness: 0.65,
  });
  const paper = new THREE.Mesh(paperGeo, paperMat);
  noteMesh.add(paper);

  // Hand-inked horizontal line hints
  const inkMat = new THREE.MeshBasicMaterial({ color: '#5c3b28' });
  for (let i = 0; i < 4; i++) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.42 - (i % 2) * 0.1, 0.03, 0.036), inkMat);
    line.position.set(0, 0.16 - i * 0.11, 0.01);
    noteMesh.add(line);
  }

  // Warm wax seal mark
  const seal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.04, 12),
    new THREE.MeshStandardMaterial({ color: '#c44560', roughness: 0.45 })
  );
  seal.rotation.x = Math.PI / 2;
  seal.position.set(0.14, -0.18, 0.02);
  noteMesh.add(seal);

  group.add(noteMesh);

  const ringMat = new THREE.MeshBasicMaterial({
    color: '#ffd166',
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.84, 28), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  group.add(ring);

  const beaconMat = new THREE.MeshBasicMaterial({
    color: '#ffe082',
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.75, 4.6, 16, 1, true), beaconMat);
  beacon.position.y = 2.3;
  group.add(beacon);

  return { group, noteMesh, ringMat, beaconMat };
}

function createFloatingArrow3D(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffd166',
    emissive: '#f5a623',
    emissiveIntensity: 0.85,
    roughness: 0.25,
    metalness: 0.25,
  });
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.56, 8), mat);
  tip.rotation.x = Math.PI; // points downward toward active target
  tip.position.y = 0.28;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 8), mat);
  shaft.position.y = 0.72;
  g.add(tip, shaft);
  return g;
}

export function buildQuestOverlay(quest: LevelQuestConfig): QuestOverlayHandle {
  const group = new THREE.Group();
  group.name = `quest_${quest.id}`;

  const soleMats: THREE.MeshStandardMaterial[] = [];
  const glowMats: THREE.MeshBasicMaterial[] = [];
  const stepGroups: THREE.Group[] = [];
  let noteVisual: ReturnType<typeof createTornNoteProp> | null = null;

  quest.steps.forEach((step, idx) => {
    const next = quest.steps[idx + 1];
    const yaw = next ? Math.atan2(next.x - step.x, next.z - step.z) : 0;

    if (step.kind === 'footprints') {
      const sMat = new THREE.MeshStandardMaterial({
        color: '#5c3b22',
        emissive: '#ffd166',
        emissiveIntensity: 0.45,
        roughness: 0.85,
        transparent: true,
        opacity: 0.9,
      });
      const gMat = new THREE.MeshBasicMaterial({
        color: '#ffd166',
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      soleMats.push(sMat);
      glowMats.push(gMat);

      const fp = createFootprintPair(sMat, gMat);
      fp.position.set(step.x, 0, step.z);
      fp.rotation.y = yaw;
      group.add(fp);
      stepGroups.push(fp);

      // Subtle trailing breadcrumb prints connecting toward the next step
      if (next) {
        const subCount = 2;
        for (let k = 1; k <= subCount; k++) {
          const frac = k / (subCount + 1);
          const sub = createFootprintPair(sMat, gMat);
          const subRing = sub.getObjectByName('step_ring');
          if (subRing) subRing.visible = false;
          sub.scale.setScalar(0.76);
          sub.position.set(
            THREE.MathUtils.lerp(step.x, next.x, frac),
            0,
            THREE.MathUtils.lerp(step.z, next.z, frac)
          );
          sub.rotation.y = yaw;
          sub.userData = { stepIdx: idx, isSub: true };
          group.add(sub);
        }
      }
    } else {
      noteVisual = createTornNoteProp();
      noteVisual.group.position.set(step.x, 0, step.z);
      group.add(noteVisual.group);
      stepGroups.push(noteVisual.group);
    }
  });

  const arrow3d = createFloatingArrow3D();
  group.add(arrow3d);

  const _projVec = new THREE.Vector3();
  const _camDir = new THREE.Vector3();
  const _toTarget = new THREE.Vector3();
  const _camRight = new THREE.Vector3();

  return {
    group,
    update(dt, time, camera, viewportW, viewportH, playerPos, terrainHeight, activeStepIndex, completed) {
      void dt;
      if (completed || activeStepIndex >= quest.steps.length) {
        arrow3d.visible = false;
        if (noteVisual) noteVisual.group.visible = false;
        return { active: false, label: '', x: 0, y: 0, angleDeg: 0, distance: 0, onScreen: false };
      }

      // Ground footprints & subtle pulse state
      let matIdx = 0;
      quest.steps.forEach((step, idx) => {
        const g = stepGroups[idx];
        const gy = terrainHeight(step.x, step.z);
        g.position.set(step.x, gy, step.z);

        if (step.kind === 'footprints') {
          const sMat = soleMats[matIdx];
          const gMat = glowMats[matIdx];
          matIdx++;
          const isReached = idx < activeStepIndex;
          const isActive = idx === activeStepIndex;
          const ring = g.getObjectByName('step_ring');
          if (ring) {
            ring.visible = isActive;
            if (isActive) {
              const pulse = 1 + Math.sin(time * 4.2) * 0.14;
              ring.scale.setScalar(pulse);
            }
          }
          sMat.opacity = isReached ? 0.35 : isActive ? 0.96 : 0.65;
          sMat.emissiveIntensity = isActive ? 0.72 + Math.sin(time * 4.0) * 0.25 : isReached ? 0.08 : 0.25;
          gMat.opacity = isActive ? 0.55 + Math.sin(time * 4.0) * 0.2 : 0;
        }
      });

      // Keep breadcrumb sub-prints grounded along the hills
      group.children.forEach((child) => {
        if (child.userData?.isSub) {
          child.position.y = terrainHeight(child.position.x, child.position.z);
        }
      });

      if (noteVisual) {
        const lastStep = quest.steps[quest.steps.length - 1];
        const ny = terrainHeight(lastStep.x, lastStep.z);
        noteVisual.group.visible = true;
        noteVisual.group.position.set(lastStep.x, ny, lastStep.z);
        noteVisual.noteMesh.position.y = 1.05 + Math.sin(time * 2.8) * 0.18;
        noteVisual.noteMesh.rotation.y = Math.sin(time * 1.4) * 0.45;
        const isNoteActive = activeStepIndex === quest.steps.length - 1;
        noteVisual.beaconMat.opacity = isNoteActive ? 0.2 + Math.sin(time * 3.5) * 0.07 : 0.08;
        noteVisual.ringMat.opacity = isNoteActive ? 0.75 + Math.sin(time * 4.0) * 0.2 : 0.35;
      }

      // Position floating 3D golden arrow above the active target
      const active = quest.steps[activeStepIndex];
      const ay = terrainHeight(active.x, active.z);
      arrow3d.visible = true;
      arrow3d.position.set(
        active.x,
        ay + (active.kind === 'torn_note' ? 2.15 : 1.15) + Math.sin(time * 4.2) * 0.22,
        active.z
      );
      arrow3d.rotation.y = time * 1.8;

      // Project target to screen space for the HUD directional objective arrow
      const distance = Math.hypot(active.x - playerPos.x, active.z - playerPos.z);
      _projVec.set(active.x, ay + 1.5, active.z).project(camera);

      const behind = _projVec.z > 1;
      let sx = ((_projVec.x + 1) * 0.5) * viewportW;
      let sy = ((-_projVec.y + 1) * 0.5) * viewportH;

      const margin = 56;
      const onScreen =
        !behind &&
        sx >= margin &&
        sx <= viewportW - margin &&
        sy >= margin + 28 &&
        sy <= viewportH - margin;

      let angleDeg = 90; // pointing down at target when directly on screen
      if (!onScreen) {
        camera.getWorldDirection(_camDir);
        _camDir.y = 0;
        if (_camDir.lengthSq() > 0.0001) _camDir.normalize();
        _camRight.set(-_camDir.z, 0, _camDir.x);

        _toTarget.set(active.x - camera.position.x, 0, active.z - camera.position.z);
        if (_toTarget.lengthSq() > 0.0001) _toTarget.normalize();

        const fwdDot = _toTarget.dot(_camDir);
        const rightDot = _toTarget.dot(_camRight);
        // Screen vector: x = rightDot, y = -fwdDot (screen +Y is down)
        const dirAngle = Math.atan2(-fwdDot, rightDot);
        angleDeg = (dirAngle * 180) / Math.PI;

        const cx = viewportW * 0.5;
        const cy = viewportH * 0.5;
        const rx = Math.max(80, cx - margin);
        const ry = Math.max(70, cy - margin - 18);
        const cos = Math.cos(dirAngle);
        const sin = Math.sin(dirAngle);
        // Clamp onto rounded viewport ellipse
        const scale = Math.min(
          Math.abs(cos) > 0.001 ? rx / Math.abs(cos) : Infinity,
          Math.abs(sin) > 0.001 ? ry / Math.abs(sin) : Infinity
        );
        sx = cx + cos * scale;
        sy = cy + sin * scale;
      }

      return {
        active: true,
        label: active.label,
        x: Math.round(sx),
        y: Math.round(sy),
        angleDeg,
        distance: Math.round(distance),
        onScreen,
      };
    },
    dispose() {
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
          else m.material.dispose();
        }
      });
    },
  };
}
