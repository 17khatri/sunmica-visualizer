"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Sidebar } from "@/components/Sidebar";
import { TexturePanel } from "@/components/TexturePanel";
import { Toolbar } from "@/components/Toolbar";
import {
  getCanvasPoint,
  getMaskBounds,
  getMaskLabel,
  isPointInsideMask,
} from "@/lib/maskUtils";
import type {
  BlendMode,
  EditorDocument,
  EditorFocus,
  EditorTool,
  MaskShape,
  TextureDefinition,
} from "@/lib/types";
import {
  SAMPLE_IMAGE_SRC,
  TEXTURES,
  textureMap,
  TV_CABIN_IMAGE_SRC,
  WARDROBE_IMAGE_SRC,
} from "@/lib/textureUtils";
import { useCanvas } from "@/hooks/useCanvas";
import { useHistory } from "@/hooks/useHistory";
import {
  createEmptyDocument,
  createTvCabinDocument,
  createWardrobeDocument,
} from "@/lib/furnitureTemplates";

const DEFAULT_DOCUMENT: EditorDocument = createEmptyDocument(TEXTURES[0].id);

const BLEND_OPTIONS: BlendMode[] = ["multiply", "overlay", "soft-light"];
const TOOL_OPTIONS: EditorTool[] = ["inspect", "auto", "rect", "free"];

type DraftRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type DragState =
  | null
  | {
      maskId: string;
      originX: number;
      originY: number;
      initialMask: MaskShape;
    };

function cloneDocument(document: EditorDocument): EditorDocument {
  return {
    ...document,
    masks: document.masks.map((mask) =>
      mask.type === "rect"
        ? { ...mask }
        : mask.type === "bitmap"
          ? { ...mask, rle: [...mask.rle], bbox: mask.bbox ? { ...mask.bbox } : mask.bbox }
          : { ...mask, points: mask.points.map((point) => ({ ...point })) },
    ),
  };
}

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Unable to load image."));
    image.src = source;
  });
}

