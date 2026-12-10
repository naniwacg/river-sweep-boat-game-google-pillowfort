import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { STAGES, type ObstacleKind, type StageId, type TrashKind, type WeatherId } from './types';

export interface LoadedModels {
  boat: THREE.Group;
  bottle: THREE.Group;
  can: THREE.Group;
  tire: THREE.Group;
  rockReef: THREE.Group;
  sandbar: THREE.Group;
  bridgePier: THREE.Group;
  riverBuoy: THREE.Group;
  mooredBarge: THREE.Group;
  startDock: THREE.Group;
  goalDock: THREE.Group;
  tree: THREE.Group;
  rock: THREE.Group;
  houseA: THREE.Group;
  houseB: THREE.Group;
  houseC: THREE.Group;
  apartment: THREE.Group;
  streetlamp: THREE.Group;
  urbanTree: THREE.Group;
  hedgeFence: THREE.Group;
  bankStairs: THREE.Group;
  brickViaductBay: THREE.Group;
  skyscraperGlass: THREE.Group;
  skyscraperOffice: THREE.Group;
  urbanMidrise: THREE.Group;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  gravity: number;
  baseScale: number;
}

interface SceneryProp {
  obj: THREE.Object3D;
  side: -1 | 1;
  laneX: number;
  alignToRiver?: boolean;
  baseYaw?: number;
  hideNearDock?: boolean;
}

interface InstancedPropItem {
  y: number;
  z: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  side: -1 | 1;
  laneX: number;
  alignToRiver: boolean;
  baseYaw: number;
  hideNearDock: boolean;
}

interface InstancedPropBatch {
  meshes: THREE.InstancedMesh[];
  items: InstancedPropItem[];
  haloMesh?: THREE.InstancedMesh;
  haloOffsetY?: number;
}

interface FoamStreak {
  z: number;
  laneX: number;
  scaleX: number;
  scaleY: number;
  speedMult: number;
}

interface CurvedRibbon {
  mesh: THREE.Mesh;
  baseX: Float32Array;
  baseZ: Float32Array;
  recomputeNormals: boolean;
  stage?: StageId;
}

interface RainDrop {
  x: number;
  y: number;
  z: number;
  speed: number;
  len: number;
}

interface RainRipple {
  z: number;
  age: number;
  maxAge: number;
  maxScale: number;
  laneX: number;
}

export class RiverWorld {
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly renderer: THREE.WebGLRenderer;
  public boatGroup: THREE.Group;
  public startDockObj: THREE.Group | null = null;
  public goalDockObj: THREE.Group | null = null;
  public models!: LoadedModels;
  public scrollDistance = 0;
  public currentStage: StageId = 'nature';
  public currentWeather: WeatherId = 'sunny';

  private waterTex!: THREE.Texture;
  private grassTex!: THREE.Texture;
  private embankmentTex!: THREE.Texture;
  private walkwayTex!: THREE.Texture;
  private urbanConcreteTex!: THREE.Texture;
  private redBrickTex!: THREE.Texture;
  private riverMat!: THREE.MeshStandardMaterial;
  private foamStreakMat!: THREE.MeshBasicMaterial;
  private foamStreakMesh!: THREE.InstancedMesh;
  private hemiLight!: THREE.HemisphereLight;
  private sun!: THREE.DirectionalLight;
  private sunBaseOffset = new THREE.Vector3(18, 32, 16);
  private horizonGroup!: THREE.Group;
  private natureHorizonGroup!: THREE.Group;
  private residentialHorizonGroup!: THREE.Group;
  private urbanHorizonGroup!: THREE.Group;
  private natureBankGroup!: THREE.Group;
  private residentialBankGroup!: THREE.Group;
  private urbanBankGroup!: THREE.Group;
  private natureSceneryGroup!: THREE.Group;
  private residentialSceneryGroup!: THREE.Group;
  private urbanSceneryGroup!: THREE.Group;

  // Weather & time-of-day visuals
  private skyDome!: THREE.Mesh;
  private skyUniforms!: {
    uTopColor: { value: THREE.Color };
    uMidColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uSunColor: { value: THREE.Color };
    uSunGlow: { value: number };
  };
  private starsPoints!: THREE.Points;
  private moonGroup!: THREE.Group;
  private cloudMat!: THREE.MeshStandardMaterial;
  private horizonSkylineMats: Array<{ mat: THREE.MeshStandardMaterial; baseColor: number }> = [];

  // Boat & dock lighting
  private boatHeadlight!: THREE.SpotLight;
  private boatDeckLight!: THREE.PointLight;
  private boatLampMesh!: THREE.Mesh;
  private boatBeamMesh!: THREE.Mesh;
  private startDockLight: THREE.PointLight | null = null;
  private goalDockLight: THREE.PointLight | null = null;

  // Emissive material registries for dusk/night/rain glow
  private emissiveLampMats: THREE.MeshStandardMaterial[] = [];
  private emissiveWindowWarmMats: THREE.MeshStandardMaterial[] = [];
  private emissiveWindowCoolMats: THREE.MeshStandardMaterial[] = [];
  private emissiveHazardMats: THREE.MeshStandardMaterial[] = [];
  private trashGlowMats: THREE.MeshStandardMaterial[] = [];
  private streetlampHalos: THREE.Mesh[] = [];
  private streetlampHaloMat!: THREE.MeshBasicMaterial;
  private urbanStreetlampHaloMesh: THREE.InstancedMesh | null = null;

  // Rain 3D streaks & river surface ripples
  private rainLines!: THREE.LineSegments;
  private rainPositions!: Float32Array;
  private rainDrops: RainDrop[] = [];
  private rainRipples: RainRipple[] = [];
  private rainRippleMesh!: THREE.InstancedMesh;

  private curvedRibbons: CurvedRibbon[] = [];
  private natureProps: SceneryProp[] = [];
  private residentialProps: SceneryProp[] = [];
  private urbanProps: SceneryProp[] = [];
  private urbanInstancedBatches: InstancedPropBatch[] = [];
  private foamStreaks: FoamStreak[] = [];
  private particles: Particle[] = [];
  private particleGeo: THREE.IcosahedronGeometry;
  private particleMatCache = new Map<number, THREE.MeshBasicMaterial>();
  private wakeMat!: THREE.MeshBasicMaterial;
  private wakeTimer = 0;
  private waterTime = 0;
  private boatMaterials: THREE.MeshStandardMaterial[] = [];

  // Reusable scratch objects to avoid per-frame allocations
  private readonly _dummyPos = new THREE.Vector3();
  private readonly _dummyQuat = new THREE.Quaternion();
  private readonly _dummyScale = new THREE.Vector3();
  private readonly _dummyMat = new THREE.Matrix4();
  private readonly _dummyEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly _dummyColor = new THREE.Color();
  private readonly _yAxis = new THREE.Vector3(0, 1, 0);

