import Image from "next/image";
import type { BlendMode, TextureDefinition } from "@/lib/types";

type TexturePanelProps = {
  textures: TextureDefinition[];
  selectedTextureId: string;
  selectedBlendMode: BlendMode;
  selectedOpacity: number;
  isMaskSelected: boolean;
  onSelectTexture: (texture: TextureDefinition) => void;
};

export function TexturePanel({
  textures,
  selectedTextureId,
  selectedBlendMode,
  selectedOpacity,
  isMaskSelected,
  onSelectTexture,
}: TexturePanelProps) {
  return (
    <aside className="space-y-5 bg-[#f8efe1] p-5 sm:p-6">
      <div className="rounded-[1.5rem] border border-stone-900/8 bg-white/85 p-5 shadow-[0_18px_40px_rgba(76,49,19,0.08)]">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-stone-500">
          Texture Catalog
        </p>
        <h3 className="mt-3 font-[family-name:var(--font-heading)] text-2xl text-stone-900">
          Pick a sunmica finish
        </h3>
        <p className="mt-3 text-sm leading-6 text-stone-700">
          {isMaskSelected
            ? "Texture changes apply only to the selected mask while other masks keep their current finish."
            : "No mask is selected, so the chosen texture becomes the default for the next mask you create."}
          {` `}
          The preview uses
          {` `}
          <span className="font-semibold">{selectedBlendMode}</span>
          {` `}
          blend at
          {` `}
          <span className="font-semibold">
            {Math.round(selectedOpacity * 100)}%
          </span>
          opacity.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
        {textures.map((texture) => {
          const selected = texture.id === selectedTextureId;
          return (
            <button
              key={texture.id}
              type="button"
              onClick={() => onSelectTexture(texture)}
              className={`grid gap-4 rounded-[1.5rem] border p-4 text-left transition ${
                selected
                  ? "border-[#7c4a22] bg-[#f5e5d0] shadow-[0_18px_40px_rgba(124,74,34,0.15)]"
                  : "border-stone-900/8 bg-white/85 hover:bg-[#fcf6ed]"
              }`}
            >
              <div className="overflow-hidden rounded-[1rem] border border-stone-900/8">
                <Image
                  src={texture.src}
                  alt={texture.name}
                  width={480}
                  height={280}
                  className="h-28 w-full object-cover"
                />
              </div>
              <div>
                <p className="font-semibold text-stone-900">{texture.name}</p>
                <p className="mt-2 text-sm leading-6 text-stone-600">
                  {texture.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
