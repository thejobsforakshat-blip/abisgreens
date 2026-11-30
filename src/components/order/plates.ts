// How each dish is drawn, and what it contains.
// Ingredients come only from the dish name and printed description. This is not an allergen list.
export type Shape = "curd" | "salad" | "soup" | "pieces" | "platter";
export type Plate = { shape: Shape; colors: string[]; parts: string[] };

const plates: Record<string, Plate> = {
  "Raita or Plain Curd": { shape: "curd", colors: ["#fbf7ec", "#7fb04a", "#d94a3d"], parts: ["Curd", "Your choice: cucumber, pineapple, boondi, pudina or dhaniya"] },
  "Slice Cucumber, Tomato & Onion Salad": { shape: "salad", colors: ["#a9d27a", "#dd4b39", "#c9a0c9"], parts: ["Cucumber", "Tomato", "Onion"] },
  "Kuchumber Salad": { shape: "salad", colors: ["#dd4b39", "#8fc15c", "#e8d6e8"], parts: [] },
  "Tossed Green Salad": { shape: "salad", colors: ["#4f9a2f", "#9dce5b", "#6fb53a"], parts: ["Greens"] },
  "Phaldari Chaat": { shape: "salad", colors: ["#f0a63a", "#d94a5a", "#f3d27a"], parts: ["Mixed fruit", "Crisp papdi", "Spices"] },
  "Fresh & Healthy": { shape: "salad", colors: ["#b7dc7f", "#f29b2f", "#e2574c"], parts: ["Iceberg lettuce", "Fresh fruits", "Orange lemon dressing"] },
  "Tomato Soup": { shape: "soup", colors: ["#d4472b", "#f6e3c1", "#4f9a2f"], parts: ["Tomato"] },
  "Cream of Green Peas Soup": { shape: "soup", colors: ["#8db83f", "#f6f0dc", "#4f7d1f"], parts: ["Green peas", "Cream"] },
  "Hara Bhara Kebab": { shape: "pieces", colors: ["#5f8a2b", "#8bb04a", "#d9452f"], parts: ["Spinach"] },
  "Bharwan Aloo Atish": { shape: "pieces", colors: ["#d9902f", "#b5571f", "#5f8a2b"], parts: ["Potato", "Stuffing", "Tandoor cooked"] },
  "Tandoori Shahi Aloo": { shape: "pieces", colors: ["#c9701f", "#e3a94a", "#8f3a1c"], parts: ["Potato", "Vegetables", "Cashew nuts", "Herbs"] },
  "Rajma Galouti": { shape: "pieces", colors: ["#7a3524", "#9b4a2e", "#7fb04a"], parts: ["Rajma (kidney beans)"] },
  "Dahi Kebab": { shape: "pieces", colors: ["#e8bd6a", "#d29a45", "#5f8a2b"], parts: ["Curd", "Dry fruits", "Cheese", "Makhana powder"] },
  "Sabz Hariyali Seekh": { shape: "pieces", colors: ["#4f7d1f", "#76a238", "#d9452f"], parts: ["Vegetables", "Cooked on skewers"] },
  "Dhingri Shabnami": { shape: "pieces", colors: ["#d8a457", "#b97d33", "#7fb04a"], parts: ["Mushroom", "Stuffing", "Batter"] },
  "Vegetable Chilli Mili": { shape: "pieces", colors: ["#c8582a", "#e39a3d", "#4f9a2f"], parts: ["Vegetables", "Cheese", "Chilli"] },
  "Cheesy Paneer Taftan": { shape: "pieces", colors: ["#e0702a", "#f2c14e", "#4f9a2f"], parts: ["Cottage cheese", "Cheddar", "Spices"] },
  "Kurkure Paneer": { shape: "pieces", colors: ["#d9912f", "#c06a1f", "#4f9a2f"], parts: ["Cottage cheese", "Spices", "Crispy coating"] },
  "Veg. Platter": { shape: "platter", colors: ["#5f8a2b", "#d9902f", "#7a3524", "#e8bd6a"], parts: ["A mix of kebabs"] },
};

export const plateFor = (name: string): Plate =>
  plates[name] ?? { shape: "pieces", colors: ["#d9902f", "#b5571f", "#5f8a2b"], parts: [] };
