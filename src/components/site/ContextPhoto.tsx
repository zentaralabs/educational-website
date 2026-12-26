import Link from "next/link";
import { PHOTO_CREDITS, type PhotoId } from "@/lib/photo-credits";

/** Small curated context images only. Pre-encoded local variants mean no
 * remote request, runtime optimization, client JS or database read. */
export function ContextPhoto({
  prefix,
  sizes,
  className = "",
}: {
  prefix: PhotoId;
  sizes: string;
  className?: string;
}) {
  const photo = PHOTO_CREDITS[prefix];
  return (
    <figure className={`min-w-0 overflow-hidden rounded-xl border border-line bg-mist/40 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/photos/${prefix}-384.webp`}
        srcSet={`/photos/${prefix}-384.webp 384w, /photos/${prefix}-768.webp 768w, /photos/${prefix}-950.webp 950w`}
        sizes={sizes}
        width={950}
        height={535}
        loading="lazy"
        decoding="async"
        alt={photo.alt}
        className="aspect-[950/535] h-auto w-full object-cover"
      />
      <figcaption className="px-3 py-2 text-xs leading-relaxed text-slate">
        {photo.caption} · <Link prefetch={false} href={`/photo-credits#${prefix}`} aria-label={`Photo credits: ${photo.title}`} className="underline underline-offset-2">Photo credits</Link>
      </figcaption>
    </figure>
  );
}
