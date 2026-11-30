"use client";

import type { CSSProperties } from "react";
import { cn } from "@/app/utils/cn";
import { flagSrc } from "@/lib/countries";

type Props = {
  /** ISO 3166-1 alpha-2 code, e.g. "SA". */
  code: string;
  /** Flag width in px; height follows the 4:3 ratio of the flag files. */
  width?: number;
  /** Accessible name, e.g. the country name. */
  label: string;
  className?: string;
};

/**
 * A country flag that waves like cloth in a breeze. The flag is cut into vertical strips
 * that rise and fall a little out of step (a travelling ripple) under a soft moving band of
 * light and shadow for the folds. It never skews. The wave height is a fixed share of the
 * flag height, and the flag is drawn just that much larger (same proportions, never
 * stretched) so the cloth always fills the frame. Static under prefers-reduced-motion.
 */
export function WavingFlag({ code, width = 72, label, className }: Props) {
  const height = Math.round((width * 3) / 4);
  // Wave amplitude ≈ 7% of the height (at least 1px); the cloth bleeds that much past each edge.
  const amp = Math.max(1, Math.round(height * 0.07 * 10) / 10);
  // Fewer strips for small flags: same look, far fewer animated layers.
  const strips = width <= 40 ? 10 : width <= 80 ? 16 : 24;
  const strip = width / strips;
  // Uniform scale so the taller cloth keeps the flag's real proportions.
  const scale = (height + amp * 2) / height;
  const clothW = width * scale;
  const clothH = height + amp * 2;
  const offsetX = (clothW - width) / 2;

  return (
    <span
      role="img"
      aria-label={label}
      className={cn("waving-flag relative block overflow-hidden", className)}
      style={{ width, height, "--flag-amp": `${amp}px` } as CSSProperties}
    >
      {Array.from({ length: strips }, (_, i) => (
        <span
          key={i}
          aria-hidden
          className="waving-flag__strip absolute"
          style={{
            top: -amp,
            left: i * strip,
            width: strip + 0.6,
            height: clothH,
            backgroundImage: `url(${flagSrc(code)})`,
            backgroundSize: `${clothW}px ${clothH}px`,
            backgroundPosition: `${-(i * strip + offsetX)}px 0`,
            animationDelay: `${-(i / strips) * 2}s`,
          }}
        />
      ))}
      <span aria-hidden className="waving-flag__shade pointer-events-none absolute inset-0" />
    </span>
  );
}
