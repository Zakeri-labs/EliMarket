"use client";

import Image, { type ImageProps, type StaticImageData } from "next/image";
import { resolveBlurDataUrl } from "@/lib/images/blurhash-data-url";
import {
  IMAGE_BLUR_DATA_URL,
  resolveStaticImagePath,
} from "@/lib/images/blur-placeholders";
import { cn } from "@/app/utils/cn";
import { useState } from "react";
import { useStoreSettings } from "@/app/_hooks/use-store-settings";
import { ImageLoadingPlaceholder } from "@/components/ui/ImageLoadingPlaceholder";

type StorefrontImageProps = Omit<
  ImageProps,
  "src" | "placeholder" | "blurDataURL"
> & {
  src: string | StaticImageData | null | undefined;
  /** Compact BlurHash from DB; decoded to blurDataURL at render time. */
  blurHash?: string | null;
  /** Legacy precomputed data URL — do not pass to DOM (stripped here). */
  blurDataUrl?: string | null;
  withBlur?: boolean;
  wrapperClassName?: string;
};

function isStaticImport(
  src: string | StaticImageData,
): src is StaticImageData {
  return typeof src === "object" && src !== null && "src" in src;
}

function isTransparentPng(src: string | StaticImageData) {
  const path = (typeof src === "string" ? src : src.src).split("?")[0].toLowerCase();
  return path.endsWith(".png");
}

export function StorefrontImage({
  src,
  blurHash,
  blurDataUrl,
  withBlur = true,
  alt,
  className,
  wrapperClassName,
  fill,
  width,
  height,
  onLoad,
  onError,
  ...props
}: StorefrontImageProps) {
  const { imagePlaceholder } = useStoreSettings();
  const [loadedSrc, setLoadedSrc] = useState<unknown>(null);
  if (!src) return null;
  /* Logo mode: the logo is the loading state, so the blur preview would only hide it.
     Only `fill` images get it — fixed-size ones have no box to centre a logo in and keep the blur. */
  /* priority (above-the-fold) images must paint without waiting for JS, so they keep the blur. */
  const logoMode = imagePlaceholder === "logo" && Boolean(fill) && !props.priority;
  const loaded = loadedSrc === src;

  const resolvedStatic =
    typeof src === "string" ? resolveStaticImagePath(src) : null;
  const imageSrc: string | StaticImageData = resolvedStatic
    ?? (isStaticImport(src) ? src : src);
  const useStaticBlur =
    withBlur && (isStaticImport(imageSrc) || resolvedStatic !== null);

  const remoteBlurDataUrl =
    blurDataUrl ??
    resolveBlurDataUrl(blurHash, IMAGE_BLUR_DATA_URL);

  const skipOptimizer = isTransparentPng(imageSrc);

  const image = (
    <Image
      {...props}
      src={imageSrc}
      alt={alt}
      fill={fill}
      width={!fill ? width : undefined}
      height={!fill ? height : undefined}
      unoptimized={skipOptimizer || props.unoptimized}
      onLoad={(e) => {
        setLoadedSrc(src);
        onLoad?.(e);
      }}
      onError={(e) => {
        // A broken image must not leave the logo up forever.
        setLoadedSrc(src);
        onError?.(e);
      }}
      className={cn("bg-transparent", logoMode && "transition-opacity duration-300", logoMode && !loaded && "opacity-0", className)}
      style={{
        backgroundColor: "transparent",
        ...(!fill ? { width: "auto", height: "auto" } : {}),
        ...props.style,
      }}
      placeholder={withBlur && !skipOptimizer && !logoMode ? "blur" : undefined}
      blurDataURL={
        withBlur && !skipOptimizer && !useStaticBlur && !logoMode ? remoteBlurDataUrl : undefined
      }
    />
  );

  if (fill) {
    return (
      <span
        className={cn("relative block h-full w-full overflow-hidden", wrapperClassName)}
      >
        {logoMode && !loaded ? (
          <span className="absolute inset-0">
            <ImageLoadingPlaceholder mode="logo" />
          </span>
        ) : null}
        {image}
      </span>
    );
  }

  return image;
}
