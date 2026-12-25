import { meta } from "@/lib/search";
import Store from "../store";
import { products } from "@/lib/data";
export const dynamic = "force-dynamic";

export const metadata = meta("/pc-builder");
export default async function BuilderPage() {
  return <Store all={await products()} path="/pc-builder" />;
}
