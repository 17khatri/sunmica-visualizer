"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { Canvas, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { TEXTURES, textureMap } from "@/lib/textureUtils";

type ModelId = "media-unit" | "sofa" | "bed" | "cabinet";

type PartId =
  | "door-left"
  | "door-right"
  | "drawer-1"
  | "drawer-2"
  | "drawer-3"
  | "wall-panel"
  | "tv-panel"
  | "open-shelf"
  | "upholstery"
  | "sofa-legs"
  | "headboard"
  | "bed-frame"
  | "mattress"
  | "cabinet-door-left"
  | "cabinet-door-right"
  | "cabinet-drawer-top"
  | "cabinet-drawer-bottom"
  | "counter-top";

const PART_LABELS: Record<PartId, string> = {
  "door-left": "Left Door",
  "door-right": "Right Door",
  "drawer-1": "Drawer 1",
  "drawer-2": "Drawer 2",
  "drawer-3": "Drawer 3",
  "wall-panel": "Wall Panel",
  "tv-panel": "TV Panel",
  "open-shelf": "Open Shelf",
  upholstery: "Upholstery",
  "sofa-legs": "Sofa Legs",
  headboard: "Headboard",
  "bed-frame": "Bed Frame",
  mattress: "Mattress",
  "cabinet-door-left": "Cabinet Door (L)",
  "cabinet-door-right": "Cabinet Door (R)",
  "cabinet-drawer-top": "Top Drawer",
  "cabinet-drawer-bottom": "Bottom Drawer",
  "counter-top": "Counter Top",
};

const MODEL_LABELS: Record<ModelId, string> = {
  "media-unit": "Media Unit",
  sofa: "Sofa",
  bed: "Bed",
  cabinet: "Cabinet",
};

type BuiltModel = {
  group: THREE.Group;
  partMeshes: Map<PartId, THREE.Mesh[]>;
};

type ModelDefinition = {
  id: ModelId;
  label: string;
  parts: PartId[];
  defaults: Partial<Record<PartId, string>>;
  build: () => BuiltModel;
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function downloadDataUrl(dataUrl: string, filename: string) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  link.click();
}

function disposeGroup(group: THREE.Group) {
  const disposedGeometries = new Set<THREE.BufferGeometry>();
  const disposedMaterials = new Set<THREE.Material>();

  group.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;

    if (!disposedGeometries.has(child.geometry)) {
      disposedGeometries.add(child.geometry);
      child.geometry.dispose();
    }

    const material = child.material;
    if (Array.isArray(material)) {
      for (const mat of material) {
        if (disposedMaterials.has(mat)) continue;
        disposedMaterials.add(mat);
        mat.dispose();
      }
      return;
    }

    if (disposedMaterials.has(material)) return;
    disposedMaterials.add(material);
    material.dispose();
  });
}

function configureCameraForModel(
  modelId: ModelId,
  camera: THREE.PerspectiveCamera | null,
  controls: OrbitControlsImpl | null,
) {
  if (!camera || !controls) return;

  if (modelId === "sofa") {
    camera.position.set(0, 1.0, 3.1);
    controls.target.set(0, 0.62, 0);
  } else if (modelId === "bed") {
    camera.position.set(0, 1.1, 3.4);
    controls.target.set(0, 0.62, 0.1);
  } else if (modelId === "cabinet") {
    camera.position.set(0, 1.35, 3.1);
    controls.target.set(0, 0.9, 0);
  } else {
    camera.position.set(0, 1.35, 3.1);
    controls.target.set(0, 0.95, 0);
  }

  controls.update();
}

