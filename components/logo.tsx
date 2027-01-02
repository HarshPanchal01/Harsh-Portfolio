/**
 * A small logo from public/logos on a white tile, so it looks right in both
 * themes. Its name is always written beside it, so it isn't read out as well.
 */
export function Logo({ file }: { file: string }) {
  return (
    <span className="logo">
      {/* Tiny files that are already the right size, so next/image has nothing to do. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/logos/${file}`} alt="" width={30} height={30} loading="lazy" />
    </span>
  );
}
