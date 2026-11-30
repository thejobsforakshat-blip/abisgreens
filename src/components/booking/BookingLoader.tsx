"use client";

import dynamic from "next/dynamic";

const BookingExperience = dynamic(() => import("./BookingExperience"), {
  ssr: false,
  loading: () => <p className="p-8 text-center text-muted">Opening the garden…</p>,
});

export default function BookingLoader() {
  return <BookingExperience />;
}
