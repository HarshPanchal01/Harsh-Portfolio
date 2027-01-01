/**
 * One screen of the page, holding one idea. The words sit in the centre,
 * or at the side to leave room for a picture beside them.
 */
export function Shot({
  id,
  layout,
  className = "",
  children,
}: {
  id?: string;
  layout: "center" | "side";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className={`shot ${layout} ${className}`.trim()}>
      <div className="pin">{children}</div>
    </section>
  );
}
