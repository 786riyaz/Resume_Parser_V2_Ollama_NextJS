export default function Loader({ size = 16 }: { size?: number }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className="inline-block animate-spin rounded-full border-2 border-ink-600 border-t-signal motion-reduce:animate-none"
      style={{ width: size, height: size }}
    />
  );
}
