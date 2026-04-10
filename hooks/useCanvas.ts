"use client";

import { useEffect } from "react";
import { renderCanvasScene } from "@/lib/canvasEngine";
import type { EditorDocument } from "@/lib/types";

type UseCanvasProps = {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  image: HTMLImageElement | null;
  documentState: EditorDocument;
  draftRect: { x: number; y: number; width: number; height: number } | null;
  draftFreehand: { x: number; y: number }[];
};

export function useCanvas({
  canvasRef,
  image,
  documentState,
  draftRect,
  draftFreehand,
}: UseCanvasProps) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    renderCanvasScene({
      canvas,
      image,
      documentState,
      draftRect,
      draftFreehand,
    });
  }, [canvasRef, documentState, draftFreehand, draftRect, image]);
}
