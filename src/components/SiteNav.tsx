"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { journeys, links, restaurant } from "@/content";

// Section links ("#about") stay on the home page; from other pages they lead back to it.
// "#contact" is the footer, which every page has, so it always scrolls on the page you are on.
const resolve = (href: string, home: boolean) => (href.startsWith("#") && !home && href !== "#contact" ? `/${href}` : href);

const leftLinks = links.filter((link) => ["#about", "/order#full-menu", "#gallery"].includes(link.href));
const rightLinks = links.filter((link) => ["#contact", journeys.order.href].includes(link.href));

// The shared header on every page: a floating white bar with the logo as a centre medallion.
export default function SiteNav() {
  const pathname = usePathname();
  const home = pathname === "/";
  const [compact, setCompact] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const update = () => setCompact(window.scrollY > 40);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  const item = (link: { href: string; label: string }, className: string) => {
    const href = resolve(link.href, home);
    const current = link.href === pathname ? "page" : undefined;
    // In-page jumps use a plain link so smooth scrolling handles them; page changes use Next's Link.
    return href.startsWith("#") ? (
      <a href={href} className={className} onClick={() => setOpen(false)}>
        {link.label}
      </a>
    ) : (
      <Link href={href} aria-current={current} className={className} onClick={() => setOpen(false)}>
        {link.label}
      </Link>
    );
  };

  const group = (items: typeof links, align: string) => (
    <ul className={`hidden items-center gap-5 text-sm font-medium whitespace-nowrap md:flex lg:gap-8 ${align}`}>
      {items.map((link) => (
        <li key={link.href}>{item(link, "nav-link")}</li>
      ))}
    </ul>
  );

  return (
    <nav aria-label="Main" className={`fixed inset-x-3 z-40 mx-auto max-w-5xl text-[#232423] transition-all duration-500 md:inset-x-6 ${compact ? "top-2" : "top-5"}`}>
      <div className={`grid grid-cols-[1fr_auto_1fr] items-center rounded-full bg-white/95 px-3 shadow-[0_10px_40px_rgb(0_0_0/0.18)] ring-1 ring-black/5 backdrop-blur transition-all duration-500 md:px-8 ${compact ? "h-14" : "h-16"}`}>
        <div>
          {group(leftLinks, "justify-start")}
          <button
            type="button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen(!open)}
            className="min-h-11 rounded-full px-3 text-sm font-semibold md:hidden"
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>

        <Link href={home ? "#top" : "/"} aria-label={home ? `${restaurant.name}, back to top` : `${restaurant.name} home`} className="relative mx-4 h-full w-24 md:w-28">
          <span
            className={`bg-leaf absolute left-1/2 block -translate-x-1/2 rounded-full p-[3px] shadow-lg transition-all duration-500 ${compact ? "-top-1.5 h-[4.25rem] w-[4.25rem]" : "-top-2 h-24 w-24 md:-top-3 md:h-28 md:w-28"}`}
          >
            <Image src="/images/logo.png" alt={restaurant.name} width={224} height={224} loading="eager" className="h-full w-full rounded-full bg-white" />
          </span>
        </Link>

        <div className="flex items-center justify-end gap-6">
          {group(rightLinks, "justify-end")}
          <Link
            href={journeys.reserve.href}
            aria-current={pathname === journeys.reserve.href ? "page" : undefined}
            className="bg-leaf-button flex min-h-11 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap"
          >
            <span className="lg:hidden">Reserve</span>
            <span className="hidden lg:inline">{journeys.reserve.label}</span>
          </Link>
        </div>
      </div>

      {open && (
        <ul id="mobile-menu" className="mt-14 rounded-3xl bg-white p-4 text-center shadow-xl md:hidden">
          {links.map((link) => (
            <li key={link.href}>{item(link, "block py-3 font-medium")}</li>
          ))}
        </ul>
      )}
    </nav>
  );
}
