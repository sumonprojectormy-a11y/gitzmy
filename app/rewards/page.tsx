import Store from "../store";
import { products } from "@/lib/data";
export const dynamic = "force-dynamic";
export const metadata = { title: "GITZ Rewards | GITZ.my Malaysia", description: "Join GITZ Rewards for free and access your digital membership card." };
export default async function Page() {
  return <Store all={await products()} path="/rewards" />;
}
