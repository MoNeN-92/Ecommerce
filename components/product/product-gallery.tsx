"use client";

import { useState } from "react";
import { RemoteImage } from "@/components/ui/remote-image";

export function ProductGallery({ images, alt }: { images: string[]; alt: string }) {
  const galleryImages = images.length ? images : ["/placeholders/product.svg"];
  const [active, setActive] = useState(galleryImages[0]);

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-2xl border border-border bg-white">
        <RemoteImage
          src={active}
          alt={alt}
          width={900}
          height={900}
          sizes="(max-width: 1023px) 100vw, 55vw"
          className="aspect-square w-full object-cover"
          priority
        />
      </div>
      {galleryImages.length > 1 ? (
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {galleryImages.map((image) => (
            <button
              key={image}
              type="button"
              onClick={() => setActive(image)}
              className={`w-20 shrink-0 overflow-hidden rounded-xl border-2 bg-white transition sm:w-24 ${
                active === image ? "border-[var(--accent)]" : "border-transparent opacity-70 hover:opacity-100"
              }`}
            >
              <RemoteImage src={image} alt={alt} width={200} height={200} sizes="96px" className="aspect-square w-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
