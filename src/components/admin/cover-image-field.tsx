"use client";

import { useId, useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { acceptedImageTypes, uploadCover } from "@/lib/images";
import type { Cover } from "@/types";

type CoverImageFieldProps = {
  value: Cover | null;
  onChange: (cover: Cover | null) => void;
  altError?: string;
};

// Optional cover image for a post: upload (resized in the browser), preview,
// alt text, replace or remove. The parent decides when old files get deleted.
export function CoverImageField({ value, onChange, altError }: CoverImageFieldProps) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileId = useId();
  const altId = useId();
  const hintId = useId();

  const pick = () => inputRef.current?.click();

  const onFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadCover(file);
      onChange({ ...uploaded, alt: value?.alt ?? "" });
      toast.success("Image uploaded. Remember to save the post.");
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error && error.message ? error.message : "Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <Label htmlFor={fileId}>Cover image (optional)</Label>
      <input
        ref={inputRef}
        id={fileId}
        type="file"
        accept={acceptedImageTypes}
        onChange={onFile}
        aria-describedby={hintId}
        className="sr-only"
      />

      {value ? (
        <div className="flex flex-col gap-4 rounded-md border p-4">
          <Image
            src={value.url}
            alt={value.alt || "Cover image preview"}
            width={value.width}
            height={value.height}
            sizes="(min-width: 768px) 640px, 100vw"
            className="max-h-80 w-full rounded object-cover"
          />
          <div className="flex flex-col gap-2">
            <Label htmlFor={altId}>Alt text</Label>
            <Input
              id={altId}
              value={value.alt}
              maxLength={300}
              onChange={(e) => onChange({ ...value, alt: e.target.value })}
              placeholder="e.g. A candle burning low on a windowsill"
              aria-invalid={!!altError}
              aria-describedby={`${altId}-hint`}
            />
            <p id={`${altId}-hint`} className={altError ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
              {altError ?? "Describe the image for readers who can't see it. Needed before publishing."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={pick} disabled={uploading}>
              {uploading ? <Loader2 className="animate-spin" aria-hidden /> : <RefreshCw aria-hidden />}
              Replace
            </Button>
            <Button type="button" variant="outline" onClick={() => onChange(null)} disabled={uploading}>
              <Trash2 aria-hidden />
              Remove
            </Button>
          </div>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          onClick={pick}
          disabled={uploading}
          className="h-28 w-full rounded-md border-dashed"
        >
          {uploading ? <Loader2 className="animate-spin" aria-hidden /> : <ImagePlus aria-hidden />}
          {uploading ? "Uploading…" : "Choose an image"}
        </Button>
      )}
      <p id={hintId} className="text-sm text-muted-foreground">
        JPEG, PNG or WebP. It&apos;s resized to 2000px and its location data is removed before upload.
      </p>
    </div>
  );
}
