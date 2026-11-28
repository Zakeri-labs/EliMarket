"use client";

import { useStoreSettings } from "@/app/_hooks/use-store-settings";
import type { ImagePlaceholderMode } from "@/app/_types/database.types";
import { cn } from "@/app/utils/cn";
import { LOGO_PLACEHOLDER_DATA_URL } from "@/components/ui/logo-placeholder-data";

/**
 * What an image slot shows while its picture loads. The admin picks the mode
 * (Settings → While images load); pass `mode` only to preview a fixed one.
 */
export function ImageLoadingPlaceholder({
  mode,
  className,
}: {
  mode?: ImagePlaceholderMode;
  className?: string;
}) {
  const { imagePlaceholder } = useStoreSettings();
  const resolved = mode ?? imagePlaceholder;

  return (
    <div
      aria-hidden
      data-placeholder={resolved}
      className={cn("img-loading target flex h-full w-full items-center justify-center", className)}
    >
      {resolved === "logo" ? (
        // eslint-disable-next-line @next/next/no-img-element -- inlined data URL; nothing to optimise
        <img
          src={LOGO_PLACEHOLDER_DATA_URL}
          alt=""
          width={88}
          height={85}
          decoding="sync"
          className="img-loading-logo h-[44%] min-h-[36px] max-h-[96px] w-auto max-w-[70%] object-contain"
        />
      ) : null}
    </div>
  );
}
