export type BlendMode = "multiply" | "overlay" | "soft-light";

export type EditorTool = "inspect" | "rect" | "free";

export type EditorFocus = "upload" | "editor";

export type RectMask = {
  id: string;
  type: "rect";
  textureId: string;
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
  points: { x: number; y: number }[];
  stageWidth: number;
  stageHeight: number;
};

export type MaskShape = RectMask | FreeMask;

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
