import Store from "../../store";
import { products } from "@/lib/data";
import { duvixPath } from "@/lib/duvix";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "DUVIX Interactive Flat Panels | GITZ.my Malaysia",
  description:
    "Compare DUVIX 65, 75 and 86-inch interactive flat panel configurations for classrooms, training rooms and boardrooms. Request a Malaysian quotation for your preferred size.",
  alternates: { canonical: "https://gitz.my" + duvixPath },
};

export default async function Duvix() {
  return <Store all={await products()} path={duvixPath} />;
}
