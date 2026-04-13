import type { BlendMode, EditorTool } from "@/lib/types";

type ToolbarProps = {
  tool: EditorTool;
  tools: EditorTool[];
  blendMode: BlendMode;
  blendOptions: BlendMode[];
  opacity: number;
  canUndo: boolean;
  canRedo: boolean;
  hasSelection: boolean;
  selectionLocked: boolean;
  maskCount: number;
  onToolChange: (tool: EditorTool) => void;
  onBlendModeChange: (mode: BlendMode) => void;
  onOpacityChange: (value: number) => void;
  onOpacityCommit: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onDeleteSelected: () => void;
  onClearMasks: () => void;
  onExport: () => void;
};

const TOOL_LABELS: Record<EditorTool, string> = {
  inspect: "Inspect",
  auto: "Auto Select",
  rect: "Rectangle",
  free: "Free Draw",
};

export function Toolbar({
  tool,
  tools,
  blendMode,
  blendOptions,
  opacity,
  canUndo,
  canRedo,
  hasSelection,
  selectionLocked,
  maskCount,
  onToolChange,
  onBlendModeChange,
  onOpacityChange,
  onOpacityCommit,
  onUndo,
  onRedo,
  onDeleteSelected,
  onClearMasks,
  onExport,
}: ToolbarProps) {
  return (
    <div className="grid gap-4 rounded-[1.6rem] border border-stone-900/10 bg-white/75 p-4 shadow-[0_20px_50px_rgba(71,43,17,0.08)]">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap gap-2">
          {tools.map((option) => {
            const isActive = tool === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => onToolChange(option)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  isActive
                    ? "bg-stone-900 text-stone-50"
                    : "border border-stone-900/10 bg-stone-100 text-stone-700 hover:bg-stone-200"
                }`}
              >
                {TOOL_LABELS[option]}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            className="rounded-full border border-stone-900/10 bg-white px-4 py-2 text-sm font-semibold text-stone-700 transition enabled:hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Undo
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            className="rounded-full border border-stone-900/10 bg-white px-4 py-2 text-sm font-semibold text-stone-700 transition enabled:hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Redo
          </button>
          <button
            type="button"
            onClick={onDeleteSelected}
            disabled={!hasSelection || selectionLocked}
            className="rounded-full border border-stone-900/10 bg-white px-4 py-2 text-sm font-semibold text-stone-700 transition enabled:hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Delete mask
          </button>
          <button
            type="button"
            onClick={onClearMasks}
            disabled={maskCount === 0}
            className="rounded-full border border-stone-900/10 bg-white px-4 py-2 text-sm font-semibold text-stone-700 transition enabled:hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Clear all
          </button>
          <button
            type="button"
            onClick={onExport}
            className="rounded-full bg-[#7c4a22] px-4 py-2 text-sm font-semibold text-stone-50 transition hover:bg-[#6f3f1a]"
          >
            Export PNG
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
        <label className="grid gap-2 text-sm text-stone-700">
          <span className="font-semibold">Blend Mode</span>
          <select
            value={blendMode}
            onChange={(event) => onBlendModeChange(event.target.value as BlendMode)}
            className="rounded-2xl border border-stone-900/12 bg-white px-4 py-3 text-stone-900 outline-none transition focus:border-stone-900/30"
          >
            {blendOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-2 text-sm text-stone-700">
          <span className="flex items-center justify-between font-semibold">
            Texture Opacity
            <span>{Math.round(opacity * 100)}%</span>
          </span>
          <input
            type="range"
            min="0.2"
            max="1"
            step="0.01"
            value={opacity}
            onChange={(event) => onOpacityChange(Number(event.target.value))}
            onMouseUp={onOpacityCommit}
            onTouchEnd={onOpacityCommit}
            className="w-full accent-[#7c4a22]"
          />
        </label>
      </div>
    </div>
  );
}
