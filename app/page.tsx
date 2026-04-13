import type { Metadata } from "next";
import Link from "next/link";
import { CanvasEditor } from "@/components/CanvasEditor";

export const metadata: Metadata = {
  title: "Sunmica Visualizer",
  description:
    "Upload furniture photos, draw laminate masks, preview sunmica textures, and export polished mockups.",
};

const highlights = [
  "Upload custom furniture images or start from a bundled cabinet sample.",
  "Draw rectangle and freehand masks directly on the preview canvas.",
  "Switch laminate textures, blend modes, and opacity in real time.",
  "Undo, redo, and export the final composed image as a PNG.",
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(244,223,186,0.32),_transparent_34%),linear-gradient(180deg,_#f8f3ea_0%,_#efe4d3_36%,_#e7d9c2_100%)] text-stone-900">
      <section className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-6 py-10 lg:px-10 lg:py-12">
        <div className="grid gap-8 rounded-[2rem] border border-stone-900/10 bg-[#fffaf2]/85 p-7 shadow-[0_24px_80px_rgba(91,58,24,0.12)] backdrop-blur md:p-10 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="space-y-6">
            <div className="inline-flex rounded-full border border-stone-900/10 bg-white/70 px-4 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-stone-600">
              Furniture Sunmica Visualizer
            </div>
            <div className="space-y-4">
              <h1 className="max-w-2xl font-[family-name:var(--font-heading)] text-4xl leading-tight tracking-tight sm:text-5xl lg:text-6xl">
                Preview laminates on furniture before they ever reach the shop
                floor.
              </h1>
              <p className="max-w-2xl text-base leading-7 text-stone-700 sm:text-lg">
                This studio turns a furniture photo into a quick sales-ready
                mockup. Upload an image, isolate the surface, layer a sunmica
                texture, fine-tune the blend, and export a polished preview.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="#studio"
                className="rounded-full bg-stone-900 px-6 py-3 text-sm font-semibold text-stone-50 transition hover:bg-stone-800"
              >
                Open Studio
              </Link>
              <Link
                href="/upload"
                className="rounded-full border border-stone-900/15 bg-white/70 px-6 py-3 text-sm font-semibold text-stone-800 transition hover:bg-white"
              >
                Upload Workflow
              </Link>
              <Link
                href="/editor"
                className="rounded-full border border-stone-900/15 bg-white/70 px-6 py-3 text-sm font-semibold text-stone-800 transition hover:bg-white"
              >
                Editor Route
              </Link>
              <Link
                href="/3d"
                className="rounded-full border border-stone-900/15 bg-white/70 px-6 py-3 text-sm font-semibold text-stone-800 transition hover:bg-white"
              >
                3D Studio
              </Link>
            </div>
            <div className="grid gap-3 pt-2 sm:grid-cols-2">
              {highlights.map((item) => (
                <div
                  key={item}
                  className="rounded-2xl border border-stone-900/8 bg-white/70 px-4 py-4 text-sm leading-6 text-stone-700"
                >
                  {item}
                </div>
              ))}
            </div>
          </div>
          <div className="grid gap-4 rounded-[1.75rem] bg-[#3f2a1c] p-5 text-stone-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] sm:grid-cols-2 lg:grid-cols-1">
            <div className="rounded-[1.4rem] bg-white/8 p-5">
              <p className="text-xs uppercase tracking-[0.28em] text-amber-200/80">
                Core pipeline
              </p>
              <p className="mt-3 font-[family-name:var(--font-heading)] text-2xl">
                Input → Mask → Texture → Blend → Export
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-2">
              <div className="rounded-[1.4rem] bg-white/8 p-5">
                <p className="text-xs uppercase tracking-[0.28em] text-amber-200/80">
                  Tools
                </p>
                <p className="mt-3 text-sm leading-6 text-stone-200">
                  Rectangle and freehand masking, texture switching, blend mode
                  control, and mask inspection.
                </p>
              </div>
              <div className="rounded-[1.4rem] bg-white/8 p-5">
                <p className="text-xs uppercase tracking-[0.28em] text-amber-200/80">
                  Output
                </p>
                <p className="mt-3 text-sm leading-6 text-stone-200">
                  Responsive editing canvas with one-click PNG export for demos
                  and approvals.
                </p>
              </div>
            </div>
          </div>
        </div>

        <section id="studio" className="scroll-mt-8">
          <CanvasEditor />
        </section>
      </section>
    </main>
  );
}
