import type { Metadata } from "next";
import { CanvasEditor } from "@/components/CanvasEditor";

export const metadata: Metadata = {
  title: "Editor | Sunmica Visualizer",
  description: "Interactive editor for laminate masking, preview, and export.",
};

export default function EditorPage() {
  return (
    <main className="min-h-screen bg-[#eadac2] px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <div className="mx-auto max-w-7xl">
        <CanvasEditor initialFocus="editor" />
      </div>
    </main>
  );
}
