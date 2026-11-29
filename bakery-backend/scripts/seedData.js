// Demo catalogue used by `npm run seed` and `npm run demo`
const products = [
  {
    name: "Classic Sourdough",
    description: "Our signature loaf. Slow-fermented for 48 hours with a 30-year-old starter, baked on stone for a deep, crackling crust and an open, tangy crumb.",
    price: 32000, category: "bread", badge: "Bestseller", image: "/sourdough.jpg", stock: 46, weight: "800 g",
    ingredients: ["Heritage wheat flour", "Water", "Sea salt", "Sourdough starter"], allergens: ["Gluten"],
    dietary: { vegan: true, nutFree: true }, isFeatured: true,
  },
  {
    name: "Butter Croissant",
    description: "French laminated dough folded with pure cultured butter into 72 flaky layers. Crisp outside, honeycomb inside.",
    price: 18000, category: "pastry", badge: "Popular", image: "/crossaint.jpg", stock: 53, weight: "90 g",
    ingredients: ["Wheat flour", "Cultured butter", "Milk", "Sugar", "Yeast", "Salt"], allergens: ["Gluten", "Dairy"],
    dietary: { nutFree: true }, isFeatured: true,
  },
  {
    name: "Vanilla Cupcake",
    description: "Fluffy vanilla sponge topped with silky Swiss meringue buttercream and seasonal sprinkles.",
    price: 25000, category: "cake", badge: "Seasonal", image: "/cupcake.jpg", stock: 12, weight: "110 g",
    ingredients: ["Wheat flour", "Butter", "Eggs", "Sugar", "Madagascar vanilla", "Milk"], allergens: ["Gluten", "Dairy", "Eggs"],
    dietary: { nutFree: true }, isFeatured: true,
  },
  {
    name: "Berry Celebration Cake",
    description: "Layers of light genoise, mascarpone cream and fresh forest berries. Serves 8–10. Order a day ahead for best availability.",
    price: 150000, compareAtPrice: 175000, category: "cake", badge: "Sale", image: "/berry-cake.jpg", stock: 6, weight: "1.4 kg",
    ingredients: ["Wheat flour", "Eggs", "Mascarpone", "Cream", "Strawberries", "Blueberries", "Raspberries", "Sugar"], allergens: ["Gluten", "Dairy", "Eggs"],
    isFeatured: true,
  },
  {
    name: "Country Bread",
    description: "An honest everyday loaf with a soft crumb and golden crust. Perfect for sandwiches and toast.",
    price: 9000, category: "bread", image: "/bread.jpg", stock: 80, weight: "600 g",
    ingredients: ["Wheat flour", "Water", "Yeast", "Salt"], allergens: ["Gluten"], dietary: { vegan: true, nutFree: true },
  },
  {
    name: "Lime Mojito",
    description: "Freshly muddled lime and mint topped with sparkling water. Alcohol-free and endlessly refreshing.",
    price: 35000, category: "drink", image: "/lime-mojito.jpg", stock: 30, weight: "400 ml",
    ingredients: ["Lime", "Fresh mint", "Cane sugar", "Sparkling water", "Ice"], dietary: { vegan: true, glutenFree: true, nutFree: true },
  },
  {
    name: "Apple Pie",
    description: "Buttery shortcrust filled with cinnamon-spiced apples and finished with a golden lattice top. Serves 6.",
    price: 120000, category: "cookie", badge: "Seasonal", image: "/pie.jpg", stock: 10, weight: "900 g",
    ingredients: ["Wheat flour", "Butter", "Apples", "Brown sugar", "Cinnamon", "Eggs"], allergens: ["Gluten", "Dairy", "Eggs"],
    dietary: { nutFree: true },
  },
  {
    name: "Assorted Pastries Box",
    description: "A box of 6 hand-picked pastries from today's bake — a little of everything we love.",
    price: 55000, category: "pastry", badge: "New", image: "/pishiriq.jpg", stock: 35, weight: "6 pcs",
    ingredients: ["Wheat flour", "Butter", "Eggs", "Sugar", "Seasonal fillings"], allergens: ["Gluten", "Dairy", "Eggs", "May contain nuts"],
  },
  {
    name: "Tandir Round Bread",
    description: "Traditional Uzbek non baked against the walls of a clay tandir, sprinkled with nigella and sesame seeds.",
    price: 7000, category: "bread", badge: "Local favourite", image: "/round-bread.jpg", stock: 100, weight: "450 g",
    ingredients: ["Wheat flour", "Water", "Yeast", "Salt", "Sesame", "Nigella seeds"], allergens: ["Gluten", "Sesame"],
    dietary: { vegan: true, nutFree: true }, isFeatured: true,
  },
  {
    name: "Tandir Somsa",
    description: "Flaky golden pastry filled with seasoned lamb and onion, baked in a tandir oven. Best enjoyed warm.",
    price: 14000, category: "pastry", badge: "Hot", image: "/somsa.jpg", stock: 24, weight: "180 g",
    ingredients: ["Wheat flour", "Lamb", "Onion", "Cumin", "Black pepper", "Butter"], allergens: ["Gluten", "Dairy"],
    dietary: { nutFree: true },
  },
  {
    name: "Tropical Cocktail",
    description: "Mango, pineapple and passion fruit blended with a splash of coconut. Alcohol-free.",
    price: 35000, category: "drink", image: "/tropical-cocktail.jpg", stock: 0, weight: "400 ml",
    ingredients: ["Mango", "Pineapple", "Passion fruit", "Coconut milk"], dietary: { vegan: true, glutenFree: true, nutFree: true },
  },
]

const coupons = [
  { code: "WELCOME10", type: "percent", value: 10, description: "10% off your first order", perUserLimit: 1 },
  { code: "FRESH20", type: "percent", value: 20, description: "20% off orders over 150 000 so'm", minOrder: 150000, maxDiscount: 60000 },
  { code: "BAKERY30", type: "percent", value: 30, description: "30% off — limited to 100 uses", usageLimit: 100, maxDiscount: 100000 },
  { code: "FREEBREAD", type: "fixed", value: 10000, description: "10 000 so'm off any order over 50 000 so'm", minOrder: 50000 },
]

module.exports = { products, coupons }
