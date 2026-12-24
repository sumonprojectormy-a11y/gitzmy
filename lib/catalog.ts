export const cats = [
  ["Laptops", "Komputer Riba", "笔记本电脑", "laptop"],
  ["Desktops", "Desktop", "台式电脑", "desktop"],
  ["Components", "Komponen", "电脑组件", "gpu"],
  ["Monitors", "Monitor", "显示器", "monitor"],
  ["Projectors", "Projektor", "投影仪", "projector"],
  ["Audio", "Audio", "影音设备", "headphones"],
  ["Gaming", "Permainan", "游戏", "controller"],
  ["Accessories", "Aksesori", "配件", "mouse"],
  ["Phones", "Telefon", "手机", "phone"],
  ["Cameras", "Kamera", "相机", "camera"],
  ["Networking", "Rangkaian", "网络设备", "router"],
  ["Printers", "Pencetak", "打印机", "printer"],
  ["Storage", "Storan", "存储设备", "ssd"],
  ["Wearables", "Peranti Pintar", "穿戴设备", "watch"],
  ["Tablets", "Tablet", "平板电脑", "tablet"],
  ["Keyboards", "Papan Kekunci", "键盘", "keyboard"],
  ["Mice", "Tetikus", "鼠标", "wirelessmouse"],
  ["Power", "Kuasa", "电源", "power"],
  ["Software", "Perisian", "软件", "software"],
  ["Ink & Toner", "Dakwat & Toner", "墨水与碳粉", "ink"],
  ["NAS", "Storan NAS", "网络存储", "nas"],
  ["Displays", "Paparan", "商用显示器", "screen"],
  ["Cooling", "Penyejukan", "散热", "cooling"],
  ["PC Cases", "Casis PC", "机箱", "case"],
  ["Projector Screens", "Skrin Projektor", "投影幕布", "av-e74d1d89e650572f"],
  ["Projector Lamps", "Lampu Projektor", "投影机灯泡", "av-0201b27e198d93dd"],
  ["Visualizers", "Kamera Dokumen", "实物展台", "av-9783939837d35aff"],
  ["AV Accessories", "Aksesori AV", "影音配件", "av-ee1a48e7d9fc0a7f"],
  ["Smartboards", "Papan Pintar", "智能交互平板", "av-c61c6a5bf4f3010d"],
];
export const image = (name: string) =>
  name === "retail-package" ? "/img/retail-package.svg" : name.startsWith("media-")
    ? "/api/image?id=" + name.slice(6)
    : "/img/" + name.replace(/^illustration-av-/, "av-") + ".webp";
