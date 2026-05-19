/* ============================================================
   script.js  –  Product list with cart
   ============================================================ */

/* ── SVG ICONS ── */
const ICON_CART = `<img src="./assets/images/icon-add-to-cart.svg" alt="" aria-hidden="true">`;

const ICON_MINUS = `<img src="./assets/images/icon-decrement-quantity.svg" alt="" aria-hidden="true">`;

const ICON_PLUS = `<img src="./assets/images/icon-increment-quantity.svg" alt="" aria-hidden="true">`;

const ICON_REMOVE = `<img src="./assets/images/icon-remove-item.svg" alt="" aria-hidden="true">`;

/* ── STATE ── */
let products = [];   // normalised product list
let cart     = {};   // { productId: quantity }

/* ── DOM REFERENCES ── */
const productsGrid = document.getElementById('productsGrid');
const cartTitle    = document.getElementById('cartTitle');
const cartEmpty    = document.getElementById('cartEmpty');
const cartItemsEl  = document.getElementById('cartItems');
const cartFooter   = document.getElementById('cartFooter');
const orderTotalEl = document.getElementById('orderTotal');
const modalOverlay = document.getElementById('modalOverlay');
const modalItemsEl = document.getElementById('modalItems');
const btnConfirm   = document.getElementById('btnConfirm');
const btnNewOrder  = document.getElementById('btnNewOrder');

/* ============================================================
   INITIALISE
   ============================================================ */
async function init() {
  products = await loadProducts();
  renderProducts();
  renderCart();
}

/* ── Load data.json and normalise the image structure ── */
async function loadProducts() {
  try {
    const res = await fetch('./data.json');
    if (!res.ok) throw new Error('data.json not found');
    const json = await res.json();

    // Normalise: add an `id` and flatten the nested image object
    return json.map((item, index) => ({
      id: index + 1,
      name:     item.name,
      category: item.category,
      price:    item.price,
      // Keep the full image object so we can use <picture> for art direction
      image: {
        desktop:   item.image.desktop,
        tablet:    item.image.tablet,
        mobile:    item.image.mobile,
        thumbnail: item.image.thumbnail,
      },
    }));
  } catch (err) {
    console.warn('Could not load data.json:', err.message);
    return [];
  }
}

/* ── Helper: build a <picture> element string for art-directed images ──
   Breakpoints match the style guide:
     mobile  → up to 767px
     tablet  → 768px – 1023px
     desktop → 1024px+
*/
function pictureHTML(image, altText, extraClass = '') {
  return `
    <picture>
      <source media="(min-width: 1024px)" srcset="${image.desktop}">
      <source media="(min-width: 768px)"  srcset="${image.tablet}">
      <img
        src="${image.mobile}"
        alt="${altText}"
        class="${extraClass}"
        onerror="this.src='https://placehold.co/300x260/fce0d0/c73b0f?text=🍰'"
      >
    </picture>`;
}

/* ============================================================
   RENDER PRODUCTS
   ============================================================ */
function renderProducts() {
  productsGrid.innerHTML = '';

  products.forEach(product => {
    const qty    = cart[product.id] || 0;
    const inCart = qty > 0;

    const card = document.createElement('div');
    card.className = 'product-card';

    card.innerHTML = `
      <div
        class="product-image-wrap ${inCart ? 'in-cart' : ''}"
        id="imgWrap-${product.id}"
      >
        ${pictureHTML(product.image, product.name)}

        <div class="product-btn-area">
          <!-- Add to Cart button -->
          <button
            class="btn-add"
            id="addBtn-${product.id}"
            style="${inCart ? 'display:none' : ''}"
            aria-label="Add ${product.name} to cart"
          >
            ${ICON_CART}
            Add to Cart
          </button>

          <!-- Quantity stepper -->
          <div
            class="qty-stepper ${inCart ? 'visible' : ''}"
            id="stepper-${product.id}"
            style="${inCart ? '' : 'display:none'}"
          >
            <button
              class="qty-btn"
              aria-label="Decrease quantity of ${product.name}"
              data-id="${product.id}"
              data-delta="-1"
            >${ICON_MINUS}</button>

            <span class="qty-count" id="qtyCount-${product.id}">${qty}</span>

            <button
              class="qty-btn"
              aria-label="Increase quantity of ${product.name}"
              data-id="${product.id}"
              data-delta="1"
            >${ICON_PLUS}</button>
          </div>
        </div>
      </div>

      <div class="product-meta">
        <p class="product-category">${product.category}</p>
        <p class="product-name">${product.name}</p>
        <p class="product-price">$${product.price.toFixed(2)}</p>
      </div>
    `;

    productsGrid.appendChild(card);
  });
}

/* ============================================================
   CART ACTIONS
   ============================================================ */
function addToCart(id) {
  cart[id] = 1;
  syncProductUI(id);
  renderCart();
}

function changeQty(id, delta) {
  const newQty = (cart[id] || 0) + delta;
  if (newQty <= 0) {
    delete cart[id];
  } else {
    cart[id] = newQty;
  }
  syncProductUI(id);
  renderCart();
}

function removeFromCart(id) {
  delete cart[id];
  syncProductUI(id);
  renderCart();
}