function ModelRoot({
  model,
  selectedPart,
  textureByPart,
  getOrLoadTexture,
  onSelectPart,
}: {
  model: ModelDefinition;
  selectedPart: PartId;
  textureByPart: Record<string, string>;
  getOrLoadTexture: (textureId: string) => THREE.Texture;
  onSelectPart: (partId: PartId) => void;
}) {
  const built = useMemo(() => model.build(), [model]);

  useEffect(() => {
    return () => disposeGroup(built.group);
  }, [built]);

  useEffect(() => {
    for (const [partId, meshes] of built.partMeshes.entries()) {
      const textureId = textureByPart[partId];
      if (!textureId) continue;
      const texture = getOrLoadTexture(textureId);
      for (const mesh of meshes) {
        const material = mesh.material as THREE.MeshStandardMaterial;
        material.map = texture;
        material.needsUpdate = true;
      }
    }

    for (const [partId, meshes] of built.partMeshes.entries()) {
      for (const mesh of meshes) {
        const material = mesh.material as THREE.MeshStandardMaterial;
        material.emissive.set(partId === selectedPart ? "#c26d21" : "#000000");
        material.emissiveIntensity = partId === selectedPart ? 0.25 : 0;
        material.needsUpdate = true;
      }
    }
  }, [built, getOrLoadTexture, selectedPart, textureByPart]);

  return (
    <primitive
      object={built.group}
      onPointerDown={(event: ThreeEvent<PointerEvent>) => {
        const partId = event.object.userData.partId as PartId | undefined;
        if (!partId || !PART_LABELS[partId]) return;
        onSelectPart(partId);
      }}
    />
  );
}

