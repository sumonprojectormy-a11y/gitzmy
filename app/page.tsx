import Store from "./store";
import { products } from "@/lib/data";
export const dynamic = "force-dynamic";
export default async function Home() {
  return <Store all={await products()} path="/" />;
}
