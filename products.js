// Shop data used by script.js.
// Prices are PLACEHOLDERS in USD: change them to your own. Set inStock to false to mark one sold out.
const hoodie = (slug, colour, swatch) => ({
  id: `hoodie-${slug}`,
  name: `${colour} Hoodie`,
  colour,
  price: 60,
  img: `assets/products/${slug}-front.webp`,
  back: `assets/products/${slug}-back.webp`, // shown on hover
  swatch,
  category: 'hoodies',
  inStock: true,
});

window.CATALOG = {
  products: [
    hoodie('black', 'Black', '#242321'),
    hoodie('grey', 'Heather Grey', '#93928e'),
    hoodie('burgundy', 'Burgundy', '#631d25'),
    hoodie('brown', 'Brown', '#543527'),
  ],
};
