"use client";

import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, ExternalLink, ImagePlus, Trash2, Video } from "lucide-react";
import { updateAboutMediaAction } from "@/app/_actions/settings-actions";
import { useStoreSettings } from "@/app/_hooks/use-store-settings";
import type { AboutPhoto } from "@/app/_types/database.types";
import { useFormAction } from "@/app/hooks/use-form-action";
import { notifyFormError } from "@/app/utils/form-notify";
import { cn } from "@/app/utils/cn";
import { Button } from "@/components/ui/Button";
import { uploadImageFileToStorage } from "@/lib/storage/upload-image-client";
import { useTranslations } from "@/i18n/use-translations";

const MAX_PHOTOS = 12;
const MAX_IMAGE_MB = 10;
const MAX_VIDEO_MB = 50;

type Draft = { photos: AboutPhoto[]; video_url: string | null };

const fieldClass =
  "min-h-10 w-full rounded-xl border border-input bg-white px-3 py-2 text-sm outline-none transition-[border-color,box-shadow] hover:border-accent/60 focus:border-accent focus:ring-4 focus:ring-accent/10";

const iconBtn =
  "flex h-10 w-10 items-center justify-center rounded-xl border border-border text-muted transition-colors hover:border-foreground/30 hover:text-foreground disabled:pointer-events-none disabled:opacity-40";

