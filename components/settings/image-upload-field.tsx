"use client";

import { useId, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

const MAX_BYTES = 500 * 1024;

export function ImageUploadField({
  name,
  label,
  hint,
  defaultValue,
  previewClassName,
  onValueChange,
}: {
  name: string;
  label: string;
  hint?: string;
  defaultValue?: string | null;
  previewClassName?: string;
  onValueChange?: (value: string | null) => void;
}) {
  const inputId = useId();
  const [dataUri, setDataUri] = useState<string | null>(defaultValue ?? null);
  const [error, setError] = useState<string | null>(null);

  function update(value: string | null) {
    setDataUri(value);
    onValueChange?.(value);
  }

  function handleFile(file: File | undefined) {
    setError(null);
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError(`Image is too large (max ${Math.round(MAX_BYTES / 1024)}KB)`);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => update(reader.result as string);
    reader.onerror = () => setError("Could not read that file");
    reader.readAsDataURL(file);
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={inputId}>{label}</Label>
      <input type="hidden" name={name} value={dataUri ?? ""} />
      <div className="flex items-center gap-3">
        {dataUri && (
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element -- previewing a locally-read data URI, not a static/remote asset */}
            <img
              src={dataUri}
              alt={`${label} preview`}
              className={previewClassName ?? "h-12 w-12 rounded-md border object-contain"}
            />
            <button
              type="button"
              onClick={() => update(null)}
              className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-destructive-foreground"
              aria-label={`Remove ${label.toLowerCase()}`}
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          render={<label htmlFor={inputId} className="cursor-pointer" />}
          nativeButton={false}
        >
          {dataUri ? "Replace…" : "Upload…"}
        </Button>
        <input
          id={inputId}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </div>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
