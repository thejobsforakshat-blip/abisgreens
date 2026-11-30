// All the words on the site live here.
// Names, phone numbers, address and menu come from the restaurant's own material.
// The story and service descriptions are draft copy: confirm them with the restaurant.
export const restaurant = {
  name: "Abis Greens",
  descriptor: "Banquet · Fine Dining · Cafe · Catering",
  tagline: "The most delicious & hygienic food, served at our tables or at your door step.",
  about:
    "Abis Greens brings fine dining, a cafe, banquets and catering together under one roof at Raipur Naka, Rajnandgaon. Come in for a relaxed meal, host your celebration with us, or have it delivered home.",
  address: ["Raipur Naka, Behind Reliance Petrol Pump,", "Rajnandgaon, Chhattisgarh"],
  phones: ["9755550909", "9098781697"],
  deliveryPhones: ["7000235292", "9755550909"],
};

export const mapUrl =
  "https://www.google.com/maps/search/?api=1&query=" +
  encodeURIComponent("Abis Greens, Raipur Naka, Rajnandgaon, Chhattisgarh");

// Hero background: the restaurant's own night photo of the storefront.
// For your own 3D model, put a .glb in public/models and set model to "/models/your-file.glb".
// While model is null, the hero plays the built-in "Emerald Cloche" 40-second loop.
export const hero: { photo: string; photoAlt: string; model: string | null } = {
  photo: "/images/storefront-night.webp",
  photoAlt: "The Abis Greens storefront at night, its green and white sign lit above the entrance",
  model: null,
};

// The two enquiry buttons in the hero. Occasions are suggestions: confirm the list with the restaurant.
export const enquiries = {
  banquet: {
    button: "Banquet hall enquiry",
    name: "Banquet hall",
    pitch: "Weddings, receptions, birthdays and corporate events, hosted at our hall.",
    title: "Banquet hall enquiry",
    intro: "Tell us about your celebration and we will call you back with availability and packages.",
    occasions: ["Wedding or reception", "Engagement or ring ceremony", "Birthday or anniversary", "Corporate event", "Other"],
  },
  catering: {
    button: "Outdoor catering enquiry",
    name: "Outdoor catering",
    pitch: "Our kitchen comes to your venue, with a menu planned around your guests.",
    title: "Outdoor catering enquiry",
    intro: "We cater at your venue. Share the details and we will get back with a menu and quote.",
    occasions: ["Wedding", "House function or puja", "Birthday party", "Corporate or office event", "Other"],
  },
};

// The two journeys, named the same way everywhere: navigation, buttons and page titles.
export const journeys = {
  reserve: { href: "/book", label: "Reserve a table" },
  order: { href: "/order", label: "Order food" },
};

// Links starting with "#" are sections of the home page.
export const links = [
  { href: "#about", label: "About" },
  { href: "#services", label: "Services" },
  // The full menu lives on the order page.
  { href: "/order#full-menu", label: "Menu" },
  { href: "#gallery", label: "Gallery" },
  { href: "#contact", label: "Contact" },
  journeys.order,
];

export const services = [
  { title: "Fine Dining", text: "Sit-down meals for families and friends." },
  { title: "Cafe", text: "A casual stop for snacks and conversation." },
  { title: "Banquet", text: "A venue for your celebrations and gatherings." },
  { title: "Catering", text: "Our food at your event, wherever you host it." },
];

type Dish = { name: string; price: number; note?: string };

// Prices are in rupees, copied from the supplied menu page.
export const menu: { course: string; dishes: Dish[] }[] = [
  {
    course: "Salads & Curd",
    dishes: [
      { name: "Raita or Plain Curd", price: 55, note: "Choice of cucumber, pineapple, boondi, pudina or dhaniya" },
      { name: "Slice Cucumber, Tomato & Onion Salad", price: 55 },
      { name: "Kuchumber Salad", price: 55 },
      { name: "Tossed Green Salad", price: 55 },
      { name: "Phaldari Chaat", price: 155, note: "Mixed fruit relish on a bed of crisp papdi, topped with spices" },
      { name: "Fresh & Healthy", price: 155, note: "Iceberg with fresh fruits and orange lemon dressing" },
    ],
  },
  {
    course: "Soups",
    dishes: [
      { name: "Tomato Soup", price: 105 },
      { name: "Cream of Green Peas Soup", price: 105 },
    ],
  },
  {
    course: "Indian Appetizers",
    dishes: [
      { name: "Hara Bhara Kebab", price: 105, note: "Pan-fried spinach tikki kebab" },
      { name: "Bharwan Aloo Atish", price: 135, note: "Traditional Indian stuffed tandoori aloo" },
      {
        name: "Tandoori Shahi Aloo",
        price: 135,
        note: "Grilled potatoes stuffed with vegetables, cashew nuts and herbs",
      },
      { name: "Rajma Galouti", price: 165, note: "An all-time favourite" },
      { name: "Dahi Kebab", price: 165, note: "Stuffed with dry fruits, cheese and makhana powder, pan-fried" },
      { name: "Sabz Hariyali Seekh", price: 165, note: "Vegetable seekh kebabs cooked on skewers" },
      { name: "Dhingri Shabnami", price: 165, note: "Stuffed mushroom, batter-fried. Our chef's special" },
      { name: "Vegetable Chilli Mili", price: 165, note: "Crispy fried stuffed cheesy kebab" },
      { name: "Cheesy Paneer Taftan", price: 205, note: "Stuffed cottage cheese and cheddar, spicy tandoor-cooked" },
      { name: "Kurkure Paneer", price: 205, note: "Stuffed crispy fried spicy cottage cheese" },
      { name: "Veg. Platter", price: 255, note: "A mix of kebabs. A must try" },
    ],
  },
];

// Gallery photos, shown without captions. `alt` describes each one for screen readers; sizes are the files' own.
export const gallery = [
  { src: "/images/banquet-lawn.png", alt: "The Abis Greens lawn set with covered chairs for an event, the building behind", width: 360, height: 360 },
  { src: "/images/bun-maska.png", alt: "Bun maska with chai and coffee: complimentary bun maska offer poster", width: 387, height: 516 },
  { src: "/images/dining-room.png", alt: "The fine dining room with wooden tables and round mirrors", width: 225, height: 225 },
  { src: "/images/pizza.jpg", alt: "Cheese pull pizza", width: 344, height: 264 },
  { src: "/images/korean-bun.png", alt: "Korean garlic cream cheese bun, new addition poster", width: 387, height: 516 },
  { src: "/images/burger.jpg", alt: "Cafe burger", width: 344, height: 264 },
  { src: "/images/interior.jpg", alt: "Inside the cafe", width: 344, height: 264 },
];

// The home page scroll story, modelled on the reference video: the dish on the storefront photo, its ingredients
// in a spiral beside the welcome text, then plated. Colours come from the brand tokens in globals.css.
export const story = {
  dish: "White Sauce Spaghetti",
  welcome: { eyebrow: "Welcome", title: "Good food, under one green roof", servicesTitle: "What we do" },
  ballet: { eyebrow: "The ingredient ballet" },
  plate: { number: "03", eyebrow: "The masterpiece", title: "Your table is waiting.", cta: "Reserve a table" },
  // Each label points at one ingredient in the 3D spiral (same order as LABEL_ANCHORS in StoryScene).
  ingredients: [
    "Spaghetti",
    "Creamy white sauce",
    "Garlic, finely minced",
    "Bell peppers",
    "Broccoli florets",
    "Sweet corn",
    "Mushrooms",
    "Chilli flakes & oregano",
    "Black pepper & salt",
  ],
};
