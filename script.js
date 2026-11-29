const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

/* ---------- Smooth scrolling ---------- */
// Lenis follows the "reduce motion" setting itself and leaves touch scrolling native.
const scroller = new Lenis({ autoRaf: true });

/* ---------- Hero slider: swipeable, with timed progress bars ---------- */
const track = $('.hero__track');
const dots = $('.hero__dots');
const slides = [...track.children];
const autoplay = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let current = -1;
let timer;

const goTo = (i) => {
  const index = (i + slides.length) % slides.length;
  track.scrollTo({ left: index * track.clientWidth, behavior: autoplay ? 'smooth' : 'auto' });
  setActive(index);
};

const setActive = (index) => {
  if (index === current) return;
  current = index;
  [...dots.children].forEach((dot, i) => dot.setAttribute('aria-current', i === index));
  clearTimeout(timer);
  if (autoplay) timer = setTimeout(() => goTo(index + 1), 5000);
};

slides.forEach((_, i) => {
  const dot = document.createElement('button');
  dot.type = 'button';
  dot.className = 'hero__dot';
  dot.setAttribute('aria-label', `Show slide ${i + 1}`);
  dot.addEventListener('click', () => goTo(i));
  dots.append(dot);
});

// Keep the bars in sync when the user swipes
let settle;
track.addEventListener('scroll', () => {
  clearTimeout(settle);
  settle = setTimeout(() => setActive(Math.round(track.scrollLeft / track.clientWidth)), 120);
});
addEventListener('resize', () => track.scrollTo({ left: current * track.clientWidth }));
if (slides.length) setActive(0);

/* ---------- Catalog ---------- */
const { products } = window.CATALOG;
const byId = new Map(products.map((p) => [p.id, p]));

const esc = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const money = (amount) => `$${amount.toLocaleString('en-US')}`;
const normalize = (text) => text.toLowerCase().replace(/gray/g, 'grey');

const findProducts = (query) => {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return products.filter((p) => {
    const haystack = normalize(`${p.name} ${p.colour} ${p.category}`);
    return words.every((word) => haystack.includes(word));
  });
};

// A view id looks like "bestsellers", "colour:Brown" or "women:hoodies"
const resolveView = (view) => {
  const [type, ...rest] = view.split(':');
  const arg = rest.join(':');

  switch (type) {
    // One product line for now, so these list everything
    case 'bestsellers':
      return ['BESTSELLERS', products];
    case 'gifts':
      return ['GIFTS', products];
    case 'colour':
      return [arg.toUpperCase(), products.filter((p) => p.colour === arg)];
    case 'men':
    case 'women': // the hoodies are unisex
      return [`${type} / ${arg}`.toUpperCase(), products.filter((p) => arg === 'all' || p.category === arg)];
    case 'search':
      return [`SEARCH: ${arg}`, findProducts(arg)];
    default:
      return ['Products', products];
  }
};

/* ---------- Templates ---------- */
const heart = '<svg aria-hidden="true"><use href="#i-heart"/></svg>';

const addButton = (p, className) => (p.inStock
  ? `<button class="${className}" type="button" data-add="${esc(p.id)}">ADD TO CART</button>`
  : `<button class="${className}" type="button" disabled>OUT OF STOCK</button>`);

// Front and back sit on top of each other; hovering the card fades to the back
const productCard = (p) => `
  <article class="card">
    <button class="card__photo" type="button" data-flip aria-pressed="false" aria-label="Show the back of the ${esc(p.name)}">
      <img class="card__front" src="${esc(p.img)}" alt="${esc(p.name)}, front" loading="lazy">
      <img class="card__back" src="${esc(p.back)}" alt="" loading="lazy">
    </button>
    <div class="card__info"><h3>${esc(p.name)}</h3><p>${money(p.price)}</p></div>
    <div class="card__meta"><span class="card__swatch" title="${esc(p.colour)}"><span style="background: ${esc(p.swatch)}"></span></span></div>
    <div class="card__actions">
      ${addButton(p, 'card__add')}
      <button class="card__wish" type="button" data-wish="${esc(p.id)}" aria-pressed="${wishlist.has(p.id)}" aria-label="Wishlist ${esc(p.name)}">${heart}</button>
    </div>
  </article>`;

const productLine = (p, controls) => `
  <li class="line">
    <img src="${esc(p.img)}" alt="">
    <div class="line__info">
      <h3>${esc(p.name)}</h3>
      <p>${money(p.price)}</p>
      <div class="line__controls">${controls}</div>
    </div>
  </li>`;

const emptyState = (message, action) => `<div class="empty"><p>${message}</p>${action}</div>`;
const keepShopping = '<button class="btn" type="button" data-close>CONTINUE SHOPPING</button>';

/* ---------- Cart and wishlist, saved in this browser ---------- */
const MAX_QTY = 10;
const load = (key) => {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};
const save = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be blocked; the cart then lasts until the page is closed
  }
};

