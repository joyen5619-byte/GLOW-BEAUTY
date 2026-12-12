const bag = [];
const cartDrawer = document.querySelector(".cart-drawer");
const wishlistDrawer = document.querySelector(".wishlist-drawer");
const accountDrawer = document.querySelector(".account-drawer");
const overlay = document.querySelector(".overlay");
const toast = document.querySelector(".toast");
const searchPanel = document.querySelector(".search-panel");
const searchInput = document.querySelector("#site-search");
const productModal = document.querySelector(".product-modal");
const modalImage = document.querySelector(".product-modal-image img");
const modalName = document.querySelector("#modal-product-name");
const modalPrice = document.querySelector(".product-modal-price");
const modalDescription = document.querySelector(".product-modal-description");
const modalCategory = document.querySelector(".product-modal-category");
const modalAddButton = document.querySelector(".modal-add");
const modalWishlistButton = document.querySelector(".modal-wishlist-toggle");
const modalRatingStars = document.querySelector(".modal-rating-stars");
const modalRatingAverage = document.querySelector(".modal-rating-average");
const modalRatingCount = document.querySelector(".modal-rating-count");
const reviewForm = document.querySelector(".review-form");
const reviewRatingInput = document.querySelector("#review-rating");
const reviewTextInput = document.querySelector("#review-text");
const reviewFormMessage = document.querySelector(".review-form-message");
const reviewList = document.querySelector(".review-list");
const cartCheckoutView = document.querySelector(".cart-checkout-view");
const checkoutForm = document.querySelector(".checkout-form");
const checkoutMessage = document.querySelector(".checkout-message");
const checkoutSubmitButton = document.querySelector(".checkout-submit");
const orderConfirmation = document.querySelector(".order-confirmation");
const accountAuthView = document.querySelector(".account-auth-view");
const accountProfileView = document.querySelector(".account-profile-view");
const accountAuthTabs = document.querySelector(".account-auth-tabs");
const accountNav = document.querySelector(".account-nav");
let productCards = [...document.querySelectorAll(".product-card")];
const wishlistStorageKey = "glowBeautyWishlist";
const reviewsStorageKey = "glowBeautyReviews";
const demoOrdersStorageKey = "glowBeautyDemoOrders";
const adminProductsStorageKey = "glowBeautyAdminProducts";
const adminSettingsStorageKey = "glowBeautyAdminSettings";
const freeShippingThreshold = 75;
const standardShippingCost = 6.95;
const demoUserProfile = { name: "Glow Demo", email: "glow.demo@example.com" };
let activeCategory = "all";
let activeSearch = "";
let toastTimer;
let productModalTrigger = null;
let wishlistTrigger = null;
let cartTrigger = null;
let searchTrigger = null;
let accountTrigger = null;
let demoSessionActive = false;
let orderSubmissionInProgress = false;
let adminProducts = loadAdminProducts();
renderStoreProducts();
let wishlist = loadWishlist();
let reviewsByProduct = loadReviews();
let demoOrders = loadDemoOrders();
let storeSettings = loadStoreSettings();

function updateProducts() {
  let visibleProducts = 0;
  productCards.forEach((card) => {
    const matchesCategory = activeCategory === "all" || card.dataset.category === activeCategory;
    const matchesSearch = card.dataset.name.toLowerCase().includes(activeSearch);
    card.hidden = !matchesCategory || !matchesSearch;
    if (!card.hidden) visibleProducts += 1;
  });
  const emptyState = document.querySelector(".product-empty-state");
  emptyState.hidden = visibleProducts > 0;
  emptyState.textContent = activeSearch
    ? `No products match "${activeSearch}". Try another search.`
    : "No products are available in this category yet.";
}

function isSafeProductImage(image) {
  return typeof image === "string" && /^(https?:\/\/|\.{0,2}\/)[^\s]+$/i.test(image);
}

function getProductsFromStorefront() {
  return productCards.map((card) => ({
    name: card.dataset.name,
    description: card.querySelector(".product-details p").textContent,
    price: Number(card.querySelector(".quick-add").dataset.price),
    category: card.dataset.category,
    image: card.querySelector(".product-image img").getAttribute("src"),
    badge: card.querySelector(".product-badge").textContent
  }));
}

function isValidProduct(product) {
  return product &&
    typeof product.name === "string" && product.name.trim().length > 0 &&
    typeof product.description === "string" &&
    Number.isFinite(Number(product.price)) && Number(product.price) >= 0 &&
    ["cleanse", "treat", "moisturize"].includes(product.category) &&
    isSafeProductImage(product.image) &&
    typeof product.badge === "string";
}

function loadAdminProducts() {
  const originalProducts = getProductsFromStorefront();
  let savedProducts;
  try {
    savedProducts = window.localStorage.getItem(adminProductsStorageKey);
    if (savedProducts === null) return originalProducts;
    savedProducts = JSON.parse(savedProducts);
  } catch (error) {
    console.error("Could not load admin product catalog from localStorage.", error);
    return originalProducts;
  }

  if (!Array.isArray(savedProducts) || savedProducts.some((product) => !isValidProduct(product))) {
    console.error("The admin product catalog in localStorage is not valid.");
    return originalProducts;
  }
  const uniqueNames = new Set();
  const normalizedProducts = savedProducts.map((product) => ({
    name: product.name.trim(),
    description: product.description.trim(),
    price: Number(product.price),
    category: product.category,
    image: product.image,
    badge: product.badge.trim()
  }));
  if (normalizedProducts.some((product) => {
    const normalizedName = product.name.toLowerCase();
    if (uniqueNames.has(normalizedName)) return true;
    uniqueNames.add(normalizedName);
    return false;
  })) {
    console.error("The admin product catalog contains duplicate product names.");
    return originalProducts;
  }
  return normalizedProducts;
}

function saveAdminProducts(products) {
  try {
    window.localStorage.setItem(adminProductsStorageKey, JSON.stringify(products));
    return true;
  } catch (error) {
    console.error("Could not save admin product catalog to localStorage.", error);
    return false;
  }
}

function createProductCard(product) {
  const card = document.createElement("article");
  card.className = "product-card";
  card.tabIndex = 0;
  card.dataset.category = product.category;
  card.dataset.name = product.name;
  const imageWrap = document.createElement("div");
  imageWrap.className = "product-image";
  const image = document.createElement("img");
  image.alt = product.name;
  image.loading = "lazy";
  image.decoding = "async";
  image.src = product.image;
  const badge = document.createElement("span");
  badge.className = "product-badge";
  badge.textContent = product.badge;
  if (product.category === "treat") badge.classList.add("badge-blush");
  const wishlistButton = document.createElement("button");
  wishlistButton.className = "wishlist-toggle";
  wishlistButton.type = "button";
  wishlistButton.setAttribute("aria-pressed", "false");
  wishlistButton.setAttribute("aria-label", `Add ${product.name} to wishlist`);
  wishlistButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"></path></svg>';
  const quickAdd = document.createElement("button");
  quickAdd.className = "quick-add";
  quickAdd.type = "button";
  quickAdd.dataset.product = product.name;
  quickAdd.dataset.price = String(product.price);
  quickAdd.setAttribute("aria-label", `Add ${product.name} to bag`);
  quickAdd.textContent = "+";
  imageWrap.append(image, badge, wishlistButton, quickAdd);
  const details = document.createElement("div");
  details.className = "product-details";
  const copy = document.createElement("div");
  const name = document.createElement("h3");
  name.textContent = product.name;
  const description = document.createElement("p");
  description.textContent = product.description;
  copy.append(name, description);
  const price = document.createElement("span");
  price.className = "product-price";
  price.textContent = formatCurrency(Number(product.price));
  details.append(copy, price);
  const rating = document.createElement("div");
  rating.className = "product-rating";
  rating.setAttribute("aria-label", "No reviews yet");
  const stars = document.createElement("span");
  stars.className = "rating-stars";
  stars.setAttribute("aria-hidden", "true");
  stars.textContent = "☆☆☆☆☆";
  const average = document.createElement("span");
  average.className = "rating-average";
  average.textContent = "0.0";
  const count = document.createElement("span");
  count.className = "rating-count";
  count.textContent = "(0)";
  rating.append(stars, average, count);
  const viewDetails = document.createElement("button");
  viewDetails.className = "product-view-details";
  viewDetails.type = "button";
  viewDetails.textContent = "View Details";
  card.append(imageWrap, details, rating, viewDetails);
  return card;
}

function renderStoreProducts() {
  const grid = document.querySelector(".product-grid");
  grid.replaceChildren(...adminProducts.map(createProductCard));
  productCards = [...grid.querySelectorAll(".product-card")];
  updateProducts();
}