export const money = (n: number) =>
  "RM " + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export type Product = {
  id: string;
  name: string;
  brand: string;
  cat: number;
  price: number;
  was: number;
  stock: number;
  specs: string;
  description: string;
  warranty: string;
  options: string;
  img: string;
  supplier: string;
  gallery: string;
};
function item(
  img: string,
  name: string,
  cat: number,
  price: number,
  was: number,
  specs: string,
  description: string,
  options = "",
  stock = 8,
  years = 1,
  brand = name.split(" ")[0],
): Product {
  return {
    id: img,
    img,
    name,
    brand,
    cat,
    price,
    was,
    stock,
    specs,
    description,
    options,
    warranty: years + " year" + (years === 1 ? "" : "s"),
    supplier: "",
    gallery: "",
  };
}
export const items = [
  item(
    "laptop",
    "ASUS ROG Zephyrus G16",
    0,
    10999,
    11999,
    "Display:16″ OLED 240 Hz|Processor:Intel Core Ultra 9|Graphics:GeForce RTX 5070|Memory:32 GB|Storage:1 TB SSD",
    "A fast OLED panel and dedicated graphics for gaming, motion design and video editing on the go.",
    "Platinum White|Eclipse Gray",
    6,
    2,
  ),
  item(
    "headphones",
    "Sony WH-1000XM5",
    5,
    1299,
    1799,
    "Type:Over-ear|Connection:Bluetooth & 3.5 mm|Noise cancellation:Active|Battery:Up to 30 hours",
    "Stay immersed in playlists, calls and podcasts with padded ear cups and active noise cancellation.",
    "Black|Silver",
  ),
  item(
    "monitor",
    "LG UltraGear 27″ QHD",
    3,
    1199,
    1499,
    "Display:27″ IPS|Resolution:2560 × 1440|Refresh rate:180 Hz|Connection:HDMI & DisplayPort",
    "A wide workspace for detailed edits with smooth motion for after-hours gaming.",
    "",
    10,
    3,
  ),
  item(
    "phone",
    "Apple iPhone 15 Pro",
    8,
    3799,
    4199,
    "Display:6.1″ OLED|Processor:A17 Pro|Storage:256 GB|Connection:USB-C",
    "A compact titanium smartphone for high-resolution photography and everyday video.",
    "Natural Titanium|Black Titanium",
  ),
  item(
    "projector",
    "Epson EB-FH52 Full HD Projector",
    4,
    3299,
    3899,
    "Resolution:1920 × 1080|Brightness:4,000 lumens|Technology:3LCD|Connection:HDMI & Wi-Fi",
    "Present slides and training materials in meeting rooms with flexible wired and wireless connections.",
    "",
    4,
    2,
  ),
  item(
    "desktop",
    "GITZ Nova Gaming PC",
    1,
    4599,
    4999,
    "Processor:AMD Ryzen 7|Graphics:GeForce RTX 5060|Memory:32 GB|Storage:1 TB SSD",
    "A desktop with a glass side panel, RGB cooling and room to expand.",
    "",
    5,
    2,
  ),
  item(
    "air",
    "Apple MacBook Air 13″ M4",
    0,
    4199,
    4499,
    "Display:13.6″ Liquid Retina|Processor:Apple M4|Memory:16 GB|Storage:256 GB SSD",
    "A lightweight, quiet notebook for everyday study, creative projects and work away from your desk.",
    "Silver|Sky Blue|Midnight",
  ),
  item(
    "controller",
    "Xbox Wireless Controller",
    6,
    239,
    289,
    "Connection:Bluetooth & USB-C|Platforms:Xbox & Windows|Power:AA batteries",
    "A textured wireless controller with a dedicated share button for console and PC gaming.",
    "Robot White|Carbon Black",
  ),
  item(
    "gpu",
    "ASUS TUF GeForce RTX 5070",
    2,
    3299,
    0,
    "Memory:12 GB GDDR7|Cooling:Triple fan|Connection:PCI Express|Outputs:HDMI & DisplayPort",
    "A dedicated graphics card with a triple-fan cooler for high frame rates and accelerated rendering.",
    "",
    3,
    3,
  ),
  item(
    "mouse",
    "Logitech G502 X Plus",
    7,
    529,
    609,
    "Type:Gaming mouse|Connection:Wireless|Sensor:25,600 DPI|Lighting:RGB",
    "Fine-tune pointer sensitivity and assign shortcuts to your favourite game controls.",
    "Black|White",
  ),
  item(
    "laser",
    "Epson EpiqVision EH-LS800",
    4,
    14999,
    0,
    "Technology:3LCD laser|Throw:Ultra short throw|Display:Up to 150″|Connection:HDMI",
    "Create a large home cinema picture with a projector placed close to the wall. Confirm the screen height and cabinet depth before installation.",
    "White|Black",
    2,
    2,
  ),
  item(
    "earbuds",
    "Apple AirPods Pro 2",
    5,
    899,
    999,
    "Type:In-ear|Connection:Bluetooth|Noise cancellation:Active|Case:USB-C",
    "Pocket-sized noise cancelling earphones with a charging case for travel and commuting.",
  ),
  item(
    "keyboard",
    "Keychron K2 Wireless RGB",
    7,
    399,
    0,
    "Type:Mechanical keyboard|Layout:75%|Connection:Bluetooth & USB-C|Lighting:RGB",
    "Make more space for your mouse with a compact keyboard that keeps dedicated arrow keys.",
    "Red switches|Brown switches",
  ),
  item(
    "camera",
    "Sony Alpha 7 IV",
    9,
    8899,
    0,
    "Sensor:33 MP full frame|Mount:Sony E|Video:4K|Connection:USB-C",
    "Capture stills and video with an interchangeable-lens mirrorless camera. Body only.",
  ),
  item(
    "ssd",
    "SanDisk Extreme Portable SSD",
    12,
    429,
    509,
    "Storage:1 TB|Connection:USB-C|Interface:USB 3.2 Gen 2",
    "Carry your photo library or back up a laptop with a compact portable drive.",
  ),
  item(
    "watch",
    "Apple Watch Series 10",
    13,
    1599,
    0,
    "Display:46 mm OLED|Connection:GPS & Bluetooth|Case:Aluminium",
    "Follow activity, notifications and calls on a lightweight wrist display.",
    "Jet Black|Silver",
  ),
  item(
    "router",
    "TP-Link Archer AX55",
    10,
    299,
    369,
    "Type:Wi-Fi 6|Bands:Dual band|Ports:4 × Gigabit LAN|Antennas:4",
    "Connect computers, phones and TVs throughout a home office with wired and wireless networking.",
  ),
  item(
    "printer",
    "Epson EcoTank L3250",
    11,
    659,
    0,
    "Type:Ink tank|Functions:Print, scan, copy|Connection:Wi-Fi & USB|Paper:A4",
    "Handle everyday paperwork with refillable tanks and wireless printing.",
    "",
    0,
    2,
  ),
];
// Imported references remain enquiry-only until the owner supplies price and stock.
export const reference = (v: Product) => v.id.startsWith("ref-") && !v.stock;
export const illustration = (v: Product) =>
  v.id.startsWith("ref-") &&
  !v.img.startsWith("media-") &&
  !v.img.startsWith("av-") &&
  !v.img.startsWith("duvix-ifp-");
export const parseSpecs = (p: Product) =>
  p.specs
    .split("|")
    .filter(Boolean)
    .map((s) => [s.split(":")[0], s.split(":").slice(1).join(":")]);
export const states = [
  "Submitted",
  "Reviewing",
  "Ready for collection",
  "In transit",
  "Completed",
  "Cancelled",
];
export function shipping(code: string, pickup: boolean) {
  return pickup ? 0 : /^(87|88|89|9)/.test(code) ? 35 : 12;
}
export type Line = { id: string; qty: number; option: string };
export type Order = {
  id: string;
  kind: string;
  status: string;
  created: number;
  reply: string;
  details: { [k: string]: any };
};
export const slides = [
  [
    "laptop",
    "rog",
    "ASUS",
    "Republic of Gamers",
    "ROG Zephyrus G16",
    "Intel® Core™ Ultra 9  ·  GeForce RTX™ 5070  ·  16″ OLED",
  ],
  [
    "headphones",
    "audio",
    "SONY",
    "Wireless Audio",
    "WH-1000XM5",
    "Wireless noise cancelling headphones",
  ],
  [
    "laser",
    "cinema",
    "EPSON",
    "Home Cinema",
    "EpiqVision LS800",
    "Ultra short throw laser projection",
  ],
];
export const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-$/, "");
export const productUrl = (p: Product) =>
  "/product/" + slug(p.name) + "-" + p.id;
export const catUrl = (i: number) => "/category/" + slug(cats[i][0]);
export const whatsapp = (message: string) =>
  "https://wa.me/60133928274?text=" + encodeURIComponent(message);
