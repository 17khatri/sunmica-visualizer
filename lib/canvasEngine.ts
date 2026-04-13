import { getMaskBounds } from "@/lib/maskUtils";
import { textureMap } from "@/lib/textureUtils";
import type { EditorDocument, MaskShape } from "@/lib/types";

type RenderCanvasSceneProps = {
  canvas: HTMLCanvasElement;
  image: HTMLImageElement | null;
  documentState: EditorDocument;
  draftRect: { x: number; y: number; width: number; height: number } | null;
  draftFreehand: { x: number; y: number }[];
};

const textureCache = new Map<string, HTMLImageElement>();

function loadTexture(textureSrc: string): Promise<HTMLImageElement> {
  const cached = textureCache.get(textureSrc);
  if (cached) {
    return Promise.resolve(cached);
  }

  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      textureCache.set(textureSrc, image);
      resolve(image);
    };
    image.onerror = () => reject(new Error("Texture failed to load."));
    image.src = textureSrc;
  });
}

function applyMaskPath(context: CanvasRenderingContext2D, mask: MaskShape) {
  if (mask.type === "rect") {
    context.rect(mask.x, mask.y, mask.width, mask.height);
    return;
  }

  if (mask.type === "bitmap") {
    // Bitmap masks are rendered via alpha masking; they don't have a path.
    return;
  }

  if (mask.points.length === 0) {
    return;
  }

  context.moveTo(mask.points[0].x, mask.points[0].y);
  for (const point of mask.points.slice(1)) {
    context.lineTo(point.x, point.y);
  }
  context.closePath();
}

function drawMaskOutline(
  context: CanvasRenderingContext2D,
  mask: MaskShape,
  selected: boolean,
) {
  if (mask.type === "bitmap") {
    const bbox = mask.bbox ?? { x: 0, y: 0, w: mask.width, h: mask.height };
    context.save();
    context.lineWidth = selected ? 4 : 2;
    context.strokeStyle = selected ? "#f59e0b" : "rgba(255, 255, 255, 0.85)";
    context.setLineDash(selected ? [12, 8] : []);
    context.strokeRect(bbox.x, bbox.y, bbox.w, bbox.h);
    context.restore();
    return;
  }

  context.save();
  context.beginPath();
  applyMaskPath(context, mask);
  context.lineWidth = selected ? 4 : 2;
  context.strokeStyle = selected ? "#f59e0b" : "rgba(255, 255, 255, 0.85)";
  context.setLineDash(selected ? [12, 8] : []);
  context.stroke();
  context.restore();
}

