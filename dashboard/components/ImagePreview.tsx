export function ImagePreview({
  dataUrl,
  seq,
  name,
}: {
  dataUrl?: string | null;
  seq?: number;
  name?: string | null;
}) {
  if (!dataUrl) {
    return (
      <div className="chalk-border flex items-center justify-center text-chalk-dim text-xl" style={{ minHeight: 220 }}>
        ✎ belum ada gambar diterima
      </div>
    );
  }
  return (
    <div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={dataUrl}
        alt={name ?? "latest"}
        className="chalk-border w-full object-contain"
        style={{ maxHeight: 320 }}
      />
      <div className="mt-2 text-lg text-chalk-dim">
        frame #{seq}
        {name ? ` · ${name}` : ""}
      </div>
    </div>
  );
}
