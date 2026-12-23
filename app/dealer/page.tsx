import Store from "../store";
import { products } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Dealer login, registration & price list | GITZ.my Malaysia",
  robots: { index: false, follow: false },
};
export default async function DealerPage() {
  return <Store path="/dealer" all={await products()} />;
}