function loadStoreSettings() {
  const defaults = { storeName: "GLOW BEAUTY", email: "hello@glowbeauty.example", phone: "" };
  let savedSettings;
  try {
    savedSettings = JSON.parse(window.localStorage.getItem(adminSettingsStorageKey) || "null");
  } catch (error) {
    console.error("Could not load admin store settings from localStorage.", error);
    return defaults;
  }
  if (!savedSettings || typeof savedSettings !== "object" || Array.isArray(savedSettings) ||
      typeof savedSettings.storeName !== "string" || typeof savedSettings.email !== "string" ||
      typeof savedSettings.phone !== "string") {
    if (savedSettings !== null) console.error("The admin store settings in localStorage are not valid.");
    return defaults;
  }
  return {
    storeName: savedSettings.storeName.trim() || defaults.storeName,
    email: savedSettings.email.trim() || defaults.email,
    phone: savedSettings.phone.trim()
  };
}

function applyStoreSettings() {
  document.querySelectorAll(".brand-mark").forEach((brand) => {
    const nameParts = storeSettings.storeName.trim().split(/\s+/);
    const glow = brand.querySelector(".brand-glow");
    const beauty = brand.querySelector(".brand-beauty");
    if (glow && beauty) {
      glow.textContent = nameParts.shift() || "GLOW";
      beauty.textContent = nameParts.join(" ") || "BEAUTY";
    }
  });
  const adminBrand = document.querySelector(".admin-brand");
  if (adminBrand) {
    const adminNameParts = storeSettings.storeName.trim().split(/\s+/);
    const firstName = document.createElement("span");
    firstName.textContent = adminNameParts.shift() || "GLOW";
    adminBrand.replaceChildren(firstName, document.createTextNode(` ${adminNameParts.join(" ") || "BEAUTY"}`));
  }
  const contactLink = document.querySelector(".footer-contact-link");
  contactLink.textContent = storeSettings.email;
  contactLink.href = `mailto:${storeSettings.email}`;
  const phone = document.querySelector(".footer-phone");
  phone.textContent = storeSettings.phone;
  phone.hidden = !storeSettings.phone;
  document.querySelector(".footer-bottom span:first-child").textContent = `© 2025 ${storeSettings.storeName}`;
  document.title = `${storeSettings.storeName} | Thoughtful Skincare for Everyday Rituals`;
  document.querySelector("#admin-store-name").value = storeSettings.storeName;
  document.querySelector("#admin-store-email").value = storeSettings.email;
  document.querySelector("#admin-store-phone").value = storeSettings.phone;
}

function saveStoreSettings(settings) {
  try {
    window.localStorage.setItem(adminSettingsStorageKey, JSON.stringify(settings));
    return true;
  } catch (error) {
    console.error("Could not save admin store settings to localStorage.", error);
    return false;
  }
}

function updateBag() {
  const count = bag.reduce((total, item) => total + item.quantity, 0);
  document.querySelectorAll(".bag-count").forEach((counter) => {
    counter.textContent = count;
  });

  const cartItems = document.querySelector(".cart-items");
  cartItems.replaceChildren();

  if (bag.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "empty-cart";
    emptyMessage.innerHTML = "Your bag is having a quiet moment.<br>Let’s find it something lovely.";
    cartItems.append(emptyMessage);
  } else {
    bag.forEach((item, index) => {
      const row = document.createElement("div");
      row.className = "cart-item";

      const card = productCards.find((productCard) => productCard.dataset.name === item.name);
      const image = document.createElement("img");
      image.className = "cart-item-image";
      if (card) {
        const productImage = card.querySelector(".product-image img");
        image.src = productImage.currentSrc || productImage.src;
        image.alt = productImage.alt;
      } else {
        image.hidden = true;
      }

      const copy = document.createElement("div");
      copy.className = "cart-item-copy";
      const name = document.createElement("h3");
      name.textContent = item.name;
      const unitPrice = document.createElement("p");
      unitPrice.textContent = `${formatCurrency(item.price)} each`;
      const controls = document.createElement("div");
      controls.className = "cart-item-controls";
      const decreaseButton = document.createElement("button");
      decreaseButton.type = "button";
      decreaseButton.dataset.quantityChange = "-1";
      decreaseButton.dataset.index = String(index);
      decreaseButton.setAttribute("aria-label", `Decrease ${item.name} quantity`);
      decreaseButton.textContent = "−";
      decreaseButton.disabled = item.quantity <= 1;
      const quantity = document.createElement("span");
      quantity.textContent = String(item.quantity);
      quantity.setAttribute("aria-label", `Quantity ${item.quantity}`);
      const increaseButton = document.createElement("button");
      increaseButton.type = "button";
      increaseButton.dataset.quantityChange = "1";
      increaseButton.dataset.index = String(index);
      increaseButton.setAttribute("aria-label", `Increase ${item.name} quantity`);
      increaseButton.textContent = "+";
      controls.append(decreaseButton, quantity, increaseButton);
      copy.append(name, unitPrice, controls);

      const lineTotal = document.createElement("strong");
      lineTotal.className = "cart-line-total";
      lineTotal.textContent = formatCurrency(item.price * item.quantity);

      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.dataset.remove = String(index);
      removeButton.textContent = "Remove";
      removeButton.className = "cart-item-remove";
      removeButton.setAttribute("aria-label", `Remove ${item.name} from bag`);

      row.append(image, copy, lineTotal, removeButton);
      cartItems.append(row);
    });
  }

  const subtotal = bag.reduce((total, item) => total + item.price * item.quantity, 0);
  document.querySelector(".cart-subtotal strong").textContent = formatCurrency(subtotal);
  updateCheckoutSummary(subtotal);
}

function formatCurrency(amount) {
  return `$${amount.toFixed(2)}`;
}

function getShippingCost(subtotal) {
  return subtotal === 0 || subtotal >= freeShippingThreshold ? 0 : standardShippingCost;
}

function updateCheckoutSummary(subtotal) {
  const shipping = getShippingCost(subtotal);
  document.querySelector(".checkout-shipping strong").textContent = formatCurrency(shipping);
  document.querySelector(".checkout-total strong").textContent = formatCurrency(subtotal + shipping);
  checkoutSubmitButton.disabled = bag.length === 0 || orderSubmissionInProgress;
}

function loadWishlist() {
  let savedItems;
  try {
    savedItems = JSON.parse(window.localStorage.getItem(wishlistStorageKey) || "[]");
  } catch (error) {
    console.error("Could not load the saved wishlist from localStorage.", error);
    return [];
  }

  if (!Array.isArray(savedItems)) {
    console.error("The saved wishlist in localStorage is not a valid product list.");
    return [];
  }

  return [...new Set(savedItems.filter((name) =>
    typeof name === "string" && productCards.some((card) => card.dataset.name === name)
  ))];
}

function saveWishlist() {
  try {
    window.localStorage.setItem(wishlistStorageKey, JSON.stringify(wishlist));
    return true;
  } catch (error) {
    console.error("Could not save the wishlist to localStorage.", error);
    return false;
  }
}

function loadReviews() {
  let savedReviews;
  try {
    savedReviews = JSON.parse(window.localStorage.getItem(reviewsStorageKey) || "{}");
  } catch (error) {
    console.error("Could not load product reviews from localStorage.", error);
    return {};
  }

  if (!savedReviews || typeof savedReviews !== "object" || Array.isArray(savedReviews)) {
    console.error("The saved product reviews in localStorage are not valid.");
    return {};
  }

  const validReviews = {};
  productCards.forEach((card) => {
    const productReviews = savedReviews[card.dataset.name];
    if (!Array.isArray(productReviews)) return;

    validReviews[card.dataset.name] = productReviews.filter((review) =>
      review &&
      Number.isInteger(review.rating) &&
      review.rating >= 1 &&
      review.rating <= 5 &&
      typeof review.text === "string" &&
      review.text.trim() &&
      typeof review.date === "string" &&
      !Number.isNaN(Date.parse(review.date))
    ).map((review) => ({
      rating: review.rating,
      text: review.text.trim(),
      date: review.date
    }));
  });

  return validReviews;
}

function saveReviews() {
  try {
    window.localStorage.setItem(reviewsStorageKey, JSON.stringify(reviewsByProduct));
    return true;
  } catch (error) {
    console.error("Could not save product reviews to localStorage.", error);
    return false;
  }
}