function drawTextureIntoMask(
  context: CanvasRenderingContext2D,
  mask: MaskShape,
  textureImage: HTMLImageElement,
  opacity: number,
  blendMode: GlobalCompositeOperation,
) {
  if (mask.type === "bitmap") {
    const bitmapMask = mask;
    const bbox = bitmapMask.bbox ?? {
      x: 0,
      y: 0,
      w: bitmapMask.width,
      h: bitmapMask.height,
    };
    const w = Math.max(1, Math.floor(bbox.w));
    const h = Math.max(1, Math.floor(bbox.h));
    const x0 = Math.floor(bbox.x);
    const y0 = Math.floor(bbox.y);

    const offscreen = document.createElement("canvas");
    offscreen.width = w;
    offscreen.height = h;
    const offCtx = offscreen.getContext("2d");
    if (!offCtx) {
      return;
    }

    // Tile texture across the bbox area.
    const tileW = textureImage.width;
    const tileH = textureImage.height;
    for (let y = 0; y < h + tileH; y += tileH) {
      for (let x = 0; x < w + tileW; x += tileW) {
        offCtx.drawImage(textureImage, x, y, tileW, tileH);
      }
    }

    // Build alpha mask for bbox.
    const maskData = offCtx.createImageData(w, h);
    let cursor = 0;
    let value = 0;
    let runRemaining = bitmapMask.rle.length > 0 ? bitmapMask.rle[0] : 0;
    let runIndex = 0;

    function advanceTo(target: number) {
      while (
        cursor + runRemaining <= target &&
        runIndex < bitmapMask.rle.length - 1
      ) {
        cursor += runRemaining;
        runIndex++;
        value = value ? 0 : 1;
        runRemaining = bitmapMask.rle[runIndex];
      }
    }

    for (let yy = 0; yy < h; yy++) {
      for (let xx = 0; xx < w; xx++) {
        const imgX = x0 + xx;
        const imgY = y0 + yy;
        const idx = imgY * bitmapMask.width + imgX;
        advanceTo(idx);
        const alpha = value === 1 ? 255 : 0;
        const off = (yy * w + xx) * 4;
        maskData.data[off + 3] = alpha;
      }
    }

    // Apply alpha mask using drawImage so compositing is respected (putImageData ignores it).
    const maskCanvas = document.createElement("canvas");
    maskCanvas.width = w;
    maskCanvas.height = h;
    const maskCtx = maskCanvas.getContext("2d");
    if (!maskCtx) {
      return;
    }
    maskCtx.putImageData(maskData, 0, 0);

    offCtx.globalCompositeOperation = "destination-in";
    offCtx.drawImage(maskCanvas, 0, 0);

    context.save();
    context.globalAlpha = opacity;
    context.globalCompositeOperation = blendMode;
    context.drawImage(offscreen, x0, y0);
    context.restore();
    return;
  }

  const bounds = getMaskBounds(mask);
  const width = Math.max(bounds.width, 20);
  const height = Math.max(bounds.height, 20);
  let startX = 0;
  let startY = 0;

  if (mask.type === "rect") {
    startX = mask.x;
    startY = mask.y;
  } else {
    startX = Math.min(...mask.points.map((point) => point.x));
    startY = Math.min(...mask.points.map((point) => point.y));
  }

  context.save();
  context.beginPath();
  applyMaskPath(context, mask);
  context.clip();
  context.globalAlpha = opacity;
  context.globalCompositeOperation = blendMode;

  const tileWidth = textureImage.width;
  const tileHeight = textureImage.height;

  for (let y = startY; y < startY + height + tileHeight; y += tileHeight) {
    for (let x = startX; x < startX + width + tileWidth; x += tileWidth) {
      context.drawImage(textureImage, x, y, tileWidth, tileHeight);
    }
  }

  context.restore();
}

function drawDraftOverlay(
  context: CanvasRenderingContext2D,
  draftRect: { x: number; y: number; width: number; height: number } | null,
  draftFreehand: { x: number; y: number }[],
) {
  context.save();
  context.strokeStyle = "#f59e0b";
  context.fillStyle = "rgba(245, 158, 11, 0.18)";
  context.lineWidth = 2.5;
  context.setLineDash([10, 8]);

  if (draftRect) {
    const x = draftRect.width < 0 ? draftRect.x + draftRect.width : draftRect.x;
    const y = draftRect.height < 0 ? draftRect.y + draftRect.height : draftRect.y;
    context.beginPath();
    context.rect(x, y, Math.abs(draftRect.width), Math.abs(draftRect.height));
    context.fill();
    context.stroke();
  }

  if (draftFreehand.length > 1) {
    context.beginPath();
    context.moveTo(draftFreehand[0].x, draftFreehand[0].y);
    for (const point of draftFreehand.slice(1)) {
      context.lineTo(point.x, point.y);
    }
    context.stroke();
  }

  context.restore();
}

function drawEmptyState(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }

  canvas.width = 1200;
  canvas.height = 760;

  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#ead8bc";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#6a4a2f";
  context.font = "600 32px sans-serif";
  context.textAlign = "center";
  context.fillText("Upload a furniture image to start", canvas.width / 2, 340);
  context.font = "400 20px sans-serif";
  context.fillText(
    "Then draw a mask and apply one of the laminate textures.",
    canvas.width / 2,
    382,
  );
}

export async function renderCanvasScene({
  canvas,
  image,
  documentState,
  draftRect,
  draftFreehand,
}: RenderCanvasSceneProps) {
  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }

  if (!image) {
    drawEmptyState(canvas);
    return;
  }

  canvas.width = image.width;
  canvas.height = image.height;

  context.clearRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  try {
    for (const mask of documentState.masks) {
      const texture = textureMap[mask.textureId] ?? textureMap[documentState.selectedTextureId];
      const textureImage = await loadTexture(texture.src);
      drawTextureIntoMask(
        context,
        mask,
        textureImage,
        documentState.textureOpacity,
        documentState.blendMode,
      );
    }
  } catch {
    // Leave the base image visible if the texture fails to load.
  }

  for (const mask of documentState.masks) {
    drawMaskOutline(context, mask, documentState.selectedMaskId === mask.id);
  }

  drawDraftOverlay(context, draftRect, draftFreehand);
}
