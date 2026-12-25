import Store from "../store";
import { products } from "@/lib/data";
export const dynamic = "force-dynamic";
export const metadata = { title: "AI Shopping Assistant | GITZ.my Malaysia", description: "Search the GITZ catalogue by product, use case and budget in RM." };
export default async function Page() {
  return <Store all={await products()} path="/assistant" />;
}