function loadDemoOrders() {
  let savedOrders;
  try {
    savedOrders = JSON.parse(window.localStorage.getItem(demoOrdersStorageKey) || "[]");
  } catch (error) {
    console.error("Could not load demo order history from localStorage.", error);
    return [];
  }

  if (!Array.isArray(savedOrders)) {
    console.error("The saved demo order history in localStorage is not a valid order list.");
    return [];
  }

  return savedOrders.map((order) => {
    if (!order || typeof order.reference !== "string" ||
        typeof order.createdAt !== "string" || Number.isNaN(Date.parse(order.createdAt)) ||
        !Array.isArray(order.items)) return null;

    const items = order.items.filter((item) =>
      item &&
      typeof item.name === "string" &&
      Number.isInteger(item.quantity) &&
      item.quantity > 0 &&
      Number.isFinite(item.price) &&
      item.price >= 0
    ).map((item) => ({
      name: item.name,
      quantity: item.quantity,
      price: item.price
    }));
    const subtotal = Number(order.subtotal);
    const shipping = Number(order.shipping);
    const total = Number(order.total);
    if (items.length === 0 || !Number.isFinite(subtotal) || subtotal < 0 ||
        !Number.isFinite(shipping) || shipping < 0 ||
        !Number.isFinite(total) || total < 0) return null;

    return {
      reference: order.reference,
      createdAt: new Date(order.createdAt).toISOString(),
      items,
      subtotal,
      shipping,
      total,
      status: ["Received", "Processing", "Ready", "Completed", "Cancelled"].includes(order.status)
        ? order.status
        : "Received"
    };
  }).filter(Boolean);
}

function saveDemoOrders(orders) {
  const safeOrders = orders.map((order) => ({
    reference: order.reference,
    createdAt: order.createdAt,
    items: order.items.map((item) => ({
      name: item.name,
      quantity: item.quantity,
      price: item.price
    })),
    subtotal: order.subtotal,
    shipping: order.shipping,
    total: order.total,
    status: order.status
  }));

  try {
    window.localStorage.setItem(demoOrdersStorageKey, JSON.stringify(safeOrders));
    return true;
  } catch (error) {
    console.error("Could not save demo order history to localStorage.", error);
    return false;
  }
}

function getAverageRating(productReviews) {
  if (productReviews.length === 0) return 0;
  return productReviews.reduce((total, review) => total + review.rating, 0) / productReviews.length;
}

function formatStars(rating) {
  const filledStars = Math.round(rating);
  return "★".repeat(filledStars) + "☆".repeat(5 - filledStars);
}

function updateProductRatings() {
  productCards.forEach((card) => {
    const productReviews = reviewsByProduct[card.dataset.name] || [];
    const average = getAverageRating(productReviews);
    const count = productReviews.length;
    const rating = card.querySelector(".product-rating");

    rating.querySelector(".rating-stars").textContent = formatStars(average);
    rating.querySelector(".rating-average").textContent = average.toFixed(1);
    rating.querySelector(".rating-count").textContent = `(${count})`;
    rating.setAttribute("aria-label", count
      ? `${average.toFixed(1)} out of 5 stars from ${count} ${count === 1 ? "review" : "reviews"}`
      : "No reviews yet");
  });
}

function renderProductReviews(productName) {
  const productReviews = reviewsByProduct[productName] || [];
  const average = getAverageRating(productReviews);
  const count = productReviews.length;

  modalRatingStars.textContent = formatStars(average);
  modalRatingAverage.textContent = average.toFixed(1);
  modalRatingCount.textContent = `${count} ${count === 1 ? "review" : "reviews"}`;
  reviewList.replaceChildren();

  if (count === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "reviews-empty";
    emptyMessage.textContent = "No reviews yet. Be the first to share how it feels.";
    reviewList.append(emptyMessage);
    return;
  }

  [...productReviews].reverse().forEach((review) => {
    const entry = document.createElement("article");
    entry.className = "review-entry";
    const heading = document.createElement("div");
    heading.className = "review-entry-heading";
    const stars = document.createElement("span");
    stars.className = "review-entry-stars";
    stars.textContent = formatStars(review.rating);
    stars.setAttribute("aria-label", `${review.rating} out of 5 stars`);
    const date = document.createElement("time");
    date.dateTime = review.date;
    date.textContent = new Date(review.date).toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric"
    });
    const text = document.createElement("p");
    text.textContent = review.text;
    heading.append(stars, date);
    entry.append(heading, text);
    reviewList.append(entry);
  });
}

function renderAccountWishlist() {
  const accountWishlistList = document.querySelector(".account-wishlist-list");
  accountWishlistList.replaceChildren();

  if (wishlist.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.textContent = "Your wishlist is empty for now. Tap a heart on any product to save it.";
    accountWishlistList.append(emptyMessage);
    return;
  }

  wishlist.forEach((name) => {
    const card = productCards.find((productCard) => productCard.dataset.name === name);
    if (!card) return;

    const item = document.createElement("article");
    item.className = "account-wishlist-item";
    const image = document.createElement("img");
    const productImage = card.querySelector(".product-image img");
    image.src = productImage.currentSrc || productImage.src;
    image.alt = productImage.alt;
    const copy = document.createElement("div");
    const itemName = document.createElement("h4");
    itemName.textContent = name;
    const price = document.createElement("p");
    price.textContent = card.querySelector(".product-price").textContent;
    copy.append(itemName, price);
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "wishlist-remove";
    removeButton.dataset.accountWishlistRemove = name;
    removeButton.setAttribute("aria-label", `Remove ${name} from My Wishlist`);
    removeButton.textContent = "Remove";
    item.append(image, copy, removeButton);
    accountWishlistList.append(item);
  });
}

function renderAccountReviews() {
  const accountReviewList = document.querySelector(".account-review-list");
  accountReviewList.replaceChildren();
  const savedReviews = Object.entries(reviewsByProduct)
    .flatMap(([productName, productReviews]) =>
      productReviews.map((review) => ({ ...review, productName }))
    )
    .sort((first, second) => Date.parse(second.date) - Date.parse(first.date));

  if (savedReviews.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.textContent = "No reviews have been written in this browser yet.";
    accountReviewList.append(emptyMessage);
    return;
  }

  savedReviews.forEach((review) => {
    const item = document.createElement("article");
    item.className = "account-review-item";
    const meta = document.createElement("div");
    meta.className = "account-review-meta";
    const stars = document.createElement("span");
    stars.className = "account-review-stars";
    stars.textContent = formatStars(review.rating);
    stars.setAttribute("aria-label", `${review.rating} out of 5 stars`);
    const date = document.createElement("time");
    date.dateTime = review.date;
    date.textContent = new Date(review.date).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
    const name = document.createElement("h4");
    name.textContent = review.productName;
    const text = document.createElement("p");
    text.textContent = review.text;
    meta.append(stars, date);
    item.append(meta, name, text);
    accountReviewList.append(item);
  });
}

function renderAccountDashboard() {
  document.querySelector(".demo-user-name").textContent = demoUserProfile.name;
  document.querySelector(".demo-user-email").textContent = demoUserProfile.email;
  renderAccountWishlist();
  renderAccountReviews();
  renderAccountOrders();
}

function renderAccountOrders() {
  const ordersContainer = document.querySelector(".account-saved-orders");
  ordersContainer.replaceChildren();

  if (demoOrders.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "empty-account-orders";
    emptyMessage.textContent = "No demo orders have been completed in this browser yet.";
    ordersContainer.append(emptyMessage);
    return;
  }

  demoOrders.forEach((order) => {
    const article = document.createElement("article");
    article.className = "demo-order";
    const label = document.createElement("span");
    label.className = "demo-order-label";
    label.textContent = "DEMO ORDER — SAVED IN THIS BROWSER";
    const heading = document.createElement("h4");
    heading.textContent = `Reference ${order.reference}`;
    const date = document.createElement("p");
    date.textContent = `Created ${new Date(order.createdAt).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric"
    })}`;
    const items = document.createElement("p");
    items.textContent = `Items: ${order.items.map((item) => `${item.name} × ${item.quantity}`).join(", ")}`;
    const totals = document.createElement("div");
    const subtotal = document.createElement("span");
    subtotal.textContent = `Subtotal: ${formatCurrency(order.subtotal)}`;
    const shipping = document.createElement("span");
    shipping.textContent = `Shipping: ${formatCurrency(order.shipping)}`;
    const total = document.createElement("strong");
    total.textContent = `Demo total: ${formatCurrency(order.total)}`;
    totals.append(subtotal, shipping, total);
    article.append(label, heading, date, items, totals);
    ordersContainer.append(article);
  });
}

function getAdminReviews() {
  return Object.entries(reviewsByProduct).flatMap(([productName, productReviews]) =>
    productReviews.map((review, index) => ({ ...review, productName, index }))
  ).sort((first, second) => Date.parse(second.date) - Date.parse(first.date));
}

