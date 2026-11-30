import Image from "next/image";
import { gallery } from "@/content";
import Section from "./Section";

// Masonry columns, so square photos, landscape photos and tall posters each show whole, without cropping or captions.
export default function Gallery() {
  return (
    <Section id="gallery" eyebrow="A taste" title="Gallery" className="bg-surface">
      <div className="columns-1 gap-5 min-[480px]:columns-2 lg:columns-3">
        {gallery.map((photo) => (
          <div key={photo.src} className="group mb-5 break-inside-avoid overflow-hidden rounded-2xl bg-background shadow-sm">
            <Image
              src={photo.src}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              sizes="(min-width: 1024px) 33vw, (min-width: 480px) 50vw, 100vw"
              className="h-auto w-full transition-transform duration-500 group-hover:scale-105"
            />
          </div>
        ))}
      </div>
    </Section>
  );
}
