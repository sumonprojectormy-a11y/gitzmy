import Store from "../store";
import { products } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Request a quote | GITZ.my Malaysia",
  description:
    "Request pricing for IT and AV equipment, bulk orders and installation in Malaysia.",
};

export default async function QuotePage() {
  return <Store path="/request-a-quote" all={await products()} />;
}
