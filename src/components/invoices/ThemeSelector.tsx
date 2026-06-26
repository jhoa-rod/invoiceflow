export type ThemeId = "calma" | "lavanda" | "mar";

export const THEME_STORAGE_KEY = "invoice-manager.theme.v1";

export const themeOptions: Array<{
  id: ThemeId;
  name: string;
  swatches: string[];
}> = [
  {
    id: "calma",
    name: "Calma",
    swatches: ["#f3f7f2", "#3f7d68", "#22332c"],
  },
  {
    id: "lavanda",
    name: "Lavanda",
    swatches: ["#f7f4fb", "#6f5d9a", "#2f253b"],
  },
  {
    id: "mar",
    name: "Mar",
    swatches: ["#edf7f7", "#2f7180", "#1c3135"],
  },
];

interface ThemeSelectorProps {
  selectedTheme: ThemeId;
  onChange: (theme: ThemeId) => void;
}

export function ThemeSelector({ selectedTheme, onChange }: ThemeSelectorProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-bold uppercase text-app-muted">Tema</span>
      <div className="flex flex-wrap gap-2">
        {themeOptions.map((theme) => {
          const isSelected = selectedTheme === theme.id;
          return (
            <button
              key={theme.id}
              type="button"
              onClick={() => onChange(theme.id)}
              aria-pressed={isSelected}
              className={
                isSelected
                  ? "inline-flex min-h-10 items-center gap-2 rounded-md border border-app-accent bg-app-soft px-3 py-2 text-sm font-semibold text-app-text shadow-sm"
                  : "inline-flex min-h-10 items-center gap-2 rounded-md border border-app-border bg-app-surface px-3 py-2 text-sm font-semibold text-app-muted transition hover:border-app-accent hover:bg-app-soft"
              }
            >
              <span className="flex overflow-hidden rounded-full border border-white/80 shadow-sm" aria-hidden="true">
                {theme.swatches.map((swatch) => (
                  <span key={swatch} className="h-4 w-4" style={{ backgroundColor: swatch }} />
                ))}
              </span>
              {theme.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
