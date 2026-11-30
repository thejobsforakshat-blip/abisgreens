import Image from "next/image";
import { gallery } from "@/content";
import Section from "./Section";

const tile = "group relative overflow-hidden rounded-2xl bg-background shadow-[0_18px_40px_-24px_rgb(35_36_35/0.45)] ring-1 ring-foreground/5";
const zoom = "transition-transform duration-700 ease-out group-hover:scale-105";

// Wide screens: the two posters stand at full height on either side, the two venue photos stacked between them.
// Phones: the photos side by side, then the posters side by side.
export default function Gallery() {
  const [lawn, dining] = gallery.photos;
  const [maska, korean] = gallery.posters;

  const poster = (photo: typeof maska, order: string) => (
    <div className={`${tile} aspect-[3/4] ${order} sm:row-span-2`}>
      <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 640px) 33vw, 50vw" className={`object-cover ${zoom}`} />
    </div>
  );
  const photo = (item: typeof lawn, order: string) => (
    <div className={`${tile} aspect-square ${order} sm:aspect-auto`}>
      <Image src={item.src} alt={item.alt} fill sizes="(min-width: 640px) 30vw, 50vw" className={`object-cover ${zoom}`} />
    </div>
  );

  return (
    <Section id="gallery" eyebrow="A taste" title="Gallery" className="bg-surface">
      <div className="mx-auto grid max-w-5xl grid-cols-2 gap-3 sm:grid-cols-[1fr_0.92fr_1fr] sm:grid-rows-2 sm:gap-5">
        {poster(maska, "order-3 sm:order-none")}
        {photo(lawn, "order-1 sm:order-none")}
        {poster(korean, "order-4 sm:order-none sm:col-start-3 sm:row-start-1")}
        {photo(dining, "order-2 sm:order-none sm:col-start-2 sm:row-start-2")}
      </div>
    </Section>
  );
}
