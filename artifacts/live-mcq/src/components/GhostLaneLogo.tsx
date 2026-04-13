/**
 * GhostLane brand mark.
 *
 * A single rule bisects the wordmark at cap-height mid-point — the exact
 * register of the crossbars in H, A and E.  The rule is thick enough to
 * fully suppress those crossbars so A reads as Ʌ (two diagonals only),
 * H and E lose their mid-strokes, and the rule itself becomes the shared
 * horizontal element.  It extends 12 px beyond the first and last glyph.
 */

interface Props {
  className?: string;
}

export function GhostLaneWordmark({ className = "" }: Props) {
  return (
    <div className={`relative inline-block leading-none select-none ${className}`}>
      <span
        className="relative block font-black text-gray-950"
        style={{
          fontFamily: "'Inter', 'Helvetica Neue', Arial, sans-serif",
          fontSize: 20,
          lineHeight: 1,
          letterSpacing: "0.2em",
        }}
      >
        GHOSTLANE
      </span>

      {/*
        Rule properties:
        - height 6 px  →  fully covers the ~3 px crossbars of H, A, E in
          Inter Black at 20 px
        - centered at 42 % of em  →  cap-height mid-point for Inter metrics
          (baseline ≈ 80 %, cap-height ≈ 72.7 % of em, mid = ~42 %)
        - left / right −12 px  →  bleeds past G on the left and E on the right
      */}
      <div
        aria-hidden="true"
        className="absolute bg-gray-950 pointer-events-none"
        style={{
          top: "calc(42% + 1px)",
          left: "-12px",
          right: "-12px",
          height: "2.5px",
          transform: "translateY(-50%)",
        }}
      />
    </div>
  );
}

export function GhostLaneMark({ className = "" }: Props) {
  return (
    <div className={`relative inline-block leading-none select-none ${className}`}>
      <span
        className="relative block font-black text-gray-950"
        style={{
          fontFamily: "'Inter', 'Helvetica Neue', Arial, sans-serif",
          fontSize: 18,
          lineHeight: 1,
          letterSpacing: "0.12em",
        }}
      >
        GL
      </span>
      <div
        aria-hidden="true"
        className="absolute bg-gray-950 pointer-events-none"
        style={{
          top: "calc(42% + 1px)",
          left: "-8px",
          right: "-8px",
          height: "2.5px",
          transform: "translateY(-50%)",
        }}
      />
    </div>
  );
}
