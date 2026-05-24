const SIZES = [
  { grams: 10, label: "Taster", key: "10g", mrp: 8 },
  { grams: 50, label: "Weekender", key: "50g", mrp: 30 },
  { grams: 100, label: "Regular", key: "100g", mrp: 50 },
  { grams: 250, label: "Reserve", key: "250g", mrp: 180 },
];

const FLAVOURS = [
  {
    id: "midnight-arabica",
    name: "Midnight Arabica",
    category: "single",
    tagline: "Dark chocolate, cedar, long finish",
    description:
      "Brazilian Santos and Colombian Supremo, roasted full-city for a bold, silky cup.",
    roast: "Dark",
    origin: "Brazil · Colombia",
    accent: "#3d2914",
  },
  {
    id: "ethiopian-bloom",
    name: "Ethiopian Bloom",
    category: "single",
    tagline: "Jasmine, bergamot, honey",
    description:
      "Washed Yirgacheffe at light-medium roast — bright, floral, and unmistakably premium.",
    roast: "Light-Medium",
    origin: "Ethiopia",
    accent: "#5c3d2e",
  },
  {
    id: "sumatra-velvet",
    name: "Sumatra Velvet",
    category: "single",
    tagline: "Earthy, spice, brown sugar",
    description:
      "Wet-hulled Mandheling with low acidity and a plush, velvety mouthfeel.",
    roast: "Medium-Dark",
    origin: "Indonesia",
    accent: "#2a1f18",
  },
  {
    id: "colombian-gold",
    name: "Colombian Gold",
    category: "single",
    tagline: "Caramel, red apple, nutty",
    description:
      "Huila micro-lot, medium roast. Balanced sweetness for filter or moka pot.",
    roast: "Medium",
    origin: "Colombia",
    accent: "#4a3528",
  },
  {
    id: "italian-crema",
    name: "Italian Crema",
    category: "blend",
    tagline: "Rich crema, hazelnut, cocoa",
    description:
      "Our house espresso blend — Brazilian base with a touch of Indian Robusta for body.",
    roast: "Medium-Dark",
    origin: "Blend",
    accent: "#1f1612",
  },
  {
    id: "morning-ritual",
    name: "Morning Ritual",
    category: "blend",
    tagline: "Smooth, breakfast biscuit, mild citrus",
    description:
      "Central American blend designed for everyday premium cups without harsh edges.",
    roast: "Medium",
    origin: "Guatemala · Costa Rica",
    accent: "#3e2c22",
  },
  {
    id: "hazelnut-silk",
    name: "Hazelnut Silk",
    category: "infused",
    tagline: "Roasted hazelnut, cream, sweet finish",
    description:
      "Natural hazelnut essence on our Arabica base — no artificial syrups, only flavour-infused powder.",
    roast: "Medium",
    origin: "Blend · Infused",
    accent: "#4d3829",
  },
  {
    id: "caramel-noir",
    name: "Caramel Noir",
    category: "infused",
    tagline: "Burnt caramel, toffee, dark roast depth",
    description:
      "Deep caramel notes layered on a French roast foundation. Dessert in a mug.",
    roast: "Dark",
    origin: "Blend · Infused",
    accent: "#352518",
  },
  {
    id: "vanilla-bourbon",
    name: "Vanilla Bourbon",
    category: "infused",
    tagline: "Madagascar vanilla, malt, soft sweetness",
    description:
      "Real bourbon vanilla cured and folded into premium powder — subtle, never cloying.",
    roast: "Medium",
    origin: "Blend · Infused",
    accent: "#453528",
  },
  {
    id: "cinnamon-spice",
    name: "Cinnamon Spice",
    category: "infused",
    tagline: "Ceylon cinnamon, clove, warm finish",
    description:
      "Single-origin base with Ceylon cinnamon and a whisper of clove. Perfect for cold mornings.",
    roast: "Medium",
    origin: "Blend · Infused",
    accent: "#3a281c",
  },
];

function buildCatalog() {
  return FLAVOURS.map((flavour) => ({
    ...flavour,
    sizes: SIZES.map((size) => ({
      ...size,
      price: size.mrp,
      sku: `${flavour.id}-${size.key}`,
    })),
  }));
}

const CATALOG = buildCatalog();