// Anything stored that no longer matches the catalog is dropped
const cart = new Map(load('bbp-cart').filter((entry) => Array.isArray(entry)
  && byId.get(entry[0])?.inStock && Number.isInteger(entry[1]) && entry[1] > 0 && entry[1] <= MAX_QTY));
const wishlist = new Set(load('bbp-wishlist').filter((id) => byId.has(id)));

const renderCart = () => {
  const lines = [...cart].map(([id, qty]) => productLine(byId.get(id), `
    <div class="qty" role="group" aria-label="Quantity">
      <button type="button" data-qty="-1" data-id="${esc(id)}" aria-label="Decrease quantity" ${qty <= 1 ? 'disabled' : ''}>−</button>
      <span>${qty}</span>
      <button type="button" data-qty="1" data-id="${esc(id)}" aria-label="Increase quantity" ${qty >= MAX_QTY ? 'disabled' : ''}>+</button>
    </div>
    <button class="text-btn" type="button" data-remove="cart" data-id="${esc(id)}">Remove</button>`));

  $('[data-list="cart"]').innerHTML = lines.length ? `<ul>${lines.join('')}</ul>` : emptyState('Your cart is empty.', keepShopping);
  $('[data-cart-foot]').hidden = !lines.length;
  $('[data-subtotal]').textContent = money([...cart].reduce((sum, [id, qty]) => sum + byId.get(id).price * qty, 0));
  $('[data-checkout-notice]').textContent = '';
};

const renderWishlist = () => {
  const lines = [...wishlist].map((id) => productLine(byId.get(id), `
    ${addButton(byId.get(id), 'text-btn')}
    <button class="text-btn" type="button" data-remove="wishlist" data-id="${esc(id)}">Remove</button>`));

  $('[data-list="wishlist"]').innerHTML = lines.length ? `<ul>${lines.join('')}</ul>` : emptyState('Your wishlist is empty.', keepShopping);
};

const sync = () => {
  save('bbp-cart', [...cart]);
  save('bbp-wishlist', [...wishlist]);
  renderCart();
  renderWishlist();

  const counts = { cart: [...cart.values()].reduce((a, b) => a + b, 0), wishlist: wishlist.size };
  $$('[data-total]').forEach((el) => { el.textContent = counts[el.dataset.total]; });
  $$('[data-count]').forEach((el) => {
    const name = el.dataset.count;
    el.textContent = counts[name];
    el.hidden = !counts[name];
    el.parentElement.setAttribute('aria-label', `${name === 'cart' ? 'Cart' : 'Wishlist'}, ${counts[name]} items`);
  });
  $$('[data-wish]').forEach((button) => button.setAttribute('aria-pressed', wishlist.has(button.dataset.wish)));
};

/* ---------- Drawers and panels ---------- */
const panels = $$('dialog');
const closing = new Map();
let requested = null;

// Plays the exit animation, then closes. Resolves once the panel is really shut.
const closePanel = (panel) => {
  if (!panel.open) return Promise.resolve();
  if (!closing.has(panel)) {
    panel.classList.add('is-closing');
    const animations = panel.getAnimations().map((animation) => animation.finished);
    closing.set(panel, Promise.allSettled(animations).then(() => {
      panel.close();
      panel.classList.remove('is-closing');
      closing.delete(panel);
    }));
  }
  return closing.get(panel);
};
const closePanels = () => Promise.all(panels.filter((panel) => panel.open).map(closePanel));

const openPanel = async (id) => {
  requested = id;
  await closePanels();
  const panel = document.getElementById(id);
  if (requested !== id || panel.open) return;
  panel.showModal();
  scroller.stop(); // hold the page still behind the panel
};

panels.forEach((panel) => {
  panel.addEventListener('close', () => {
    if (!panels.some((other) => other.open)) scroller.start();
  });
  // Escape: animate out instead of vanishing
  panel.addEventListener('cancel', (e) => {
    e.preventDefault();
    closePanel(panel);
  });
  // A click on the dimmed backdrop closes the panel
  panel.addEventListener('click', (e) => {
    if (e.target !== panel) return;
    const box = panel.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) closePanel(panel);
  });
});

/* ---------- Views and navigation ---------- */
const grid = $('[data-grid]');
const gridTitle = $('#new-title');

const render = (view) => {
  const [heading, items] = resolveView(view);
  gridTitle.textContent = heading;
  grid.innerHTML = items.length
    ? items.map(productCard).join('')
    : emptyState('Nothing in this selection yet.', '<button class="btn" type="button" data-view="new">VIEW ALL PRODUCTS</button>');
  grid.scrollLeft = 0;
};

const scrollPage = (target) => {
  closePanels(); // slides away while the page moves
  scroller.start();
  scroller.resize(); // the page height may have just changed
  scroller.scrollTo(target);
};

