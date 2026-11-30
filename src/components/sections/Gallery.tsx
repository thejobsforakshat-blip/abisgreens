import Image from "next/image";
import { gallery } from "@/content";
import Section from "./Section";

export default function Gallery() {
  return (
    <Section id="gallery" eyebrow="A taste" title="Gallery" className="bg-surface">
      <div className="grid gap-5 sm:grid-cols-3">
        {gallery.map((photo) => (
          <figure key={photo.src} className="group overflow-hidden rounded-2xl bg-background shadow-sm">
            <Image
              src={photo.src}
              alt={photo.caption}
              width={344}
              height={264}
              className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <figcaption className="relative bg-background p-4 text-sm font-medium">{photo.caption}</figcaption>
          </figure>
        ))}
      </div>
    </Section>
  );
}
