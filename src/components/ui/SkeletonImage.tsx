"use client";

import { ImageLoadingPlaceholder } from "@/components/ui/ImageLoadingPlaceholder";

/** Image slot shown while card data loads: grey shimmer or store logo, as set in admin. */
export function SkeletonImage({ className }: { className?: string }) {
  return <ImageLoadingPlaceholder className={className} />;
}
