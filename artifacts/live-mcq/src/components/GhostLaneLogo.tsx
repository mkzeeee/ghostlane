/**
 * GhostLane brand mark.
 *
 * Concept: a single hairline rule bisects every glyph at precisely the
 * x-height mid-point — the same horizontal register as the crossbars of
 * the H, A and E and the inner shelf of the G.  The rule extends edge-to-
 * edge so the word is divided cleanly into two equal bands.
 */

interface Props {
  className?: string;
}

export function GhostLaneWordmark({ className = "" }: Props) {
  return (
    <div className={`relative inline-block leading-none select-none ${className}`}>
      <span
        className="block text-[20px] font-black tracking-[0.2em] text-gray-950"
        style={{ fontFamily: "'Inter', 'Helvetica Neue', Arial, sans-serif", lineHeight: 1 }}
      >
        GHOSTLANE
      </span>
      {/* Rule sits at cap-height midpoint (~44 % of the em box) */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bg-gray-950 pointer-events-none"
        style={{ top: "44%", height: "1.5px" }}
      />
    </div>
  );
}

/**
 * Compact GL mark — used wherever space is limited.
 * Same rule / glyph relationship as the full wordmark.
 */
export function GhostLaneMark({ className = "" }: Props) {
  return (
    <div className={`relative inline-block leading-none select-none ${className}`}>
      <span
        className="block text-[18px] font-black tracking-[0.12em] text-gray-950"
        style={{ fontFamily: "'Inter', 'Helvetica Neue', Arial, sans-serif", lineHeight: 1 }}
      >
        GL
      </span>
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bg-gray-950 pointer-events-none"
        style={{ top: "44%", height: "1.5px" }}
      />
    </div>
  );
}