const colours = [...new Set(products.map((p) => p.colour))];
const menus = {
  collections: [['ALL PRODUCTS', 'new'], ...colours.map((c) => [c.toUpperCase(), `colour:${c}`])],
  men: [['ALL', 'men:all'], ['HOODIES', 'men:hoodies']],
  women: [['ALL', 'women:all'], ['HOODIES', 'women:hoodies']],
};
$$('[data-menu]').forEach((list) => {
  list.innerHTML = menus[list.dataset.menu]
    .map(([label, view]) => `<li><button type="button" data-view="${esc(view)}">${esc(label)}</button></li>`)
    .join('');
});

// Desktop dropdowns (hover works via CSS, this covers click, touch and keyboard)
const drops = $$('.nav__drop');
const setDrop = (drop, open) => {
  drop.classList.toggle('is-open', open);
  drop.querySelector(':scope > button').setAttribute('aria-expanded', open);
};
drops.forEach((drop) => {
  drop.addEventListener('click', (e) => {
    const toggle = e.target.closest('.nav__drop > button');
    if (!toggle && !e.target.closest('[data-view]')) return;
    const open = Boolean(toggle) && !drop.classList.contains('is-open');
    drops.forEach((other) => setDrop(other, other === drop && open));
    drop.classList.toggle('is-dismissed', !open); // stops hover reopening it at once
  });
  drop.addEventListener('pointerenter', () => drops.filter((other) => other !== drop).forEach((other) => setDrop(other, false)));
  drop.addEventListener('pointerleave', () => drop.classList.remove('is-dismissed'));
  drop.addEventListener('focusout', (e) => {
    if (e.relatedTarget && !drop.contains(e.relatedTarget)) setDrop(drop, false);
  });
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') drops.forEach((drop) => setDrop(drop, false));
});

/* ---------- Search ---------- */
const searchInput = $('#search input');
const showResults = () => {
  const query = searchInput.value.trim();
  const found = findProducts(query);
  $('[data-search-results]').innerHTML = found.slice(0, 6).map((p) => productLine(p, addButton(p, 'text-btn'))).join('');
  $('[data-search-all]').hidden = !found.length;
  if (!query) $('[data-search-status]').textContent = 'Try “black”, “grey” or “hoodie”.';
  else if (!found.length) $('[data-search-status]').textContent = `No results for “${query}”.`;
  else $('[data-search-status]').textContent = `${found.length} ${found.length === 1 ? 'result' : 'results'}`;
};
searchInput.addEventListener('input', showResults);
$('#search-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const query = searchInput.value.trim();
  if (!query) return;
  render(`search:${query}`);
  scrollPage(gridTitle);
});

/* ---------- Every button on the page ---------- */
document.addEventListener('click', (e) => {
  drops.filter((drop) => !drop.contains(e.target)).forEach((drop) => setDrop(drop, false));

  const el = e.target.closest('[data-open], [data-close], [data-view], [data-scroll], [data-add], [data-wish], [data-qty], [data-remove], [data-checkout], [data-flip], a[href="#"]');
  if (!el) return;
  if (el.matches('a')) e.preventDefault(); // placeholder links stay put
  const { open: panelId, view, scroll: anchor, add, wish, qty, remove, id } = el.dataset;

  if (panelId) {
    openPanel(panelId);
  } else if ('close' in el.dataset) {
    const panel = el.closest('dialog');
    if (panel) closePanel(panel);
  } else if (view) {
    render(view);
    scrollPage('top' in el.dataset ? 0 : gridTitle);
  } else if (anchor) {
    scrollPage(document.getElementById(anchor));
  } else if (add) {
    cart.set(add, Math.min((cart.get(add) || 0) + 1, MAX_QTY));
    sync();
    openPanel('cart');
  } else if (wish) {
    if (!wishlist.delete(wish)) wishlist.add(wish);
    sync();
  } else if (qty) {
    cart.set(id, Math.max(1, Math.min(cart.get(id) + Number(qty), MAX_QTY)));
    sync();
    // The list was redrawn, so hand keyboard focus back to the same control
    ($(`#cart [data-id="${id}"][data-qty="${qty}"]:enabled`) || $('#cart [data-close]')).focus();
  } else if (remove) {
    (remove === 'cart' ? cart : wishlist).delete(id);
    sync();
    $(`#${remove} [data-close]`).focus();
  } else if ('checkout' in el.dataset) {
    $('[data-checkout-notice]').textContent = 'Checkout isn’t connected yet, so no order or payment details are collected.';
  } else if ('flip' in el.dataset && matchMedia('(hover: none)').matches) {
    // Touch screens have no hover, so a tap flips the card (mouse and keyboard use CSS)
    el.setAttribute('aria-pressed', el.getAttribute('aria-pressed') !== 'true');
  }
});

render('new');
sync();
showResults();