export function ThreeStudio() {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const glRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const pmremRef = useRef<THREE.PMREMGenerator | null>(null);
  const envTextureRef = useRef<THREE.Texture | null>(null);

  const textureCacheRef = useRef(new Map<string, THREE.Texture>());

  const [modelId, setModelId] = useState<ModelId>("media-unit");
  const [selectedPart, setSelectedPart] = useState<PartId>("door-left");
  const [textureByPart, setTextureByPart] = useState<Record<string, string>>({
    "door-left": TEXTURES[0].id,
    "door-right": TEXTURES[1].id,
    "drawer-1": TEXTURES[2].id,
    "drawer-2": TEXTURES[2].id,
    "drawer-3": TEXTURES[2].id,
    "wall-panel": TEXTURES[3].id,
  });
  const [renderQuality, setRenderQuality] = useState(1);
  const [exportScale, setExportScale] = useState(2);

  const getOrLoadTexture = useCallback((textureId: string) => {
    const existing = textureCacheRef.current.get(textureId);
    if (existing) return existing;

    const def = textureMap[textureId];
    const loader = new THREE.TextureLoader();
    const texture = loader.load(def.src);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(1.8, 1.8);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
    textureCacheRef.current.set(textureId, texture);
    return texture;
  }, []);

  const modelDefinitions = useMemo<ModelDefinition[]>(() => {
    const safeTexture = (index: number) => TEXTURES[index % TEXTURES.length].id;

    function register(
      partMeshes: Map<PartId, THREE.Mesh[]>,
      mesh: THREE.Mesh,
      partId: PartId,
    ) {
      mesh.userData.partId = partId;
      mesh.name = partId;
      const list = partMeshes.get(partId) ?? [];
      list.push(mesh);
      partMeshes.set(partId, list);
    }

    const buildFloor = () =>
      new THREE.Mesh(
        new THREE.PlaneGeometry(10, 10),
        new THREE.MeshStandardMaterial({
          color: "#d8c4a7",
          roughness: 1,
          metalness: 0,
        }),
      );

    const buildMediaUnit: ModelDefinition["build"] = () => {
      const group = new THREE.Group();
      const partMeshes = new Map<PartId, THREE.Mesh[]>();

      const floor = buildFloor();
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      group.add(floor);

      const wall = new THREE.Mesh(
        new RoundedBoxGeometry(2.6, 1.6, 0.06, 6, 0.03),
        new THREE.MeshStandardMaterial({
          color: "#f6efe2",
          roughness: 0.75,
        }),
      );
      wall.position.set(0, 1.1, -0.55);
      wall.receiveShadow = true;
      group.add(wall);
      register(partMeshes, wall, "wall-panel");

      const tvPanel = new THREE.Mesh(
        new RoundedBoxGeometry(1.4, 0.8, 0.02, 4, 0.02),
        new THREE.MeshStandardMaterial({
          color: "#d9c7a8",
          roughness: 0.6,
        }),
      );
      tvPanel.position.set(0, 1.1, -0.48);
      group.add(tvPanel);
      register(partMeshes, tvPanel, "tv-panel");

      const frame = new THREE.Mesh(
        new RoundedBoxGeometry(2.2, 0.6, 0.5, 6, 0.04),
        new THREE.MeshStandardMaterial({
          color: "#6c4a31",
          roughness: 0.85,
        }),
      );
      frame.position.set(0, 0.35, 0);
      frame.castShadow = true;
      frame.receiveShadow = true;
      group.add(frame);

      function makeFrontPanel(
        partId: PartId,
        w: number,
        h: number,
        x: number,
        y: number,
      ) {
        const mesh = new THREE.Mesh(
          new RoundedBoxGeometry(w, h, 0.035, 4, 0.012),
          new THREE.MeshStandardMaterial({
            color: "#f2e2cc",
            roughness: 0.5,
            metalness: 0.08,
          }),
        );

        mesh.position.set(x, y, 0.28);
        mesh.scale.set(0.96, 0.96, 1);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        group.add(mesh);
        register(partMeshes, mesh, partId);
      }

      makeFrontPanel("door-left", 1.02, 0.45, -0.53, 0.45);
      makeFrontPanel("door-right", 1.02, 0.45, 0.53, 0.45);
      makeFrontPanel("drawer-1", 0.9, 0.12, 0, 0.2);
      makeFrontPanel("drawer-2", 0.9, 0.12, 0, 0.05);
      makeFrontPanel("drawer-3", 0.9, 0.12, 0, -0.1);

      const shelf = new THREE.Mesh(
        new RoundedBoxGeometry(1.0, 0.04, 0.4, 4, 0.01),
        new THREE.MeshStandardMaterial({
          color: "#6c4a31",
          roughness: 0.8,
        }),
      );
      shelf.position.set(0, 0.6, -0.05);
      group.add(shelf);
      register(partMeshes, shelf, "open-shelf");

      const handlesMaterial = new THREE.MeshStandardMaterial({
        color: "#2b2621",
        roughness: 0.4,
        metalness: 0.65,
      });

      const handleGeo = new THREE.CapsuleGeometry(0.012, 0.12, 4, 8);
      const handlePositions = [
        { x: -0.18, y: 0.45 },
        { x: 0.18, y: 0.45 },
        { x: 0, y: 0.2 },
        { x: 0, y: 0.05 },
        { x: 0, y: -0.1 },
      ];

      for (const h of handlePositions) {
        const mesh = new THREE.Mesh(handleGeo, handlesMaterial);
        mesh.rotation.z = Math.PI / 2;
        mesh.position.set(h.x, h.y, 0.32);
        mesh.castShadow = true;
        group.add(mesh);
      }

      const led = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.02, 0.02),
        new THREE.MeshStandardMaterial({
          color: "#fff2cc",
          emissive: "#ffcc88",
          emissiveIntensity: 0.6,
        }),
      );
      led.position.set(0, 0.75, -0.1);
      group.add(led);

      return { group, partMeshes };
    };

    const buildSofa: ModelDefinition["build"] = () => {
      const group = new THREE.Group();
      const partMeshes = new Map<PartId, THREE.Mesh[]>();

      const floor = buildFloor();
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      group.add(floor);

      const upholsteryMat = new THREE.MeshStandardMaterial({
        color: "#f2e2cc",
        roughness: 0.82,
        metalness: 0.02,
      });

      const seat = new THREE.Mesh(
        new RoundedBoxGeometry(2.25, 0.35, 0.95, 5, 0.08),
        upholsteryMat,
      );
      seat.position.set(0, 0.42, 0.05);
      seat.castShadow = true;
      seat.receiveShadow = true;
      group.add(seat);
      register(partMeshes, seat, "upholstery");

      const back = new THREE.Mesh(
        new RoundedBoxGeometry(2.25, 0.6, 0.28, 5, 0.08),
        upholsteryMat,
      );
      back.position.set(0, 0.86, -0.28);
      back.castShadow = true;
      back.receiveShadow = true;
      group.add(back);
      register(partMeshes, back, "upholstery");

      const armL = new THREE.Mesh(
        new RoundedBoxGeometry(0.32, 0.5, 0.95, 5, 0.1),
        upholsteryMat,
      );
      armL.position.set(-0.97, 0.62, 0.05);
      armL.castShadow = true;
      armL.receiveShadow = true;
      group.add(armL);
      register(partMeshes, armL, "upholstery");

      const armR = armL.clone();
      armR.position.x = 0.97;
      group.add(armR);
      register(partMeshes, armR as THREE.Mesh, "upholstery");

      const legsMat = new THREE.MeshStandardMaterial({
        color: "#2b2621",
        roughness: 0.35,
        metalness: 0.7,
      });
      const legGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.18, 18);
      const legPositions = [
        [-0.92, 0.1, -0.34],
        [0.92, 0.1, -0.34],
        [-0.92, 0.1, 0.46],
        [0.92, 0.1, 0.46],
      ] as const;
      for (const [x, y, z] of legPositions) {
        const leg = new THREE.Mesh(legGeo, legsMat);
        leg.position.set(x, y, z);
        leg.castShadow = true;
        group.add(leg);
        register(partMeshes, leg, "sofa-legs");
      }

      return { group, partMeshes };
    };

    const buildBed: ModelDefinition["build"] = () => {
      const group = new THREE.Group();
      const partMeshes = new Map<PartId, THREE.Mesh[]>();

      const floor = buildFloor();
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      group.add(floor);

      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(2.55, 0.28, 1.95),
        new THREE.MeshStandardMaterial({
          color: "#f2e2cc",
          roughness: 0.65,
          metalness: 0.06,
        }),
      );
      frame.position.set(0, 0.32, 0.1);
      frame.castShadow = true;
      frame.receiveShadow = true;
      group.add(frame);
      register(partMeshes, frame, "bed-frame");

      const mattress = new THREE.Mesh(
        new THREE.BoxGeometry(2.42, 0.26, 1.82),
        new THREE.MeshStandardMaterial({
          color: "#fcf8f1",
          roughness: 0.9,
          metalness: 0,
        }),
      );
      mattress.position.set(0, 0.56, 0.1);
      mattress.castShadow = true;
      mattress.receiveShadow = true;
      group.add(mattress);
      register(partMeshes, mattress, "mattress");

      const headboard = new THREE.Mesh(
        new THREE.BoxGeometry(2.55, 0.95, 0.18),
        new THREE.MeshStandardMaterial({
          color: "#f2e2cc",
          roughness: 0.7,
          metalness: 0.04,
        }),
      );
      headboard.position.set(0, 0.84, -0.82);
      headboard.castShadow = true;
      headboard.receiveShadow = true;
      group.add(headboard);
      register(partMeshes, headboard, "headboard");

      const legsMat = new THREE.MeshStandardMaterial({
        color: "#2b2621",
        roughness: 0.35,
        metalness: 0.7,
      });
      const legGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.18, 18);
      for (const [x, z] of [
        [-1.1, -0.78],
        [1.1, -0.78],
        [-1.1, 0.95],
        [1.1, 0.95],
      ] as const) {
        const leg = new THREE.Mesh(legGeo, legsMat);
        leg.position.set(x, 0.1, z);
        leg.castShadow = true;
        group.add(leg);
      }

      return { group, partMeshes };
    };

    const buildCabinet: ModelDefinition["build"] = () => {
      const group = new THREE.Group();
      const partMeshes = new Map<PartId, THREE.Mesh[]>();

      const floor = buildFloor();
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      group.add(floor);

      const body = new THREE.Mesh(
        new RoundedBoxGeometry(2.2, 1.25, 0.62, 6, 0.05),
        new THREE.MeshStandardMaterial({
          color: "#6c4a31",
          roughness: 0.9,
          metalness: 0.05,
        }),
      );
      body.position.set(0, 0.72, 0);
      body.castShadow = true;
      body.receiveShadow = true;
      group.add(body);

      const counter = new THREE.Mesh(
        new RoundedBoxGeometry(2.26, 0.08, 0.68, 6, 0.02),
        new THREE.MeshStandardMaterial({
          color: "#f2e2cc",
          roughness: 0.45,
          metalness: 0.08,
        }),
      );
      counter.position.set(0, 1.37, 0);
      counter.castShadow = true;
      counter.receiveShadow = true;
      group.add(counter);
      register(partMeshes, counter, "counter-top");

      function makeFrontPanel(
        partId: PartId,
        w: number,
        h: number,
        x: number,
        y: number,
      ) {
        const mesh = new THREE.Mesh(
          new RoundedBoxGeometry(w, h, 0.04, 4, 0.015),
          new THREE.MeshStandardMaterial({
            color: "#f2e2cc",
            roughness: 0.55,
            metalness: 0.08,
          }),
        );

        mesh.position.set(x, y, 0.33);
        mesh.scale.set(0.96, 0.96, 1);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        group.add(mesh);
        register(partMeshes, mesh, partId);
      }

      makeFrontPanel("cabinet-door-left", 1.02, 0.62, -0.53, 0.98);
      makeFrontPanel("cabinet-door-right", 1.02, 0.62, 0.53, 0.98);
      makeFrontPanel("cabinet-drawer-top", 2.06, 0.16, 0, 0.55);
      makeFrontPanel("cabinet-drawer-bottom", 2.06, 0.16, 0, 0.34);

      const handleMat = new THREE.MeshStandardMaterial({
        color: "#2b2621",
        roughness: 0.4,
        metalness: 0.65,
      });
      const handleGeo = new THREE.CapsuleGeometry(0.012, 0.12, 4, 8);
      for (const handle of [
        { x: -0.18, y: 0.98 },
        { x: 0.18, y: 0.98 },
        { x: 0, y: 0.55 },
        { x: 0, y: 0.34 },
      ]) {
        const mesh = new THREE.Mesh(handleGeo, handleMat);
        mesh.rotation.z = Math.PI / 2;
        mesh.position.set(handle.x, handle.y, 0.36);
        mesh.castShadow = true;
        group.add(mesh);
      }

      return { group, partMeshes };
    };

    return [
      {
        id: "media-unit",
        label: MODEL_LABELS["media-unit"],
        parts: [
          "door-left",
          "door-right",
          "drawer-1",
          "drawer-2",
          "drawer-3",
          "wall-panel",
          "tv-panel",
          "open-shelf",
        ],
        defaults: {
          "door-left": safeTexture(0),
          "door-right": safeTexture(1),
          "drawer-1": safeTexture(2),
          "drawer-2": safeTexture(2),
          "drawer-3": safeTexture(2),
          "wall-panel": safeTexture(3),
          "tv-panel": safeTexture(4),
          "open-shelf": safeTexture(5),
        },
        build: buildMediaUnit,
      },
      {
        id: "sofa",
        label: MODEL_LABELS.sofa,
        parts: ["upholstery", "sofa-legs"],
        defaults: {
          upholstery: safeTexture(0),
          "sofa-legs": safeTexture(3),
        },
        build: buildSofa,
      },
      {
        id: "bed",
        label: MODEL_LABELS.bed,
        parts: ["headboard", "bed-frame", "mattress"],
        defaults: {
          headboard: safeTexture(1),
          "bed-frame": safeTexture(2),
          mattress: safeTexture(3),
        },
        build: buildBed,
      },
      {
        id: "cabinet",
        label: MODEL_LABELS.cabinet,
        parts: [
          "cabinet-door-left",
          "cabinet-door-right",
          "cabinet-drawer-top",
          "cabinet-drawer-bottom",
          "counter-top",
        ],
        defaults: {
          "cabinet-door-left": safeTexture(0),
          "cabinet-door-right": safeTexture(1),
          "cabinet-drawer-top": safeTexture(2),
          "cabinet-drawer-bottom": safeTexture(2),
          "counter-top": safeTexture(3),
        },
        build: buildCabinet,
      },
    ];
  }, []);

  const activeModel = modelDefinitions.find((model) => model.id === modelId)!;
  const modelList = useMemo(
    () => modelDefinitions.map((model) => model.id),
    [modelDefinitions],
  );
  const partList = useMemo(() => activeModel.parts, [activeModel.parts]);
  const selectedTextureId =
    textureByPart[selectedPart] ??
    activeModel.defaults[selectedPart] ??
    activeModel.defaults[activeModel.parts[0]] ??
    TEXTURES[0].id;

  function setModel(nextModelId: ModelId) {
    const nextModel = modelDefinitions.find((model) => model.id === nextModelId);
    if (!nextModel) return;
    setModelId(nextModelId);
    setSelectedPart(nextModel.parts[0]);
    setTextureByPart(nextModel.defaults as Record<string, string>);
  }

  useEffect(() => {
    configureCameraForModel(
      modelId,
      cameraRef.current,
      controlsRef.current,
    );
  }, [modelId]);

  useEffect(() => {
    const textureCache = textureCacheRef.current;
    return () => {
      sceneRef.current?.environment && (sceneRef.current.environment = null);

      const env = envTextureRef.current;
      envTextureRef.current = null;
      env?.dispose();

      const pmrem = pmremRef.current;
      pmremRef.current = null;
      pmrem?.dispose();

      textureCache.forEach((tex) => tex.dispose());
      textureCache.clear();

      glRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
    };
  }, []);

  function applyTextureToSelected(textureId: string) {
    setTextureByPart((current) => ({
      ...current,
      [selectedPart]: textureId,
    }));
  }

  function applyRenderQuality(value: number) {
    setRenderQuality(value);
  }

  function exportPng() {
    const gl = glRef.current;
    const camera = cameraRef.current;
    const scene = sceneRef.current;
    const mount = viewportRef.current;
    if (!gl || !camera || !scene || !mount) return;

    const { width, height } = mount.getBoundingClientRect();
    const safeW = Math.max(1, Math.floor(width));
    const safeH = Math.max(1, Math.floor(height));

    const multiplier = clamp(exportScale, 1, 4);
    const prevPixelRatio = gl.getPixelRatio();
    const prevSize = new THREE.Vector2();
    gl.getSize(prevSize);

    gl.setPixelRatio(Math.min(window.devicePixelRatio * multiplier, 6));
    gl.setSize(safeW, safeH, false);
    camera.aspect = safeW / safeH;
    camera.updateProjectionMatrix();
    gl.render(scene, camera);

    const dataUrl = gl.domElement.toDataURL("image/png");

    gl.setPixelRatio(prevPixelRatio);
    gl.setSize(prevSize.x, prevSize.y, false);
    camera.aspect = prevSize.x / prevSize.y;
    camera.updateProjectionMatrix();

    downloadDataUrl(dataUrl, "sunmica-3d-export.png");
  }

  const devicePixelRatio = typeof window === "undefined" ? 1 : window.devicePixelRatio;
  const dpr = Math.min(devicePixelRatio * renderQuality, 3);

  return (
    <section className="overflow-hidden rounded-[2rem] border border-stone-900/10 bg-[#fff8ed] shadow-[0_28px_80px_rgba(77,47,16,0.16)]">
      <div className="wood-panel grain-overlay border-b border-white/10 px-6 py-6 text-stone-100 sm:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <p className="text-xs uppercase tracking-[0.32em] text-amber-200/80">
              3D Catalog Mode
            </p>
            <h2 className="font-[family-name:var(--font-heading)] text-3xl leading-tight sm:text-4xl">
              Click a part, apply sunmica, export a render
            </h2>
            <p className="max-w-2xl text-sm leading-6 text-stone-200/90 sm:text-base">
              This is a separate 3D demo viewer. It is best for controlled
              showroom catalogs where you own the furniture models.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-sm">
            <button
              type="button"
              onClick={exportPng}
              className="rounded-full bg-white/10 px-4 py-2 font-semibold text-stone-100 transition hover:bg-white/16"
            >
              Export PNG
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-0 xl:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="space-y-5 bg-[#fbf4e8] p-5 sm:p-6">
          <div className="rounded-[1.5rem] border border-stone-900/8 bg-white/90 p-5 shadow-[0_18px_40px_rgba(76,49,19,0.08)]">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-stone-500">
              Model
            </p>
            <div className="mt-3 grid gap-2">
              {modelList.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setModel(id)}
                  className={`rounded-2xl px-4 py-2 text-left text-sm font-semibold transition ${
                    id === modelId
                      ? "bg-stone-900 text-stone-50"
                      : "border border-stone-900/10 bg-white/70 text-stone-700 hover:bg-white"
                  }`}
                >
                  {MODEL_LABELS[id]}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-[1.5rem] border border-stone-900/8 bg-white/90 p-5 shadow-[0_18px_40px_rgba(76,49,19,0.08)]">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-stone-500">
              Selected Part
            </p>
            <p className="mt-3 font-[family-name:var(--font-heading)] text-2xl text-stone-900">
              {PART_LABELS[selectedPart]}
            </p>
            <p className="mt-3 text-sm leading-6 text-stone-700">
              Click parts in the viewport to select. Sunmica textures apply only
              to the selected part.
            </p>
          </div>

          <div className="rounded-[1.5rem] border border-stone-900/8 bg-[#f2e6d4] p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-stone-500">
              Parts
            </p>
            <div className="mt-3 grid gap-2">
              {partList.map((partId) => (
                <button
                  key={partId}
                  type="button"
                  onClick={() => setSelectedPart(partId)}
                  className={`rounded-2xl px-4 py-2 text-left text-sm font-semibold transition ${
                    partId === selectedPart
                      ? "bg-stone-900 text-stone-50"
                      : "border border-stone-900/10 bg-white/70 text-stone-700 hover:bg-white"
                  }`}
                >
                  {PART_LABELS[partId]}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-[1.5rem] border border-stone-900/8 bg-[#f2e6d4] p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-stone-500">
              Quality
            </p>
            <label className="mt-3 grid gap-2 text-sm text-stone-700">
              <span className="flex items-center justify-between font-semibold">
                Viewport quality
                <span>{renderQuality.toFixed(2)}×</span>
              </span>
              <input
                type="range"
                min="0.75"
                max="1.75"
                step="0.01"
                value={renderQuality}
                onChange={(event) =>
                  applyRenderQuality(Number(event.target.value))
                }
                className="w-full accent-[#7c4a22]"
              />
            </label>
            <label className="mt-4 grid gap-2 text-sm text-stone-700">
              <span className="flex items-center justify-between font-semibold">
                Export scale
                <span>{exportScale.toFixed(1)}×</span>
              </span>
              <input
                type="range"
                min="1"
                max="4"
                step="0.5"
                value={exportScale}
                onChange={(event) => setExportScale(Number(event.target.value))}
                className="w-full accent-[#7c4a22]"
              />
            </label>
          </div>
        </aside>

        <div className="grid gap-4 border-y border-stone-900/8 bg-[#f6efe2] p-4 sm:p-6 xl:border-x xl:border-y-0">
          <div
            ref={viewportRef}
            className="relative min-h-[520px] overflow-hidden rounded-[1.6rem] border border-stone-900/10 bg-[radial-gradient(circle_at_top,_#fff8ed,_#eadac2_70%,_#dcc4a7_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]"
          >
            <Canvas
              shadows
              dpr={dpr}
              camera={{
                fov: 45,
                near: 0.1,
                far: 200,
                position: [0, 1.35, 3.1],
              }}
              gl={{ antialias: true, alpha: false, preserveDrawingBuffer: true }}
              onCreated={({ gl, scene, camera }) => {
                gl.outputColorSpace = THREE.SRGBColorSpace;
                gl.toneMapping = THREE.ACESFilmicToneMapping;
                gl.toneMappingExposure = 1.05;
                gl.shadowMap.enabled = true;
                gl.shadowMap.type = THREE.PCFSoftShadowMap;

                scene.background = new THREE.Color("#efe4d3");

                glRef.current = gl;
                sceneRef.current = scene;
                cameraRef.current = camera as THREE.PerspectiveCamera;

                const pmrem = new THREE.PMREMGenerator(gl);
                const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
                scene.environment = env;

                pmremRef.current = pmrem;
                envTextureRef.current = env;

                configureCameraForModel(
                  modelId,
                  cameraRef.current,
                  controlsRef.current,
                );
              }}
              className="!block h-full w-full"
            >
              <ambientLight color="#fff4df" intensity={0.25} />
              <directionalLight
                color="#fff3db"
                intensity={1.25}
                position={[2.2, 3.6, 2.4]}
                castShadow
                shadow-mapSize={[2048, 2048]}
                shadow-camera-near={0.5}
                shadow-camera-far={12}
                shadow-camera-left={-3}
                shadow-camera-right={3}
                shadow-camera-top={3}
                shadow-camera-bottom={-1}
              />
              <directionalLight
                color="#ffd9b3"
                intensity={0.5}
                position={[-2.2, 2.2, 2.8]}
              />

              <OrbitControls
                ref={(controls) => {
                  controlsRef.current = controls;
                  configureCameraForModel(
                    modelId,
                    cameraRef.current,
                    controlsRef.current,
                  );
                }}
                enableDamping
                dampingFactor={0.08}
                minDistance={1.9}
                maxDistance={6.2}
                maxPolarAngle={Math.PI * 0.47}
                target={[0, 0.95, 0]}
              />

              <ModelRoot
                key={modelId}
                model={activeModel}
                selectedPart={selectedPart}
                textureByPart={textureByPart}
                getOrLoadTexture={getOrLoadTexture}
                onSelectPart={(partId) => setSelectedPart(partId)}
              />
            </Canvas>
          </div>

          <div className="grid gap-3 rounded-[1.6rem] border border-stone-900/10 bg-white/75 p-4 shadow-[0_18px_40px_rgba(76,49,19,0.08)] sm:grid-cols-2 lg:grid-cols-4">
            {TEXTURES.map((texture) => {
              const active = texture.id === selectedTextureId;
              return (
                <button
                  key={texture.id}
                  type="button"
                  onClick={() => applyTextureToSelected(texture.id)}
                  className={`rounded-[1.3rem] border p-3 text-left transition ${
                    active
                      ? "border-[#7c4a22] bg-[#f5e5d0]"
                      : "border-stone-900/8 bg-white hover:bg-[#fcf6ed]"
                  }`}
                >
                  <div className="overflow-hidden rounded-[1rem] border border-stone-900/8 bg-stone-100">
                    <Image
                      src={texture.src}
                      alt={texture.name}
                      width={320}
                      height={160}
                      className="h-20 w-full object-cover"
                    />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-stone-900">
                    {texture.name}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
