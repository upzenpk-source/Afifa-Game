import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {CameraPreset, EasyBoardState} from '../types/puzzle';
import {buildToyPiece, ToyRuntimeHandle} from './pieceFactory';
import {createContactShadowTexture, createTraySurfaceTexture} from './textures';

interface BurstParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface PuzzleSceneCallbacks {
  onPieceClick: (pieceIndex: number) => void;
  onContextLostChange?: (lost: boolean) => void;
}

const _pointerNdc = new THREE.Vector2();

export class PuzzleSceneController {
  private container: HTMLElement;
  private callbacks: PuzzleSceneCallbacks;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private raycaster: THREE.Raycaster;
  private clock: THREE.Clock;

  private boardGroup: THREE.Group;
  private particleGroup: THREE.Group;
  private envTexture: THREE.Texture;
  private contactShadowTexture: THREE.Texture;
  private traySurfaceTexture: THREE.Texture;

  private pieces: ToyRuntimeHandle[] = [];
  private hitboxes: THREE.Mesh[] = [];
  private boardDisposables: {geometries: THREE.BufferGeometry[]; materials: THREE.Material[]} = {
    geometries: [],
    materials: [],
  };
  private burstParticles: BurstParticle[] = [];

  private hoveredPieceIndex: number | null = null;
  private pointerDownPos = {x: 0, y: 0};
  private lastHoverRaycast = 0;

  private cameraTransition = {
    active: false,
    targetPos: new THREE.Vector3(0, 7.2, 8.6),
    targetLook: new THREE.Vector3(0, 0.25, 0),
  };