function renderAdminProducts() {
  const list = document.querySelector(".admin-products-list");
  list.replaceChildren();
  adminProducts.forEach((product) => {
    const row = document.createElement("tr");
    const productCell = document.createElement("td");
    const productInfo = document.createElement("div");
    productInfo.className = "admin-product-cell";
    const image = document.createElement("img");
    image.className = "admin-product-thumb";
    image.width = 38;
    image.height = 43;
    image.loading = "lazy";
    image.decoding = "async";
    image.src = product.image;
    image.alt = "";
    const productCopy = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = product.name;
    const description = document.createElement("small");
    description.textContent = product.description;
    productCopy.append(name, description);
    productInfo.append(image, productCopy);
    productCell.append(productInfo);
    const category = document.createElement("td");
    category.textContent = product.category.charAt(0).toUpperCase() + product.category.slice(1);
    const price = document.createElement("td");
    price.textContent = formatCurrency(product.price);
    const reviewCount = document.createElement("td");
    reviewCount.textContent = String((reviewsByProduct[product.name] || []).length);
    const actions = document.createElement("td");
    const actionGroup = document.createElement("div");
    actionGroup.className = "admin-row-actions";
    const edit = document.createElement("button");
    edit.type = "button";
    edit.dataset.editProduct = product.name;
    edit.textContent = "Edit";
    const remove = document.createElement("button");
    remove.type = "button";
    remove.dataset.deleteProduct = product.name;
    remove.textContent = "Delete";
    actionGroup.append(edit, remove);
    actions.append(actionGroup);
    row.append(productCell, category, price, reviewCount, actions);
    list.append(row);
  });
}

function renderAdminOrders() {
  const list = document.querySelector(".admin-orders-list");
  list.replaceChildren();
  const emptyMessage = document.querySelector(".admin-orders-empty");
  emptyMessage.hidden = demoOrders.length > 0;
  [...demoOrders].sort((first, second) => Date.parse(second.createdAt) - Date.parse(first.createdAt))
    .forEach((order) => {
      const row = document.createElement("tr");
      const referenceCell = document.createElement("td");
      const reference = document.createElement("div");
      reference.className = "admin-order-reference";
      const id = document.createElement("strong");
      id.textContent = order.reference;
      const demoLabel = document.createElement("span");
      demoLabel.textContent = "DEMO ORDER";
      reference.append(id, demoLabel);
      referenceCell.append(reference);
      const date = document.createElement("td");
      date.textContent = new Date(order.createdAt).toLocaleDateString(undefined, {
        year: "numeric", month: "short", day: "numeric"
      });
      const items = document.createElement("td");
      items.className = "admin-order-items";
      items.textContent = order.items.map((item) => `${item.name} × ${item.quantity}`).join(", ");
      const total = document.createElement("td");
      total.textContent = formatCurrency(order.total);
      const statusCell = document.createElement("td");
      const status = document.createElement("select");
      status.className = "admin-status-select";
      status.dataset.orderStatus = order.reference;
      status.setAttribute("aria-label", `Status for demo order ${order.reference}`);
      ["Received", "Processing", "Ready", "Completed", "Cancelled"].forEach((statusName) => {
        const option = document.createElement("option");
        option.value = statusName;
        option.textContent = statusName;
        option.selected = statusName === order.status;
        status.append(option);
      });
      statusCell.append(status);
      const detailsCell = document.createElement("td");
      const details = document.createElement("button");
      details.type = "button";
      details.className = "admin-detail-button";
      details.dataset.orderDetails = order.reference;
      details.textContent = "Details";
      detailsCell.append(details);
      row.append(referenceCell, date, items, total, statusCell, detailsCell);
      list.append(row);
    });
}

function renderAdminReviews() {
  const list = document.querySelector(".admin-review-list");
  list.replaceChildren();
  const allReviews = getAdminReviews();
  document.querySelector(".admin-reviews-empty").hidden = allReviews.length > 0;
  allReviews.forEach((review) => {
    const row = document.createElement("article");
    row.className = "admin-review-row";
    const meta = document.createElement("div");
    const product = document.createElement("div");
    product.className = "admin-review-product";
    product.textContent = review.productName;
    const metadata = document.createElement("div");
    metadata.className = "admin-review-meta";
    metadata.textContent = `${new Date(review.date).toLocaleDateString(undefined, {
      year: "numeric", month: "short", day: "numeric"
    })} · ${review.rating} of 5 stars`;
    const stars = document.createElement("span");
    stars.className = "admin-review-stars";
    stars.textContent = formatStars(review.rating);
    stars.setAttribute("aria-label", `${review.rating} out of 5 stars`);
    meta.append(product, metadata, stars);
    const text = document.createElement("p");
    text.className = "admin-review-copy";
    text.textContent = review.text;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "admin-review-remove";
    remove.dataset.removeReview = review.productName;
    remove.dataset.reviewIndex = String(review.index);
    remove.textContent = "Remove";
    row.append(meta, text, remove);
    list.append(row);
  });
}

function renderAdminOverview() {
  const totalReviews = getAdminReviews().length;
  document.querySelector("[data-admin-stat='products']").textContent = String(adminProducts.length);
  document.querySelector("[data-admin-stat='orders']").textContent = String(demoOrders.length);
  document.querySelector("[data-admin-stat='members']").textContent = "0";
  document.querySelector("[data-admin-stat='reviews']").textContent = String(totalReviews);
  document.querySelector(".admin-date").textContent = new Date().toLocaleDateString(undefined, {
    weekday: "long", year: "numeric", month: "long", day: "numeric"
  });

  const chart = document.querySelector("[data-admin-chart]");
  chart.setAttribute("aria-label", `Demo orders per day for the last seven days: ${demoOrders.length} total saved orders.`);
  chart.replaceChildren();
  const today = new Date();
  const chartDays = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
    const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
    const count = demoOrders.filter((order) => {
      const orderDate = new Date(order.createdAt);
      return orderDate.getFullYear() === day.getFullYear() &&
        orderDate.getMonth() === day.getMonth() &&
        orderDate.getDate() === day.getDate();
    }).length;
    chartDays.push({ day, key, count });
  }
  const maximum = Math.max(1, ...chartDays.map((day) => day.count));
  chartDays.forEach(({ day, count }) => {
    const column = document.createElement("div");
    column.className = "admin-chart-day";
    const countLabel = document.createElement("span");
    countLabel.className = "admin-chart-count";
    countLabel.textContent = String(count);
    const barWrap = document.createElement("span");
    barWrap.className = "admin-chart-bar-wrap";
    const bar = document.createElement("span");
    bar.className = "admin-chart-bar";
    bar.style.height = `${count / maximum * 100}%`;
    barWrap.append(bar);
    const dayLabel = document.createElement("span");
    dayLabel.textContent = day.toLocaleDateString(undefined, { weekday: "short" });
    column.append(countLabel, barWrap, dayLabel);
    chart.append(column);
  });

  const recentOrders = document.querySelector(".admin-recent-orders");
  recentOrders.replaceChildren();
  const latestOrders = [...demoOrders]
    .sort((first, second) => Date.parse(second.createdAt) - Date.parse(first.createdAt))
    .slice(0, 4);
  if (!latestOrders.length) {
    const empty = document.createElement("p");
    empty.className = "admin-empty-message";
    empty.textContent = "No demo orders have been saved yet.";
    recentOrders.append(empty);
  } else {
    latestOrders.forEach((order) => {
      const row = document.createElement("div");
      row.className = "admin-recent-row";
      const reference = document.createElement("span");
      reference.className = "admin-recent-ref";
      reference.textContent = order.reference;
      const total = document.createElement("strong");
      total.className = "admin-recent-total";
      total.textContent = formatCurrency(order.total);
      const meta = document.createElement("span");
      meta.className = "admin-recent-meta";
      meta.textContent = `${new Date(order.createdAt).toLocaleDateString()} · ${order.items.length} ${order.items.length === 1 ? "item" : "items"}`;
      const status = document.createElement("span");
      status.className = "admin-status-pill";
      status.textContent = `DEMO · ${order.status}`;
      row.append(reference, total, meta, status);
      recentOrders.append(row);
    });
  }

  const reviewBars = document.querySelector(".admin-review-bars");
  reviewBars.replaceChildren();
  const counts = adminProducts.map((product) => ({
    name: product.name,
    count: (reviewsByProduct[product.name] || []).length
  }));
  const maxReviews = Math.max(1, ...counts.map((product) => product.count));
  if (!counts.length) {
    const empty = document.createElement("p");
    empty.className = "admin-empty-message";
    empty.textContent = "No products or reviews to chart.";
    reviewBars.append(empty);
  }
  counts.forEach(({ name, count }) => {
    const row = document.createElement("div");
    row.className = "admin-review-bar-row";
    const label = document.createElement("span");
    label.textContent = name;
    const track = document.createElement("span");
    track.className = "admin-review-bar-track";
    const fill = document.createElement("span");
    fill.className = "admin-review-bar-fill";
    fill.style.width = `${count / maxReviews * 100}%`;
    track.append(fill);
    const value = document.createElement("strong");
    value.className = "admin-review-bar-count";
    value.textContent = String(count);
    row.append(label, track, value);
    reviewBars.append(row);
  });
}