/* Update a single product card's button state without re-rendering the whole grid */
function syncProductUI(id) {
  const qty    = cart[id] || 0;
  const inCart = qty > 0;

  const imgWrap  = document.getElementById(`imgWrap-${id}`);
  const addBtn   = document.getElementById(`addBtn-${id}`);
  const stepper  = document.getElementById(`stepper-${id}`);
  const qtyCount = document.getElementById(`qtyCount-${id}`);

  if (!imgWrap) return;

  imgWrap.classList.toggle('in-cart', inCart);
  addBtn.style.display  = inCart ? 'none' : '';
  stepper.style.display = inCart ? 'flex' : 'none';
  stepper.classList.toggle('visible', inCart);
  if (qtyCount) qtyCount.textContent = qty;
}

/* ============================================================
   RENDER CART
   ============================================================ */
function renderCart() {
  const ids        = Object.keys(cart).filter(id => cart[id] > 0);
  const totalQty   = ids.reduce((sum, id) => sum + cart[id], 0);
  const totalPrice = ids.reduce((sum, id) => {
    const p = products.find(x => x.id == id);
    return sum + (p ? p.price * cart[id] : 0);
  }, 0);

  cartTitle.textContent = `Your Cart (${totalQty})`;

  if (ids.length === 0) {
    cartEmpty.style.display   = '';
    cartItemsEl.style.display = 'none';
    cartFooter.classList.remove('visible');
    return;
  }

  cartEmpty.style.display   = 'none';
  cartItemsEl.style.display = '';
  cartFooter.classList.add('visible');

  cartItemsEl.innerHTML = ids.map(id => {
    const p = products.find(x => x.id == id);
    if (!p) return '';
    const qty      = cart[id];
    const subtotal = (p.price * qty).toFixed(2);

    return `
      <div class="cart-item">
        <div class="cart-item-info">
          <span class="cart-item-name">${p.name}</span>
          <div class="cart-item-pricing">
            <span class="cart-item-qty">${qty}x</span>
            <span class="cart-item-unit">@ $${p.price.toFixed(2)}</span>
            <span class="cart-item-subtotal">$${subtotal}</span>
          </div>
        </div>
        <button
          class="cart-item-remove"
          aria-label="Remove ${p.name} from cart"
          data-id="${p.id}"
        >${ICON_REMOVE}</button>
      </div>`;
  }).join('');

  orderTotalEl.textContent = `$${totalPrice.toFixed(2)}`;
}

/* ============================================================
   ORDER CONFIRMATION MODAL
   ============================================================ */
function openModal() {
  const ids        = Object.keys(cart).filter(id => cart[id] > 0);
  const totalPrice = ids.reduce((sum, id) => {
    const p = products.find(x => x.id == id);
    return sum + (p ? p.price * cart[id] : 0);
  }, 0);

  // Each modal item uses the thumbnail image
  const itemsHTML = ids.map(id => {
    const p = products.find(x => x.id == id);
    if (!p) return '';
    const qty      = cart[id];
    const subtotal = (p.price * qty).toFixed(2);

    return `
      <div class="modal-item">
        <img
          class="modal-item-img"
          src="${p.image.thumbnail}"
          alt="${p.name}"
          onerror="this.src='https://placehold.co/50x50/fce0d0/c73b0f?text=🍰'"
        >
        <div class="modal-item-info">
          <span class="modal-item-name">${p.name}</span>
          <div class="modal-item-pricing">
            <span class="modal-item-qty">${qty}x</span>
            <span class="modal-item-unit">@ $${p.price.toFixed(2)}</span>
          </div>
        </div>
        <span class="modal-item-subtotal">$${subtotal}</span>
      </div>`;
  }).join('');

  const totalRow = `
    <div class="modal-total">
      <span class="modal-total-label">Order Total</span>
      <span class="modal-total-amount">$${totalPrice.toFixed(2)}</span>
    </div>`;

  modalItemsEl.innerHTML = itemsHTML + totalRow;
  modalOverlay.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  modalOverlay.classList.remove('open');
  document.body.style.overflow = '';
}

function startNewOrder() {
  cart = {};
  closeModal();
  renderProducts();   // full re-render resets all button states cleanly
  renderCart();
}

/* ============================================================
   EVENT DELEGATION
   ============================================================ */

// Product grid – "Add to Cart" and stepper buttons
productsGrid.addEventListener('click', e => {
  const addBtn = e.target.closest('.btn-add');
  if (addBtn) {
    const id = parseInt(addBtn.id.replace('addBtn-', ''), 10);
    addToCart(id);
    return;
  }

  const qtyBtn = e.target.closest('.qty-btn');
  if (qtyBtn) {
    const id    = parseInt(qtyBtn.dataset.id,    10);
    const delta = parseInt(qtyBtn.dataset.delta, 10);
    changeQty(id, delta);
  }
});

// Cart – remove buttons
cartItemsEl.addEventListener('click', e => {
  const removeBtn = e.target.closest('.cart-item-remove');
  if (removeBtn) {
    removeFromCart(parseInt(removeBtn.dataset.id, 10));
  }
});

// Confirm Order
btnConfirm.addEventListener('click', openModal);

// Start New Order
btnNewOrder.addEventListener('click', startNewOrder);

// Close modal on backdrop click
modalOverlay.addEventListener('click', e => {
  if (e.target === modalOverlay) closeModal();
});

// Close modal with Escape key
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && modalOverlay.classList.contains('open')) closeModal();
});

/* ── GO ── */
init();