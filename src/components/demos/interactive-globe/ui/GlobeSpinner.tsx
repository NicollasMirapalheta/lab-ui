/**
 * Loading spinner displayed while the world atlas is being loaded.
 * Covers the entire globe container with a semi-transparent backdrop.
 */
export function GlobeSpinner() {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-600 border-t-blue-500" />
    </div>
  );
}
