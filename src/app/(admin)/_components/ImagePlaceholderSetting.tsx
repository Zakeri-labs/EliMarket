"use client";

import { useQueryClient } from "@tanstack/react-query";
import { setImagePlaceholderAction } from "@/app/_actions/settings-actions";
import { useStoreSettings } from "@/app/_hooks/use-store-settings";
import type { ImagePlaceholderMode } from "@/app/_types/database.types";
import { useFormAction } from "@/app/hooks/use-form-action";
import { cn } from "@/app/utils/cn";
import { ImageLoadingPlaceholder } from "@/components/ui/ImageLoadingPlaceholder";
import { useTranslations } from "@/i18n/use-translations";

const MODES: ImagePlaceholderMode[] = ["skeleton", "logo"];

/** Admin choice: grey shimmer or store logo while storefront images load. */
export function ImagePlaceholderSetting() {
  const { imagePlaceholder, isReady } = useStoreSettings();
  const { runAction, isPending } = useFormAction();
  const queryClient = useQueryClient();
  const { t } = useTranslations();
  const disabled = !isReady || isPending;

  const choose = (mode: ImagePlaceholderMode) => {
    if (mode === imagePlaceholder || disabled) return;
    runAction(() => setImagePlaceholderAction(mode), {
      successMessage: t("notifications.imagePlaceholderSaved"),
      onSuccess: () => {
        void queryClient.invalidateQueries({ queryKey: ["store-settings"] });
      },
    });
  };

  return (
    <fieldset className="space-y-3" disabled={disabled} aria-busy={disabled}>
      <legend className="text-sm">
        <span className="block font-medium text-foreground">{t("admin.imagePlaceholder.title")}</span>
        <span className="mt-0.5 block text-xs text-muted">{t("admin.imagePlaceholder.desc")}</span>
      </legend>
      <div className="grid grid-cols-1 items-stretch gap-3 pt-1 sm:grid-cols-2">
        {!isReady
          ? MODES.map((mode) => (
              <div key={mode} className="h-[82px] animate-pulse rounded-xl bg-[var(--skeleton)] motion-reduce:animate-none" aria-hidden />
            ))
          : MODES.map((mode) => {
          const selected = isReady && imagePlaceholder === mode;
          return (
            <label
              key={mode}
              className={cn(
                "group flex h-full cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors duration-200",
                "has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-foreground/50",
                selected ? "border-foreground bg-foreground/[0.04] ring-1 ring-foreground/20" : "border-border hover:border-foreground/30",
                isPending && !selected && "cursor-wait opacity-60",
              )}
            >
              <input
                type="radio"
                name="image-placeholder"
                value={mode}
                checked={selected}
                onChange={() => choose(mode)}
                className="sr-only"
              />
              <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg">
                <ImageLoadingPlaceholder mode={mode} />
              </span>
              <span className="min-w-0 flex-1 text-sm">
                <span className={cn("block text-foreground", selected ? "font-semibold" : "font-medium")}>{t(`admin.imagePlaceholder.${mode}`)}</span>
                <span className="mt-0.5 block text-xs text-muted">{t(`admin.imagePlaceholder.${mode}Desc`)}</span>
              </span>
              <span
                aria-hidden
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                  selected ? "border-foreground" : "border-border",
                )}
              >
                <span className={cn("h-2.5 w-2.5 rounded-full bg-foreground transition-transform duration-200", selected ? "scale-100" : "scale-0")} />
              </span>
            </label>
          );
            })}
      </div>
    </fieldset>
  );
}
