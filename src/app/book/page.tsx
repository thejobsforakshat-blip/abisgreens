import type { Metadata } from "next";
import BookingLoader from "@/components/booking/BookingLoader";
import { restaurant } from "@/content";

export const metadata: Metadata = {
  title: `Reserve a table · ${restaurant.name}`,
  description: `Walk through ${restaurant.name} in 3D and request a table.`,
};

export default function BookPage() {
  return <BookingLoader />;
}
