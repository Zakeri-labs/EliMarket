"use client";

import { MotionConfig, motion } from "motion/react";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useStoreSettings } from "@/app/_hooks/use-store-settings";
import type { AboutPhoto } from "@/app/_types/database.types";
import { cn } from "@/app/utils/cn";
import { Modal } from "@/components/ui/Modal";
import { StorefrontImage } from "@/components/ui/StorefrontImage";
import { useTranslations } from "@/i18n/use-translations";

const navBtn =
  "flex h-11 w-11 items-center justify-center rounded-full border border-border text-foreground transition-colors hover:bg-foreground/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";

function captionOf(photo: AboutPhoto, locale: "fa" | "ar" | "en") {
  return (photo[`caption_${locale}`] || photo.caption_en || photo.caption_fa || photo.caption_ar || "").trim();
}

/** About page: store/office photos and the promo video, both managed in admin. Empty parts render nothing. */
export function AboutMedia() {
  const { data } = useStoreSettings();
  const { messages: m, locale, dir } = useTranslations();
  const [open, setOpen] = useState<number | null>(null);
  const photos = Array.isArray(data?.about_photos) ? data.about_photos : [];
  const video = data?.about_video_url ?? null;
  const count = photos.length;
  const step = (by: number) => setOpen((i) => (i === null ? i : (i + by + count) % count));

  // Arrow keys move through the photos while the large view is open (mirrored in RTL).
  useEffect(() => {
    if (open === null || count < 2) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const forward = (e.key === "ArrowRight") === (dir !== "rtl");
      setOpen((i) => (i === null ? i : (i + (forward ? 1 : -1) + count) % count));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, count, dir]);

  if (!count && !video) return null;

  // Same props on server and client (no hydration mismatch); MotionConfig drops the movement for reduced-motion users.
  const reveal = (i: number) => ({
    initial: { opacity: 0, y: 18 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.15 },
    transition: { duration: 0.5, delay: Math.min(i, 6) * 0.06, ease: [0.22, 1, 0.36, 1] as const },
  });
  const active = open !== null ? photos[open] : null;

  return (
    <MotionConfig reducedMotion="user">
      {video ? (
        <section className="border-b border-border-subtle py-10" aria-labelledby="about-video-title">
          <h2 id="about-video-title" className="text-base font-medium text-text-primary">{m.about.videoTitle}</h2>
          <p className="mt-1 text-sm text-text-secondary">{m.about.videoBody}</p>
          <motion.div {...reveal(0)} className="mt-6 max-w-3xl overflow-hidden rounded-2xl bg-black">
            <video
              src={`${video}#t=0.1`}
              controls
              playsInline
              preload="metadata"
              className="aspect-video w-full"
              aria-label={m.about.videoTitle}
            />
          </motion.div>
        </section>
      ) : null}

      {photos.length ? (
        <section className="border-b border-border-subtle py-10" aria-labelledby="about-gallery-title">
          <h2 id="about-gallery-title" className="text-base font-medium text-text-primary">{m.about.galleryTitle}</h2>
          <p className="mt-1 text-sm text-text-secondary">{m.about.galleryBody}</p>
          <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
            {photos.map((photo, i) => {
              const caption = captionOf(photo, locale);
              const lead = i === 0 && count >= 3;
              // Never leave a lone tile beside an empty cell: the last tile widens to fill its row.
              const hasLead = count >= 3;
              const restOnMobile = hasLead ? count - 1 : count;
              const restOnDesktop = hasLead ? Math.max(0, count - 3) : count;
              const last = i === count - 1 && i > 0;
              const wideMobile = (last && restOnMobile % 2 === 1) || count === 1;
              const deskRem = restOnDesktop % 3;
              const wideDesk = count === 1 ? "md:col-span-2" : last && !(hasLead && count <= 3) && deskRem === 2 ? "md:col-span-2" : last && deskRem === 1 && !(hasLead && count === 3) ? "md:col-span-3" : "";
              return (
                <motion.li key={`${i}-${photo.url}`} {...reveal(i)} className={[
                    // Joined, not tailwind-merged: merging drops col-span-2 when an md: span is also present.
                    lead && "col-span-2 md:row-span-2 md:flex md:flex-col",
                    wideMobile && "col-span-2",
                    wideMobile && !wideDesk && "md:col-span-1",
                    wideDesk,
                  ].filter(Boolean).join(" ")}>
                  <button
                    type="button"
                    onClick={() => setOpen(i)}
                    className={cn("group block w-full text-start focus-visible:outline-none", lead && "md:flex md:flex-1 md:flex-col")}
                    aria-label={caption || `${m.about.photoAlt} ${i + 1}`}
                  >
                    <span
                      className={cn(
                        "relative block overflow-hidden rounded-xl bg-bg-tile ring-offset-2 ring-offset-bg-main group-focus-visible:ring-2 group-focus-visible:ring-text-primary",
                        lead ? "aspect-[4/3] md:aspect-auto md:min-h-[22rem] md:flex-1" : wideMobile && wideDesk ? "aspect-[8/3] md:aspect-[16/7]" : wideMobile ? "aspect-[8/3] md:aspect-[4/3]" : wideDesk ? "aspect-[4/3] md:aspect-[16/7]" : "aspect-[4/3]",
                      )}
                    >
                      <StorefrontImage
                        src={photo.url}
                        alt={caption || `${m.about.photoAlt} ${i + 1}`}
                        fill
                        sizes={lead ? "(min-width: 768px) 66vw, 100vw" : "(min-width: 768px) 33vw, 50vw"}
                        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
                      />
                      {caption ? (
                        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 pb-2.5 pt-8 text-xs leading-5 text-white">
                          {caption}
                        </span>
                      ) : null}
                    </span>
                  </button>
                </motion.li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <Modal
        open={active !== null}
        onOpenChange={(v) => !v && setOpen(null)}
        title={active ? captionOf(active, locale) || `${m.about.photoAlt} ${(open ?? 0) + 1}` : ""}
        size="xl"
      >
        {active ? (
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element -- full-size view keeps the photo's own aspect ratio */}
            <img
              src={`/_next/image?url=${encodeURIComponent(active.url)}&w=1920&q=75`}
              alt={captionOf(active, locale) || m.about.photoAlt}
              className="mx-auto max-h-[70vh] w-full rounded-xl object-contain sm:w-auto sm:max-w-full"
            />
            {count > 1 ? (
              <div className="mt-3 flex items-center justify-between gap-3">
                <button type="button" onClick={() => step(-1)} aria-label={m.about.prevPhoto} className={navBtn}>
                  {dir === "rtl" ? <ChevronRight className="h-5 w-5" aria-hidden /> : <ChevronLeft className="h-5 w-5" aria-hidden />}
                </button>
                <span className="text-xs tabular-nums text-muted" aria-live="polite">
                  {(open ?? 0) + 1} / {count}
                </span>
                <button type="button" onClick={() => step(1)} aria-label={m.about.nextPhoto} className={navBtn}>
                  {dir === "rtl" ? <ChevronLeft className="h-5 w-5" aria-hidden /> : <ChevronRight className="h-5 w-5" aria-hidden />}
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </MotionConfig>
  );
}
