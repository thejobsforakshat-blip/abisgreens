import Link from "next/link";
import { journeys, mapUrl, restaurant } from "@/content";

const heading = "text-xs font-semibold uppercase tracking-[0.3em] text-brand";

// The shared footer on every page. "Contact" in the header jumps here.
export default function Footer() {
  return (
    <footer id="contact" className="on-dark border-t border-foreground/10 px-6 pt-14 pb-8 text-sm">
      <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-4">
        <div>
          <p className="font-display text-2xl">{restaurant.name}</p>
          <p className="mt-2 text-muted">{restaurant.descriptor}</p>
        </div>
        <div>
          <h2 className={heading}>Visit</h2>
          <address className="mt-3 leading-6 text-muted not-italic">
            {restaurant.address.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </address>
          <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center underline underline-offset-4 hover:text-brand">
            Open in Maps
          </a>
        </div>
        <div>
          <h2 className={heading}>Call</h2>
          <ul className="mt-3">
            {restaurant.phones.map((number) => (
              <li key={number}>
                <a href={`tel:+91${number}`} className="inline-flex min-h-11 items-center hover:text-brand">
                  {number}
                </a>
              </li>
            ))}
          </ul>
          <p className="text-muted">Home delivery: {restaurant.deliveryPhones[0]}</p>
        </div>
        <div>
          <h2 className={heading}>Plan your visit</h2>
          <ul className="mt-3 space-y-2">
            {[journeys.reserve, journeys.order].map((journey) => (
              <li key={journey.href}>
                <Link href={journey.href} className="inline-flex min-h-11 items-center hover:text-brand">
                  {journey.label} →
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="mx-auto mt-10 max-w-6xl border-t border-foreground/10 pt-6 text-xs text-muted">
        © {restaurant.name}, Rajnandgaon
      </p>
    </footer>
  );
}
