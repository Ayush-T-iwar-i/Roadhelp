export default function Field({ label, error, ...props }) {
  return (
    <label className="block text-sm font-medium">{label}
      <input {...props} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-600 dark:bg-slate-800" />
      {error && <span className="mt-1 block text-xs text-red-500">{error}</span>}
    </label>
  );
}
