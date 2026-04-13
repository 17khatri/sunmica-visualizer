import type { EditorDocument, MaskShape } from "@/lib/types";

export type FurnitureTemplateId = "cabinet" | "wardrobe";

export function createEmptyDocument(defaultTextureId: string): EditorDocument {
  return {
    masks: [],
    selectedMaskId: null,
    selectedTextureId: defaultTextureId,
    blendMode: "multiply",
    textureOpacity: 0.78,
  };
}

export function createWardrobeDocument(defaultTextureId: string): EditorDocument {
  const stageWidth = 1280;
  const stageHeight = 820;

  const doorMasks: MaskShape[] = [
    {
      id: "wardrobe-door-left",
      type: "rect",
      textureId: defaultTextureId,
      locked: true,
      x: 256,
      y: 188,
      width: 244,
      height: 402,
      stageWidth,
      stageHeight,
    },
    {
      id: "wardrobe-door-mid",
      type: "rect",
      textureId: defaultTextureId,
      locked: true,
      x: 518,
      y: 188,
      width: 244,
      height: 402,
      stageWidth,
      stageHeight,
    },
    {
      id: "wardrobe-door-right",
      type: "rect",
      textureId: defaultTextureId,
      locked: true,
      x: 780,
      y: 188,
      width: 244,
      height: 402,
      stageWidth,
      stageHeight,
    },
  ];

  return {
    masks: doorMasks,
    selectedMaskId: null,
    selectedTextureId: defaultTextureId,
    blendMode: "multiply",
    textureOpacity: 0.78,
  };
}

export function createTvCabinDocument(defaultTextureId: string): EditorDocument {
  const stageWidth = 1280;
  const stageHeight = 820;

  const masks: MaskShape[] = [
    // Background wall panel (behind TV)
    {
      id: "tv-wall-panel",
      type: "rect",
      textureId: defaultTextureId,
      locked: true,
      x: 210,
      y: 150,
      width: 860,
      height: 292,
      stageWidth,
      stageHeight,
    },
    // Three small drawers in the middle stack
    {
      id: "tv-drawer-1",
      type: "rect",
      textureId: defaultTextureId,
      locked: true,
      x: 520,
      y: 504,
      width: 240,
      height: 18,
      stageWidth,
      stageHeight,
    },
    {
      id: "tv-drawer-2",
      type: "rect",
      textureId: defaultTextureId,
      locked: true,
      x: 520,
      y: 530,
      width: 240,
      height: 18,
      stageWidth,
      stageHeight,
    },
    {
      id: "tv-drawer-3",
      type: "rect",
      textureId: defaultTextureId,
      locked: true,
      x: 520,
      y: 556,
      width: 240,
      height: 18,
      stageWidth,
      stageHeight,
    },
  ];

  return {
    masks,
    selectedMaskId: null,
    selectedTextureId: defaultTextureId,
    blendMode: "multiply",
    textureOpacity: 0.78,
  };
}