function renderAdmin() {
  renderAdminOverview();
  renderAdminProducts();
  renderAdminOrders();
  renderAdminReviews();
}

function showAdminView(viewName) {
  document.querySelectorAll("[data-admin-section]").forEach((section) => {
    section.classList.toggle("is-active", section.dataset.adminSection === viewName);
  });
  document.querySelectorAll("[data-admin-view]").forEach((button) => {
    const isActive = button.dataset.adminView === viewName;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-current", isActive ? "page" : "false");
  });
  if (viewName === "overview") renderAdminOverview();
  if (viewName === "products") renderAdminProducts();
  if (viewName === "orders") renderAdminOrders();
  if (viewName === "reviews") renderAdminReviews();
}

function setAdminMode() {
  const isAdmin = window.location.hash === "#admin";
  const adminApp = document.querySelector(".admin-app");
  document.body.classList.toggle("admin-mode", isAdmin);
  adminApp.hidden = !isAdmin;
  if (isAdmin) {
    if (!productModal.hidden) closeProductModal();
    closeCart();
    closeWishlist();
    closeAccount();
    closeSearch();
    applyStoreSettings();
    renderAdmin();
  }
}

function openAdminProductForm(product) {
  const dialog = document.querySelector(".admin-product-dialog");
  const form = document.querySelector(".admin-product-form");
  form.reset();
  form.elements.originalName.value = product ? product.name : "";
  form.elements.name.value = product ? product.name : "";
  form.elements.description.value = product ? product.description : "";
  form.elements.price.value = product ? product.price : "";
  form.elements.category.value = product ? product.category : "cleanse";
  form.elements.image.value = product ? product.image : "";
  form.elements.badge.value = product ? product.badge : "";
  form.querySelector("[data-product-form-title]").textContent = product ? "Edit product" : "Add product";
  form.querySelector(".admin-form-error").textContent = "";
  dialog.showModal();
  form.elements.name.focus();
}

function saveAdminProduct(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const originalName = form.elements.originalName.value;
  const name = form.elements.name.value.trim();
  const description = form.elements.description.value.trim();
  const price = Number(form.elements.price.value);
  const category = form.elements.category.value;
  const image = form.elements.image.value.trim();
  const badge = form.elements.badge.value.trim();
  const errorMessage = form.querySelector(".admin-form-error");

  if (!name || !description || !Number.isFinite(price) || price < 0 ||
      !["cleanse", "treat", "moisturize"].includes(category) || !isSafeProductImage(image)) {
    errorMessage.textContent = "Check the product details and use an HTTP or HTTPS image URL.";
    return;
  }
  if (adminProducts.some((product) =>
    product.name.toLowerCase() === name.toLowerCase() && product.name !== originalName
  )) {
    errorMessage.textContent = "A product with that name already exists.";
    return;
  }

  const product = { name, description, price, category, image, badge };
  const previousProducts = adminProducts;
  const previousReviews = reviewsByProduct;
  const previousWishlist = wishlist;
  const updatedProducts = originalName
    ? adminProducts.map((item) => item.name === originalName ? product : item)
    : [...adminProducts, product];
  if (originalName && originalName !== name) {
    if (reviewsByProduct[originalName]) {
      reviewsByProduct = { ...reviewsByProduct, [name]: reviewsByProduct[originalName] };
      delete reviewsByProduct[originalName];
    }
    wishlist = wishlist.map((savedName) => savedName === originalName ? name : savedName);
  }

  const renamedProduct = Boolean(originalName && originalName !== name);
  const productsSaved = saveAdminProducts(updatedProducts);
  const relatedDataSaved = productsSaved && (!renamedProduct || (saveReviews() && saveWishlist()));
  if (!productsSaved || !relatedDataSaved) {
    adminProducts = previousProducts;
    reviewsByProduct = previousReviews;
    wishlist = previousWishlist;
    saveAdminProducts(previousProducts);
    if (renamedProduct) {
      saveReviews();
      saveWishlist();
    }
    errorMessage.textContent = "The change could not be saved in this browser. Please try again.";
    return;
  }

  adminProducts = updatedProducts;
  if (renamedProduct) {
    bag.forEach((item) => {
      if (item.name === originalName) item.name = name;
    });
  }
  renderStoreProducts();
  updateBag();
  updateWishlist();
  updateProductRatings();
  renderAdmin();
  document.querySelector(".admin-product-dialog").close();
  showToast(originalName ? "Product updated in the demo catalog" : "Product added to the demo catalog");
}

function deleteAdminProduct(productName) {
  const reviewCount = (reviewsByProduct[productName] || []).length;
  const message = `Delete "${productName}" from the demo catalog?${reviewCount ? ` Its ${reviewCount} saved ${reviewCount === 1 ? "review" : "reviews"} will also be removed.` : ""} Any matching bag items will be removed. This cannot be undone.`;
  if (!window.confirm(message)) return;
  const previousProducts = adminProducts;
  const previousReviews = reviewsByProduct;
  const previousWishlist = wishlist;
  const updatedProducts = adminProducts.filter((product) => product.name !== productName);
  const updatedReviews = { ...reviewsByProduct };
  delete updatedReviews[productName];
  const updatedWishlist = wishlist.filter((name) => name !== productName);

  if (!saveAdminProducts(updatedProducts)) {
    showToast("The product could not be deleted because it was not saved.");
    return;
  }
  reviewsByProduct = updatedReviews;
  wishlist = updatedWishlist;
  if (!saveReviews() || !saveWishlist()) {
    adminProducts = previousProducts;
    reviewsByProduct = previousReviews;
    wishlist = previousWishlist;
    saveAdminProducts(previousProducts);
    saveReviews();
    saveWishlist();
    showToast("The product could not be deleted because related data could not be saved.");
    return;
  }
  adminProducts = updatedProducts;
  const bagLength = bag.length;
  for (let index = bag.length - 1; index >= 0; index -= 1) {
    if (bag[index].name === productName) bag.splice(index, 1);
  }
  renderStoreProducts();
  if (bag.length !== bagLength) updateBag();
  updateWishlist();
  updateProductRatings();
  renderAdmin();
  showToast("Product removed from the demo catalog");
}

function renderAdminOrderDetails(order) {
  const content = document.querySelector(".admin-order-dialog-content");
  content.replaceChildren();
  const heading = document.createElement("h2");
  heading.textContent = "Demo order details";
  const reference = document.createElement("p");
  reference.textContent = `DEMO ORDER · ${order.reference}`;
  const date = document.createElement("p");
  date.textContent = `Created ${new Date(order.createdAt).toLocaleString()}`;
  const status = document.createElement("p");
  status.textContent = `Status: ${order.status}`;
  const items = document.createElement("ul");
  items.className = "admin-order-detail-items";
  order.items.forEach((item) => {
    const line = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = `${item.name} × ${item.quantity}`;
    const price = document.createElement("strong");
    price.textContent = formatCurrency(item.price * item.quantity);
    line.append(name, price);
    items.append(line);
  });
  const subtotal = document.createElement("p");
  subtotal.textContent = `Subtotal: ${formatCurrency(order.subtotal)}`;
  const shipping = document.createElement("p");
  shipping.textContent = `Demo shipping: ${formatCurrency(order.shipping)}`;
  const total = document.createElement("div");
  total.className = "admin-order-total";
  const totalLabel = document.createElement("strong");
  totalLabel.textContent = "Demo total";
  const totalAmount = document.createElement("strong");
  totalAmount.textContent = formatCurrency(order.total);
  total.append(totalLabel, totalAmount);
  content.append(heading, reference, date, status, items, subtotal, shipping, total);
  document.querySelector(".admin-order-dialog").showModal();
}

