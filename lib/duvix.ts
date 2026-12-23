// The public DUVIX model sheets describe target configurations. Quotes are
// required until a confirmed price and quantity are supplied in the catalogue.
export const duvixPath = "/brand/duvix";
export const brandPath = (brand: string) =>
  brand === "DUVIX" ? duvixPath : "/?brand=" + encodeURIComponent(brand);
const panelRooms = [
  [
    65,
    "Small classrooms and meeting rooms",
    "Use the digital whiteboard to sketch a diagram or annotate a presentation in a small classroom or meeting room.",
  ],
  [
    75,
    "Classrooms and training rooms",
    "Mark up training materials together or work through a lesson on the digital whiteboard.",
  ],
  [
    86,
    "Large classrooms and boardrooms",
    "Use the larger writing area to develop ideas on the digital whiteboard and annotate slides for a larger group.",
  ],
] as const;

export const duvixPanels = panelRooms.map(([size, space, description]) => ({
  id: "ref-duvix-ifp-" + size,
  brand: "DUVIX",
  cat: 21,
  name: "DUVIX " + size + "″ Interactive Flat Panel",
  img: "duvix-ifp-" + size,
  supplier: "https://duvix.com/products/models/interactive-panel-" + size + "/",
  price: 0,
  specs: [
    "Proposed model:DVX-IFP-" + size,
    "Screen size:" + size + "″",
    "Suggested space:" + space,
    "Resolution:3840 × 2160 (4K UHD)",
    "Refresh rate:60 Hz",
    "Type:Interactive display",
    "Touch target:20-point infrared",
    "Brightness target:350 cd/m²",
    "Ports:HDMI, USB-C, USB touch, LAN",
    "Whiteboard:Built in",
    "PC module:Optional",
    "Mount pattern target:" + (size === 86 ? "800 × 600 mm" : "600 × 400 mm"),
  ].join("|"),
  description,
}));
export function panelSize(item: { id: string }) {
  return item.id.match(/^ref-duvix-ifp-(65|75|86)$/)?.[1];
}
export function panelAliases(item: { id: string }) {
  const size = panelSize(item);
  return size
    ? [
        size + "-inch",
        size + "in",
        size + " inci",
        size + "英寸",
        "interactive flat panels",
        "IFPD",
        "smart board",
        "smartboard",
        "touchscreen",
        "touch screen",
        "digital whiteboard",
        "panel rata interaktif",
        "papan putih digital",
        "互动平板",
        "交互式平板",
        "智能白板",
      ].join(" ")
    : "";
}
