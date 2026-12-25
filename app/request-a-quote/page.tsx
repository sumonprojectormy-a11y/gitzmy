import { meta } from "@/lib/search";
import Store from "../store";
import { products } from "@/lib/data";

export const dynamic = "force-dynamic";


export const metadata = meta("/request-a-quote");
export default async function QuotePage() {
  return <Store path="/request-a-quote" all={await products()} />;
}