function buildMaskId() {
  return `mask-${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeRect(rect: DraftRect): DraftRect {
  const x = rect.width < 0 ? rect.x + rect.width : rect.x;
  const y = rect.height < 0 ? rect.y + rect.height : rect.y;
  const width = Math.abs(rect.width);
  const height = Math.abs(rect.height);
  return { x, y, width, height };
}

export function CanvasEditor({
  initialFocus = "editor",
}: {
  initialFocus?: EditorFocus;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const history = useHistory(DEFAULT_DOCUMENT);
  const documentState = history.present;
  const [tool, setTool] = useState<EditorTool>(
    initialFocus === "upload" ? "inspect" : "rect",
  );
  const [imageSource, setImageSource] = useState<string>(SAMPLE_IMAGE_SRC);
  const [imageElement, setImageElement] = useState<HTMLImageElement | null>(null);
  const [draftRect, setDraftRect] = useState<DraftRect | null>(null);
  const [draftFreehand, setDraftFreehand] = useState<{ x: number; y: number }[]>(
    [],
  );
  const [dragState, setDragState] = useState<DragState>(null);
  const [autoSelectBusy, setAutoSelectBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState(
    "Load your own furniture photo or use the bundled sample scene.",
  );

  const selectedMask = documentState.masks.find(
    (mask) => mask.id === documentState.selectedMaskId,
  );
  const selectedTexture =
    textureMap[selectedMask?.textureId ?? documentState.selectedTextureId];

  useEffect(() => {
    let active = true;
    loadImage(imageSource)
      .then((image) => {
        if (active) {
          setImageElement(image);
        }
      })
      .catch(() => {
        if (active) {
          setStatusMessage("The selected image could not be loaded.");
        }
      });

    return () => {
      active = false;
    };
  }, [imageSource]);

  useCanvas({
    canvasRef,
    image: imageElement,
    documentState,
    draftRect,
    draftFreehand,
  });

  const stageSummary = useMemo(() => {
    const rectCount = documentState.masks.filter((mask) => mask.type === "rect").length;
    const freeCount = documentState.masks.filter((mask) => mask.type === "free").length;

    return {
      total: documentState.masks.length,
      rectCount,
      freeCount,
    };
  }, [documentState.masks]);

  const focusTitle =
    initialFocus === "upload" ? "Upload Workspace" : "Interactive Texture Studio";

  function updateDocument(mutator: (draft: EditorDocument) => void, message?: string) {
    const next = cloneDocument(documentState);
    mutator(next);
    history.set(next);
    if (message) {
      setStatusMessage(message);
    }
  }

  function commitDocument(mutator: (draft: EditorDocument) => void, message?: string) {
    const next = cloneDocument(documentState);
    mutator(next);
    history.commit(next);
    if (message) {
      setStatusMessage(message);
    }
  }

  function handleImageUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      setStatusMessage("Please choose a valid image file.");
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setStatusMessage("Please choose an image smaller than 8 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImageSource(reader.result);
        setStatusMessage(`Loaded ${file.name}. Start marking the laminate area.`);
      }
    };
    reader.readAsDataURL(file);
  }

  function resetToSample() {
    setImageSource(SAMPLE_IMAGE_SRC);
    history.reset(DEFAULT_DOCUMENT);
    setDraftRect(null);
    setDraftFreehand([]);
    setStatusMessage("Sample cabinet loaded. Draw a surface mask to begin.");
  }

  function resetToWardrobeTemplate() {
    setImageSource(WARDROBE_IMAGE_SRC);
    history.reset(createWardrobeDocument(TEXTURES[0].id));
    setDraftRect(null);
    setDraftFreehand([]);
    setTool("inspect");
    setStatusMessage(
      "Wardrobe template loaded. Click a door to auto-select it, then choose a sunmica for that door.",
    );
  }

  function resetToTvCabinTemplate() {
    setImageSource(TV_CABIN_IMAGE_SRC);
    history.reset(createTvCabinDocument(TEXTURES[0].id));
    setDraftRect(null);
    setDraftFreehand([]);
    setTool("inspect");
    setStatusMessage(
      "TV cabin template loaded. Click a drawer or the wall panel to auto-select it, then pick a sunmica for that region.",
    );
  }

  function handleCanvasPointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!imageElement) {
      setStatusMessage("Upload or load an image before creating masks.");
      return;
    }

    const point = getCanvasPoint(event, imageElement, canvasRef.current);
    if (!point) {
      return;
    }

    if (tool === "auto") {
      if (autoSelectBusy) {
        return;
      }

      void (async () => {
        try {
          setAutoSelectBusy(true);
          setStatusMessage("Detecting region…");

          const MAX_AUTO_DIM = 1024;
          const scale = Math.min(
            1,
            MAX_AUTO_DIM / Math.max(imageElement.width, imageElement.height),
          );
          const inWidth = Math.max(1, Math.round(imageElement.width * scale));
          const inHeight = Math.max(1, Math.round(imageElement.height * scale));

          const canvas = document.createElement("canvas");
          canvas.width = inWidth;
          canvas.height = inHeight;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (!ctx) {
            setStatusMessage("Auto select unavailable (canvas context).");
            return;
          }

          ctx.drawImage(imageElement, 0, 0, inWidth, inHeight);
          const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;

          const form = new FormData();
          form.set("width", String(inWidth));
          form.set("height", String(inHeight));
          form.set("outWidth", String(imageElement.width));
          form.set("outHeight", String(imageElement.height));
          form.set("clickX", String(Math.floor((point.x / imageElement.width) * inWidth)));
          form.set("clickY", String(Math.floor((point.y / imageElement.height) * inHeight)));
          form.set(
            "rgba",
            new Blob([data.buffer], { type: "application/octet-stream" }),
            "rgba.bin",
          );

          const res = await fetch("/api/segment/click", { method: "POST", body: form });
          const payload = (await res.json()) as
            | {
                width: number;
                height: number;
                rle: number[];
                bbox: { x: number; y: number; w: number; h: number };
                confidence: number;
              }
            | { error: string };

          if (!res.ok || "error" in payload) {
            setStatusMessage(
              "error" in payload
                ? payload.error
                : "Auto select failed. Please try again.",
            );
            return;
          }

          commitDocument((draft) => {
            const id = `auto-${Math.random().toString(36).slice(2, 10)}`;
            draft.masks.push({
              id,
              type: "bitmap",
              textureId: draft.selectedTextureId,
              width: payload.width,
              height: payload.height,
              rle: payload.rle,
              bbox: payload.bbox,
              confidence: payload.confidence,
              stageWidth: payload.width,
              stageHeight: payload.height,
            });
            draft.selectedMaskId = id;
          }, `Region detected (confidence ${Math.round(payload.confidence * 100)}%).`);
        } finally {
          setAutoSelectBusy(false);
        }
      })();

      return;
    }

    if (tool === "inspect") {
      const topMostMask = [...documentState.masks]
        .reverse()
        .find((mask) => isPointInsideMask(point, mask));

      if (topMostMask) {
        history.set({
          ...cloneDocument(documentState),
          selectedMaskId: topMostMask.id,
          selectedTextureId: topMostMask.textureId,
        });

        if (topMostMask.type === "rect" && !topMostMask.locked) {
          setDragState({
            maskId: topMostMask.id,
            originX: point.x,
            originY: point.y,
            initialMask: topMostMask,
          });
        } else if (topMostMask.locked) {
          setStatusMessage("Door region selected. Pick a sunmica to apply only to this door.");
        } else {
          setStatusMessage("Freehand selections can be selected and deleted.");
        }
      } else {
        history.set({
          ...cloneDocument(documentState),
          selectedMaskId: null,
        });
      }

      return;
    }

    if (tool === "rect") {
      setDraftRect({
        x: point.x,
        y: point.y,
        width: 0,
        height: 0,
      });
      return;
    }

    setDraftFreehand([point]);
  }

  function handleCanvasPointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!imageElement) {
      return;
    }

    const point = getCanvasPoint(event, imageElement, canvasRef.current);
    if (!point) {
      return;
    }

    if (tool === "inspect" && dragState?.initialMask.type === "rect") {
      const deltaX = point.x - dragState.originX;
      const deltaY = point.y - dragState.originY;
      const initialRectMask = dragState.initialMask;
      updateDocument((draft) => {
        draft.masks = draft.masks.map((mask) => {
          if (mask.id !== dragState.maskId || mask.type !== "rect") {
            return mask;
          }

          const rectMask = mask;
          return {
            ...rectMask,
            x: Math.max(
              0,
              Math.min(
                rectMask.stageWidth - rectMask.width,
                initialRectMask.x + deltaX,
              ),
            ),
            y: Math.max(
              0,
              Math.min(
                rectMask.stageHeight - rectMask.height,
                initialRectMask.y + deltaY,
              ),
            ),
          };
        });
      });
      return;
    }

    if (tool === "rect" && draftRect) {
      setDraftRect({
        ...draftRect,
        width: point.x - draftRect.x,
        height: point.y - draftRect.y,
      });
      return;
    }

    if (tool === "free" && draftFreehand.length > 0) {
      const previous = draftFreehand[draftFreehand.length - 1];
      const distance = Math.hypot(point.x - previous.x, point.y - previous.y);

      if (distance >= 5) {
        setDraftFreehand((current) => [...current, point]);
      }
    }
  }

  function handleCanvasPointerUp() {
    if (!imageElement) {
      return;
    }

    if (tool === "inspect" && dragState) {
      setDragState(null);
      history.commit(cloneDocument(history.present));
      setStatusMessage("Mask position updated.");
      return;
    }

    if (tool === "rect" && draftRect) {
      const normalized = normalizeRect(draftRect);
      setDraftRect(null);

      if (normalized.width < 20 || normalized.height < 20) {
        setStatusMessage("Rectangle masks should be at least 20px wide and tall.");
        return;
      }

      commitDocument((draft) => {
        draft.selectedMaskId = null;
        const nextMask: MaskShape = {
          id: buildMaskId(),
          type: "rect",
          textureId: draft.selectedTextureId,
          x: normalized.x,
          y: normalized.y,
          width: normalized.width,
          height: normalized.height,
          stageWidth: imageElement.width,
          stageHeight: imageElement.height,
        };
        draft.masks.push(nextMask);
        draft.selectedMaskId = nextMask.id;
      }, "Rectangle selection added.");
      return;
    }

    if (tool === "free" && draftFreehand.length > 2) {
      const points = draftFreehand;
      setDraftFreehand([]);
      commitDocument((draft) => {
        const nextMask: MaskShape = {
          id: buildMaskId(),
          type: "free",
          textureId: draft.selectedTextureId,
          points,
          stageWidth: imageElement.width,
          stageHeight: imageElement.height,
        };
        draft.masks.push(nextMask);
        draft.selectedMaskId = nextMask.id;
      }, "Freehand selection added.");
      return;
    }

    if (tool === "free") {
      setDraftFreehand([]);
    }
  }

  function handleTextureChange(texture: TextureDefinition) {
    commitDocument((draft) => {
      draft.selectedTextureId = texture.id;
      if (!draft.selectedMaskId) {
        return;
      }

      draft.masks = draft.masks.map((mask) =>
        mask.id === draft.selectedMaskId ? { ...mask, textureId: texture.id } : mask,
      );
    }, selectedMask
      ? `${texture.name} applied to the selected mask.`
      : `${texture.name} set as the default texture for new masks.`);
  }

  function handleBlendModeChange(value: BlendMode) {
    commitDocument((draft) => {
      draft.blendMode = value;
    }, `Blend mode changed to ${value}.`);
  }

  function handleOpacityChange(value: number) {
    updateDocument((draft) => {
      draft.textureOpacity = value;
    }, `Texture opacity ${Math.round(value * 100)}%.`);
  }

  function commitOpacity() {
    history.commit(cloneDocument(history.present));
  }

  function deleteSelectedMask() {
    if (!documentState.selectedMaskId) {
      setStatusMessage("Select a mask first.");
      return;
    }

    if (selectedMask?.locked) {
      setStatusMessage(
        "This is a locked template region. Use Clear all if you want to remove template masks.",
      );
      return;
    }

    commitDocument((draft) => {
      draft.masks = draft.masks.filter((mask) => mask.id !== draft.selectedMaskId);
      draft.selectedMaskId = null;
    }, "Mask removed.");
  }

  function clearMasks() {
    if (documentState.masks.length === 0) {
      return;
    }

    commitDocument((draft) => {
      draft.masks = [];
      draft.selectedMaskId = null;
    }, "All masks cleared.");
  }

  function exportImage() {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const dataUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = "sunmica-visualizer-export.png";
    link.click();
    setStatusMessage("PNG export downloaded.");
  }

  return (
    <section className="overflow-hidden rounded-[2rem] border border-stone-900/10 bg-[#fff8ed] shadow-[0_28px_80px_rgba(77,47,16,0.16)]">
      <div className="wood-panel grain-overlay border-b border-white/10 px-6 py-6 text-stone-100 sm:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <p className="text-xs uppercase tracking-[0.32em] text-amber-200/80">
              {focusTitle}
            </p>
            <h2 className="font-[family-name:var(--font-heading)] text-3xl leading-tight sm:text-4xl">
              Build a laminate preview with live masking and export controls
            </h2>
            <p className="max-w-2xl text-sm leading-6 text-stone-200/90 sm:text-base">
              The editor uses client-side canvas rendering, so everything stays
              local in the browser while you test laminate combinations.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-sm">
            <Link
              href="/"
              className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-stone-100 transition hover:bg-white/16"
            >
              Overview
            </Link>
            <Link
              href="/upload"
              className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-stone-100 transition hover:bg-white/16"
            >
              Upload
            </Link>
            <Link
              href="/editor"
              className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-stone-100 transition hover:bg-white/16"
            >
              Editor
            </Link>
          </div>
        </div>
      </div>

      <div className="grid gap-0 xl:grid-cols-[300px_minmax(0,1fr)_320px]">
        <Sidebar
          statusMessage={statusMessage}
          maskCount={stageSummary.total}
          rectCount={stageSummary.rectCount}
          freeCount={stageSummary.freeCount}
          selectedMaskLabel={selectedMask ? getMaskLabel(selectedMask) : "None selected"}
          selectedMaskBounds={selectedMask ? getMaskBounds(selectedMask) : null}
          selectedTexture={selectedTexture}
          onPickSample={resetToSample}
          onPickWardrobe={resetToWardrobeTemplate}
          onPickTvCabin={resetToTvCabinTemplate}
          onUploadClick={() => fileInputRef.current?.click()}
        />

        <div className="border-y border-stone-900/8 bg-[#f6efe2] xl:border-x xl:border-y-0">
          <div className="flex flex-col gap-4 p-4 sm:p-6">
            <Toolbar
              tool={tool}
              tools={TOOL_OPTIONS}
              blendMode={documentState.blendMode}
              blendOptions={BLEND_OPTIONS}
              opacity={documentState.textureOpacity}
              canUndo={history.canUndo}
              canRedo={history.canRedo}
              hasSelection={Boolean(documentState.selectedMaskId)}
              selectionLocked={Boolean(selectedMask?.locked)}
              maskCount={documentState.masks.length}
              onToolChange={setTool}
              onBlendModeChange={handleBlendModeChange}
              onOpacityChange={handleOpacityChange}
              onOpacityCommit={commitOpacity}
              onUndo={history.undo}
              onRedo={history.redo}
              onDeleteSelected={deleteSelectedMask}
              onClearMasks={clearMasks}
              onExport={exportImage}
            />

            <div className="rounded-[1.6rem] border border-stone-900/10 bg-[#ece1cf] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] sm:p-5">
              <div className="rounded-[1.2rem] border border-stone-900/8 bg-[linear-gradient(180deg,_#fdf8f0_0%,_#f6e9d6_100%)] p-3 sm:p-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageUpload}
                />
                <canvas
                  ref={canvasRef}
                  className="w-full rounded-[1rem] bg-[#d8c3a7] shadow-[0_18px_50px_rgba(74,44,18,0.18)]"
                  onPointerDown={handleCanvasPointerDown}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={handleCanvasPointerUp}
                  onPointerLeave={handleCanvasPointerUp}
                />
              </div>
            </div>
          </div>
        </div>

        <TexturePanel
          textures={TEXTURES}
          selectedTextureId={selectedMask?.textureId ?? documentState.selectedTextureId}
          selectedBlendMode={documentState.blendMode}
          selectedOpacity={documentState.textureOpacity}
          isMaskSelected={Boolean(selectedMask)}
          onSelectTexture={handleTextureChange}
        />
      </div>
    </section>
  );
}