  constructor(canvas: HTMLCanvasElement) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x7dd8ff);
    this.scene.fog = new THREE.Fog(0x9be6ff, 58, 152);

    this.camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.2, 230);
    this.camera.position.set(0, 6.4, 11.4);
    this.camera.lookAt(0, 1.0, -14);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.boatGroup = new THREE.Group();
    this.boatGroup.rotation.order = 'YXZ';
    this.scene.add(this.boatGroup);

    this.natureBankGroup = new THREE.Group();
    this.residentialBankGroup = new THREE.Group();
    this.urbanBankGroup = new THREE.Group();
    this.natureSceneryGroup = new THREE.Group();
    this.residentialSceneryGroup = new THREE.Group();
    this.urbanSceneryGroup = new THREE.Group();
    this.scene.add(this.natureBankGroup);
    this.scene.add(this.residentialBankGroup);
    this.scene.add(this.urbanBankGroup);
    this.scene.add(this.natureSceneryGroup);
    this.scene.add(this.residentialSceneryGroup);
    this.scene.add(this.urbanSceneryGroup);

    this.particleGeo = new THREE.IcosahedronGeometry(0.18, 0);
    this.wakeMat = new THREE.MeshBasicMaterial({
      color: 0xe8fcff,
      transparent: true,
      opacity: 0.72,
    });
    this.streetlampHaloMat = new THREE.MeshBasicMaterial({
      color: 0xffe09a,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.setupLighting();
    this.setupSkyAndHorizon();
    this.setupBoatLighting();
    this.setupRainSystem();
  }

  public setStage(stageId: StageId): void {
    this.currentStage = stageId;
    const isNature = stageId === 'nature';
    const isResidential = stageId === 'residential';
    const isUrban = stageId === 'urban';

    this.natureBankGroup.visible = isNature;
    this.natureSceneryGroup.visible = isNature;
    this.natureHorizonGroup.visible = isNature;

    this.residentialBankGroup.visible = isResidential;
    this.residentialSceneryGroup.visible = isResidential;
    this.residentialHorizonGroup.visible = isResidential;

    this.urbanBankGroup.visible = isUrban;
    this.urbanSceneryGroup.visible = isUrban;
    this.urbanHorizonGroup.visible = isUrban;

    this.applyAtmosphere();
    this.updateCurvedGeometry();
    this.syncSceneryTransforms();
  }

  public setWeather(weatherId: WeatherId): void {
    this.currentWeather = weatherId;
    this.applyAtmosphere();
  }

  private applyAtmosphere(): void {
    const isNature = this.currentStage === 'nature';
    const isResidential = this.currentStage === 'residential';
    const isUrban = this.currentStage === 'urban';
    const weather = this.currentWeather;
    const fog = this.scene.fog as THREE.Fog;

    if (weather === 'sunny') {
      this.sunBaseOffset.set(18, 32, 16);
      this.skyUniforms.uSunDir.value.set(0.32, 0.58, -0.75).normalize();
      this.skyUniforms.uSunColor.value.setHex(0xfff6d6);
      this.skyUniforms.uSunGlow.value = isUrban ? 0.35 : 0.65;
      this.starsPoints.visible = false;
      this.moonGroup.visible = false;
      this.cloudMat.color.setHex(0xffffff);
      this.cloudMat.emissive.setHex(0x000000);
      this.cloudMat.emissiveIntensity = 0;
      this.renderer.toneMappingExposure = 1.06;

      if (isNature) {
        this.skyUniforms.uTopColor.value.setHex(0x3ba8f2);
        this.skyUniforms.uMidColor.value.setHex(0x74d2ff);
        this.skyUniforms.uHorizonColor.value.setHex(0xb2ecff);
        this.scene.background = new THREE.Color(0x7dd8ff);
        fog.color.setHex(0x9be6ff);
        fog.near = 58;
        fog.far = 152;
        this.hemiLight.color.setHex(0xdff7ff);
        this.hemiLight.groundColor.setHex(0x3a7d4a);
        this.hemiLight.intensity = 1.5;
        this.sun.color.setHex(0xfff5dc);
        this.sun.intensity = 2.5;
        if (this.riverMat) {
          this.riverMat.color.setHex(0x3ad6ee);
          this.riverMat.roughness = 0.24;
          this.riverMat.metalness = 0.08;
        }
        if (this.foamStreakMat) {
          this.foamStreakMat.color.setHex(0xe6fbff);
          this.foamStreakMat.opacity = 0.42;
        }
      } else if (isResidential) {
        this.skyUniforms.uTopColor.value.setHex(0x46b0f5);
        this.skyUniforms.uMidColor.value.setHex(0x84d8ff);
        this.skyUniforms.uHorizonColor.value.setHex(0xc2f0ff);
        this.scene.background = new THREE.Color(0x88dcff);
        fog.color.setHex(0xb4ecff);
        fog.near = 58;
        fog.far = 152;
        this.hemiLight.color.setHex(0xdff7ff);
        this.hemiLight.groundColor.setHex(0x4b7c58);
        this.hemiLight.intensity = 1.5;
        this.sun.color.setHex(0xfff5dc);
        this.sun.intensity = 2.5;
        if (this.riverMat) {
          this.riverMat.color.setHex(0x32c8e4);
          this.riverMat.roughness = 0.24;
          this.riverMat.metalness = 0.08;
        }
        if (this.foamStreakMat) {
          this.foamStreakMat.color.setHex(0xe6fbff);
          this.foamStreakMat.opacity = 0.42;
        }
      } else {
        this.skyUniforms.uTopColor.value.setHex(0x6da4c4);
        this.skyUniforms.uMidColor.value.setHex(0xa2c8de);
        this.skyUniforms.uHorizonColor.value.setHex(0xc8dfeb);
        this.scene.background = new THREE.Color(0xa6cbe0);
        fog.color.setHex(0xc4dce8);
        fog.near = 64;
        fog.far = 172;
        this.hemiLight.color.setHex(0xe2f0f8);
        this.hemiLight.groundColor.setHex(0x3e4d54);
        this.hemiLight.intensity = 1.65;
        this.sun.color.setHex(0xfff7ea);
        this.sun.intensity = 2.35;
        if (this.riverMat) {
          this.riverMat.color.setHex(0x2c868a);
          this.riverMat.roughness = 0.18;
          this.riverMat.metalness = 0.16;
        }
        if (this.foamStreakMat) {
          this.foamStreakMat.color.setHex(0xdcf5f5);
          this.foamStreakMat.opacity = 0.24;
        }
      }
    } else if (weather === 'sunset') {
      // Golden hour / dusk with warm orange-pink-purple sky gradient
      this.sunBaseOffset.set(-22, 13, -18);
      this.skyUniforms.uTopColor.value.setHex(isUrban ? 0x3b2d5c : 0x4b346e);
      this.skyUniforms.uMidColor.value.setHex(isUrban ? 0xc7686e : 0xde6e68);
      this.skyUniforms.uHorizonColor.value.setHex(isUrban ? 0xf2a56b : 0xffb366);
      this.skyUniforms.uSunDir.value.set(-0.26, 0.16, -0.95).normalize();
      this.skyUniforms.uSunColor.value.setHex(0xffd27d);
      this.skyUniforms.uSunGlow.value = 1.25;
      this.scene.background = new THREE.Color(0xf59f6a);
      fog.color.setHex(isUrban ? 0xe09670 : 0xf4a472);
      fog.near = 52;
      fog.far = isUrban ? 164 : 150;
      this.starsPoints.visible = false;
      this.moonGroup.visible = false;
      this.cloudMat.color.setHex(0xffc9a3);
      this.cloudMat.emissive.setHex(0x6e2d1a);
      this.cloudMat.emissiveIntensity = 0.35;
      this.hemiLight.color.setHex(0xffbe8c);
      this.hemiLight.groundColor.setHex(isUrban ? 0x3a2a3e : 0x4c3044);
      this.hemiLight.intensity = 1.32;
      this.sun.color.setHex(0xff9b4a);
      this.sun.intensity = 2.65;
      this.renderer.toneMappingExposure = 1.05;
      if (this.riverMat) {
        this.riverMat.color.setHex(isUrban ? 0x346f7a : isResidential ? 0x2f8fa8 : 0x349bb3);
        this.riverMat.roughness = 0.16;
        this.riverMat.metalness = 0.22;
      }
      if (this.foamStreakMat) {
        this.foamStreakMat.color.setHex(0xffdfbf);
        this.foamStreakMat.opacity = isUrban ? 0.28 : 0.42;
      }
    } else if (weather === 'night') {
      // Deep navy-indigo night sky with stars, moon, cool moonlight, and warm glowing lights
      this.sunBaseOffset.set(16, 28, 12);
      this.skyUniforms.uTopColor.value.setHex(0x071024);
      this.skyUniforms.uMidColor.value.setHex(0x112247);
      this.skyUniforms.uHorizonColor.value.setHex(0x223a69);
      this.skyUniforms.uSunDir.value.set(0.32, 0.38, -0.86).normalize();
      this.skyUniforms.uSunColor.value.setHex(0xc8deff);
      this.skyUniforms.uSunGlow.value = 0.38;
      this.scene.background = new THREE.Color(0x16274a);
      fog.color.setHex(0x1c3159);
      fog.near = 50;
      fog.far = isUrban ? 168 : 152;
      this.starsPoints.visible = true;
      this.moonGroup.visible = true;
      this.cloudMat.color.setHex(0x364b70);
      this.cloudMat.emissive.setHex(0x12203b);
      this.cloudMat.emissiveIntensity = 0.25;
      this.hemiLight.color.setHex(0x5b82c4);
      this.hemiLight.groundColor.setHex(0x1c2c47);
      this.hemiLight.intensity = 1.18;
      this.sun.color.setHex(0xa8ccff);
      this.sun.intensity = 1.38;
      this.renderer.toneMappingExposure = 1.12;
      if (this.riverMat) {
        this.riverMat.color.setHex(isUrban ? 0x1a5066 : isResidential ? 0x1d6285 : 0x206d91);
        this.riverMat.roughness = 0.15;
        this.riverMat.metalness = 0.25;
      }
      if (this.foamStreakMat) {
        this.foamStreakMat.color.setHex(0x9ed4f5);
        this.foamStreakMat.opacity = isUrban ? 0.28 : 0.38;
      }
    } else {
      // Rain: overcast grey-blue sky, misty fog, moody water, 3D rain streaks & surface ripples
      this.sunBaseOffset.set(12, 30, 14);
      this.skyUniforms.uTopColor.value.setHex(0x475c6e);
      this.skyUniforms.uMidColor.value.setHex(0x687f91);
      this.skyUniforms.uHorizonColor.value.setHex(0x8fa4b5);
      this.skyUniforms.uSunDir.value.set(0.2, 0.7, -0.68).normalize();
      this.skyUniforms.uSunColor.value.setHex(0xd8e6f0);
      this.skyUniforms.uSunGlow.value = 0.15;
      this.scene.background = new THREE.Color(0x7d93a6);
      fog.color.setHex(0x8aa0b2);
      fog.near = 42;
      fog.far = isUrban ? 148 : 136;
      this.starsPoints.visible = false;
      this.moonGroup.visible = false;
      this.cloudMat.color.setHex(0x7c8f9e);
      this.cloudMat.emissive.setHex(0x283642);
      this.cloudMat.emissiveIntensity = 0.18;
      this.hemiLight.color.setHex(0xb8ccd9);
      this.hemiLight.groundColor.setHex(0x364a54);
      this.hemiLight.intensity = 1.48;
      this.sun.color.setHex(0xdbe8f2);
      this.sun.intensity = 1.45;
      this.renderer.toneMappingExposure = 1.02;
      if (this.riverMat) {
        this.riverMat.color.setHex(isUrban ? 0x1f5f6b : isResidential ? 0x24778c : 0x278399);
        this.riverMat.roughness = 0.16;
        this.riverMat.metalness = 0.22;
      }
      if (this.foamStreakMat) {
        this.foamStreakMat.color.setHex(0xcbe8f5);
        this.foamStreakMat.opacity = 0.36;
      }
    }

    this.sun.position.set(
      this.getRiverCenterX(0) + this.sunBaseOffset.x,
      this.sunBaseOffset.y,
      this.sunBaseOffset.z,
    );

    // Rain particles & ripples visibility
    const isRain = weather === 'rain';
    this.rainLines.visible = isRain;
    this.rainRippleMesh.visible = isRain;

    // Boat headlight, beam & deck lantern
    const isNight = weather === 'night';
    const isSunset = weather === 'sunset';
    this.boatHeadlight.intensity = isNight ? 56 : isSunset ? 22 : isRain ? 18 : 0;
    this.boatDeckLight.intensity = isNight ? 9.5 : isSunset ? 3.5 : isRain ? 2.5 : 0;
    this.boatLampMesh.visible = isNight || isSunset || isRain;
    this.boatBeamMesh.visible = isNight || isSunset;
    const beamMat = this.boatBeamMesh.material as THREE.ShaderMaterial;
    beamMat.uniforms.uOpacity.value = isNight ? 0.24 : 0.12;

    // Dock point lights
    const dockLightIntensity = isNight ? 18 : isSunset ? 8 : isRain ? 5 : 0;
    if (this.startDockLight) this.startDockLight.intensity = dockLightIntensity;
    if (this.goalDockLight) this.goalDockLight.intensity = dockLightIntensity * 1.2;

    // Streetlamp glow halos
    const showHalos = isNight || isSunset || isRain;
    this.streetlampHaloMat.opacity = isNight ? 0.56 : isSunset ? 0.34 : 0.22;
    for (const halo of this.streetlampHalos) {
      halo.visible = showHalos;
    }
    if (this.urbanStreetlampHaloMesh) {
      this.urbanStreetlampHaloMesh.visible = showHalos;
    }

    // Emissive material intensity updates across all stages
    const lampIntensity = isNight ? 2.8 : isSunset ? 1.5 : isRain ? 1.15 : 0.45;
    for (const mat of this.emissiveLampMats) {
      mat.emissiveIntensity = lampIntensity;
    }

    const warmWinIntensity = isNight ? 1.85 : isSunset ? 0.85 : isRain ? 0.42 : 0.0;
    for (const mat of this.emissiveWindowWarmMats) {
      mat.emissive.setHex(0xffcf75);
      mat.emissiveIntensity = warmWinIntensity;
    }

    const coolWinIntensity = isNight ? 1.25 : isSunset ? 0.48 : isRain ? 0.28 : 0.0;
    for (const mat of this.emissiveWindowCoolMats) {
      mat.emissive.setHex(isSunset ? 0xffb87a : 0x9cd8ff);
      mat.emissiveIntensity = coolWinIntensity;
    }

    const hazardIntensity = isNight ? 0.55 : isRain ? 0.22 : 0.0;
    for (const mat of this.emissiveHazardMats) {
      mat.emissive.setHex(0xffc933);
      mat.emissiveIntensity = hazardIntensity;
    }

    const trashGlow = isNight ? 0.36 : isRain ? 0.14 : 0.0;
    for (const mat of this.trashGlowMats) {
      mat.emissive.copy(mat.color);
      mat.emissiveIntensity = trashGlow;
    }

    // Distant horizon skyline subtle glow at night
    for (const item of this.horizonSkylineMats) {
      if (isNight) {
        item.mat.color.setHex(0x1f3052);
        item.mat.emissive.setHex(0x2a3b5c);
        item.mat.emissiveIntensity = 0.45;
      } else if (isSunset) {
        item.mat.color.setHex(item.baseColor).lerp(new THREE.Color(0xc97e75), 0.35);
        item.mat.emissive.setHex(0x3a2028);
        item.mat.emissiveIntensity = 0.2;
      } else {
        item.mat.color.setHex(item.baseColor);
        item.mat.emissive.setHex(0x000000);
        item.mat.emissiveIntensity = 0;
      }
    }

    this.setBoatFlash(0);
  }

  private static smootherstep(t: number): number {
    const c = Math.max(0, Math.min(1, t));
    return c * c * c * (c * (c * 6 - 15) + 10);
  }

  public getCurveXAtDistance(s: number): number {
    const startStraight = 48;
    const startRamp = 60;
    const goalStraight = 55;
    const goalRamp = 70;
    const courseLength = STAGES[this.currentStage].courseDistance;
    const goalStraightStart = courseLength - goalStraight;

    if (s <= startStraight || s >= goalStraightStart) {
      return 0;
    }

    const startEnv =
      s < startStraight + startRamp
        ? RiverWorld.smootherstep((s - startStraight) / startRamp)
        : 1;
    const goalEnv =
      s > goalStraightStart - goalRamp
        ? RiverWorld.smootherstep((goalStraightStart - s) / goalRamp)
        : 1;
    const envelope = startEnv * goalEnv;

    const u = s - startStraight;
    if (this.currentStage === 'urban') {
      return envelope * (14.0 * Math.sin(u * 0.028) + 5.8 * Math.sin(u * 0.061));
    }
    if (this.currentStage === 'residential') {
      return envelope * (13.0 * Math.sin(u * 0.026) - 5.5 * Math.sin(u * 0.054));
    }
    return envelope * (15.0 * Math.sin(u * 0.023) + 6.0 * Math.sin(u * 0.049));
  }

  public getCurveSlopeAtDistance(s: number): number {
    const eps = 0.25;
    return (this.getCurveXAtDistance(s + eps) - this.getCurveXAtDistance(s - eps)) / (2 * eps);
  }

  public getRiverCenterX(z: number): number {
    return this.getCurveXAtDistance(this.scrollDistance - z);
  }

  public getRiverSlope(z: number): number {
    return this.getCurveSlopeAtDistance(this.scrollDistance - z);
  }

  public getRiverYaw(z: number): number {
    return -Math.atan(this.getRiverSlope(z));
  }

  public setScrollDistance(dist: number): void {
    this.scrollDistance = dist;
    this.updateCurvedGeometry();
    this.syncSceneryTransforms();
  }

  private setupLighting(): void {
    const hemi = new THREE.HemisphereLight(0xdff7ff, 0x3a7d4a, 1.5);
    this.scene.add(hemi);
    this.hemiLight = hemi;

    const sun = new THREE.DirectionalLight(0xfff5dc, 2.5);
    sun.position.set(18, 32, 16);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 95;
    sun.shadow.camera.left = -28;
    sun.shadow.camera.right = 28;
    sun.shadow.camera.top = 34;
    sun.shadow.camera.bottom = -22;
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.sun = sun;
  }

  private setupSkyAndHorizon(): void {
    // Gradient sky dome (zenith -> mid -> horizon + soft sun/moon glow)
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color(0x3ba8f2) },
      uMidColor: { value: new THREE.Color(0x74d2ff) },
      uHorizonColor: { value: new THREE.Color(0xb2ecff) },
      uSunDir: { value: new THREE.Vector3(0.32, 0.58, -0.75).normalize() },
      uSunColor: { value: new THREE.Color(0xfff6d6) },
      uSunGlow: { value: 0.65 },
    };
    const skyGeo = new THREE.SphereGeometry(205, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uSunGlow;
        varying vec3 vWorldDir;
        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
          col = mix(col, uTopColor, smoothstep(0.24, 0.85, h));
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          float halo = pow(sunDot, 12.0) * 0.35 + pow(sunDot, 120.0) * 0.9;
          col += uSunColor * halo * uSunGlow;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.skyDome.frustumCulled = false;
    this.scene.add(this.skyDome);

    // Night starfield in the upper sky dome
    const starCount = 240;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.14 + Math.random() * 0.84);
      const r = 185;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xeaf4ff,
      size: 1.5,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.9,
      fog: false,
      depthWrite: false,
    });
    this.starsPoints = new THREE.Points(starGeo, starMat);
    this.starsPoints.visible = false;
    this.starsPoints.frustumCulled = false;
    this.scene.add(this.starsPoints);

    // Glowing night moon with soft outer halo
    this.moonGroup = new THREE.Group();
    const moonDisc = new THREE.Mesh(
      new THREE.SphereGeometry(5.8, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff8dc, fog: false }),
    );
    const moonHalo = new THREE.Mesh(
      new THREE.SphereGeometry(10.5, 16, 12),
      new THREE.MeshBasicMaterial({
        color: 0xaad0ff,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    this.moonGroup.add(moonDisc);
    this.moonGroup.add(moonHalo);
    this.moonGroup.position.set(66, 39, -148);
    this.moonGroup.visible = false;
    this.scene.add(this.moonGroup);

    this.horizonGroup = new THREE.Group();
    this.scene.add(this.horizonGroup);

    this.natureHorizonGroup = new THREE.Group();
    this.residentialHorizonGroup = new THREE.Group();
    this.urbanHorizonGroup = new THREE.Group();
    this.horizonGroup.add(this.natureHorizonGroup);
    this.horizonGroup.add(this.residentialHorizonGroup);
    this.horizonGroup.add(this.urbanHorizonGroup);

    // Stage 1: Distant low-poly sunlit mountain range
    const hillMatFar = new THREE.MeshStandardMaterial({
      color: 0x5ab885,
      roughness: 0.9,
      flatShading: true,
    });
    const hillMatMid = new THREE.MeshStandardMaterial({
      color: 0x3fa362,
      roughness: 0.88,
      flatShading: true,
    });

    const hillConfigs = [
      { x: -92, z: -135, r: 34, h: 28, mat: hillMatFar },
      { x: -58, z: -138, r: 32, h: 25, mat: hillMatFar },
      { x: -22, z: -142, r: 28, h: 22, mat: hillMatFar },
      { x: 24, z: -140, r: 30, h: 25, mat: hillMatFar },
      { x: 60, z: -134, r: 36, h: 30, mat: hillMatFar },
      { x: 96, z: -132, r: 34, h: 27, mat: hillMatFar },
      { x: -42, z: -122, r: 22, h: 16, mat: hillMatMid },
      { x: 46, z: -120, r: 24, h: 17, mat: hillMatMid },
    ];
    for (const hc of hillConfigs) {
      const geo = new THREE.ConeGeometry(hc.r, hc.h, 6);
      const mesh = new THREE.Mesh(geo, hc.mat);
      mesh.position.set(hc.x, hc.h * 0.42 - 1, hc.z);
      this.natureHorizonGroup.add(mesh);
    }

    // Stage 2: Soft distant suburban hills + stylized town skyline silhouettes
    const urbanHillMat = new THREE.MeshStandardMaterial({
      color: 0x7bc2a8,
      roughness: 0.92,
      flatShading: true,
    });
    for (const hc of [
      { x: -86, z: -146, r: 38, h: 20 },
      { x: -34, z: -148, r: 34, h: 17 },
      { x: 28, z: -148, r: 36, h: 18 },
      { x: 84, z: -144, r: 38, h: 21 },
    ]) {
      const mesh = new THREE.Mesh(new THREE.ConeGeometry(hc.r, hc.h, 6), urbanHillMat);
      mesh.position.set(hc.x, hc.h * 0.42 - 1, hc.z);
      this.residentialHorizonGroup.add(mesh);
    }

    const skylineColors = [0xb4d4e6, 0xc8dce8, 0xd9d3c7];
    const skylineMats = skylineColors.map((col) => {
      const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.85, flatShading: true });
      this.horizonSkylineMats.push({ mat, baseColor: col });
      return mat;
    });
    const skylineSpecs = [
      [-92, 12, 18, 10], [-76, 14, 14, 10], [-60, 11, 22, 10], [-46, 15, 16, 10],
      [-32, 10, 12, 9], [30, 12, 15, 10], [44, 14, 21, 10], [60, 11, 14, 9],
      [74, 15, 19, 10], [90, 13, 15, 10],
    ];
    for (let i = 0; i < skylineSpecs.length; i++) {
      const [bx, bw, bh, bd] = skylineSpecs[i];
      const bldg = new THREE.Mesh(
        new THREE.BoxGeometry(bw, bh, bd),
        skylineMats[i % skylineMats.length],
      );
      bldg.position.set(bx, bh * 0.5 - 1, -134 - (i % 3) * 4);
      this.residentialHorizonGroup.add(bldg);
    }

    // Stage 3: Dense distant metropolitan skyscraper skyline
    const metroSpecsColors: Array<[number, number]> = [
      [0x89aec2, 0.65],
      [0xa4c0d0, 0.72],
      [0xbed0db, 0.78],
      [0x749db2, 0.60],
    ];
    const metroMats = metroSpecsColors.map(([col, rough]) => {
      const mat = new THREE.MeshStandardMaterial({ color: col, roughness: rough, flatShading: true });
      this.horizonSkylineMats.push({ mat, baseColor: col });
      return mat;
    });
    const metroSpecs = [
      [-98, 16, 48, 14], [-80, 14, 58, 13], [-64, 18, 42, 14], [-46, 15, 64, 14],
      [-30, 13, 46, 12], [-14, 14, 54, 12], [2, 16, 40, 12], [18, 15, 62, 14],
      [34, 14, 48, 12], [50, 18, 56, 14], [68, 15, 44, 13], [86, 16, 52, 14],
    ];
    const metroGeoBuckets: THREE.BufferGeometry[][] = metroMats.map(() => []);
    for (let i = 0; i < metroSpecs.length; i++) {
      const [bx, bw, bh, bd] = metroSpecs[i];
      const g = new THREE.BoxGeometry(bw, bh, bd);
      g.translate(bx, bh * 0.5 - 1, -152 - (i % 3) * 6);
      metroGeoBuckets[i % metroMats.length].push(g);
    }
    for (let m = 0; m < metroMats.length; m++) {
      const bucket = metroGeoBuckets[m];
      if (bucket.length === 0) continue;
      const merged = mergeGeometries(bucket, false);
      for (const g of bucket) g.dispose();
      if (merged) {
        const mesh = new THREE.Mesh(merged, metroMats[m]);
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        this.urbanHorizonGroup.add(mesh);
      }
    }

    // Shared stylized puffy low-poly clouds high in the sky (single InstancedMesh)
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.85,
      flatShading: true,
    });
    this.cloudMat = cloudMat;
    const cloudSpots = [
      [-55, 25, -88, 1.3],
      [-28, 26, -85, 1.4],
      [18, 30, -105, 1.8],
      [48, 24, -75, 1.3],
      [-10, 29, -118, 1.6],
      [75, 27, -95, 1.5],
    ];
    const cloudOffsets = [
      [0, 0, 0, 3.2],
      [-2.8, -0.4, 0.4, 2.3],
      [2.7, -0.3, -0.3, 2.4],
      [0.4, 1.1, 0.2, 2.1],
    ];
    const cloudGeo = new THREE.IcosahedronGeometry(1, 1);
    const cloudInstanced = new THREE.InstancedMesh(
      cloudGeo,
      cloudMat,
      cloudSpots.length * cloudOffsets.length,
    );
    cloudInstanced.castShadow = false;
    cloudInstanced.receiveShadow = false;
    cloudInstanced.frustumCulled = false;
    let cIdx = 0;
    for (const [cx, cy, cz, sc] of cloudSpots) {
      for (const [ox, oy, oz, rad] of cloudOffsets) {
        this._dummyPos.set(cx + ox * sc, cy + oy * sc, cz + oz * sc);
        this._dummyQuat.identity();
        this._dummyScale.set(1.2 * rad * sc, 0.65 * rad * sc, 0.9 * rad * sc);
        this._dummyMat.compose(this._dummyPos, this._dummyQuat, this._dummyScale);
        cloudInstanced.setMatrixAt(cIdx++, this._dummyMat);
      }
    }
    cloudInstanced.instanceMatrix.needsUpdate = true;
    this.horizonGroup.add(cloudInstanced);
  }

  private setupBoatLighting(): void {
    // Forward bow headlight spotlight illuminating the river ahead at night/dusk/rain
    this.boatHeadlight = new THREE.SpotLight(0xfff1c4, 0, 40, Math.PI / 4.2, 0.55, 1.4);
    this.boatHeadlight.position.set(0, 1.65, -1.6);
    const target = new THREE.Object3D();
    target.position.set(0, 0.0, -15.0);
    this.boatGroup.add(target);
    this.boatHeadlight.target = target;
    this.boatGroup.add(this.boatHeadlight);

    // Warm deck/cabin lantern point light so the boat itself stays crisp & cozy at night
    this.boatDeckLight = new THREE.PointLight(0xffd27d, 0, 14, 1.7);
    this.boatDeckLight.position.set(0, 2.15, 0.2);
    this.boatGroup.add(this.boatDeckLight);

    // Glowing bow headlamp bulb
    this.boatLampMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xfff7d6 }),
    );
    this.boatLampMesh.position.set(0, 1.45, -1.85);
    this.boatLampMesh.visible = false;
    this.boatGroup.add(this.boatLampMesh);

    // Subtle volumetric-style headlight beam cone fading smoothly ahead of the bow
    const beamGeo = new THREE.ConeGeometry(3.4, 13.5, 20, 1, true);
    beamGeo.translate(0, -6.75, 0);
    beamGeo.rotateX(Math.PI / 2 - 0.12);
    const beamMat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(0xffeeb0) },
        uOpacity: { value: 0.22 },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float fade = pow(clamp(vUv.y, 0.0, 1.0), 1.85);
          float tipSoft = smoothstep(1.0, 0.88, vUv.y);
          gl_FragColor = vec4(uColor, fade * tipSoft * uOpacity);
        }
      `,
    });
    this.boatBeamMesh = new THREE.Mesh(beamGeo, beamMat);
    this.boatBeamMesh.position.set(0, 1.42, -1.85);
    this.boatBeamMesh.visible = false;
    this.boatGroup.add(this.boatBeamMesh);
  }

  private setupRainSystem(): void {
    const dropCount = 260;
    this.rainPositions = new Float32Array(dropCount * 2 * 3);
    this.rainDrops = [];
    for (let i = 0; i < dropCount; i++) {
      this.rainDrops.push({
        x: (Math.random() - 0.5) * 54,
        y: Math.random() * 24,
        z: -62 + Math.random() * 78,
        speed: 32 + Math.random() * 14,
        len: 1.05 + Math.random() * 0.75,
      });
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0xdcf2ff,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(rainGeo, rainMat);
    this.rainLines.visible = false;
    this.rainLines.frustumCulled = false;
    this.scene.add(this.rainLines);

    // Expanding river surface rain ripples (single InstancedMesh)
    const rippleCount = 26;
    const rippleGeo = new THREE.RingGeometry(0.14, 0.24, 12);
    rippleGeo.rotateX(-Math.PI / 2);
    const rippleMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.rainRippleMesh = new THREE.InstancedMesh(rippleGeo, rippleMat, rippleCount);
    this.rainRippleMesh.visible = false;
    this.rainRippleMesh.frustumCulled = false;
    this.scene.add(this.rainRippleMesh);
    this.rainRipples = [];
    for (let i = 0; i < rippleCount; i++) {
      const maxAge = 0.35 + Math.random() * 0.25;
      const z = -10 - Math.random() * 42;
      this.rainRipples.push({
        z,
        age: Math.random() * maxAge,
        maxAge,
        maxScale: 1.5 + Math.random() * 1.4,
        laneX: (Math.random() - 0.5) * 19.0,
      });
      this._dummyPos.set(0, 0.045, z);
      this._dummyQuat.identity();
      this._dummyScale.setScalar(0.001);
      this._dummyMat.compose(this._dummyPos, this._dummyQuat, this._dummyScale);
      this.rainRippleMesh.setMatrixAt(i, this._dummyMat);
      this._dummyColor.setRGB(0, 0, 0);
      this.rainRippleMesh.setColorAt(i, this._dummyColor);
    }
    this.rainRippleMesh.instanceMatrix.needsUpdate = true;
    if (this.rainRippleMesh.instanceColor) {
      this.rainRippleMesh.instanceColor.needsUpdate = true;
    }
  }

  public async loadAssets(): Promise<void> {
    const texLoader = new THREE.TextureLoader();
    const loadTex = (url: string, rx: number, ry: number): Promise<THREE.Texture> =>
      new Promise((resolve) => {
        texLoader.load(
          url,
          (t) => {
            t.colorSpace = THREE.SRGBColorSpace;
            t.wrapS = THREE.RepeatWrapping;
            t.wrapT = THREE.RepeatWrapping;
            t.repeat.set(rx, ry);
            resolve(t);
          },
          undefined,
          () => {
            const fallback = new THREE.DataTexture(new Uint8Array([180, 185, 190, 255]), 1, 1);
            fallback.needsUpdate = true;
            resolve(fallback);
          },
        );
      });

    [
      this.waterTex,
      this.grassTex,
      this.embankmentTex,
      this.walkwayTex,
      this.urbanConcreteTex,
      this.redBrickTex,
    ] = await Promise.all([
      loadTex('assets/textures/water_diffuse.png', 3, 22),
      loadTex('assets/textures/bank_grass.png', 3, 18),
      loadTex('assets/textures/concrete_embankment.png', 1.4, 42),
      loadTex('assets/textures/walkway_paving.png', 1.6, 36),
      loadTex('assets/textures/urban_concrete.png', 1.1, 34),
      loadTex('assets/textures/red_brick.png', 1.5, 1.5),
    ]);

    this.buildRiverAndBanks();

    const gltfLoader = new GLTFLoader();
    const loadGlb = async (url: string, scale = 1.0): Promise<THREE.Group> => {
      const gltf = await gltfLoader.loadAsync(url);
      const root = gltf.scene;
      root.scale.setScalar(scale);
      root.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = child as THREE.Mesh;
          m.castShadow = true;
          m.receiveShadow = true;
        }
      });
      return root;
    };

    const [
      boat,
      bottle,
      can,
      tire,
      rockReef,
      sandbar,
      bridgePier,
      riverBuoy,
      mooredBarge,
      startDock,
      goalDock,
      tree,
      rock,
      houseA,
      houseB,
      houseC,
      apartment,
      streetlamp,
      urbanTree,
      hedgeFence,
      bankStairs,
      brickViaductBay,
      skyscraperGlass,
      skyscraperOffice,
      urbanMidrise,
    ] = await Promise.all([
      loadGlb('assets/models/boat.glb', 1.0),
      loadGlb('assets/models/trash_bottle.glb', 1.35),
      loadGlb('assets/models/trash_can.glb', 1.35),
      loadGlb('assets/models/trash_tire.glb', 1.25),
      loadGlb('assets/models/rock_reef.glb', 1.0),
      loadGlb('assets/models/sandbar.glb', 1.0),
      loadGlb('assets/models/bridge_pier.glb', 1.0),
      loadGlb('assets/models/river_buoy.glb', 1.0),
      loadGlb('assets/models/moored_barge.glb', 1.0),
      loadGlb('assets/models/start_dock.glb', 1.0),
      loadGlb('assets/models/goal_dock.glb', 1.0),
      loadGlb('assets/models/tree.glb', 1.15),
      loadGlb('assets/models/rock.glb', 1.1),
      loadGlb('assets/models/house_a.glb', 1.05),
      loadGlb('assets/models/house_b.glb', 1.05),
      loadGlb('assets/models/house_c.glb', 1.05),
      loadGlb('assets/models/apartment.glb', 1.02),
      loadGlb('assets/models/streetlamp.glb', 1.0),
      loadGlb('assets/models/urban_tree.glb', 1.05),
      loadGlb('assets/models/hedge_fence.glb', 1.0),
      loadGlb('assets/models/bank_stairs.glb', 1.0),
      loadGlb('assets/models/brick_viaduct_bay.glb', 1.0),
      loadGlb('assets/models/skyscraper_glass.glb', 1.0),
      loadGlb('assets/models/skyscraper_office.glb', 1.0),
      loadGlb('assets/models/urban_midrise.glb', 1.0),
    ]);

    // Apply tiled red-brick texture cleanly onto the viaduct's brick material
    brickViaductBay.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
        if (mat && mat.name.includes('ViaductBrick')) {
          mat.map = this.redBrickTex;
          mat.color.setHex(0xee9f88);
          mat.roughness = 0.80;
          mat.needsUpdate = true;
        }
      }
    });

    // Attach crisp Japanese signboards onto the dock models
    const startSign = this.createDockSignMesh('スタート', '船着き場', '#0b5c7a', '#74f2ff', '#ffffff', 2.22, 0.86);
    startSign.position.set(10.55, 2.45, -3.51);
    startDock.add(startSign);

    const goalSign = this.createDockSignMesh('ゴール', '船着き場', '#d92626', '#ffd13b', '#ffffff', 4.45, 1.14);
    goalSign.position.set(10.30, 5.85, 4.80);
    goalDock.add(goalSign);

    this.models = {
      boat,
      bottle,
      can,
      tire,
      rockReef,
      sandbar,
      bridgePier,
      riverBuoy,
      mooredBarge,
      startDock,
      goalDock,
      tree,
      rock,
      houseA,
      houseB,
      houseC,
      apartment,
      streetlamp,
      urbanTree,
      hedgeFence,
      bankStairs,
      brickViaductBay,
      skyscraperGlass,
      skyscraperOffice,
      urbanMidrise,
    };

    // Mount boat into boatGroup
    const boatInstance = this.models.boat.clone(true);
    this.boatMaterials = [];
    boatInstance.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        if (mesh.material) {
          const clonedMat = (mesh.material as THREE.MeshStandardMaterial).clone();
          mesh.material = clonedMat;
          this.boatMaterials.push(clonedMat);
        }
      }
    });
    this.boatGroup.add(boatInstance);

    this.registerEmissiveMaterials();
    this.populateNatureScenery();
    this.populateResidentialScenery();
    this.populateUrbanScenery();
    this.setStage(this.currentStage);
  }

  private registerEmissiveMaterials(): void {
    const seen = new Set<THREE.Material>();
    const lampNames = ['LampGlobe', 'DockLantern', 'GoalLantern', 'BuoyBeacon', 'BargeBeacon', 'EcoBeacon'];
    const warmWinNames = ['HouseAWin', 'HouseBWin', 'HouseCWin', 'AptWin', 'MidWin', 'BargeWin', 'ViaductGlass'];
    const coolWinNames = ['OffWin', 'SkyGlass', 'SkyGlassDark'];
    const hazardNames = ['PierHazardYellow'];

    const scanGroup = (root: THREE.Object3D, isTrash = false) => {
      root.traverse((child) => {
        if (!(child as THREE.Mesh).isMesh) return;
        const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
        if (!mat || !mat.isMeshStandardMaterial || seen.has(mat)) return;
        seen.add(mat);
        if (isTrash) {
          this.trashGlowMats.push(mat);
          return;
        }
        const name = mat.name || '';
        if (lampNames.some((n) => name.includes(n))) {
          if (mat.emissive.getHex() === 0x000000) {
            mat.emissive.setHex(0xffd275);
          }
          this.emissiveLampMats.push(mat);
        } else if (warmWinNames.some((n) => name.includes(n))) {
          this.emissiveWindowWarmMats.push(mat);
        } else if (coolWinNames.some((n) => name.includes(n))) {
          this.emissiveWindowCoolMats.push(mat);
        } else if (hazardNames.some((n) => name.includes(n))) {
          this.emissiveHazardMats.push(mat);
        }
      });
    };

    scanGroup(this.models.bottle, true);
    scanGroup(this.models.can, true);
    scanGroup(this.models.tire, true);

    for (const model of [
      this.models.streetlamp,
      this.models.startDock,
      this.models.goalDock,
      this.models.riverBuoy,
      this.models.mooredBarge,
      this.models.bridgePier,
      this.models.houseA,
      this.models.houseB,
      this.models.houseC,
      this.models.apartment,
      this.models.brickViaductBay,
      this.models.skyscraperGlass,
      this.models.skyscraperOffice,
      this.models.urbanMidrise,
    ]) {
      scanGroup(model);
    }
  }

  private attachStreetlampHalo(lamp: THREE.Group): void {
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), this.streetlampHaloMat);
    halo.position.set(0, 4.35, 0);
    halo.visible = false;
    lamp.add(halo);
    this.streetlampHalos.push(halo);
  }

  private registerCurvedRibbon(
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    receiveShadow: boolean,
    recomputeNormals: boolean,
    parent: THREE.Object3D = this.scene,
    stage?: StageId,
  ): THREE.Mesh {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const count = pos.count;
    const baseX = new Float32Array(count);
    const baseZ = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      baseX[i] = pos.getX(i);
      baseZ[i] = pos.getZ(i);
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = receiveShadow;
    mesh.frustumCulled = false;
    parent.add(mesh);
    this.curvedRibbons.push({ mesh, baseX, baseZ, recomputeNormals, stage });
    return mesh;
  }

  private updateCurvedGeometry(): void {
    for (const ribbon of this.curvedRibbons) {
      if (ribbon.stage && ribbon.stage !== this.currentStage) continue;
      const geo = ribbon.mesh.geometry;
      const pos = geo.attributes.position as THREE.BufferAttribute;
      const { baseX, baseZ } = ribbon;
      for (let i = 0; i < pos.count; i++) {
        pos.setX(i, baseX[i] + this.getRiverCenterX(baseZ[i]));
      }
      pos.needsUpdate = true;
      if (ribbon.recomputeNormals) {
        geo.computeVertexNormals();
      }
    }
  }

  private buildRiverAndBanks(): void {
    const zSegs = 76;
    const riverLength = 190;
    const centerZ = -68;

    // Shared vibrant stylized river surface
    const riverGeo = new THREE.PlaneGeometry(25, riverLength, 2, zSegs);
    riverGeo.rotateX(-Math.PI / 2);
    riverGeo.translate(0, 0, centerZ);
    this.riverMat = new THREE.MeshStandardMaterial({
      map: this.waterTex,
      color: 0x3ad6ee,
      roughness: 0.24,
      metalness: 0.08,
    });
    this.registerCurvedRibbon(riverGeo, this.riverMat, true, false);

    // Shared animated flowing foam streaks on the river surface (single InstancedMesh)
    const streakCount = 34;
    const streakGeo = new THREE.PlaneGeometry(0.24, 5.2);
    streakGeo.rotateX(-Math.PI / 2);
    const streakMat = new THREE.MeshBasicMaterial({
      color: 0xe6fbff,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.foamStreakMat = streakMat;
    this.foamStreakMesh = new THREE.InstancedMesh(streakGeo, streakMat, streakCount);
    this.foamStreakMesh.frustumCulled = false;
    this.scene.add(this.foamStreakMesh);
    for (let i = 0; i < streakCount; i++) {
      const laneX = (Math.random() - 0.5) * 19.5;
      const z = -135 + Math.random() * 155;
      const scaleX = 0.6 + Math.random() * 0.9;
      const scaleY = 0.7 + Math.random() * 1.1;
      this.foamStreaks.push({
        z,
        laneX,
        scaleX,
        scaleY,
        speedMult: 1.05 + Math.random() * 0.25,
      });
      this._dummyPos.set(this.getRiverCenterX(z) + laneX, 0.03, z);
      this._dummyQuat.setFromAxisAngle(this._yAxis, this.getRiverYaw(z));
      this._dummyScale.set(scaleX, 1, scaleY);
      this._dummyMat.compose(this._dummyPos, this._dummyQuat, this._dummyScale);
      this.foamStreakMesh.setMatrixAt(i, this._dummyMat);
    }
    this.foamStreakMesh.instanceMatrix.needsUpdate = true;

    const shoreFoamMat = new THREE.MeshBasicMaterial({
      color: 0xe8fdff,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });

    // --- Stage 1 (Nature): Sloped earthy & grassy riverbanks ---
    const bankMat = new THREE.MeshStandardMaterial({
      map: this.grassTex,
      color: 0x76cc5a,
      roughness: 0.85,
    });
    const edgeSoilMat = new THREE.MeshStandardMaterial({
      color: 0xb68d58,
      roughness: 0.92,
      flatShading: true,
    });

    for (const side of [-1, 1] as const) {
      const foamGeo = new THREE.PlaneGeometry(0.6, riverLength, 1, zSegs);
      foamGeo.rotateX(-Math.PI / 2);
      foamGeo.translate(side * 10.65, 0.04, centerZ);
      this.registerCurvedRibbon(foamGeo, shoreFoamMat, false, false, this.natureBankGroup, 'nature');

      const slopeGeo = new THREE.PlaneGeometry(3.25, riverLength, 1, zSegs);
      slopeGeo.rotateX(-Math.PI / 2);
      slopeGeo.rotateZ(side * 0.57);
      slopeGeo.translate(side * 11.65, 0.52, centerZ);
      this.registerCurvedRibbon(slopeGeo, edgeSoilMat, true, true, this.natureBankGroup, 'nature');

      const terraceGeo = new THREE.PlaneGeometry(54, riverLength, 1, zSegs);
      terraceGeo.rotateX(-Math.PI / 2);
      terraceGeo.translate(side * 39.8, 1.35, centerZ);
      this.registerCurvedRibbon(terraceGeo, bankMat, true, false, this.natureBankGroup, 'nature');
    }

    // --- Stage 2 (Residential): Concrete embankments (護岸), coping, paved walkways & residential ground ---
    const embankmentMat = new THREE.MeshStandardMaterial({
      map: this.embankmentTex,
      color: 0xdce2e6,
      roughness: 0.84,
    });
    const copingMat = new THREE.MeshStandardMaterial({
      color: 0xedf1f4,
      roughness: 0.72,
      flatShading: true,
    });
    const walkwayMat = new THREE.MeshStandardMaterial({
      map: this.walkwayTex,
      color: 0xf4eee2,
      roughness: 0.82,
    });
    const residentialGroundMat = new THREE.MeshStandardMaterial({
      map: this.grassTex,
      color: 0x8cd074,
      roughness: 0.86,
    });

    for (const side of [-1, 1] as const) {
      // Waterline foam strip against concrete revetment
      const foamGeo = new THREE.PlaneGeometry(0.55, riverLength, 1, zSegs);
      foamGeo.rotateX(-Math.PI / 2);
      foamGeo.translate(side * 10.55, 0.04, centerZ);
      this.registerCurvedRibbon(foamGeo, shoreFoamMat, false, false, this.residentialBankGroup, 'residential');

      // Sloped concrete embankment wall (護岸) rising from water (y=-0.35) to walkway edge (y=1.40)
      const embGeo = new THREE.PlaneGeometry(3.15, riverLength, 1, zSegs);
      embGeo.rotateX(-Math.PI / 2);
      embGeo.rotateZ(side * 0.60);
      embGeo.translate(side * 11.65, 0.54, centerZ);
      this.registerCurvedRibbon(embGeo, embankmentMat, true, true, this.residentialBankGroup, 'residential');

      // Clean top concrete coping curb along the embankment edge
      const copingGeo = new THREE.PlaneGeometry(0.52, riverLength, 1, zSegs);
      copingGeo.rotateX(-Math.PI / 2);
      copingGeo.translate(side * 13.05, 1.43, centerZ);
      this.registerCurvedRibbon(copingGeo, copingMat, true, false, this.residentialBankGroup, 'residential');

      // Paved riverside pedestrian walkway / promenade (遊歩道, x = 13.3..17.7, y = 1.40)
      const walkGeo = new THREE.PlaneGeometry(4.5, riverLength, 1, zSegs);
      walkGeo.rotateX(-Math.PI / 2);
      walkGeo.translate(side * 15.5, 1.40, centerZ);
      this.registerCurvedRibbon(walkGeo, walkwayMat, true, false, this.residentialBankGroup, 'residential');

      // Residential neighborhood ground / yards extending wide outward
      const groundGeo = new THREE.PlaneGeometry(52, riverLength, 1, zSegs);
      groundGeo.rotateX(-Math.PI / 2);
      groundGeo.translate(side * 43.7, 1.38, centerZ);
      this.registerCurvedRibbon(groundGeo, residentialGroundMat, true, false, this.residentialBankGroup, 'residential');
    }

    // --- Stage 3 (Urban): Deep vertical concrete canal walls, damp waterline, ledges & urban plazas ---
    const urbanWallMat = new THREE.MeshStandardMaterial({
      map: this.urbanConcreteTex,
      color: 0xadb4b8,
      roughness: 0.86,
    });
    const urbanDampBaseMat = new THREE.MeshStandardMaterial({
      color: 0x576661,
      roughness: 0.78,
      flatShading: true,
    });
    const urbanLedgeMat = new THREE.MeshStandardMaterial({
      map: this.walkwayTex,
      color: 0xc2c7ca,
      roughness: 0.84,
    });
    const urbanCopingMat = new THREE.MeshStandardMaterial({
      color: 0x767d82,
      roughness: 0.78,
      flatShading: true,
    });
    const urbanGroundMat = new THREE.MeshStandardMaterial({
      color: 0x8d959b,
      roughness: 0.88,
    });
    const urbanFoamMat = new THREE.MeshBasicMaterial({
      color: 0xc8ecec,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });

    // Left bank (-1): Deep concrete retaining wall supporting the red-brick arch viaduct
    const urbanZSegs = 48;
    const leftFoamGeo = new THREE.PlaneGeometry(0.45, riverLength, 1, urbanZSegs);
    leftFoamGeo.rotateX(-Math.PI / 2);
    leftFoamGeo.translate(-10.45, 0.04, centerZ);
    this.registerCurvedRibbon(leftFoamGeo, urbanFoamMat, false, false, this.urbanBankGroup, 'urban');

    const leftDampGeo = new THREE.PlaneGeometry(1.15, riverLength, 1, urbanZSegs);
    leftDampGeo.rotateX(-Math.PI / 2);
    leftDampGeo.rotateZ(-1.12);
    leftDampGeo.translate(-10.72, 0.14, centerZ);
    this.registerCurvedRibbon(leftDampGeo, urbanDampBaseMat, false, false, this.urbanBankGroup, 'urban');

    const leftWallGeo = new THREE.PlaneGeometry(2.25, riverLength, 1, urbanZSegs);
    leftWallGeo.rotateX(-Math.PI / 2);
    leftWallGeo.rotateZ(-1.26);
    leftWallGeo.translate(-11.24, 1.50, centerZ);
    this.registerCurvedRibbon(leftWallGeo, urbanWallMat, false, false, this.urbanBankGroup, 'urban');

    const leftLedgeGeo = new THREE.PlaneGeometry(4.2, riverLength, 1, urbanZSegs);
    leftLedgeGeo.rotateX(-Math.PI / 2);
    leftLedgeGeo.translate(-13.55, 2.50, centerZ);
    this.registerCurvedRibbon(leftLedgeGeo, urbanLedgeMat, false, false, this.urbanBankGroup, 'urban');

    const leftCityGroundGeo = new THREE.PlaneGeometry(60, riverLength, 1, urbanZSegs);
    leftCityGroundGeo.rotateX(-Math.PI / 2);
    leftCityGroundGeo.translate(-45.5, 2.48, centerZ);
    this.registerCurvedRibbon(leftCityGroundGeo, urbanGroundMat, false, false, this.urbanBankGroup, 'urban');

    // Right bank (+1): Lower dock-compatible concrete wall + walkway ledge + upper deep retaining wall
    const rightFoamGeo = new THREE.PlaneGeometry(0.45, riverLength, 1, urbanZSegs);
    rightFoamGeo.rotateX(-Math.PI / 2);
    rightFoamGeo.translate(10.45, 0.04, centerZ);
    this.registerCurvedRibbon(rightFoamGeo, urbanFoamMat, false, false, this.urbanBankGroup, 'urban');

    const rightLowWallGeo = new THREE.PlaneGeometry(2.15, riverLength, 1, urbanZSegs);
    rightLowWallGeo.rotateX(-Math.PI / 2);
    rightLowWallGeo.rotateZ(1.08);
    rightLowWallGeo.translate(11.02, 0.56, centerZ);
    this.registerCurvedRibbon(rightLowWallGeo, urbanWallMat, true, false, this.urbanBankGroup, 'urban');

    const rightLedgeGeo = new THREE.PlaneGeometry(2.55, riverLength, 1, urbanZSegs);
    rightLedgeGeo.rotateX(-Math.PI / 2);
    rightLedgeGeo.translate(12.72, 1.44, centerZ);
    this.registerCurvedRibbon(rightLedgeGeo, urbanLedgeMat, true, false, this.urbanBankGroup, 'urban');

    const rightUpperWallGeo = new THREE.PlaneGeometry(1.85, riverLength, 1, urbanZSegs);
    rightUpperWallGeo.rotateX(-Math.PI / 2);
    rightUpperWallGeo.rotateZ(1.28);
    rightUpperWallGeo.translate(14.12, 2.30, centerZ);
    this.registerCurvedRibbon(rightUpperWallGeo, urbanWallMat, false, false, this.urbanBankGroup, 'urban');

    const rightCopingGeo = new THREE.PlaneGeometry(0.85, riverLength, 1, urbanZSegs);
    rightCopingGeo.rotateX(-Math.PI / 2);
    rightCopingGeo.translate(14.78, 3.16, centerZ);
    this.registerCurvedRibbon(rightCopingGeo, urbanCopingMat, false, false, this.urbanBankGroup, 'urban');

    const rightCityGroundGeo = new THREE.PlaneGeometry(60, riverLength, 1, urbanZSegs);
    rightCityGroundGeo.rotateX(-Math.PI / 2);
    rightCityGroundGeo.translate(45.1, 3.12, centerZ);
    this.registerCurvedRibbon(rightCityGroundGeo, urbanGroundMat, false, false, this.urbanBankGroup, 'urban');

    this.updateCurvedGeometry();
  }

  private createGuardrailSegment(): THREE.Group {
    const group = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: 0xeaf0f4, roughness: 0.45, metalness: 0.25 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xf7fafc, roughness: 0.35, metalness: 0.3 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0x1cc5dc, roughness: 0.4 });

    // Top & mid rails spanning ~6.8m along Z
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 6.85), railMat);
    topRail.position.set(0, 0.94, 0);
    topRail.castShadow = true;
    topRail.receiveShadow = true;
    group.add(topRail);

    const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 6.85), railMat);
    midRail.position.set(0, 0.54, 0);
    midRail.castShadow = true;
    group.add(midRail);

    // Subtle teal reflector accent bar on top rail
    const accent = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.06, 0.9), stripeMat);
    accent.position.set(0, 0.94, 0);
    group.add(accent);

    // Vertical posts
    for (const pz of [-2.3, 0, 2.3]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.0, 0.12), postMat);
      post.position.set(0, 0.5, pz);
      post.castShadow = true;
      post.receiveShadow = true;
      group.add(post);
    }

    return group;
  }

  private populateNatureScenery(): void {
    const numRows = 24;
    for (let i = 0; i < numRows; i++) {
      const z = -140 + (i / numRows) * 165;
      for (const side of [-1, 1] as const) {
        const tree = this.models.tree.clone(true);
        const laneX = side * (14.5 + ((i * 7 + (side > 0 ? 3 : 0)) % 9) * 1.6);
        const tz = z + (side > 0 ? 3.5 : 0);
        const sc = 0.85 + ((i * 13 + (side > 0 ? 5 : 1)) % 7) * 0.1;
        tree.position.set(this.getRiverCenterX(tz) + laneX, 1.25, tz);
        tree.rotation.y = (i * 1.7 + side) % (Math.PI * 2);
        tree.scale.setScalar(sc);
        this.natureSceneryGroup.add(tree);
        this.natureProps.push({ obj: tree, side, laneX, hideNearDock: true });

        if (i % 2 === 0) {
          const rock = this.models.rock.clone(true);
          const rLaneX = side * (12.2 + ((i * 3) % 4) * 0.6);
          const rz = z + 2.2;
          rock.position.set(this.getRiverCenterX(rz) + rLaneX, 0.75, rz);
          rock.rotation.y = i * 2.1;
          rock.scale.setScalar(0.75 + (i % 3) * 0.28);
          this.natureSceneryGroup.add(rock);
          this.natureProps.push({ obj: rock, side, laneX: rLaneX, hideNearDock: true });
        }
      }
    }
  }

  private populateResidentialScenery(): void {
    const numRows = 24;
    const span = 165;
    const buildingTemplates = [
      this.models.houseA,
      this.models.houseB,
      this.models.houseC,
      this.models.apartment,
      this.models.houseB,
      this.models.houseA,
      this.models.houseC,
    ];

    for (let i = 0; i < numRows; i++) {
      const z = -140 + (i / numRows) * span;

      for (const side of [-1, 1] as const) {
        const faceRiverYaw = side === 1 ? 0 : Math.PI;
        const hasStairs = (i % 6 === 2 && side === -1) || (i % 6 === 5 && side === 1);

        // 1. Riverside Guardrail along embankment edge (omitted at stairways & docks)
        if (!hasStairs) {
          const rail = this.createGuardrailSegment();
          const railLaneX = side * 13.15;
          rail.position.set(this.getRiverCenterX(z) + railLaneX, 1.40, z);
          this.residentialSceneryGroup.add(rail);
          this.residentialProps.push({
            obj: rail,
            side,
            laneX: railLaneX,
            alignToRiver: true,
            baseYaw: 0,
            hideNearDock: true,
          });
        } else {
          // Occasional concrete stairs descending the embankment to the river
          const stairs = this.models.bankStairs.clone(true);
          const sLaneX = side * 11.7;
          stairs.position.set(this.getRiverCenterX(z) + sLaneX, 0.0, z);
          this.residentialSceneryGroup.add(stairs);
          this.residentialProps.push({
            obj: stairs,
            side,
            laneX: sLaneX,
            alignToRiver: true,
            baseYaw: faceRiverYaw,
            hideNearDock: true,
          });
        }

        // 2. Streetlamps lining the outer edge of the riverside walkway
        if (i % 3 === (side === 1 ? 1 : 0)) {
          const lamp = this.models.streetlamp.clone(true);
          this.attachStreetlampHalo(lamp);
          const lampLaneX = side * 16.95;
          const lz = z + 1.2;
          lamp.position.set(this.getRiverCenterX(lz) + lampLaneX, 1.40, lz);
          this.residentialSceneryGroup.add(lamp);
          this.residentialProps.push({
            obj: lamp,
            side,
            laneX: lampLaneX,
            alignToRiver: true,
            baseYaw: faceRiverYaw,
            hideNearDock: true,
          });
        }

        // 3. Hedges, fences, and street trees along the residential property line
        if (i % 2 === 0) {
          const hedge = this.models.hedgeFence.clone(true);
          const hLaneX = side * 18.2;
          hedge.position.set(this.getRiverCenterX(z) + hLaneX, 1.38, z);
          this.residentialSceneryGroup.add(hedge);
          this.residentialProps.push({
            obj: hedge,
            side,
            laneX: hLaneX,
            alignToRiver: true,
            baseYaw: faceRiverYaw,
            hideNearDock: true,
          });
        } else {
          const uTree = this.models.urbanTree.clone(true);
          const tLaneX = side * 18.0;
          const tz = z + (side > 0 ? 0.8 : -0.6);
          uTree.position.set(this.getRiverCenterX(tz) + tLaneX, 1.38, tz);
          uTree.scale.setScalar(0.88 + ((i * 5 + (side > 0 ? 2 : 0)) % 4) * 0.08);
          this.residentialSceneryGroup.add(uTree);
          this.residentialProps.push({
            obj: uTree,
            side,
            laneX: tLaneX,
            alignToRiver: false,
            baseYaw: (i * 1.3) % (Math.PI * 2),
            hideNearDock: true,
          });
        }

        // 4. Front-row residential houses & small apartments (every 2nd row = ~13.75m spacing)
        if (i % 2 === (side === 1 ? 0 : 1)) {
          const bIdx = (i * 3 + (side > 0 ? 0 : 2)) % buildingTemplates.length;
          const bldg = buildingTemplates[bIdx].clone(true);
          const isApt = bIdx === 3;
          const bLaneX = side * (isApt ? 23.6 : 22.6 + ((i * 7) % 3) * 0.75);
          const bz = z + (side > 0 ? 1.0 : -1.0);
          bldg.position.set(this.getRiverCenterX(bz) + bLaneX, 1.38, bz);
          const sc = isApt ? 1.0 : 0.94 + ((i * 11 + (side > 0 ? 1 : 3)) % 4) * 0.05;
          bldg.scale.setScalar(sc);
          this.residentialSceneryGroup.add(bldg);
          this.residentialProps.push({
            obj: bldg,
            side,
            laneX: bLaneX,
            alignToRiver: true,
            baseYaw: faceRiverYaw,
            hideNearDock: false,
          });
        }

        // 5. Second-row background houses & apartments for rich neighborhood depth
        if (i % 2 === (side === 1 ? 1 : 0)) {
          const bIdx = (i * 5 + (side > 0 ? 3 : 1)) % buildingTemplates.length;
          const bldg2 = buildingTemplates[bIdx].clone(true);
          const bLaneX2 = side * (32.8 + ((i * 3) % 4) * 1.4);
          const bz2 = z + 2.4;
          bldg2.position.set(this.getRiverCenterX(bz2) + bLaneX2, 1.38, bz2);
          bldg2.scale.setScalar(0.95 + ((i * 7) % 3) * 0.08);
          this.residentialSceneryGroup.add(bldg2);
          this.residentialProps.push({
            obj: bldg2,
            side,
            laneX: bLaneX2,
            alignToRiver: true,
            baseYaw: faceRiverYaw,
            hideNearDock: false,
          });
        }
      }
    }
  }

  private extractMergedParts(
    root: THREE.Object3D,
  ): Array<{ geometry: THREE.BufferGeometry; material: THREE.Material }> {
    root.updateMatrixWorld(true);
    const byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>();

    root.traverse((child) => {
      if (!(child as THREE.Mesh).isMesh) return;
      const mesh = child as THREE.Mesh;
      const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      if (!mat || !mesh.geometry) return;

      const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      geo.applyMatrix4(mesh.matrixWorld);
      let list = byMaterial.get(mat);
      if (!list) {
        list = [];
        byMaterial.set(mat, list);
      }
      list.push(geo);
    });

    const parts: Array<{ geometry: THREE.BufferGeometry; material: THREE.Material }> = [];
    for (const [material, geos] of byMaterial.entries()) {
      if (geos.length === 0) continue;
      if (geos.length === 1) {
        parts.push({ geometry: geos[0], material });
        continue;
      }
      // Ensure all geometries in the bucket share the exact same attribute keys
      const commonKeys = Object.keys(geos[0].attributes).filter((key) =>
        geos.every((g) => Boolean(g.attributes[key])),
      );
      for (const g of geos) {
        for (const key of Object.keys(g.attributes)) {
          if (!commonKeys.includes(key)) {
            g.deleteAttribute(key);
          }
        }
      }
      const merged = mergeGeometries(geos, false);
      for (const g of geos) g.dispose();
      if (merged) {
        parts.push({ geometry: merged, material });
      }
    }
    return parts;
  }

  private createInstancedBatch(
    template: THREE.Object3D,
    items: InstancedPropItem[],
    parent: THREE.Object3D,
    options?: {
      castShadow?: boolean;
      receiveShadow?: boolean;
      haloOffsetY?: number;
    },
  ): InstancedPropBatch {
    const parts = this.extractMergedParts(template);
    const meshes: THREE.InstancedMesh[] = [];
    const castShadow = options?.castShadow ?? false;
    const receiveShadow = options?.receiveShadow ?? false;

    for (const part of parts) {
      const inst = new THREE.InstancedMesh(part.geometry, part.material, items.length);
      inst.castShadow = castShadow;
      inst.receiveShadow = receiveShadow;
      inst.frustumCulled = false;
      parent.add(inst);
      meshes.push(inst);
    }

    let haloMesh: THREE.InstancedMesh | undefined;
    if (options?.haloOffsetY !== undefined) {
      const haloGeo = new THREE.SphereGeometry(0.75, 10, 8);
      haloMesh = new THREE.InstancedMesh(haloGeo, this.streetlampHaloMat, items.length);
      haloMesh.visible = false;
      haloMesh.frustumCulled = false;
      parent.add(haloMesh);
    }

    return { meshes, items, haloMesh, haloOffsetY: options?.haloOffsetY };
  }

  private createUrbanRailingSegment(lengthZ = 8.4): THREE.Group {
    const group = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: 0x2a3137, roughness: 0.48, metalness: 0.55 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x353e46, roughness: 0.42, metalness: 0.6 });

    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, lengthZ), railMat);
    topRail.position.set(0, 0.96, 0);
    group.add(topRail);

    const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, lengthZ), railMat);
    midRail.position.set(0, 0.52, 0);
    group.add(midRail);

    const half = lengthZ * 0.42;
    for (const pz of [-half, -half * 0.33, half * 0.33, half]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.0, 0.09), postMat);
      post.position.set(0, 0.5, pz);
      group.add(post);
    }

    return group;
  }

  private populateUrbanScenery(): void {
    const span = 165;
    this.urbanInstancedBatches = [];

    // 1. Left bank (-1): Continuous 20-bay Red-Brick Elevated Arch Viaduct right atop the deep concrete wall
    const viaductBays = 20;
    const viaductItems: InstancedPropItem[] = [];
    for (let i = 0; i < viaductBays; i++) {
      const z = -140 + (i / viaductBays) * span;
      viaductItems.push({
        y: 2.48,
        z,
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        side: -1,
        laneX: -15.05,
        alignToRiver: true,
        baseYaw: Math.PI,
        hideNearDock: false,
      });
    }
    this.urbanInstancedBatches.push(
      this.createInstancedBatch(this.models.brickViaductBay, viaductItems, this.urbanSceneryGroup),
    );

    // 2. Right bank (+1): Dark steel urban railings, streetlamps, and overhanging trees
    const railRows = 20;
    const railItems: InstancedPropItem[] = [];
    const lampItems: InstancedPropItem[] = [];
    const treeItems: InstancedPropItem[] = [];

    for (let i = 0; i < railRows; i++) {
      const z = -140 + (i / railRows) * span;

      railItems.push({
        y: 3.16,
        z,
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        side: 1,
        laneX: 14.35,
        alignToRiver: true,
        baseYaw: 0,
        hideNearDock: false,
      });

      railItems.push({
        y: 1.44,
        z,
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        side: 1,
        laneX: 11.62,
        alignToRiver: true,
        baseYaw: 0,
        hideNearDock: true,
      });

      if (i % 3 === 1) {
        lampItems.push({
          y: 3.12,
          z,
          scaleX: 1,
          scaleY: 1,
          scaleZ: 1,
          side: 1,
          laneX: 15.25,
          alignToRiver: true,
          baseYaw: 0,
          hideNearDock: false,
        });
      }
      if (i % 3 === 0) {
        const sc = 1.32 + (i % 3) * 0.14;
        treeItems.push({
          y: 3.10,
          z: z + 1.8,
          scaleX: sc,
          scaleY: sc,
          scaleZ: sc,
          side: 1,
          laneX: 15.65,
          alignToRiver: false,
          baseYaw: (i * 1.9) % (Math.PI * 2),
          hideNearDock: false,
        });
      }
    }

    const railTemplate = this.createUrbanRailingSegment(8.45);
    this.urbanInstancedBatches.push(
      this.createInstancedBatch(railTemplate, railItems, this.urbanSceneryGroup),
    );

    const lampBatch = this.createInstancedBatch(
      this.models.streetlamp,
      lampItems,
      this.urbanSceneryGroup,
      { haloOffsetY: 4.35 },
    );
    this.urbanStreetlampHaloMesh = lampBatch.haloMesh ?? null;
    this.urbanInstancedBatches.push(lampBatch);

    this.urbanInstancedBatches.push(
      this.createInstancedBatch(this.models.urbanTree, treeItems, this.urbanSceneryGroup),
    );

    // 3. Towering Modern Skyscrapers & Mid-Rise Urban Office Buildings on both sides of the river
    const leftFrontTemplates = [
      this.models.skyscraperGlass,
      this.models.urbanMidrise,
      this.models.skyscraperOffice,
      this.models.skyscraperGlass,
    ];
    const rightFrontTemplates = [
      this.models.urbanMidrise,
      this.models.skyscraperOffice,
      this.models.urbanMidrise,
      this.models.skyscraperGlass,
    ];

    const glassItems: InstancedPropItem[] = [];
    const officeItems: InstancedPropItem[] = [];
    const midriseItems: InstancedPropItem[] = [];
    const pushTower = (tpl: THREE.Group, item: InstancedPropItem) => {
      if (tpl === this.models.skyscraperGlass) {
        glassItems.push(item);
      } else if (tpl === this.models.skyscraperOffice) {
        officeItems.push(item);
      } else {
        midriseItems.push(item);
      }
    };

    const towerRows = 10;
    for (let i = 0; i < towerRows; i++) {
      const z = -140 + (i / towerRows) * span;

      // Left bank front skyline rising directly behind the red-brick viaduct
      const lTpl = leftFrontTemplates[i % leftFrontTemplates.length];
      const lIsMid = lTpl === this.models.urbanMidrise;
      const lLaneX = -(lIsMid ? 24.0 : 25.8 + (i % 2) * 1.6);
      const lHeightScale = 0.92 + ((i * 7) % 4) * 0.10;
      pushTower(lTpl, {
        y: 2.48,
        z,
        scaleX: 1.0,
        scaleY: lHeightScale,
        scaleZ: 1.0,
        side: -1,
        laneX: lLaneX,
        alignToRiver: true,
        baseYaw: Math.PI,
        hideNearDock: false,
      });

      // Left bank deep second-row high-rises for dense metropolitan skyline depth
      const lBackTpl = i % 2 === 0 ? this.models.skyscraperOffice : this.models.skyscraperGlass;
      pushTower(lBackTpl, {
        y: 2.48,
        z: z + 7.5,
        scaleX: 1.08,
        scaleY: 1.08 + (i % 3) * 0.12,
        scaleZ: 1.08,
        side: -1,
        laneX: -(41.5 + (i % 3) * 2.5),
        alignToRiver: true,
        baseYaw: Math.PI,
        hideNearDock: false,
      });

      // Right bank front urban office towers & mid-rise buildings
      const rTpl = rightFrontTemplates[(i + 1) % rightFrontTemplates.length];
      const rIsMid = rTpl === this.models.urbanMidrise;
      const rLaneX = rIsMid ? 22.8 : 24.8 + (i % 2) * 1.5;
      pushTower(rTpl, {
        y: 3.12,
        z: z + 4.5,
        scaleX: 1.0,
        scaleY: 0.90 + ((i * 5) % 4) * 0.09,
        scaleZ: 1.0,
        side: 1,
        laneX: rLaneX,
        alignToRiver: true,
        baseYaw: 0,
        hideNearDock: false,
      });

      // Right bank second-row skyscrapers
      const rBackTpl = i % 2 === 0 ? this.models.skyscraperGlass : this.models.skyscraperOffice;
      pushTower(rBackTpl, {
        y: 3.12,
        z: z + 11.0,
        scaleX: 1.05,
        scaleY: 1.05 + (i % 3) * 0.10,
        scaleZ: 1.05,
        side: 1,
        laneX: 39.5 + (i % 3) * 2.2,
        alignToRiver: true,
        baseYaw: 0,
        hideNearDock: false,
      });
    }

    if (glassItems.length > 0) {
      this.urbanInstancedBatches.push(
        this.createInstancedBatch(this.models.skyscraperGlass, glassItems, this.urbanSceneryGroup),
      );
    }
    if (officeItems.length > 0) {
      this.urbanInstancedBatches.push(
        this.createInstancedBatch(this.models.skyscraperOffice, officeItems, this.urbanSceneryGroup),
      );
    }
    if (midriseItems.length > 0) {
      this.urbanInstancedBatches.push(
        this.createInstancedBatch(this.models.urbanMidrise, midriseItems, this.urbanSceneryGroup),
      );
    }
  }

  private getActiveSceneryProps(): SceneryProp[] {
    if (this.currentStage === 'nature') return this.natureProps;
    if (this.currentStage === 'residential') return this.residentialProps;
    return this.urbanProps;
  }

  private syncSceneryTransforms(): void {
    const startDockVisible = Boolean(this.startDockObj?.visible);
    const startDockZ = this.startDockObj?.position.z ?? 9999;
    const goalDockVisible = Boolean(this.goalDockObj?.visible);
    const goalDockZ = this.goalDockObj?.position.z ?? 9999;

    if (this.currentStage === 'urban') {
      for (const batch of this.urbanInstancedBatches) {
        const { meshes, items, haloMesh, haloOffsetY } = batch;
        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          let hidden = false;
          if (item.hideNearDock && item.side === 1 && item.laneX < 19.0) {
            const blocksStart = startDockVisible && Math.abs(item.z - startDockZ) < 11.5;
            const blocksGoal = goalDockVisible && Math.abs(item.z - goalDockZ) < 12.5;
            hidden = blocksStart || blocksGoal;
          }

          if (hidden) {
            this._dummyPos.set(0, -100, item.z);
            this._dummyQuat.identity();
            this._dummyScale.set(0, 0, 0);
            this._dummyMat.compose(this._dummyPos, this._dummyQuat, this._dummyScale);
            for (let m = 0; m < meshes.length; m++) {
              meshes[m].setMatrixAt(i, this._dummyMat);
            }
            if (haloMesh) {
              haloMesh.setMatrixAt(i, this._dummyMat);
            }
            continue;
          }

          const wx = this.getRiverCenterX(item.z) + item.laneX;
          const yaw = item.alignToRiver ? this.getRiverYaw(item.z) + item.baseYaw : item.baseYaw;
          this._dummyPos.set(wx, item.y, item.z);
          this._dummyQuat.setFromAxisAngle(this._yAxis, yaw);
          this._dummyScale.set(item.scaleX, item.scaleY, item.scaleZ);
          this._dummyMat.compose(this._dummyPos, this._dummyQuat, this._dummyScale);
          for (let m = 0; m < meshes.length; m++) {
            meshes[m].setMatrixAt(i, this._dummyMat);
          }
          if (haloMesh) {
            this._dummyPos.set(wx, item.y + (haloOffsetY ?? 4.35), item.z);
            this._dummyQuat.identity();
            this._dummyScale.set(1, 1, 1);
            this._dummyMat.compose(this._dummyPos, this._dummyQuat, this._dummyScale);
            haloMesh.setMatrixAt(i, this._dummyMat);
          }
        }
        for (let m = 0; m < meshes.length; m++) {
          meshes[m].instanceMatrix.needsUpdate = true;
        }
        if (haloMesh) {
          haloMesh.instanceMatrix.needsUpdate = true;
        }
      }
      return;
    }

    const activeProps = this.getActiveSceneryProps();
    for (const sp of activeProps) {
      const pz = sp.obj.position.z;
      sp.obj.position.x = this.getRiverCenterX(pz) + sp.laneX;
      if (sp.alignToRiver) {
        sp.obj.rotation.y = this.getRiverYaw(pz) + (sp.baseYaw ?? 0);
      }

      if (sp.hideNearDock && sp.side === 1 && sp.laneX < 19.0) {
        const blocksStart = startDockVisible && Math.abs(pz - startDockZ) < 11.5;
        const blocksGoal = goalDockVisible && Math.abs(pz - goalDockZ) < 12.5;
        sp.obj.visible = !(blocksStart || blocksGoal);
      } else {
        sp.obj.visible = true;
      }
    }
  }

  public createTrashMesh(kind: TrashKind): THREE.Group {
    const wrapper = new THREE.Group();
    const base =
      kind === 'tire'
        ? this.models.tire.clone(true)
        : kind === 'can'
          ? this.models.can.clone(true)
          : this.models.bottle.clone(true);
    wrapper.add(base);

    const ringColor = kind === 'tire' ? 0xffe047 : kind === 'can' ? 0xff9278 : 0x8ef7ff;
    const ringGeo = new THREE.RingGeometry(0.62, 0.88, 16);
    const ringMat = new THREE.MeshBasicMaterial({
      color: ringColor,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    wrapper.add(ring);

    this.scene.add(wrapper);
    return wrapper;
  }

  public createObstacleMesh(kind: ObstacleKind): THREE.Group {
    const wrapper = new THREE.Group();
    const base =
      kind === 'sandbar'
        ? this.models.sandbar.clone(true)
        : kind === 'bridge_pier'
          ? this.models.bridgePier.clone(true)
          : kind === 'river_buoy'
            ? this.models.riverBuoy.clone(true)
            : kind === 'moored_barge'
              ? this.models.mooredBarge.clone(true)
              : this.models.rockReef.clone(true);
    wrapper.add(base);

    const foamRings: Array<{ mesh: THREE.Mesh; baseScaleX: number; baseScaleY: number }> = [];

    if (kind === 'rock_reef') {
      const innerGeo = new THREE.RingGeometry(1.38, 1.98, 16);
      const innerMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const inner = new THREE.Mesh(innerGeo, innerMat);
      inner.rotation.x = -Math.PI / 2;
      inner.position.y = 0.055;
      inner.scale.set(1.08, 1.24, 1.0);
      wrapper.add(inner);
      foamRings.push({ mesh: inner, baseScaleX: 1.08, baseScaleY: 1.24 });

      const outerGeo = new THREE.RingGeometry(1.86, 2.38, 16);
      const outerMat = new THREE.MeshBasicMaterial({
        color: 0xd8faff,
        transparent: true,
        opacity: 0.36,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const outer = new THREE.Mesh(outerGeo, outerMat);
      outer.rotation.x = -Math.PI / 2;
      outer.position.y = 0.045;
      outer.scale.set(1.12, 1.28, 1.0);
      wrapper.add(outer);
      foamRings.push({ mesh: outer, baseScaleX: 1.12, baseScaleY: 1.28 });
    } else if (kind === 'sandbar') {
      const shoalGeo = new THREE.RingGeometry(1.58, 2.32, 20);
      const shoalMat = new THREE.MeshBasicMaterial({
        color: 0x7ef2f8,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const shoal = new THREE.Mesh(shoalGeo, shoalMat);
      shoal.rotation.x = -Math.PI / 2;
      shoal.position.y = 0.04;
      shoal.scale.set(1.04, 1.44, 1.0);
      wrapper.add(shoal);
      foamRings.push({ mesh: shoal, baseScaleX: 1.04, baseScaleY: 1.44 });

      const rippleGeo = new THREE.RingGeometry(1.56, 1.94, 20);
      const rippleMat = new THREE.MeshBasicMaterial({
        color: 0xf0feff,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ripple = new THREE.Mesh(rippleGeo, rippleMat);
      ripple.rotation.x = -Math.PI / 2;
      ripple.position.y = 0.055;
      ripple.scale.set(1.05, 1.44, 1.0);
      wrapper.add(ripple);
      foamRings.push({ mesh: ripple, baseScaleX: 1.05, baseScaleY: 1.44 });
    } else if (kind === 'bridge_pier') {
      // Crisp whitewater current collar + yellow hazard telegraph ring around concrete bridge pier
      const innerGeo = new THREE.RingGeometry(1.42, 1.96, 16);
      const innerMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const inner = new THREE.Mesh(innerGeo, innerMat);
      inner.rotation.x = -Math.PI / 2;
      inner.position.y = 0.055;
      inner.scale.set(1.02, 1.42, 1.0);
      wrapper.add(inner);
      foamRings.push({ mesh: inner, baseScaleX: 1.02, baseScaleY: 1.42 });

      const warnGeo = new THREE.RingGeometry(1.88, 2.28, 16);
      const warnMat = new THREE.MeshBasicMaterial({
        color: 0xffe066,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const warn = new THREE.Mesh(warnGeo, warnMat);
      warn.rotation.x = -Math.PI / 2;
      warn.position.y = 0.045;
      warn.scale.set(1.04, 1.44, 1.0);
      wrapper.add(warn);
      foamRings.push({ mesh: warn, baseScaleX: 1.04, baseScaleY: 1.44 });
    } else if (kind === 'moored_barge') {
      // Elongated water ripple + amber hazard ring around moored work barge
      const innerGeo = new THREE.RingGeometry(1.56, 2.02, 18);
      const innerMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.68,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const inner = new THREE.Mesh(innerGeo, innerMat);
      inner.rotation.x = -Math.PI / 2;
      inner.position.y = 0.055;
      inner.scale.set(1.05, 1.56, 1.0);
      wrapper.add(inner);
      foamRings.push({ mesh: inner, baseScaleX: 1.05, baseScaleY: 1.56 });

      const warnGeo = new THREE.RingGeometry(1.96, 2.34, 18);
      const warnMat = new THREE.MeshBasicMaterial({
        color: 0xffa84c,
        transparent: true,
        opacity: 0.44,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const warn = new THREE.Mesh(warnGeo, warnMat);
      warn.rotation.x = -Math.PI / 2;
      warn.position.y = 0.045;
      warn.scale.set(1.08, 1.60, 1.0);
      wrapper.add(warn);
      foamRings.push({ mesh: warn, baseScaleX: 1.08, baseScaleY: 1.60 });
    } else {
      // Bright concentric warning ripples around floating river buoy
      const innerGeo = new THREE.RingGeometry(1.18, 1.56, 18);
      const innerMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.74,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const inner = new THREE.Mesh(innerGeo, innerMat);
      inner.rotation.x = -Math.PI / 2;
      inner.position.y = 0.055;
      wrapper.add(inner);
      foamRings.push({ mesh: inner, baseScaleX: 1.0, baseScaleY: 1.0 });

      const outerGeo = new THREE.RingGeometry(1.52, 1.92, 18);
      const outerMat = new THREE.MeshBasicMaterial({
        color: 0xffb366,
        transparent: true,
        opacity: 0.44,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const outer = new THREE.Mesh(outerGeo, outerMat);
      outer.rotation.x = -Math.PI / 2;
      outer.position.y = 0.045;
      wrapper.add(outer);
      foamRings.push({ mesh: outer, baseScaleX: 1.0, baseScaleY: 1.0 });
    }

    wrapper.userData.foamRings = foamRings;
    this.scene.add(wrapper);
    return wrapper;
  }

  private createDockSignMesh(
    title: string,
    subtitle: string,
    bgColor: string,
    borderColor: string,
    textColor: string,
    width: number,
    height: number,
  ): THREE.Mesh {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 72px "Hiragino Maru Gothic ProN", "Yu Gothic UI", "Meiryo", sans-serif';
    ctx.fillText(title, canvas.width / 2, 74);

    ctx.fillStyle = borderColor;
    ctx.font = '800 42px "Hiragino Maru Gothic ProN", "Yu Gothic UI", "Meiryo", sans-serif';
    ctx.fillText(subtitle, canvas.width / 2, 144);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: tex });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
    return mesh;
  }

  public ensureStartDock(): THREE.Group {
    if (!this.startDockObj) {
      this.startDockObj = this.models.startDock.clone(true);
      const isNight = this.currentWeather === 'night';
      const isSunset = this.currentWeather === 'sunset';
      const isRain = this.currentWeather === 'rain';
      this.startDockLight = new THREE.PointLight(
        0xffce73,
        isNight ? 18 : isSunset ? 8 : isRain ? 5 : 0,
        24,
        1.6,
      );
      this.startDockLight.position.set(9.4, 3.6, -1.5);
      this.startDockObj.add(this.startDockLight);
      this.scene.add(this.startDockObj);
    }
    this.startDockObj.visible = true;
    return this.startDockObj;
  }

  public hideStartDock(): void {
    if (this.startDockObj) {
      this.startDockObj.visible = false;
    }
  }

  public ensureGoalDock(): THREE.Group {
    if (!this.goalDockObj) {
      this.goalDockObj = this.models.goalDock.clone(true);
      const isNight = this.currentWeather === 'night';
      const isSunset = this.currentWeather === 'sunset';
      const isRain = this.currentWeather === 'rain';
      this.goalDockLight = new THREE.PointLight(
        0xffd478,
        (isNight ? 18 : isSunset ? 8 : isRain ? 5 : 0) * 1.2,
        28,
        1.5,
      );
      this.goalDockLight.position.set(9.6, 4.4, 1.5);
      this.goalDockObj.add(this.goalDockLight);
      this.scene.add(this.goalDockObj);
    }
    this.goalDockObj.visible = true;
    return this.goalDockObj;
  }

  public hideGoalDock(): void {
    if (this.goalDockObj) {
      this.goalDockObj.visible = false;
    }
  }

  public placeDockAtZ(dock: THREE.Group, z: number): void {
    dock.position.set(this.getRiverCenterX(z), 0, z);
    dock.rotation.y = this.getRiverYaw(z);
  }

  public setBoatFlash(invulnTime: number): void {
    const flashing = invulnTime > 0 && Math.floor(invulnTime * 14) % 2 === 0;
    const isNight = this.currentWeather === 'night';
    const isSunset = this.currentWeather === 'sunset';
    const isRain = this.currentWeather === 'rain';

    for (const mat of this.boatMaterials) {
      if (flashing) {
        mat.emissive.setHex(0xff3b30);
        mat.emissiveIntensity = 0.65;
      } else if (mat.name.includes('EcoBeacon')) {
        mat.emissive.setHex(0x33f2a6);
        mat.emissiveIntensity = isNight ? 2.4 : isSunset ? 1.6 : isRain ? 1.4 : 1.0;
      } else if (mat.name.includes('CabinGlass')) {
        mat.emissive.setHex(0xffd478);
        mat.emissiveIntensity = isNight ? 1.15 : isSunset ? 0.55 : isRain ? 0.32 : 0.0;
      } else {
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
      }
    }
  }

  private getParticleMaterial(color: number): THREE.MeshBasicMaterial {
    let mat = this.particleMatCache.get(color);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color });
      this.particleMatCache.set(color, mat);
    }
    return mat;
  }

  public spawnPickupBurst(pos: THREE.Vector3, kind: TrashKind): void {
    const color = kind === 'tire' ? 0xffe047 : kind === 'can' ? 0xff7e67 : 0x74f2ff;
    const count = kind === 'tire' ? 16 : 11;
    for (let i = 0; i < count; i++) {
      const mat = this.getParticleMaterial(i % 3 === 0 ? 0xffffff : color);
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.set(pos.x, pos.y + 0.45, pos.z);
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 2.8 + Math.random() * 3.8;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(angle) * spd,
        vy: 3.6 + Math.random() * 3.4,
        vz: Math.sin(angle) * spd,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.25,
        gravity: 11.5,
        baseScale: kind === 'tire' ? 1.35 : 1.0,
      });
    }
  }

  public spawnSplashBurst(pos: THREE.Vector3): void {
    for (let i = 0; i < 16; i++) {
      const mat = this.getParticleMaterial(i % 2 === 0 ? 0xffffff : 0x99f3ff);
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.set(pos.x, 0.35, pos.z);
      const angle = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 5.0;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(angle) * spd,
        vy: 4.0 + Math.random() * 3.5,
        vz: Math.sin(angle) * spd + 2.5,
        life: 0,
        maxLife: 0.5 + Math.random() * 0.2,
        gravity: 13.0,
        baseScale: 1.2,
      });
    }
  }

  public spawnGoalConfetti(boatX: number): void {
    const palette = [0xff4d4f, 0xffd13b, 0x1cc5dc, 0x2cc76f, 0xff8c24];
    for (let i = 0; i < 36; i++) {
      const mat = this.getParticleMaterial(palette[i % palette.length]);
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.set(boatX + (Math.random() - 0.5) * 7, 2.2 + Math.random() * 2.5, -1.5);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 8,
        vy: 4.5 + Math.random() * 5.5,
        vz: (Math.random() - 0.5) * 6,
        life: 0,
        maxLife: 1.2 + Math.random() * 0.6,
        gravity: 6.5,
        baseScale: 1.3,
      });
    }
  }

  public updateEnvironment(
    dt: number,
    scrollSpeed: number,
    boatLaneX: number,
    waterFlowSpeed?: number,
  ): void {
    this.waterTime += dt;
    const distDelta = scrollSpeed * dt;
    const flowDelta = (waterFlowSpeed ?? scrollSpeed) * dt;
    this.scrollDistance += distDelta;

    this.updateCurvedGeometry();

    const boatCenterX = this.getRiverCenterX(0);
    const boatWorldX = boatCenterX + boatLaneX;
    const boatYaw = this.getRiverYaw(0);

    this.sun.position.set(
      boatCenterX + this.sunBaseOffset.x,
      this.sunBaseOffset.y,
      this.sunBaseOffset.z,
    );
    this.sun.target.position.set(boatCenterX, 0, -18);
    this.sun.target.updateMatrixWorld();
    this.horizonGroup.position.x = boatCenterX * 0.35;
    this.skyDome.position.x = boatCenterX;
    this.starsPoints.position.x = boatCenterX;
    this.moonGroup.position.x = boatCenterX + 62;

    // Scroll water & riverbank textures toward the boat (+Z)
    this.waterTex.offset.y += flowDelta * 0.115;
    this.waterTex.offset.x = Math.sin(this.waterTime * 0.9) * 0.04;
    this.grassTex.offset.y += distDelta * 0.095;
    this.embankmentTex.offset.y += distDelta * 0.22;
    this.walkwayTex.offset.y += distDelta * 0.19;
    this.urbanConcreteTex.offset.y += distDelta * 0.18;

    // Scroll water foam streaks along the curved river (single InstancedMesh)
    for (let i = 0; i < this.foamStreaks.length; i++) {
      const st = this.foamStreaks[i];
      st.z += flowDelta * st.speedMult;
      if (st.z > 22) {
        st.z = -140 - Math.random() * 15;
        st.laneX = (Math.random() - 0.5) * 19.5;
      }
      this._dummyPos.set(this.getRiverCenterX(st.z) + st.laneX, 0.03, st.z);
      this._dummyQuat.setFromAxisAngle(this._yAxis, this.getRiverYaw(st.z));
      this._dummyScale.set(st.scaleX, 1, st.scaleY);
      this._dummyMat.compose(this._dummyPos, this._dummyQuat, this._dummyScale);
      this.foamStreakMesh.setMatrixAt(i, this._dummyMat);
    }
    this.foamStreakMesh.instanceMatrix.needsUpdate = true;

    // Update 3D falling rain streaks & river surface rain ripples when raining
    if (this.currentWeather === 'rain') {
      const posAttr = this.rainLines.geometry.attributes.position as THREE.BufferAttribute;
      const windX = -3.6;
      const windSlantX = -0.14;
      for (let i = 0; i < this.rainDrops.length; i++) {
        const d = this.rainDrops[i];
        d.y -= d.speed * dt;
        d.x += windX * dt;
        d.z += flowDelta * 0.45;
        if (d.y < 0.0 || d.z > 18) {
          d.y = 18 + Math.random() * 8;
          d.x = (Math.random() - 0.5) * 54;
          d.z = -62 + Math.random() * 76;
        }
        const wx = boatCenterX + d.x;
        const idx = i * 6;
        this.rainPositions[idx] = wx;
        this.rainPositions[idx + 1] = d.y;
        this.rainPositions[idx + 2] = d.z;
        this.rainPositions[idx + 3] = wx - windSlantX * d.len;
        this.rainPositions[idx + 4] = d.y + d.len;
        this.rainPositions[idx + 5] = d.z;
      }
      posAttr.needsUpdate = true;

      for (let i = 0; i < this.rainRipples.length; i++) {
        const rp = this.rainRipples[i];
        rp.age += dt;
        rp.z += flowDelta * 0.85;
        if (rp.age >= rp.maxAge || rp.z > 14) {
          rp.age = 0;
          rp.maxAge = 0.34 + Math.random() * 0.24;
          rp.maxScale = 1.4 + Math.random() * 1.5;
          rp.laneX = (Math.random() - 0.5) * 18.8;
          rp.z = -52 + Math.random() * 62;
        }
        const u = rp.age / rp.maxAge;
        const sc = 0.35 + u * rp.maxScale;
        this._dummyPos.set(this.getRiverCenterX(rp.z) + rp.laneX, 0.045, rp.z);
        this._dummyQuat.identity();
        this._dummyScale.setScalar(sc);
        this._dummyMat.compose(this._dummyPos, this._dummyQuat, this._dummyScale);
        this.rainRippleMesh.setMatrixAt(i, this._dummyMat);

        const fade = Math.max(0, 1 - u);
        this._dummyColor.setRGB(0.85 * fade, 0.96 * fade, 1.0 * fade);
        this.rainRippleMesh.setColorAt(i, this._dummyColor);
      }
      this.rainRippleMesh.instanceMatrix.needsUpdate = true;
      if (this.rainRippleMesh.instanceColor) {
        this.rainRippleMesh.instanceColor.needsUpdate = true;
      }
    }

    // Scroll active stage's riverside scenery props along the curved riverbanks
    if (this.currentStage === 'urban') {
      for (const batch of this.urbanInstancedBatches) {
        for (const item of batch.items) {
          item.z += distDelta;
          if (item.z > 26) {
            item.z -= 165;
          }
        }
      }
    } else {
      const activeProps = this.getActiveSceneryProps();
      for (const sp of activeProps) {
        sp.obj.position.z += distDelta;
        if (sp.obj.position.z > 26) {
          sp.obj.position.z -= 165;
        }
      }
    }
    this.syncSceneryTransforms();

    // Boat stern wake bubbles emitted from the boat's rotated stern when underway
    this.wakeTimer += dt;
    if (this.wakeTimer >= 0.045 && scrollSpeed > 3.5) {
      this.wakeTimer = 0;
      const cosY = Math.cos(boatYaw);
      const sinY = Math.sin(boatYaw);
      for (const side of [-1, 1]) {
        const mesh = new THREE.Mesh(this.particleGeo, this.wakeMat);
        const lx = side * 0.75;
        const lz = 1.85;
        mesh.position.set(
          boatWorldX + lx * cosY + lz * sinY,
          0.12,
          -lx * sinY + lz * cosY,
        );
        this.scene.add(mesh);
        this.particles.push({
          mesh,
          vx: side * (1.2 + Math.random() * 0.8) + sinY * scrollSpeed * 0.35,
          vy: 0.4 + Math.random() * 0.4,
          vz: scrollSpeed * 0.48,
          life: 0,
          maxLife: 0.42,
          gravity: 2.2,
          baseScale: 0.85,
        });
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      const t = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(p.baseScale * t);
    }
  }

  public projectToScreen(worldPos: THREE.Vector3): { x: number; y: number } {
    const v = worldPos.clone().project(this.camera);
    return {
      x: (v.x * 0.5 + 0.5) * window.innerWidth,
      y: (-v.y * 0.5 + 0.5) * window.innerHeight,
    };
  }

  public resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.fov = w < h ? 68 : 54;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
  }

  public render(): void {
    this.renderer.render(this.scene, this.camera);
  }
}
