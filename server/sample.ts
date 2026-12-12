import type { Catalog } from "../src/shared";

export const sample: Catalog = {
  demo: true,
  ordersOpen: false,
  currency: "PKR",
  site: {
    heroTitle: "Furniture for\nthe way you live.",
    heroText:
      "Distinctive tables, considered seating, and furniture that makes a room your own.",
    heroImage: "/furniture-hero-v2.webp",
    logo: "/logo.jpeg",
    instagram: "https://www.instagram.com/lakkar.home/",
    announcement: "Furniture with character.",
    collectionTitle: "Find your next favourite piece.",
    collectionText:
      "Explore furniture for living rooms, bedrooms, and the spaces in between.",
    storyTitle: "A room comes together, piece by piece.",
    storyText:
      "A coffee table to gather around. A chair for your quiet corner. A bed to come home to. Discover furniture that brings comfort and character to your space.",
    storyImage: "/furniture-story-v2.webp",
    tagline: "Furniture for a home that feels like you.",
  },
  whatsapp: "",
  policies: {
    delivery:
      "Delivery availability and charges are shown at checkout. Contact the store for an estimated arrival date.",
    returns:
      "The store’s return and exchange policy will be available before orders open.",
    privacy:
      "Ordering is currently closed. Before launch, the store will publish how order contact details are used and retained.",
  },
  zones: [
    { id: "karachi", name: "Karachi (sample)", city: "Karachi", fee: 250 },
    { id: "lahore", name: "Lahore (sample)", city: "Lahore", fee: 350 },
    {
      id: "islamabad",
      name: "Islamabad (sample)",
      city: "Islamabad",
      fee: 350,
    },
  ],
  products: [
    {
      id: "coffee-table",
      name: "Round tray-top coffee table",
      category: "Tables",
      price: 32000,
      stock: 8,
      image: "/furniture-table.jpg",
      images: ["/furniture-table.jpg", "/furniture-story-v2.webp"],
      description:
        "A deep-rimmed round top on tapered legs, made to gather around. Sample product; final details to be confirmed by the store.",
      dimensions: "Sample: 80 cm diameter, 45 cm high",
      material: "Sample: solid wood, hand-finished",
      care: "Wipe with a soft, slightly damp cloth. Use coasters for hot drinks.",
    },
    {
      id: "armchair",
      name: "Velvet lounge armchair",
      category: "Seating",
      price: 58000,
      stock: 4,
      image: "/furniture-room.jpg",
      images: ["/furniture-room.jpg", "/furniture-hero-v2.webp"],
      description:
        "Deep, softly channelled seating for a quiet corner. Sample product; final details to be confirmed by the store.",
      dimensions: "Sample: 80 × 85 × 90 cm",
      material: "Sample: velvet upholstery on a hardwood frame",
      care: "Vacuum gently with a soft brush. Blot spills straight away.",
    },
    {
      id: "side-table",
      name: "Walnut side table",
      category: "Tables",
      price: 18500,
      stock: 6,
      image: "/furniture-story-v2.webp",
      images: ["/furniture-story-v2.webp", "/furniture-hero-v2.webp"],
      description:
        "A compact table for beside the sofa or the bed. Sample product; final details to be confirmed by the store.",
      dimensions: "Sample: 50 × 50 × 55 cm",
      material: "Sample: walnut veneer",
      care: "Dust with a dry cloth. Keep out of strong, direct sun.",
    },
  ],
};
