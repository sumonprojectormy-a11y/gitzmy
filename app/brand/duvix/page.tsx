import { meta } from "@/lib/search";
import Store from "../../store";
import { products } from "@/lib/data";
import { duvixPath } from "@/lib/duvix";

export const dynamic = "force-dynamic";


export const metadata = meta("/brand/duvix");
export default async function Duvix() {
  return <Store all={await products()} path={duvixPath} />;
}
