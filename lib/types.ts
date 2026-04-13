export type BlendMode = "multiply" | "overlay" | "soft-light";

export type EditorTool = "inspect" | "auto" | "rect" | "free";

export type EditorFocus = "upload" | "editor";

export type RectMask = {
  id: string;
  type: "rect";
  textureId: string;
  locked?: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  stageWidth: number;
  stageHeight: number;
};

export type FreeMask = {
  id: string;
  type: "free";
  textureId: string;
  locked?: boolean;
  points: { x: number; y: number }[];
  stageWidth: number;
  stageHeight: number;
};

export type BitmapMask = {
  id: string;
  type: "bitmap";
  textureId: string;
  locked?: boolean;
  width: number;
  height: number;
  rle: number[];
  bbox?: { x: number; y: number; w: number; h: number };
  confidence?: number;
  stageWidth: number;
  stageHeight: number;
};

export type MaskShape = RectMask | FreeMask | BitmapMask;

export type TextureDefinition = {
  id: string;
  name: string;
  description: string;
  src: string;
};

export type EditorDocument = {
  masks: MaskShape[];
  selectedMaskId: string | null;
  selectedTextureId: string;
  blendMode: BlendMode;
  textureOpacity: number;
};
