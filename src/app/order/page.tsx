import type { Metadata } from "next";
import OrderExperience from "@/components/order/OrderExperience";
import { restaurant } from "@/content";

export const metadata: Metadata = {
  title: `Order food · ${restaurant.name}`,
  description: `Pick dishes from ${restaurant.name} and see your order and bill.`,
};

export default function OrderPage() {
  return (
    <main id="main">
      <OrderExperience />
    </main>
  );
}