/** Admin: photos of the store/office and the promo video shown on the About page. */
export function AboutPageMediaSetting() {
  const settings = useStoreSettings();
  const { t, dir } = useTranslations();
  const { runAction, isPending } = useFormAction();
  const queryClient = useQueryClient();
  const [edited, setEdited] = useState<Draft | null>(null);
  const [uploading, setUploading] = useState<"photos" | "video" | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  const a = (key: string) => t(`admin.aboutPage.${key}`);
  const leaveText = t("admin.aboutPage.leaveConfirm");

  const saved: Draft = {
    photos: Array.isArray(settings.data?.about_photos) ? settings.data.about_photos : [],
    video_url: settings.data?.about_video_url ?? null,
  };
  const draft = edited ?? saved;
  const dirty = edited !== null && JSON.stringify(edited) !== JSON.stringify(saved);
  const busy = !settings.isReady || isPending || uploading !== null;
  // Uploads finish later: apply them to the latest draft so edits made meanwhile are kept.
  const patch = (fn: (base: Draft) => Draft) => setEdited((prev) => fn(prev ?? saved));

  // Uploaded files only count after Save: warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty && uploading === null) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    // In-app links don't fire beforeunload: ask before following them too.
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || e.defaultPrevented) return;
      if (!window.confirm(leaveText)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty, uploading, leaveText]);
  const fail = (message: string) => notifyFormError(message, { title: t("notifications.errorTitle") });

  const addPhotos = async (files: FileList | null) => {
    if (!files?.length) return;
    const room = MAX_PHOTOS - draft.photos.length;
    const images = [...files].filter((f) => /^image\/(jpeg|png|webp|avif)$/.test(f.type));
    const small = images.filter((f) => f.size <= MAX_IMAGE_MB * 1024 * 1024);
    const ok = small.slice(0, Math.max(0, room));
    // One message, the most important reason first.
    if (small.length < images.length) fail(a("imageTooLarge"));
    else if (ok.length < small.length) fail(a("tooManyPhotos"));
    if (!ok.length) return;
    setUploading("photos");
    try {
      const results = await Promise.allSettled(ok.map((f) => uploadImageFileToStorage(f, "about")));
      const uploaded = results.flatMap((r) => (r.status === "fulfilled" ? [r.value.url] : []));
      if (uploaded.length < ok.length) fail(t("errors.imageUploadFailed"));
      if (uploaded.length) {
        patch((base) => ({
          ...base,
          photos: [...base.photos, ...uploaded.map((url) => ({ url, caption_fa: "", caption_ar: "", caption_en: "" }))].slice(0, MAX_PHOTOS),
        }));
      }
    } finally {
      setUploading(null);
    }
  };

  const uploadVideo = async (file: File | undefined) => {
    if (!file) return;
    if (!/^video\/(mp4|webm)$/.test(file.type)) return fail(a("videoWrongType"));
    if (file.size > MAX_VIDEO_MB * 1024 * 1024) return fail(a("videoTooLarge"));
    setUploading("video");
    try {
      const { url } = await uploadImageFileToStorage(file, "about");
      patch((base) => ({ ...base, video_url: url }));
    } catch {
      fail(a("videoUploadFailed"));
    } finally {
      setUploading(null);
    }
  };

  const setCaption = (i: number, key: "caption_fa" | "caption_ar" | "caption_en", value: string) =>
    patch((base) => ({ ...base, photos: base.photos.map((p, j) => (j === i ? { ...p, [key]: value } : p)) }));
  const move = (i: number, by: number) => {
    patch((base) => {
      const photos = [...base.photos];
      const [item] = photos.splice(i, 1);
      photos.splice(i + by, 0, item);
      return { ...base, photos };
    });
  };

  const save = () =>
    runAction(() => updateAboutMediaAction(draft), {
      successMessage: a("saved"),
      onSuccess: (data) => {
        if (data) queryClient.setQueryData(["store-settings"], data);
        setEdited(null);
      },
    });

  // In RTL "earlier" points right.
  const Earlier = dir === "rtl" ? ArrowRight : ArrowLeft;
  const Later = dir === "rtl" ? ArrowLeft : ArrowRight;

  return (
    <div className="space-y-5" aria-busy={!settings.isReady}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 max-w-xl">
          <p className="text-sm font-medium text-foreground">{a("title")}</p>
          <p className="mt-0.5 text-xs leading-5 text-muted">{a("desc")}</p>
        </div>
        <a
          href="/about"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-10 items-center gap-1.5 text-xs text-muted underline-offset-2 hover:text-foreground hover:underline"
        >
          {a("viewPage")}
          <ExternalLink className="h-3.5 w-3.5" aria-hidden />
        </a>
      </div>

      {/* Photos */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground">
              {a("photos")} <span className="text-xs font-normal text-muted">({draft.photos.length}/{MAX_PHOTOS})</span>
            </p>
            <p className="mt-0.5 text-xs text-muted">{a("photosHint")}</p>
          </div>
          <input
            ref={photoInput}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            multiple
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              void addPhotos(e.target.files);
              e.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy || draft.photos.length >= MAX_PHOTOS}
            loading={uploading === "photos"}
            loadingLabel={a("uploading")}
            onClick={() => photoInput.current?.click()}
          >
            <ImagePlus className="h-4 w-4" aria-hidden />
            {a("addPhotos")}
          </Button>
        </div>

        {!settings.isReady ? (
          <div className="h-40 animate-pulse rounded-xl bg-[var(--skeleton)] motion-reduce:animate-none" aria-hidden />
        ) : draft.photos.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted">{a("noPhotos")}</p>
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {draft.photos.map((photo, i) => (
              <li key={photo.url} className="overflow-hidden rounded-xl border border-border">
                <div className="relative aspect-[4/3] bg-[var(--skeleton)]">
                  {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of a just-uploaded file */}
                  <img src={photo.url} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
                  <span className="absolute start-2 top-2 rounded-md bg-black/60 px-2 py-0.5 text-xs font-medium text-white">{i + 1}</span>
                </div>
                <div className="space-y-2 p-3">
                  {(["caption_fa", "caption_ar", "caption_en"] as const).map((key) => {
                    const label = a(key === "caption_fa" ? "captionFa" : key === "caption_ar" ? "captionAr" : "captionEn");
                    return (
                      <input
                        key={key}
                        aria-label={`${label} ${i + 1}`}
                        placeholder={label}
                        dir={key === "caption_en" ? "ltr" : "rtl"}
                        maxLength={140}
                        value={photo[key]}
                        onChange={(e) => setCaption(i, key, e.target.value)}
                        className={fieldClass}
                      />
                    );
                  })}
                  <div className="flex items-center gap-2 pt-1">
                    <button type="button" className={iconBtn} disabled={busy || i === 0} onClick={() => move(i, -1)} aria-label={`${a("moveUp")} ${i + 1}`} title={a("moveUp")}>
                      <Earlier className="h-4 w-4" aria-hidden />
                    </button>
                    <button type="button" className={iconBtn} disabled={busy || i === draft.photos.length - 1} onClick={() => move(i, 1)} aria-label={`${a("moveDown")} ${i + 1}`} title={a("moveDown")}>
                      <Later className="h-4 w-4" aria-hidden />
                    </button>
                    <button
                      type="button"
                      className={cn(iconBtn, "ms-auto text-red-600 hover:border-red-300 hover:text-red-700")}
                      disabled={busy}
                      onClick={() => patch((base) => ({ ...base, photos: base.photos.filter((_, j) => j !== i) }))}
                      aria-label={`${a("removePhoto")} ${i + 1}`}
                      title={a("removePhoto")}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Video */}
      <div className="space-y-3 border-t border-border pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground">{a("video")}</p>
            <p className="mt-0.5 text-xs text-muted">{a("videoHint")}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              ref={videoInput}
              type="file"
              accept="video/mp4,video/webm"
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(e) => {
                void uploadVideo(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            {draft.video_url ? (
              <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => patch((base) => ({ ...base, video_url: null }))}>
                <Trash2 className="h-4 w-4" aria-hidden />
                {a("removeVideo")}
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              loading={uploading === "video"}
              loadingLabel={a("uploading")}
              onClick={() => videoInput.current?.click()}
            >
              <Video className="h-4 w-4" aria-hidden />
              {draft.video_url ? a("replaceVideo") : a("uploadVideo")}
            </Button>
          </div>
        </div>
        {draft.video_url ? (
          <video
            key={draft.video_url}
            src={`${draft.video_url}#t=0.1`}
            controls
            playsInline
            preload="metadata"
            className="aspect-video w-full max-w-md rounded-xl bg-black"
          />
        ) : settings.isReady ? (
          <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted">{a("noVideo")}</p>
        ) : null}
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
        {dirty ? <p className="me-auto text-xs text-muted">{a("unsaved")}</p> : null}
        <Button type="button" loading={isPending} loadingLabel={t("common.saving")} disabled={!dirty || busy} onClick={save}>
          {a("save")}
        </Button>
      </div>
    </div>
  );
}
