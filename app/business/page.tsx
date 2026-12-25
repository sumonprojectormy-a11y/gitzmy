import Store from "../store";
import { products } from "@/lib/data";
export const dynamic = "force-dynamic";
export const metadata = { title: "Business Purchasing | GITZ.my Malaysia", description: "Plan bulk purchases, request volume pricing and track business quotations." };
export default async function Page() {
  return <Store all={await products()} path="/business" />;
}