function setAccountView(viewName) {
  document.querySelectorAll("[data-account-section]").forEach((section) => {
    section.hidden = section.dataset.accountSection !== viewName;
  });
  accountNav.querySelectorAll("[data-account-view]").forEach((button) => {
    const isActive = button.dataset.accountView === viewName;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

function setAuthMode(mode) {
  accountAuthTabs.querySelectorAll("[data-auth-mode]").forEach((button) => {
    const isActive = button.dataset.authMode === mode;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-selected", String(isActive));
  });
  accountDrawer.querySelectorAll(".account-auth-form").forEach((form) => {
    if (form.dataset.authForm !== mode) form.reset();
    form.hidden = form.dataset.authForm !== mode;
  });
  accountDrawer.querySelectorAll(".account-form-message").forEach((message) => {
    message.textContent = "";
  });
}

function updateWishlist() {
  document.querySelectorAll(".wishlist-count").forEach((counter) => {
    counter.textContent = wishlist.length;
  });

  productCards.forEach((card) => {
    const name = card.dataset.name;
    const isSaved = wishlist.includes(name);
    const button = card.querySelector(".wishlist-toggle");
    button.classList.toggle("is-saved", isSaved);
    button.setAttribute("aria-pressed", String(isSaved));
    button.setAttribute("aria-label", `${isSaved ? "Remove" : "Add"} ${name} ${isSaved ? "from" : "to"} wishlist`);
  });

  const modalProduct = modalWishlistButton.dataset.product;
  const modalIsSaved = wishlist.includes(modalProduct);
  modalWishlistButton.classList.toggle("is-saved", modalIsSaved);
  modalWishlistButton.setAttribute("aria-pressed", String(modalIsSaved));
  modalWishlistButton.setAttribute("aria-label", `${modalIsSaved ? "Remove" : "Add"} ${modalProduct || "product"} ${modalIsSaved ? "from" : "to"} wishlist`);
  modalWishlistButton.querySelector("span").textContent = modalIsSaved ? "Saved to wishlist" : "Save to wishlist";

  const wishlistItems = document.querySelector(".wishlist-items");
  wishlistItems.replaceChildren();

  if (wishlist.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "empty-wishlist";
    emptyMessage.innerHTML = "Your wishlist is having a quiet moment.<br>Save a few good things for later.";
    wishlistItems.append(emptyMessage);
    return;
  }

  wishlist.forEach((name) => {
    const card = productCards.find((productCard) => productCard.dataset.name === name);
    if (!card) return;

    const row = document.createElement("article");
    row.className = "wishlist-item";
    const image = document.createElement("img");
    const productImage = card.querySelector(".product-image img");
    image.src = productImage.currentSrc || productImage.src;
    image.alt = productImage.alt;

    const copy = document.createElement("div");
    copy.className = "wishlist-item-copy";
    const itemName = document.createElement("h3");
    itemName.textContent = name;
    const price = document.createElement("p");
    price.textContent = card.querySelector(".product-price").textContent;
    copy.append(itemName, price);

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "wishlist-remove";
    removeButton.dataset.wishlistRemove = name;
    removeButton.setAttribute("aria-label", `Remove ${name} from wishlist`);
    removeButton.textContent = "Remove";

    row.append(image, copy, removeButton);
    wishlistItems.append(row);
  });
}

function toggleWishlist(productName) {
  const savedIndex = wishlist.indexOf(productName);
  if (savedIndex === -1) {
    wishlist.push(productName);
  } else {
    wishlist.splice(savedIndex, 1);
  }

  if (!saveWishlist()) {
    if (savedIndex === -1) wishlist.pop();
    else wishlist.splice(savedIndex, 0, productName);
    showToast("The wishlist could not be saved in this browser.");
    return;
  }
  updateWishlist();
  if (demoSessionActive) renderAccountWishlist();
  showToast(`${productName} ${savedIndex === -1 ? "saved to" : "removed from"} your wishlist`);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2400);
}

function addProductToBag(productName, productPrice) {
  const existingItem = bag.find((item) => item.name === productName);

  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    bag.push({ name: productName, price: productPrice, quantity: 1 });
  }

  updateBag();
  showToast(`${productName} added to your bag`);
}

function renderDemoOrderConfirmation(order) {
  orderConfirmation.querySelector(".demo-order-reference").textContent = order.reference;
  const itemsContainer = orderConfirmation.querySelector(".confirmation-items");
  itemsContainer.replaceChildren();
  order.items.forEach((item) => {
    const line = document.createElement("p");
    line.textContent = `${item.name} × ${item.quantity} — ${formatCurrency(item.price * item.quantity)}`;
    itemsContainer.append(line);
  });
  orderConfirmation.querySelector(".confirmation-total strong").textContent = formatCurrency(order.total);
  cartCheckoutView.hidden = true;
  orderConfirmation.hidden = false;
  document.querySelector(".continue-shopping").focus();
}

function submitDemoOrder(event) {
  event.preventDefault();
  if (orderSubmissionInProgress) return;

  if (bag.length === 0) {
    checkoutMessage.textContent = "Add a product to your bag before placing a demo order.";
    return;
  }
  if (!checkoutForm.checkValidity()) {
    checkoutForm.reportValidity();
    checkoutMessage.textContent = "Please complete the required shipping fields.";
    return;
  }

  const emptyField = [...checkoutForm.querySelectorAll("input, select")]
    .find((field) => !field.value.trim());
  if (emptyField) {
    checkoutMessage.textContent = "Please complete the required shipping fields.";
    emptyField.focus();
    return;
  }

  orderSubmissionInProgress = true;
  checkoutSubmitButton.disabled = true;
  checkoutMessage.textContent = "";
  const subtotal = bag.reduce((total, item) => total + item.price * item.quantity, 0);
  const shipping = getShippingCost(subtotal);
  const order = {
    reference: `GB-DEMO-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
    createdAt: new Date().toISOString(),
    items: bag.map((item) => ({
      name: item.name,
      quantity: item.quantity,
      price: item.price
    })),
    subtotal,
    shipping,
    total: subtotal + shipping,
    status: "Received"
  };
  const updatedOrders = [order, ...demoOrders];

  if (!saveDemoOrders(updatedOrders)) {
    orderSubmissionInProgress = false;
    checkoutSubmitButton.disabled = false;
    checkoutMessage.textContent = "The demo order could not be saved in this browser, so it was not recorded. Please try again.";
    return;
  }

  demoOrders = updatedOrders;
  bag.length = 0;
  checkoutForm.reset();
  updateBag();
  renderAccountOrders();
  renderDemoOrderConfirmation(order);
}

function openProductModal(card, trigger) {
  closeAccount();
  closeCart();
  closeWishlist();
  closeSearch();

  const image = card.querySelector(".product-image img");
  const name = card.querySelector(".product-details h3").textContent;
  const price = card.querySelector(".quick-add").dataset.price;

  modalImage.src = image.src;
  modalImage.alt = image.alt;
  modalName.textContent = name;
  modalPrice.textContent = card.querySelector(".product-price").textContent;
  modalDescription.textContent = card.querySelector(".product-details p").textContent;
  modalCategory.textContent = `${card.dataset.category.charAt(0).toUpperCase()}${card.dataset.category.slice(1)}`;
  modalAddButton.dataset.product = name;
  modalAddButton.dataset.price = price;
  modalWishlistButton.dataset.product = name;
  updateWishlist();
  reviewForm.dataset.product = name;
  reviewForm.reset();
  reviewFormMessage.textContent = "";
  renderProductReviews(name);
  productModalTrigger = trigger;
  productModal.inert = false;
  productModal.hidden = false;
  productModal.setAttribute("aria-hidden", "false");
  overlay.classList.add("is-visible");
  document.body.classList.add("panel-open");
  document.querySelector(".product-modal-close").focus();
}

function closeProductModal() {
  productModal.hidden = true;
  productModal.setAttribute("aria-hidden", "true");
  productModal.inert = true;
  overlay.classList.remove("is-visible");
  if (!cartDrawer.classList.contains("is-open") &&
      !wishlistDrawer.classList.contains("is-open") &&
      !accountDrawer.classList.contains("is-open")) {
    document.body.classList.remove("panel-open");
  }
  if (productModalTrigger && productModalTrigger.isConnected) {
    productModalTrigger.focus();
  }
  productModalTrigger = null;
}

function openCart() {
  cartTrigger = document.activeElement;
  closeSearch();
  closeAccount();
  closeWishlist();
  if (!productModal.hidden) closeProductModal();
  cartDrawer.inert = false;
  cartDrawer.classList.add("is-open");
  cartDrawer.setAttribute("aria-hidden", "false");
  overlay.classList.add("is-visible");
  document.body.classList.add("panel-open");
  document.querySelector(".cart-close").focus();
}

function closeCart() {
  const wasOpen = cartDrawer.classList.contains("is-open");
  cartDrawer.classList.remove("is-open");
  cartDrawer.setAttribute("aria-hidden", "true");
  cartDrawer.inert = true;
  checkoutForm.reset();
  checkoutMessage.textContent = "";
  if (!wishlistDrawer.classList.contains("is-open") && !accountDrawer.classList.contains("is-open") && productModal.hidden) {
    overlay.classList.remove("is-visible");
    document.body.classList.remove("panel-open");
  }
  if (wasOpen && cartTrigger && cartTrigger.isConnected) cartTrigger.focus();
  cartTrigger = null;
}

function openWishlist() {
  closeSearch();
  closeAccount();
  closeCart();
  if (!productModal.hidden) closeProductModal();
  wishlistTrigger = document.activeElement;
  wishlistDrawer.inert = false;
  wishlistDrawer.classList.add("is-open");
  wishlistDrawer.setAttribute("aria-hidden", "false");
  overlay.classList.add("is-visible");
  document.body.classList.add("panel-open");
  document.querySelector(".wishlist-close").focus();
}

function closeWishlist() {
  wishlistDrawer.classList.remove("is-open");
  wishlistDrawer.setAttribute("aria-hidden", "true");
  wishlistDrawer.inert = true;
  if (!cartDrawer.classList.contains("is-open") && !accountDrawer.classList.contains("is-open") && productModal.hidden) {
    overlay.classList.remove("is-visible");
    document.body.classList.remove("panel-open");
  }
  if (wishlistTrigger && wishlistTrigger.isConnected) {
    wishlistTrigger.focus();
  }
  wishlistTrigger = null;
}

function openAccount() {
  accountTrigger = document.activeElement;
  closeSearch();
  closeCart();
  closeWishlist();
  if (!productModal.hidden) closeProductModal();

  accountDrawer.inert = false;
  accountDrawer.classList.add("is-open");
  accountDrawer.setAttribute("aria-hidden", "false");
  overlay.classList.add("is-visible");
  document.body.classList.add("panel-open");
  accountAuthView.hidden = demoSessionActive;
  accountProfileView.hidden = !demoSessionActive;

  if (demoSessionActive) {
    renderAccountDashboard();
    setAccountView("profile");
  } else {
    accountDrawer.querySelectorAll(".account-auth-form").forEach((form) => form.reset());
    setAuthMode("login");
  }

  document.querySelector(".account-close").focus();
}

function closeAccount() {
  accountDrawer.classList.remove("is-open");
  accountDrawer.setAttribute("aria-hidden", "true");
  accountDrawer.inert = true;
  if (!cartDrawer.classList.contains("is-open") &&
      !wishlistDrawer.classList.contains("is-open") &&
      productModal.hidden) {
    overlay.classList.remove("is-visible");
    document.body.classList.remove("panel-open");
  }
  accountDrawer.querySelectorAll(".account-auth-form").forEach((form) => form.reset());
  if (accountTrigger && accountTrigger.isConnected) {
    accountTrigger.focus();
  }
  accountTrigger = null;
}

function openSearch() {
  searchTrigger = document.activeElement;
  searchPanel.inert = false;
  searchPanel.classList.add("is-open");
  searchPanel.setAttribute("aria-hidden", "false");
  document.body.classList.add("panel-open");
  searchInput.focus();
}

function closeSearch() {
  const wasOpen = searchPanel.classList.contains("is-open");
  searchPanel.classList.remove("is-open");
  searchPanel.setAttribute("aria-hidden", "true");
  searchPanel.inert = true;
  if (!cartDrawer.classList.contains("is-open") &&
      !wishlistDrawer.classList.contains("is-open") &&
      !accountDrawer.classList.contains("is-open") &&
      productModal.hidden) {
    document.body.classList.remove("panel-open");
  }
  if (wasOpen && searchTrigger && searchTrigger.isConnected) searchTrigger.focus();
  searchTrigger = null;
}

document.querySelector(".product-grid").addEventListener("click", (event) => {
  const card = event.target.closest(".product-card");
  if (!card) return;
  const quickAddButton = event.target.closest(".quick-add");
  if (quickAddButton) {
    addProductToBag(quickAddButton.dataset.product, Number(quickAddButton.dataset.price));
    return;
  }
  if (event.target.closest(".wishlist-toggle")) {
    toggleWishlist(card.dataset.name);
    return;
  }

  openProductModal(card, event.target.closest(".product-view-details") || card);
});
document.querySelector(".product-grid").addEventListener("keydown", (event) => {
  if (event.target.matches(".product-card") && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    openProductModal(event.target, event.target);
  }
});
modalAddButton.addEventListener("click", () => {
  addProductToBag(modalAddButton.dataset.product, Number(modalAddButton.dataset.price));
  closeProductModal();
});
modalWishlistButton.addEventListener("click", () => {
  toggleWishlist(modalWishlistButton.dataset.product);
});
reviewForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const productName = reviewForm.dataset.product;
  const rating = Number(reviewRatingInput.value);
  const text = reviewTextInput.value.trim();

  if (!text) {
    reviewFormMessage.textContent = "Please write a few words before sharing your review.";
    reviewTextInput.focus();
    return;
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    reviewFormMessage.textContent = "Please choose a rating from 1 to 5 stars.";
    reviewRatingInput.focus();
    return;
  }
  if (!productName || !productCards.some((card) => card.dataset.name === productName)) {
    reviewFormMessage.textContent = "Open a product’s details before submitting a review.";
    return;
  }

  if (!reviewsByProduct[productName]) reviewsByProduct[productName] = [];
  reviewsByProduct[productName].push({
    rating,
    text,
    date: new Date().toISOString()
  });
  if (!saveReviews()) {
    reviewsByProduct[productName].pop();
    if (reviewsByProduct[productName].length === 0) delete reviewsByProduct[productName];
    reviewFormMessage.textContent = "Your review could not be saved in this browser. Please try again.";
    return;
  }
  updateProductRatings();
  renderProductReviews(productName);
  if (demoSessionActive) renderAccountReviews();
  reviewForm.reset();
  reviewFormMessage.textContent = "Thank you for sharing your review.";
});

document.querySelector(".bag-button").addEventListener("click", openCart);
document.querySelector(".cart-close").addEventListener("click", closeCart);
checkoutForm.addEventListener("submit", submitDemoOrder);
document.querySelector(".continue-shopping").addEventListener("click", () => {
  orderSubmissionInProgress = false;
  orderConfirmation.hidden = true;
  cartCheckoutView.hidden = false;
  checkoutForm.reset();
  checkoutMessage.textContent = "";
  updateBag();
  document.querySelector(".bag-button").focus();
  closeCart();
});
document.querySelector(".wishlist-button").addEventListener("click", openWishlist);
document.querySelector(".wishlist-close").addEventListener("click", closeWishlist);
document.querySelector(".account-button").addEventListener("click", openAccount);
document.querySelector(".account-close").addEventListener("click", closeAccount);
document.querySelector(".product-modal-close").addEventListener("click", closeProductModal);
accountDrawer.addEventListener("click", (event) => {
  const authTab = event.target.closest("[data-auth-mode]");
  if (authTab) {
    setAuthMode(authTab.dataset.authMode);
    return;
  }

  const accountViewButton = event.target.closest("[data-account-view]");
  if (accountViewButton) {
    setAccountView(accountViewButton.dataset.accountView);
    return;
  }

  const wishlistRemoveButton = event.target.closest("[data-account-wishlist-remove]");
  if (wishlistRemoveButton) {
    toggleWishlist(wishlistRemoveButton.dataset.accountWishlistRemove);
    return;
  }

  if (event.target.closest(".account-logout")) {
    demoSessionActive = false;
    accountProfileView.hidden = true;
    accountAuthView.hidden = false;
    accountDrawer.querySelectorAll(".account-auth-form").forEach((form) => form.reset());
    setAuthMode("login");
    accountDrawer.querySelector(".account-form-message").textContent = "You have left the demo profile. No credentials were saved.";
    document.querySelector("#demo-login-email").focus();
  }
});
accountDrawer.addEventListener("submit", (event) => {
  const form = event.target.closest(".account-auth-form");
  if (!form) return;

  event.preventDefault();
  form.reset();
  demoSessionActive = true;
  accountAuthView.hidden = true;
  accountProfileView.hidden = false;
  document.querySelector(".account-session-message").textContent = "Demo session only. Your entries were cleared and no real account or orders are connected.";
  renderAccountDashboard();
  setAccountView("profile");
  accountNav.querySelector("[data-account-view='profile']").focus();
});
overlay.addEventListener("click", () => {
  if (!productModal.hidden) {
    closeProductModal();
  } else if (accountDrawer.classList.contains("is-open")) {
    closeAccount();
  } else if (wishlistDrawer.classList.contains("is-open")) {
    closeWishlist();
  } else {
    closeCart();
  }
});
document.querySelector(".wishlist-items").addEventListener("click", (event) => {
  const removeButton = event.target.closest("[data-wishlist-remove]");
  if (removeButton) toggleWishlist(removeButton.dataset.wishlistRemove);
});
document.querySelector(".cart-items").addEventListener("click", (event) => {
  const quantityButton = event.target.closest("[data-quantity-change]");
  if (quantityButton) {
    const item = bag[Number(quantityButton.dataset.index)];
    if (!item) return;
    item.quantity = Math.max(1, item.quantity + Number(quantityButton.dataset.quantityChange));
    updateBag();
    return;
  }

  const removeButton = event.target.closest("[data-remove]");
  if (!removeButton) return;

  bag.splice(Number(removeButton.dataset.remove), 1);
  updateBag();
});

document.querySelectorAll(".filter-chip").forEach((button) => {
  button.addEventListener("click", () => {
    activeCategory = button.dataset.filter;
    activeSearch = "";
    searchInput.value = "";
    document.querySelector(".search-feedback").textContent = "";

    document.querySelectorAll(".filter-chip").forEach((chip) => {
      const isActive = chip === button;
      chip.classList.toggle("is-active", isActive);
      chip.setAttribute("aria-pressed", String(isActive));
    });

    updateProducts();
  });
});

document.querySelectorAll("[data-category-link]").forEach((link) => {
  link.addEventListener("click", () => {
    const category = link.dataset.categoryLink;
    const filterButton = document.querySelector(`[data-filter="${category}"]`);
    filterButton.click();
  });
});

const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector(".primary-nav");
menuToggle.addEventListener("click", () => {
  const isOpen = primaryNav.classList.toggle("is-open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
});
primaryNav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    primaryNav.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open menu");
  });
});

document.querySelector(".search-toggle").addEventListener("click", openSearch);
document.querySelector(".search-close").addEventListener("click", closeSearch);
searchInput.addEventListener("input", () => {
  const query = searchInput.value.trim().toLowerCase();
  const matches = productCards.filter((card) => card.dataset.name.toLowerCase().includes(query));

  document.querySelector(".search-feedback").textContent = !query
    ? ""
    : matches.length
      ? `${matches.length} lovely ${matches.length === 1 ? "find" : "finds"}: ${matches.map((card) => card.dataset.name).join(", ")}. Press Enter to see results.`
      : "No matches just yet. Try another search.";
});
searchInput.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || !searchInput.value.trim()) return;

  event.preventDefault();
  activeSearch = searchInput.value.trim().toLowerCase();
  activeCategory = "all";
  document.querySelectorAll(".filter-chip").forEach((chip) => {
    const isActive = chip.dataset.filter === "all";
    chip.classList.toggle("is-active", isActive);
    chip.setAttribute("aria-pressed", String(isActive));
  });
  updateProducts();
  closeSearch();
  document.querySelector("#shop").scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
  });
});

document.querySelector(".newsletter-form").addEventListener("submit", (event) => {
  event.preventDefault();
  document.querySelector(".form-message").textContent = "Thanks for your interest! Newsletter signup is coming soon.";
  event.currentTarget.reset();
});

const adminApp = document.querySelector(".admin-app");
adminApp.addEventListener("click", (event) => {
  if (event.target.closest("[data-admin-back]")) {
    window.location.hash = "main";
    return;
  }
  const viewButton = event.target.closest("[data-admin-view]");
  if (viewButton) {
    showAdminView(viewButton.dataset.adminView);
    return;
  }
  const goButton = event.target.closest("[data-admin-go]");
  if (goButton) {
    showAdminView(goButton.dataset.adminGo);
    return;
  }
  if (event.target.closest("[data-product-add]")) {
    openAdminProductForm(null);
    return;
  }
  const editButton = event.target.closest("[data-edit-product]");
  if (editButton) {
    openAdminProductForm(adminProducts.find((product) => product.name === editButton.dataset.editProduct));
    return;
  }
  const deleteButton = event.target.closest("[data-delete-product]");
  if (deleteButton) {
    deleteAdminProduct(deleteButton.dataset.deleteProduct);
    return;
  }
  const removeReviewButton = event.target.closest("[data-remove-review]");
  if (removeReviewButton) {
    const productName = removeReviewButton.dataset.removeReview;
    const index = Number(removeReviewButton.dataset.reviewIndex);
    if (!window.confirm("Remove this demo review from the storefront and its rating? This cannot be undone.")) return;
    const previousReviews = reviewsByProduct;
    reviewsByProduct = { ...reviewsByProduct, [productName]: [...(reviewsByProduct[productName] || [])] };
    reviewsByProduct[productName].splice(index, 1);
    if (!reviewsByProduct[productName].length) delete reviewsByProduct[productName];
    if (!saveReviews()) {
      reviewsByProduct = previousReviews;
      showToast("The review could not be removed because it was not saved.");
      return;
    }
    updateProductRatings();
    renderAdmin();
    renderProductReviews(modalName.textContent);
    if (demoSessionActive) renderAccountReviews();
    showToast("Demo review removed");
    return;
  }
  const detailsButton = event.target.closest("[data-order-details]");
  if (detailsButton) {
    const order = demoOrders.find((savedOrder) => savedOrder.reference === detailsButton.dataset.orderDetails);
    if (order) renderAdminOrderDetails(order);
    return;
  }
  if (event.target.closest(".admin-dialog-close, .admin-dialog-cancel")) {
    document.querySelector(".admin-product-dialog").close();
    return;
  }
  if (event.target.closest(".admin-order-dialog-close")) {
    document.querySelector(".admin-order-dialog").close();
  }
});
adminApp.addEventListener("change", (event) => {
  const statusSelect = event.target.closest("[data-order-status]");
  if (!statusSelect) return;
  const orderIndex = demoOrders.findIndex((order) => order.reference === statusSelect.dataset.orderStatus);
  if (orderIndex === -1) return;
  const updatedOrders = demoOrders.map((order, index) =>
    index === orderIndex ? { ...order, status: statusSelect.value } : order
  );
  if (!saveDemoOrders(updatedOrders)) {
    statusSelect.value = demoOrders[orderIndex].status;
    showToast("The order status could not be saved.");
    return;
  }
  demoOrders = updatedOrders;
  renderAdminOverview();
  showToast("Demo order status updated");
});
document.querySelector(".admin-product-form").addEventListener("submit", saveAdminProduct);
document.querySelector(".admin-settings-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const settings = {
    storeName: form.elements.storeName.value.trim(),
    email: form.elements.email.value.trim(),
    phone: form.elements.phone.value.trim()
  };
  if (!settings.storeName || !settings.email) {
    form.querySelector(".admin-settings-message").textContent = "Enter a store name and valid contact email.";
    return;
  }
  if (!saveStoreSettings(settings)) {
    form.querySelector(".admin-settings-message").textContent = "Settings could not be saved in this browser.";
    return;
  }
  storeSettings = settings;
  applyStoreSettings();
  form.querySelector(".admin-settings-message").textContent = "Display settings saved in this browser.";
});
window.addEventListener("hashchange", setAdminMode);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (!productModal.hidden) closeProductModal();
    else if (accountDrawer.classList.contains("is-open")) closeAccount();
    else if (wishlistDrawer.classList.contains("is-open")) closeWishlist();
    else if (cartDrawer.classList.contains("is-open")) closeCart();
    else if (searchPanel.classList.contains("is-open")) closeSearch();
    else if (primaryNav.classList.contains("is-open")) {
      primaryNav.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Open menu");
      menuToggle.focus();
    }
    return;
  }

  if (event.key !== "Tab") return;
  const dialog = !productModal.hidden
    ? productModal.querySelector(".product-modal-dialog")
    : accountDrawer.classList.contains("is-open")
      ? accountDrawer
      : cartDrawer.classList.contains("is-open")
        ? cartDrawer
        : wishlistDrawer.classList.contains("is-open")
          ? wishlistDrawer
          : null;
  if (!dialog) return;

  const focusable = [...dialog.querySelectorAll(
    "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])"
  )].filter((element) => element.getClientRects().length > 0);
  if (!focusable.length) {
    event.preventDefault();
    return;
  }
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
    event.preventDefault();
    first.focus();
  }
});

updateBag();
updateWishlist();
updateProductRatings();
applyStoreSettings();
setAdminMode();