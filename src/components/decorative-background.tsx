/**
 * Hero-only multi-stop mesh gradient per DESIGN.md.
 * Confined strictly to the landing hero band; interior app pages stay pure #fafafa canvas.
 */
export function DecorativeBackground() {
  return (
    <div
      aria-hidden="true"
      className="geist-hero-mesh pointer-events-none absolute inset-x-0 top-0 h-[560px] [mask-image:linear-gradient(to_bottom,black_55%,transparent_100%)]"
    />
  );
}
