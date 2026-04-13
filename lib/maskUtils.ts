import type { MaskShape } from "@/lib/types";

function getRleValueAt(rle: number[], index: number) {
  let cursor = 0;
  let value = 0;
  for (const run of rle) {
    const next = cursor + run;
    if (index < next) {
      return value;
    }
    cursor = next;
    value = value ? 0 : 1;
  }
  return 0;
}

export function getCanvasPoint(
  event: React.PointerEvent<HTMLCanvasElement>,
  image: HTMLImageElement,
  canvas: HTMLCanvasElement | null,
) {
  if (!canvas) {
    return null;
  }

  const rect = canvas.getBoundingClientRect();
  const scaleX = image.width / rect.width;
  const scaleY = image.height / rect.height;

  return {
    x: Math.max(0, Math.min(image.width, (event.clientX - rect.left) * scaleX)),
    y: Math.max(0, Math.min(image.height, (event.clientY - rect.top) * scaleY)),
  };
}

export function isPointInsideMask(
  point: { x: number; y: number },
  mask: MaskShape,
) {
  if (mask.type === "rect") {
    return (
      point.x >= mask.x &&
      point.x <= mask.x + mask.width &&
      point.y >= mask.y &&
      point.y <= mask.y + mask.height
    );
  }

  if (mask.type === "bitmap") {
    const x = Math.floor(point.x);
    const y = Math.floor(point.y);
    if (x < 0 || y < 0 || x >= mask.width || y >= mask.height) {
      return false;
    }
    const idx = y * mask.width + x;
    return getRleValueAt(mask.rle, idx) === 1;
  }

  let inside = false;
  for (let i = 0, j = mask.points.length - 1; i < mask.points.length; j = i++) {
    const xi = mask.points[i].x;
    const yi = mask.points[i].y;
    const xj = mask.points[j].x;
    const yj = mask.points[j].y;

    const intersect =
      yi > point.y !== yj > point.y &&
      point.x < ((xj - xi) * (point.y - yi)) / (yj - yi + Number.EPSILON) + xi;

    if (intersect) {
      inside = !inside;
    }
  }

  return inside;
}

export function getMaskBounds(mask: MaskShape) {
  if (mask.type === "rect") {
    return { width: mask.width, height: mask.height };
  }

  if (mask.type === "bitmap") {
    const bbox = mask.bbox;
    if (bbox) {
      return { width: bbox.w, height: bbox.h };
    }
    return { width: mask.width, height: mask.height };
  }

  const xs = mask.points.map((point) => point.x);
  const ys = mask.points.map((point) => point.y);

  return {
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys),
  };
}

export function getMaskLabel(mask: MaskShape) {
  if (mask.type === "rect") return "Rectangle Mask";
  if (mask.type === "free") return "Freehand Mask";
  return "Auto Mask";
}