  private frameId = 0;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: PuzzleSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xedeae2);
    this.scene.fog = new THREE.FogExp2(0xedeae2, 0.02);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;
    pmremGenerator.dispose();

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    this.camera.position.set(0, 7.2, 8.6);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = 5.0;
    this.controls.maxDistance = 16.5;
    this.controls.minPolarAngle = 0.14;
    this.controls.maxPolarAngle = Math.PI / 2.25;
    this.controls.enablePan = false;
    this.controls.target.set(0, 0.25, 0);
    this.controls.addEventListener('start', this.handleControlsStart);

    this.raycaster = new THREE.Raycaster();
    this.raycaster.layers.set(1);

    this.clock = new THREE.Clock();

    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.contactShadowTexture = createContactShadowTexture();
    this.traySurfaceTexture = createTraySurfaceTexture(maxAnisotropy);

    this.setupLightingAndStudioFloor();

    this.boardGroup = new THREE.Group();
    this.particleGroup = new THREE.Group();
    this.scene.add(this.boardGroup, this.particleGroup);

    this.bindEvents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.startLoop();
  }

  private setupLightingAndStudioFloor(): void {
    const hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0xd8d3c8, 0.9);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff9f0, 1.5);
    keyLight.position.set(6, 12, 7);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 28;
    const d = 8;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe0f2fe, 0.6);
    rimLight.position.set(-7, 6, -6);
    this.scene.add(rimLight);

    const floorGeo = new THREE.CylinderGeometry(32, 32, 0.2, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xeae6dc,
      roughness: 0.92,
      metalness: 0.02,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -0.28;
    floorMesh.receiveShadow = true;
    this.scene.add(floorMesh);
  }

  private handleControlsStart = (): void => {
    this.cameraTransition.active = false;
  };

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('webglcontextlost', this.onContextLost);
    dom.addEventListener('webglcontextrestored', this.onContextRestored);
    window.addEventListener('resize', this.onResize);
  }

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLostChange?.(true);
  };

  private onContextRestored = (): void => {
    this.callbacks.onContextLostChange?.(false);
  };

  private onResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
  };

  private updatePointerNdc(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
  };

  private onPointerMove = (e: PointerEvent): void => {
    const now = performance.now();
    if (now - this.lastHoverRaycast < 32) return;
    this.lastHoverRaycast = now;

    this.updatePointerNdc(e.clientX, e.clientY);
    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitboxes, false);

    let nextHover: number | null = null;
    if (hits.length > 0 && typeof hits[0].object.userData.pieceIndex === 'number') {
      const idx = hits[0].object.userData.pieceIndex as number;
      if (this.pieces[idx] && !this.pieces[idx].data.cleared) {
        nextHover = idx;
      }
    }

    if (nextHover !== this.hoveredPieceIndex) {
      this.hoveredPieceIndex = nextHover;
      this.renderer.domElement.style.cursor = nextHover !== null ? 'pointer' : 'grab';
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 8) return;

    this.updatePointerNdc(e.clientX, e.clientY);
    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitboxes, false);
    if (hits.length > 0 && typeof hits[0].object.userData.pieceIndex === 'number') {
      const idx = hits[0].object.userData.pieceIndex as number;
      if (this.pieces[idx] && !this.pieces[idx].data.cleared) {
        this.callbacks.onPieceClick(idx);
      }
    }
  };

  public loadBoard(board: EasyBoardState): void {
    this.clearBoardGeometry();

    const {cols, rows} = board.level;
    const spacing = 2.1;
    const trayW = cols * spacing + 0.8;
    const trayD = rows * spacing + 0.8;

    const trayGeo = new THREE.BoxGeometry(trayW, 0.16, trayD);
    const trayMat = new THREE.MeshStandardMaterial({
      map: this.traySurfaceTexture,
      roughness: 0.78,
      metalness: 0.04,
    });
    const trayMesh = new THREE.Mesh(trayGeo, trayMat);
    trayMesh.position.y = -0.08;
    trayMesh.receiveShadow = true;

    const frameGeo = new THREE.BoxGeometry(trayW + 0.24, 0.14, trayD + 0.24);
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x3f3f46,
      roughness: 0.55,
      metalness: 0.25,
    });
    const frameMesh = new THREE.Mesh(frameGeo, frameMat);
    frameMesh.position.y = -0.1;
    frameMesh.receiveShadow = true;
    frameMesh.castShadow = true;

    this.boardDisposables.geometries.push(trayGeo, frameGeo);
    this.boardDisposables.materials.push(trayMat, frameMat);
    this.boardGroup.add(frameMesh, trayMesh);

    board.pieces.forEach((pieceData) => {
      const handle = buildToyPiece(pieceData, this.contactShadowTexture);
      this.pieces.push(handle);
      this.hitboxes.push(handle.hitboxMesh);
      this.boardGroup.add(handle.rootGroup);
    });

    this.syncBoardState(board);
    this.setCameraPreset('iso', cols, rows);
  }

  public syncBoardState(board: EasyBoardState): void {
    board.pieces.forEach((pieceData, idx) => {
      const handle = this.pieces[idx];
      if (!handle) return;

      handle.data = pieceData;
      handle.isSelected = board.selectedIndex === pieceData.index;
      handle.isHinted =
        board.hintIndices !== null &&
        (board.hintIndices[0] === pieceData.index ||
          board.hintIndices[1] === pieceData.index);

      handle.selectRing.visible = !pieceData.cleared && (handle.isSelected || handle.isHinted);
      handle.hitboxMesh.visible = !pieceData.cleared;
    });
  }

  public triggerPieceError(pieceIndex: number): void {
    const handle = this.pieces[pieceIndex];
    if (handle) {
      handle.errorShakeTimer = 0.28;
    }
  }

  public triggerMatchPop(pieceIndices: number[], colorHex: string): void {
    pieceIndices.forEach((idx) => {
      const handle = this.pieces[idx];
      if (!handle) return;

      const origin = handle.rootGroup.position;
      const count = 12;
      for (let i = 0; i < count; i += 1) {
        const geo = new THREE.OctahedronGeometry(0.09, 0);
        const mat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(colorHex),
          roughness: 0.25,
          metalness: 0.1,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(origin.x, 0.65, origin.z);

        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const speed = 1.8 + Math.random() * 1.5;
        const vel = new THREE.Vector3(
          Math.cos(angle) * speed,
          2.6 + Math.random() * 1.6,
          Math.sin(angle) * speed,
        );

        this.particleGroup.add(mesh);
        this.burstParticles.push({
          mesh,
          vel,
          life: 0,
          maxLife: 0.65,
        });
      }
    });
  }

  public setCameraPreset(preset: CameraPreset, cols = 4, rows = 3): void {
    const span = Math.max(cols, rows);
    const scale = span >= 5 ? 1.15 : span >= 4 ? 1.0 : 0.82;

    if (preset === 'top') {
      this.cameraTransition.targetPos.set(0, 10.6 * scale, 1.3 * scale);
      this.cameraTransition.targetLook.set(0, 0.2, 0);
    } else {
      this.cameraTransition.targetPos.set(0, 7.6 * scale, 8.8 * scale);
      this.cameraTransition.targetLook.set(0, 0.25, 0);
    }
    this.cameraTransition.active = true;
  }

  private clearBoardGeometry(): void {
    this.pieces.forEach((p) => {
      p.disposables.geometries.forEach((g) => g.dispose());
      p.disposables.materials.forEach((m) => m.dispose());
    });
    this.pieces = [];
    this.hitboxes = [];

    this.boardDisposables.geometries.forEach((g) => g.dispose());
    this.boardDisposables.materials.forEach((m) => m.dispose());
    this.boardDisposables.geometries = [];
    this.boardDisposables.materials = [];

    while (this.boardGroup.children.length > 0) {
      this.boardGroup.remove(this.boardGroup.children[0]);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;

      const delta = Math.min(0.05, this.clock.getDelta());
      const elapsed = this.clock.elapsedTime;

      if (this.cameraTransition.active) {
        this.camera.position.x = THREE.MathUtils.damp(
          this.camera.position.x,
          this.cameraTransition.targetPos.x,
          6,
          delta,
        );
        this.camera.position.y = THREE.MathUtils.damp(
          this.camera.position.y,
          this.cameraTransition.targetPos.y,
          6,
          delta,
        );
        this.camera.position.z = THREE.MathUtils.damp(
          this.camera.position.z,
          this.cameraTransition.targetPos.z,
          6,
          delta,
        );
        this.controls.target.x = THREE.MathUtils.damp(
          this.controls.target.x,
          this.cameraTransition.targetLook.x,
          6,
          delta,
        );
        this.controls.target.y = THREE.MathUtils.damp(
          this.controls.target.y,
          this.cameraTransition.targetLook.y,
          6,
          delta,
        );
        this.controls.target.z = THREE.MathUtils.damp(
          this.controls.target.z,
          this.cameraTransition.targetLook.z,
          6,
          delta,
        );

        if (this.camera.position.distanceTo(this.cameraTransition.targetPos) < 0.03) {
          this.cameraTransition.active = false;
        }
      }

      this.controls.update();

      for (let i = 0; i < this.pieces.length; i += 1) {
        const piece = this.pieces[i];
        const isHovered = piece.index === this.hoveredPieceIndex;

        if (piece.data.cleared) {
          const nextScale = THREE.MathUtils.damp(piece.toyGroup.scale.x, 0.001, 14, delta);
          piece.toyGroup.scale.setScalar(nextScale);
          piece.toyGroup.visible = nextScale > 0.02;
          piece.selectRing.visible = false;
          continue;
        }

        piece.toyGroup.visible = true;
        const scaleVal = THREE.MathUtils.damp(piece.toyGroup.scale.x, 1, 12, delta);
        piece.toyGroup.scale.setScalar(scaleVal);

        const hintBounce = piece.isHinted ? Math.abs(Math.sin(elapsed * 5)) * 0.25 : 0;
        const targetY = piece.isSelected
          ? 0.45 + Math.sin(elapsed * 3.5) * 0.05
          : isHovered
            ? 0.22
            : 0.08 + hintBounce;
        piece.toyGroup.position.y = THREE.MathUtils.damp(
          piece.toyGroup.position.y,
          targetY,
          12,
          delta,
        );

        piece.toyGroup.rotation.y += delta * (piece.isSelected ? 2.2 : 0.45);

        if (piece.selectRing.visible) {
          const s = 1 + Math.sin(elapsed * 5) * 0.05;
          piece.selectRing.scale.set(s, s, 1);
        }

        if (piece.errorShakeTimer > 0) {
          piece.errorShakeTimer = Math.max(0, piece.errorShakeTimer - delta);
          piece.toyGroup.position.x =
            Math.sin(piece.errorShakeTimer * 50) * 0.09 * (piece.errorShakeTimer / 0.28);
        } else {
          piece.toyGroup.position.x = THREE.MathUtils.damp(
            piece.toyGroup.position.x,
            0,
            14,
            delta,
          );
        }
      }

      for (let i = this.burstParticles.length - 1; i >= 0; i -= 1) {
        const p = this.burstParticles[i];
        p.life += delta;
        if (p.life >= p.maxLife) {
          this.particleGroup.remove(p.mesh);
          p.mesh.geometry.dispose();
          (p.mesh.material as THREE.Material).dispose();
          this.burstParticles.splice(i, 1);
          continue;
        }
        p.vel.y -= 7.2 * delta;
        p.mesh.position.addScaledVector(p.vel, delta);
        p.mesh.rotation.x += delta * 7;
        p.mesh.rotation.y += delta * 6;
        const s = Math.max(0.01, 1 - p.life / p.maxLife);
        p.mesh.scale.setScalar(s);
      }

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    tick();
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    dom.removeEventListener('webglcontextrestored', this.onContextRestored);
    window.removeEventListener('resize', this.onResize);

    this.controls.removeEventListener('start', this.handleControlsStart);
    this.controls.dispose();

    this.clearBoardGeometry();
    this.burstParticles.forEach((p) => {
      p.mesh.geometry.dispose();
      (p.mesh.material as THREE.Material).dispose();
    });
    this.burstParticles = [];

    this.envTexture.dispose();
    this.contactShadowTexture.dispose();
    this.traySurfaceTexture.dispose();
    this.renderer.dispose();

    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
