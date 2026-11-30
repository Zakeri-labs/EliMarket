"use client";

import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, MapPin, Truck } from "lucide-react";
import { useStoreSettings } from "@/app/_hooks/use-store-settings";
import { STORE_LOCATION, storeAddressLine, storeGeoUrl } from "@/config/store-location";
import { StorefrontImage } from "@/components/ui/StorefrontImage";
import { useTranslations } from "@/i18n/use-translations";

const card = "rounded-xl border border-border-subtle bg-bg-card";
const SLIDE_MS = 4500;
const MAX_SLIDES = 6;

/** Store photos (slideshow) or the promo video from admin; renders nothing when neither is set. */
function StoreMediaCard() {
  const { data } = useStoreSettings();
  const { messages: m, locale } = useTranslations();
  const photos = (Array.isArray(data?.about_photos) ? data.about_photos : []).slice(0, MAX_SLIDES);
  const video = data?.about_video_url ?? null;
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  // Pauses while hovered or focused, so nobody has to chase a changing slide (WCAG 2.2.2).
  const [held, setHeld] = useState(false);
  const box = useRef<HTMLAnchorElement>(null);

  // Only rotate / play while the card is on screen.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, [photos.length, video]);

  useEffect(() => {
    if (!visible || held || photos.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % photos.length), SLIDE_MS);
    return () => window.clearInterval(id);
  }, [visible, held, photos.length]);

  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (visible && !held && !still) void v.play().catch(() => {});
    else v.pause();
  }, [visible, held]);

  if (!photos.length && !video) return null;
  const photo = photos.length ? photos[index % photos.length] : null;
  const caption = photo ? (photo[`caption_${locale}`] || photo.caption_en || "").trim() : "";

  return (
    <Link
      ref={box}
      href="/about"
      className={`${card} group block overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-primary`}
      aria-label={m.home.sidebarSeeStore}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div className="relative aspect-[16/11] overflow-hidden bg-bg-tile">
        {photo ? (
          <AnimatePresence initial={false}>
            <motion.div
              key={index % photos.length}
              className="absolute inset-0"
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            >
              <StorefrontImage src={photo.url} alt={caption || m.about.photoAlt} fill sizes="250px" className="object-cover" />
            </motion.div>
          </AnimatePresence>
        ) : video ? (
          <video
            ref={videoRef}
            src={`${video}#t=0.1`}
            muted
            loop
            playsInline
            preload="metadata"
            aria-hidden
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : null}
        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-3 pb-2.5 pt-10">
          <span className="flex items-center justify-between gap-2 text-sm font-semibold text-white">
            {m.home.sidebarSeeStore}
            <ArrowUpRight className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100" aria-hidden />
          </span>
        </span>
        {photos.length > 1 ? (
          <span className="absolute end-2.5 top-2.5 flex gap-1" aria-hidden>
            {photos.map((_, i) => (
              <span key={i} className={`h-1 rounded-full bg-white transition-all duration-500 ${i === index % photos.length ? "w-4 opacity-100" : "w-1.5 opacity-50"}`} />
            ))}
          </span>
        ) : null}
      </div>
    </Link>
  );
}

function useHasStoreMedia() {
  const { data } = useStoreSettings();
  return (Array.isArray(data?.about_photos) && data.about_photos.length > 0) || Boolean(data?.about_video_url);
}

/** Desktop sidebar under the clock: store media, how to visit, delivery. Sticky so the column never looks empty. */
export function SidebarExtras() {
  const { messages: m, locale } = useTranslations();
  const hasMedia = useHasStoreMedia();

  const reveal = (i: number) => ({
    initial: { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.5, delay: 0.15 + i * 0.08, ease: [0.22, 1, 0.36, 1] as const },
  });

  return (
    <MotionConfig reducedMotion="user">
      {hasMedia ? (
        // Hidden on very short windows so the sticky column never gets clipped.
        <motion.div {...reveal(0)} className="[@media(max-height:700px)]:hidden">
          <StoreMediaCard />
        </motion.div>
      ) : null}

      <motion.section {...reveal(1)} className={`${card} p-4`} aria-labelledby="sidebar-visit">
        <h2 id="sidebar-visit" className="flex items-center gap-2 text-sm font-semibold text-text-primary">
          <MapPin className="h-4 w-4 shrink-0 text-accent-gold" aria-hidden />
          {m.home.sidebarVisitTitle}
        </h2>
        <p className="mt-1.5 text-xs leading-5 text-text-secondary">
          <bdi>{STORE_LOCATION.name}</bdi> · {storeAddressLine(locale)}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          <a
            href={storeGeoUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-9 items-center gap-1 whitespace-nowrap rounded-lg bg-accent-gold/15 px-3 text-xs font-semibold text-text-primary transition-colors hover:bg-accent-gold/25"
          >
            {m.home.sidebarDirections}
            <ArrowUpRight className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden />
            <span className="sr-only"> ({m.home.opensNewTab})</span>
          </a>
          <Link href="/about" className="whitespace-nowrap text-xs text-text-secondary underline-offset-2 transition-colors hover:text-text-primary hover:underline">
            {m.home.sidebarAboutLink}
          </Link>
        </div>
      </motion.section>

      <motion.section {...reveal(2)} className={`${card} p-4 [@media(max-height:860px)]:hidden`} aria-labelledby="sidebar-delivery">
        <h2 id="sidebar-delivery" className="flex items-center gap-2 text-sm font-semibold text-text-primary">
          <Truck className="h-4 w-4 shrink-0 text-accent-gold" aria-hidden />
          {m.about.valuesDelivery}
        </h2>
        <p className="mt-1.5 text-xs leading-5 text-text-secondary">{m.about.valuesDeliveryDesc}</p>
      </motion.section>
    </MotionConfig>
  );
}
