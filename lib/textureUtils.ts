import type { TextureDefinition } from "@/lib/types";

export const SAMPLE_IMAGE_SRC = "/samples/cabinet-showroom.svg";
export const WARDROBE_IMAGE_SRC = "/samples/wardrobe-showroom.svg";
export const TV_CABIN_IMAGE_SRC = "/samples/tv-cabin-showroom.svg";

export const TEXTURES: TextureDefinition[] = [
  {
    id: "oak-natural",
    name: "Natural Oak",
    description: "Warm golden grain with a clean showroom finish.",
    src: "/textures/oak-natural.svg",
  },
  {
    id: "walnut-classic",
    name: "Classic Walnut",
    description: "Deeper brown striations for premium wardrobe surfaces.",
    src: "/textures/walnut-classic.svg",
  },
  {
    id: "ash-stone",
    name: "Stone Ash",
    description: "Muted grey-beige woodgrain for modern interiors.",
    src: "/textures/ash-stone.svg",
  },
  {
    id: "graphite-linen",
    name: "Graphite Linen",
    description: "Dark woven laminate texture for bold accents and contrast.",
    src: "/textures/graphite-linen.svg",
  },
];

export const textureMap = Object.fromEntries(
  TEXTURES.map((texture) => [texture.id, texture]),
) as Record<string, TextureDefinition>;
