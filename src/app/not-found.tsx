import Image from "next/image";
import Link from "next/link";
import { journeys } from "@/content";

// Shown for any address that does not exist, inside the normal header and footer.
export default function NotFound() {
  return (
    <main id="main" className="flex min-h-[80svh] flex-col items-center justify-center bg-surface px-6 pt-32 pb-20 text-center">
      <Image src="/images/logo-mark.png" alt="" width={112} height={116} className="h-24 w-auto opacity-90" />
      <p className="mt-6 text-xs font-semibold tracking-[0.3em] text-brand-deep uppercase">Page not found</p>
      <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">This table isn&apos;t set</h1>
      <p className="mt-4 max-w-md text-muted">The page you were looking for has moved or never existed. Here is where you might like to go instead.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="bg-leaf-button inline-flex min-h-11 items-center rounded-full px-7 text-sm font-semibold">
          Home
        </Link>
        <Link href={journeys.order.href} className="inline-flex min-h-11 items-center rounded-full border border-foreground/25 bg-white px-7 text-sm font-semibold hover:border-brand">
          {journeys.order.label}
        </Link>
        <Link href={journeys.reserve.href} className="inline-flex min-h-11 items-center rounded-full border border-foreground/25 bg-white px-7 text-sm font-semibold hover:border-brand">
          {journeys.reserve.label}
        </Link>
      </div>
    </main>
  );
}
