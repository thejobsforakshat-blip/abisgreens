// The page, section by section. Motion lives in src/components/motion; the opening scroll story in src/components/story.
// The shared footer (with contact details) comes from the root layout.
import Gallery from "@/components/sections/Gallery";
import InstaRibbon from "@/components/sections/InstaRibbon";
import TasteStory from "@/components/story/TasteStory";

export default function Home() {
  return (
    <main id="main">
      {/* Opening: storefront and booking buttons, then Welcome and What we do beside the ingredient spiral */}
      <TasteStory />
      <Gallery />
      {/* Instagram, just above the footer */}
      <InstaRibbon />
    </main>
  );
}
