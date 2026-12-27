import * as THREE from 'three';

/**
 * Delhi Metro-style animated floor footsteps trail guiding Jeetu smoothly
 * from her position toward the active objective (chests -> NPCs -> Ticket Counter
 * -> Coach Door -> Eastwood Gazebo).
 *
 * Uses crisp painted alternating left/right shoe-print decals with a gentle
 * flowing opacity wave moving forward toward the destination (no harsh neon glow).
 */
export class FootstepGuide {
  constructor(maxSteps = 44) {
    this.maxSteps = maxSteps;
    this.group = new THREE.Group();
    this.group.name = 'FootstepGuide';
    this.steps = [];
    this.targetMesh = null;
    this.currentTarget = null;

    this._leftTex = this._makeShoeTexture(false);
    this._rightTex = this._makeShoeTexture(true);

    const geo = new THREE.PlaneGeometry(0.46, 0.72);
    for (let i = 0; i < maxSteps; i++) {
      const isRight = i % 2 === 1;
      const mat = new THREE.MeshBasicMaterial({
        map: isRight ? this._rightTex : this._leftTex,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      this.group.add(mesh);
      this.steps.push({ mesh, mat, isRight });
    }

    // High-contrast Delhi Metro-style floor target decal ring (crimson + white)
    const ringGeo = new THREE.RingGeometry(0.76, 1.04, 30);
    this._ringMat = new THREE.MeshBasicMaterial({
      color: 0xe11d48,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.targetMesh = new THREE.Mesh(ringGeo, this._ringMat);
    this.targetMesh.rotation.x = -Math.PI / 2;
    this.targetMesh.visible = false;
    this.group.add(this.targetMesh);

    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.36, 0.56, 26),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    innerRing.position.z = 0.006;
    this.targetMesh.add(innerRing);
  }

  _makeShoeTexture(isRight) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 128, 192);

    ctx.save();
    if (isRight) {
      ctx.translate(128, 0);
      ctx.scale(-1, 1);
    }

    const drawFoot = (pad, fill) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.ellipse(62, 62, 32 + pad, 48 + pad, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(68, 144, 22 + pad, 26 + pad, 0.05, 0, Math.PI * 2);
      ctx.fill();
    };

    // Dark outer shadow rim -> crisp white border -> bold high-visibility crimson-red sole
    drawFoot(10, 'rgba(12, 16, 22, 0.95)');
    drawFoot(5, '#ffffff');
    drawFoot(0, '#e11d48');

    // Crisp white directional chevron pointing forward
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(44, 72);
    ctx.lineTo(62, 44);
    ctx.lineTo(80, 72);
    ctx.stroke();

    ctx.restore();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /**
   * Update footstep positions along the ground from playerPos to targetPos.
   * heightFn(x, z) ensures footsteps climb ramps & sit cleanly on platforms.
   */
  update(t, playerPos, targetPos, heightFn, visible = true) {
    if (!visible || !targetPos) {
      this.group.visible = false;
      this.currentTarget = null;
      return;
    }

    const dx = targetPos.x - playerPos.x;
    const dz = targetPos.z - playerPos.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 2.2) {
      this.group.visible = true;
      for (const s of this.steps) s.mesh.visible = false;
      this.targetMesh.visible = true;
      const ty = heightFn ? heightFn(targetPos.x, targetPos.z) : 0;
      this.targetMesh.position.set(targetPos.x, ty + 0.06, targetPos.z);
      const pulse = 0.92 + Math.sin(t * 4.2) * 0.08;
      this.targetMesh.scale.setScalar(pulse);
      return;
    }

    this.group.visible = true;
    this.currentTarget = targetPos;

    const dirX = dx / dist;
    const dirZ = dz / dist;
    // Perpendicular vector for left/right foot offset
    const perpX = -dirZ;
    const perpZ = dirX;
    // Heading angle for shoe decal rotation (top of canvas points along travel dir)
    const yaw = Math.atan2(dirX, dirZ);

    const startOffset = 1.4;
    const spacing = 1.18;
    const count = Math.min(this.maxSteps, Math.floor((dist - startOffset - 0.9) / spacing));

    for (let i = 0; i < this.maxSteps; i++) {
      const s = this.steps[i];
      if (i >= count) {
        s.mesh.visible = false;
        continue;
      }

      const d = startOffset + i * spacing;
      const lateral = s.isRight ? 0.28 : -0.28;
      const sx = playerPos.x + dirX * d + perpX * lateral;
      const sz = playerPos.z + dirZ * d + perpZ * lateral;
      const sy = (heightFn ? heightFn(sx, sz) : 0) + 0.055;

      s.mesh.visible = true;
      s.mesh.position.set(sx, sy, sz);
      // Plane is rotated -PI/2 on X; rotateZ spins flat on the ground plane
      s.mesh.rotation.set(-Math.PI / 2, 0, yaw + Math.PI);

      // Gentle sequential Delhi Metro chase wave toward target
      const wave = Math.sin(t * 5.2 - i * 0.55) * 0.5 + 0.5;
      const fadeEnd = Math.min(1, (count - i) / 4);
      const fadeStart = Math.min(1, (i + 1) / 2.2);
      s.mat.opacity = (0.34 + wave * 0.62) * fadeEnd * fadeStart;
    }

    const ty = heightFn ? heightFn(targetPos.x, targetPos.z) : 0;
    this.targetMesh.visible = true;
    this.targetMesh.position.set(targetPos.x, ty + 0.06, targetPos.z);
    const pulse = 0.9 + Math.sin(t * 4.2) * 0.12;
    this.targetMesh.scale.setScalar(pulse);
    this._ringMat.opacity = 0.55 + Math.sin(t * 4.2) * 0.28;
  }

  dispose() {
    this._leftTex.dispose();
    this._rightTex.dispose();
    this._ringMat.dispose();
  }
}
