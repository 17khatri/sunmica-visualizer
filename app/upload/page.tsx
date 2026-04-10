import type { Metadata } from "next";
import { CanvasEditor } from "@/components/CanvasEditor";

export const metadata: Metadata = {
  title: "Upload | Sunmica Visualizer",
  description:
    "Start a furniture mockup by uploading a photo or using the bundled sample scene.",
};

export default function UploadPage() {
  return (
    <main className="min-h-screen bg-[#f4ebdb] px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <div className="mx-auto max-w-7xl">
        <CanvasEditor initialFocus="upload" />
      </div>
    </main>
  );
}
