import { meta } from "@/lib/search";
import Store from "../store";
import { products } from "@/lib/data";
export const dynamic = "force-dynamic";

export const metadata = meta("/assistant");
export default async function Page() {
  return <Store all={await products()} path="/assistant" />;
}
