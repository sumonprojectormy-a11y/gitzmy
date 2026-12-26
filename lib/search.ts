import { cats, catUrl, image, illustration, parseSpecs, productUrl, type Product } from "./catalog";

export const origin = "https://gitz.my";
export const batch = 20;
export const listUrl = (category: number, page: number) =>
  catUrl(category) + (page > 1 ? "?page=" + page : "");

export const pages: Record<string, [string, string]> = {
  "/": ["Computers, Projectors & AV Equipment Malaysia | GITZ.my", "Compare laptops, PC parts, projectors and interactive displays in Malaysia. Check specifications, plan a PC build or request a quotation in ringgit."],
  "/assistant": ["IT & AV Shopping Assistant | GITZ.my Malaysia", "Find products by budget in RM, room type or intended use. Compare matching equipment from the GITZ.my catalogue."],
  "/business": ["Business IT & AV Procurement Malaysia | GITZ.my", "Plan bulk computer and AV purchases, request volume pricing and track business quotations with GITZ.my."],
  "/pc-builder": ["PC Builder Malaysia | GITZ.my", "Plan a custom PC, check socket and memory compatibility, compare prices in RM and request a quotation from GITZ.my."],
  "/request-a-quote": ["Request an IT & AV Quote in Malaysia | GITZ.my", "Send your equipment list, quantities and delivery location to request Malaysian pricing for computers, AV equipment or installation."],
  "/rewards": ["GITZ Rewards Membership | GITZ.my Malaysia", "Join GITZ Rewards for free and access your digital membership card."],
  "/brand/duvix": ["DUVIX Interactive Flat Panels | GITZ.my Malaysia", "Compare proposed 65, 75 and 86-inch DUVIX interactive panel configurations for classrooms and meeting rooms. Request a quotation in Malaysia."],
};

export const tips: Record<string,string> = {
  Laptops: "For daily travel, compare weight and battery capacity. For editing or gaming, check the graphics processor, cooling and display resolution.",
  Desktops: "Compare processor, memory and storage. Check whether the price includes a display, keyboard and operating system.",
  Components: "Match the CPU socket and memory generation to your motherboard. Check the power supply and case clearance before adding a graphics card.",
  Monitors: "Choose a screen size for your desk, then check which cable and port support your preferred resolution and refresh rate.",
  Projectors: "Measure the distance from the lens to the screen and divide it by the image width. Choose a projector whose throw ratio covers that value, then compare brightness for your room.",
  Audio: "Match the audio input to your TV, computer or phone. For calls, check microphone support as well as playback.",
  Gaming: "Check platform compatibility first. For high refresh rates, confirm that your console or graphics card and display support the same video mode.",
  Accessories: "Check your device model and connector type. A USB-C port can support charging without supporting video output.",
  Phones: "Compare storage, battery capacity and camera features. Confirm the Malaysian warranty and SIM configuration for the exact model.",
  Cameras: "Choose a field of view for your subject, then compare autofocus, recording resolution and connection options.",
  Networking: "Start with your internet speed, floor plan and device count. Check wired port speeds before choosing a router or mesh system.",
  Printers: "Estimate monthly page volume and compare cartridge yield. Check duplex printing, scanning and network support separately.",
  Storage: "Match the drive interface and physical size to your device. For external storage, check the speed of both the cable and the host port.",
  Wearables: "Check phone compatibility, strap size and battery life with the features you plan to use.",
  Tablets: "Compare screen size, storage and connectivity. Check which pen or keyboard fits your model and whether it is included.",
  Keyboards: "Choose a layout and switch feel, then check operating system support and wired or wireless connectivity.",
  Mice: "Compare grip shape, weight and button placement. Check whether wireless models use Bluetooth or a USB receiver.",
  Power: "Check the rated output and connector requirements of each device. For backup power, compare runtime under your expected load.",
  Software: "Confirm the operating system, number of users and licence term. Check whether a subscription renews or a licence is perpetual.",
  "Ink & Toner": "Match the cartridge code to the exact printer model and region. Compare standard and high-yield cartridges by cost per page.",
  NAS: "Plan usable capacity after drive redundancy. Check supported drives, network speed and whether disks are included.",
  Displays: "Measure viewing distance and available wall space. Check mounting dimensions, input ports and touch support for meeting rooms.",
  Cooling: "Check socket support and case clearance. For liquid cooling, match radiator length and thickness to the mounting position.",
  "PC Cases": "Match motherboard size, graphics card length and CPU cooler height. Allow space for cables and front fans.",
  "Projector Screens": "Match the screen aspect ratio to your content. Measure the viewing area and allow extra width for the housing or frame.",
  "Projector Lamps": "Match the projector model and lamp part number. Confirm whether the replacement includes a housing or only the bulb.",
  Visualizers: "Check the largest document size, camera resolution and output connections for your classroom display or computer.",
  "AV Accessories": "Check the source and display ports, signal direction and cable length. Confirm the resolution supported across the whole connection.",
  Smartboards: "Choose a size for the furthest viewer. Check touch input, screen sharing, mounting and whether a separate computer is required.",
};

export function summary(p: Product) {
  return p.description.trim() || parseSpecs(p).filter(([k,v])=>k && v).slice(0,4)
    .map(([k,v])=>k + ": " + v).join(" · ") || cats[p.cat][0];
}
export function meta(path: string, p?: Product, category = -1, page = 1) {
  const cat = cats[category]?.[0];
  const [title, copy] = p ? [p.name + " | GITZ.my Malaysia",
    (summary(p).startsWith(p.name) ? "" : p.name + " — ") + summary(p) + ". Request a quote in Malaysia."]
    : cat ? [cat + " Malaysia" + (page > 1 ? " – Page " + page : "") + " | GITZ.my", "Compare " + cat + " in Malaysia. " + tips[cat]]
    : pages[path] || pages["/"];
  const clean = copy.replace(/\.\./g,".").replace(/\s+/g," ");
  const description = clean.length > 165 ? clean.slice(0,162).replace(/\s+\S*$/,"") + "…" : clean;
  const url = origin + path;
  // A product-family or comparison photo would lose its label in social previews.
  const sample = p && "photoKind" in p && p.photoKind !== "packaging";
  const photo = p && !sample && p.img && !illustration(p) && !p.img.startsWith("duvix-ifp-") && p.img !== "retail-package" ? origin + image(p.img) : undefined;
  const images = [photo || origin + "/brands/gitz.webp"];
  return {title, description, robots:{index:true,follow:true,"max-image-preview":"large" as const}, alternates:{canonical:url},
    openGraph:{type:"website" as const,siteName:"GITZ.my",locale:"en_MY",url,title,description,images},
    twitter:{card:"summary" as const,title,description,images}};
}
