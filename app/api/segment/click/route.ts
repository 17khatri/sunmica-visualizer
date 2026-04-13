export const runtime = "nodejs";

type SegmentRequest = {
  width: number;
  height: number;
  clickX: number;
  clickY: number;
  rgba: Uint8Array;
};

type SegmentResponse = {
  width: number;
  height: number;
  rle: number[];
  confidence: number;
  bbox: { x: number; y: number; w: number; h: number };
};

type SegmentResult = {
  width: number;
  height: number;
  mask: Uint8Array;
  confidence: number;
  bbox: { x: number; y: number; w: number; h: number };
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function parsePositiveInt(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function parseIntValue(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function encodeBinaryMaskRle(mask: Uint8Array) {
  const rle: number[] = [];
  let prev = 0;
  let count = 0;

  for (let i = 0; i < mask.length; i++) {
    const v = mask[i] ? 1 : 0;
    if (i === 0) {
      prev = 0;
      count = 0;
      if (v === 1) {
        rle.push(0);
        prev = 1;
        count = 1;
      } else {
        prev = 0;
        count = 1;
      }
      continue;
    }

    if (v === prev) {
      count++;
    } else {
      rle.push(count);
      prev = v;
      count = 1;
    }
  }

  rle.push(count);
  return rle;
}

function scaleMaskToOutput(
  result: SegmentResult,
  outWidth: number,
  outHeight: number,
): SegmentResult {
  if (result.width === outWidth && result.height === outHeight) {
    return result;
  }

  const scaled = new Uint8Array(outWidth * outHeight);
  const sx = result.width / outWidth;
  const sy = result.height / outHeight;

  let minX = outWidth;
  let maxX = 0;
  let minY = outHeight;
  let maxY = 0;
  let any = false;

  for (let y = 0; y < outHeight; y++) {
    const srcY = Math.min(result.height - 1, Math.floor(y * sy));
    for (let x = 0; x < outWidth; x++) {
      const srcX = Math.min(result.width - 1, Math.floor(x * sx));
      const v = result.mask[srcY * result.width + srcX];
      scaled[y * outWidth + x] = v;
      if (v) {
        any = true;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  return {
    width: outWidth,
    height: outHeight,
    mask: scaled,
    confidence: result.confidence,
    bbox: any
      ? { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 }
      : { x: 0, y: 0, w: 0, h: 0 },
  };
}

function withinTolerance(
  rgba: Uint8Array,
  index: number,
  baseR: number,
  baseG: number,
  baseB: number,
  tolSq: number,
) {
  const offset = index * 4;
  const dr = rgba[offset] - baseR;
  const dg = rgba[offset + 1] - baseG;
  const db = rgba[offset + 2] - baseB;
  const distSq = dr * dr + dg * dg + db * db;
  return distSq <= tolSq;
}

function segmentByColorFloodFill({
  width,
  height,
  clickX,
  clickY,
  rgba,
}: SegmentRequest): SegmentResult {
  const pixelCount = width * height;
  const startIndex = clickY * width + clickX;
  const startOffset = startIndex * 4;
  const baseR = rgba[startOffset];
  const baseG = rgba[startOffset + 1];
  const baseB = rgba[startOffset + 2];
  const baseA = rgba[startOffset + 3];

  if (baseA < 10) {
    return {
      width,
      height,
      mask: new Uint8Array(pixelCount),
      confidence: 0.01,
      bbox: { x: 0, y: 0, w: 0, h: 0 },
    };
  }

  // Heuristic tolerance tuned for flat-ish laminated surfaces. This is a placeholder
  // for a true ML click-to-segment model, but keeps the same bitmap-mask contract.
  const tolerance = 34;
  const tolSq = tolerance * tolerance * 3;
  const maxPixels = Math.floor(pixelCount * 0.28);

  const visited = new Uint8Array(pixelCount);
  const mask = new Uint8Array(pixelCount);
  const queue = new Int32Array(Math.min(pixelCount, maxPixels));
  let head = 0;
  let tail = 0;

  let minX = clickX;
  let maxX = clickX;
  let minY = clickY;
  let maxY = clickY;

  queue[tail++] = startIndex;
  visited[startIndex] = 1;

  let regionSize = 0;
  let sumDistSq = 0;

  while (head < tail) {
    const idx = queue[head++];
    if (!withinTolerance(rgba, idx, baseR, baseG, baseB, tolSq)) {
      continue;
    }

    mask[idx] = 1;
    regionSize++;

    const offset = idx * 4;
    const dr = rgba[offset] - baseR;
    const dg = rgba[offset + 1] - baseG;
    const db = rgba[offset + 2] - baseB;
    sumDistSq += dr * dr + dg * dg + db * db;

    const y = Math.floor(idx / width);
    const x = idx - y * width;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;

    if (regionSize >= maxPixels) {
      break;
    }

    const left = idx - 1;
    const right = idx + 1;
    const up = idx - width;
    const down = idx + width;

    // Only expand from accepted pixels, otherwise the fill can "tunnel" through
    // rejected pixels and pick up disconnected areas of similar color.
    if (x > 0 && visited[left] === 0 && tail < queue.length) {
      visited[left] = 1;
      queue[tail++] = left;
    }
    if (x < width - 1 && visited[right] === 0 && tail < queue.length) {
      visited[right] = 1;
      queue[tail++] = right;
    }
    if (y > 0 && visited[up] === 0 && tail < queue.length) {
      visited[up] = 1;
      queue[tail++] = up;
    }
    if (y < height - 1 && visited[down] === 0 && tail < queue.length) {
      visited[down] = 1;
      queue[tail++] = down;
    }
  }

  const meanDist = regionSize > 0 ? Math.sqrt(sumDistSq / regionSize) : tolerance * 2;
  const confidence = clamp(1 - meanDist / (tolerance * 1.75), 0.05, 0.95);
  const bboxW = regionSize > 0 ? maxX - minX + 1 : 0;
  const bboxH = regionSize > 0 ? maxY - minY + 1 : 0;

  return {
    width,
    height,
    mask,
    confidence,
    bbox: { x: minX, y: minY, w: bboxW, h: bboxH },
  };
}

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.includes("multipart/form-data")) {
      return Response.json(
        {
          error:
            "Expected multipart/form-data with fields: width, height, clickX, clickY, rgba (file).",
        },
        { status: 415 },
      );
    }

    const form = await request.formData();
    const width = parsePositiveInt(form.get("width"));
    const height = parsePositiveInt(form.get("height"));
    const outWidthRaw = parsePositiveInt(form.get("outWidth"));
    const outHeightRaw = parsePositiveInt(form.get("outHeight"));
    const clickX = parseIntValue(form.get("clickX"));
    const clickY = parseIntValue(form.get("clickY"));
    const rgbaFile = form.get("rgba");

    if (!width || !height || clickX === null || clickY === null || !(rgbaFile instanceof Blob)) {
      return Response.json(
        { error: "Invalid request. Missing width/height/clickX/clickY/rgba." },
        { status: 400 },
      );
    }

    if (clickX < 0 || clickY < 0 || clickX >= width || clickY >= height) {
      return Response.json({ error: "Click is out of bounds." }, { status: 400 });
    }

    const expectedBytes = width * height * 4;
    if (rgbaFile.size !== expectedBytes) {
      return Response.json(
        {
          error: `RGBA payload mismatch. Expected ${expectedBytes} bytes, got ${rgbaFile.size}.`,
        },
        { status: 400 },
      );
    }

    const rgba = new Uint8Array(await rgbaFile.arrayBuffer());
    const baseResult = segmentByColorFloodFill({ width, height, clickX, clickY, rgba });

    const outWidth = outWidthRaw ?? width;
    const outHeight = outHeightRaw ?? height;

    // Protect the server from pathological huge outputs.
    const outPixels = outWidth * outHeight;
    if (outPixels > 4_500_000) {
      return Response.json(
        {
          error:
            "Image is too large for automatic selection. Please resize the image (or try a smaller crop).",
        },
        { status: 413 },
      );
    }

    const scaled = scaleMaskToOutput(baseResult, outWidth, outHeight);
    const response: SegmentResponse = {
      width: scaled.width,
      height: scaled.height,
      rle: encodeBinaryMaskRle(scaled.mask),
      confidence: scaled.confidence,
      bbox: scaled.bbox,
    };

    return Response.json(response);
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Unknown error." },
      { status: 500 },
    );
  }
}
