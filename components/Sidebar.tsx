import type { TextureDefinition } from "@/lib/types";

type SidebarProps = {
  statusMessage: string;
  maskCount: number;
  rectCount: number;
  freeCount: number;
  selectedMaskLabel: string;
  selectedMaskBounds: { width: number; height: number } | null;
  selectedTexture: TextureDefinition;
  onPickSample: () => void;
  onPickWardrobe: () => void;
  onPickTvCabin: () => void;
  onUploadClick: () => void;
};

export function Sidebar({
  statusMessage,
  maskCount,
  rectCount,
  freeCount,
  selectedMaskLabel,
  selectedMaskBounds,
  selectedTexture,
  onPickSample,
  onPickWardrobe,
  onPickTvCabin,
  onUploadClick,
}: SidebarProps) {
  return (
    <aside className="space-y-5 bg-[#fbf4e8] p-5 sm:p-6">
      <div className="rounded-[1.5rem] border border-stone-900/8 bg-white/90 p-5 shadow-[0_18px_40px_rgba(76,49,19,0.08)]">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-stone-500">
          Image Source
        </p>
        <h3 className="mt-3 font-[family-name:var(--font-heading)] text-2xl text-stone-900">
          Upload a furniture view
        </h3>
        <p className="mt-3 text-sm leading-6 text-stone-700">
          Start with a product photo or open the bundled showroom sample to test
          the masking workflow.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onUploadClick}
            className="rounded-full bg-stone-900 px-4 py-2.5 text-sm font-semibold text-stone-50 transition hover:bg-stone-800"
          >
            Upload photo
          </button>
          <button
            type="button"
            onClick={onPickSample}
            className="rounded-full border border-stone-900/12 bg-stone-100 px-4 py-2.5 text-sm font-semibold text-stone-800 transition hover:bg-stone-200"
          >
            Load sample
          </button>
          <button
            type="button"
            onClick={onPickWardrobe}
            className="rounded-full border border-stone-900/12 bg-stone-100 px-4 py-2.5 text-sm font-semibold text-stone-800 transition hover:bg-stone-200"
          >
            Wardrobe template
          </button>
          <button
            type="button"
            onClick={onPickTvCabin}
            className="rounded-full border border-stone-900/12 bg-stone-100 px-4 py-2.5 text-sm font-semibold text-stone-800 transition hover:bg-stone-200"
          >
            TV cabin template
          </button>
        </div>
      </div>

      <div className="rounded-[1.5rem] border border-stone-900/8 bg-[#f2e6d4] p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-stone-500">
          Live Status
        </p>
        <p className="mt-3 text-sm leading-6 text-stone-700">{statusMessage}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
        <div className="rounded-[1.4rem] border border-stone-900/8 bg-white/80 p-4">
          <p className="text-xs uppercase tracking-[0.24em] text-stone-500">
            Masks
          </p>
          <p className="mt-2 text-3xl font-semibold text-stone-900">{maskCount}</p>
          <p className="mt-2 text-sm text-stone-600">
            {rectCount} rectangle, {freeCount} freehand
          </p>
        </div>
        <div className="rounded-[1.4rem] border border-stone-900/8 bg-white/80 p-4">
          <p className="text-xs uppercase tracking-[0.24em] text-stone-500">
            Selected
          </p>
          <p className="mt-2 text-lg font-semibold text-stone-900">
            {selectedMaskLabel}
          </p>
          <p className="mt-2 text-sm text-stone-600">
            {selectedMaskBounds
              ? `${Math.round(selectedMaskBounds.width)} × ${Math.round(selectedMaskBounds.height)} px`
              : "Pick a mask to inspect its size."}
          </p>
        </div>
        <div className="rounded-[1.4rem] border border-stone-900/8 bg-white/80 p-4">
          <p className="text-xs uppercase tracking-[0.24em] text-stone-500">
            Texture
          </p>
          <p className="mt-2 text-lg font-semibold text-stone-900">
            {selectedTexture.name}
          </p>
          <p className="mt-2 text-sm text-stone-600">{selectedTexture.description}</p>
        </div>
      </div>
    </aside>
  );
}
