export default function Field({ label, error, ...props }) {
  return (
    <label className="block text-sm font-medium">{label}
      <input {...props} className="input mt-1" />
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}
