import Store from "../store";
import { products } from "@/lib/data";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "PC Builder Malaysia | GITZ.my",
  description:
    "Plan a custom PC, check socket and memory compatibility, compare prices in RM and request a quotation from GITZ.my.",
};
export default async function BuilderPage() {
  return <Store all={await products()} path="/pc-builder" />;
}
