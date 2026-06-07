// --- app.js ---
// Persistent cart + login system for Sneh Kitchen

const CART_KEY = 'cloudKitchenCart';
const USER_KEY = 'cloudKitchenUser';
const WHATSAPP_NUMBER = '919999999999';

let cart = loadCart();
let currentUser = loadUser();

function loadCart() {
  try {
    const savedCart = JSON.parse(localStorage.getItem(CART_KEY));
    return Array.isArray(savedCart) ? savedCart : [];
  } catch (error) {
    return [];
  }
}

function loadUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY)) || null;
  } catch (error) {
    return null;
  }
}

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function formatPrice(value) {
  return `₹${Number(value || 0).toFixed(2)}`;
}

function escapeHTML(value) {
  return String(value || '').replace(/[&<>'"]/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#039;',
    '"': '&quot;'
  }[char]));
}

// --- CART FUNCTIONALITY ---
function addToCart(name, price, image = '') {
  const productName = String(name || 'Item').trim();
  const productPrice = Number(price) || 0;

  const existingItem = cart.find(item => item.name === productName);

  if (existingItem) {
    existingItem.qty += 1;
  } else {
    cart.push({
      name: productName,
      price: productPrice,
      qty: 1,
      image: image || ''
    });
  }

  saveCart();
  updateCartUI();
  showToast(`${productName} added to cart!`);
}

function updateCartUI() {
  const totalItems = cart.reduce((sum, item) => sum + Number(item.qty || 0), 0);
  document.querySelectorAll('.cart-count').forEach(counter => {
    counter.textContent = totalItems;
  });

  if (document.getElementById('cart-items-container')) {
    renderCartPage();
  }
}

function renderCartPage() {
  const cartItemsContainer = document.getElementById('cart-items-container');
  const subtotalEl = document.getElementById('cart-subtotal');
  const checkoutBtn = document.getElementById('whatsapp-checkout-btn');

  if (!cartItemsContainer || !subtotalEl) return;

  if (cart.length === 0) {
    cartItemsContainer.innerHTML = `
      <div class="empty-cart-box">
        <div style="font-size: 42px; margin-bottom: 10px;">🍕</div>
        Your cart is empty. Add something tasty from the menu!
        <div style="margin-top: 18px;"><a href="menu.html" class="main-btn">Explore Menu</a></div>
      </div>
    `;
    subtotalEl.textContent = '₹0.00';
    if (checkoutBtn) checkoutBtn.disabled = true;
    return;
  }

  let subtotal = 0;
  cartItemsContainer.innerHTML = cart.map((item, index) => {
    const price = Number(item.price || 0);
    const qty = Number(item.qty || 0);
    const itemTotal = price * qty;
    subtotal += itemTotal;

    return `
      <div class="cart-item">
        <div style="display:flex; gap:14px; align-items:center;">
          ${item.image ? `<img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name)}" style="width:74px;height:74px;object-fit:cover;border-radius:16px;">` : ''}
          <div>
            <h3>${escapeHTML(item.name)}</h3>
            <div class="cart-item-price">${formatPrice(price)}</div>
          </div>
        </div>
        <div class="qty-controls">
          <button class="qty-btn" type="button" onclick="changeQtyByIndex(${index}, -1)">−</button>
          <span style="font-size: 20px; font-weight: 700;">${qty}</span>
          <button class="qty-btn" type="button" onclick="changeQtyByIndex(${index}, 1)">+</button>
          <strong style="min-width:82px; text-align:right; color:var(--yellow);">${formatPrice(itemTotal)}</strong>
        </div>
      </div>
    `;
  }).join('');

  subtotalEl.textContent = formatPrice(subtotal);
  if (checkoutBtn) checkoutBtn.disabled = false;
}

function changeQtyByIndex(index, amount) {
  if (!cart[index]) return;

  cart[index].qty = Number(cart[index].qty || 0) + amount;
  if (cart[index].qty <= 0) {
    cart.splice(index, 1);
  }

  saveCart();
  updateCartUI();
}

// Backward-compatible version if you call changeQty('Food', 1) anywhere
function changeQty(name, amount) {
  const index = cart.findIndex(item => item.name === name);
  if (index !== -1) changeQtyByIndex(index, amount);
}

function clearCart() {
  cart = [];
  saveCart();
  updateCartUI();
  showToast('Cart cleared');
}

function checkoutOnWhatsApp() {
  if (cart.length === 0) {
    showToast('Your cart is empty!');
    return;
  }

  const subtotal = cart.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0), 0);
  const orderLines = cart.map((item, i) => `${i + 1}. ${item.name} x ${item.qty} = ${formatPrice(Number(item.price || 0) * Number(item.qty || 0))}`).join('\n');
  const customer = currentUser ? `\nCustomer Email: ${currentUser.email}` : '';
  const message = `Hello Sneh Kitchen, I want to place this order:\n\n${orderLines}\n\nSubtotal: ${formatPrice(subtotal)}${customer}`;

  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, '_blank');
}

// --- LOGIN FUNCTIONALITY ---
function handleLogin(event) {
  event.preventDefault();

  const emailInput = document.getElementById('login-email');
  const messageBox = document.getElementById('login-message');
  const email = emailInput ? emailInput.value.trim() : '';

  if (!email) {
    showToast('Please enter your email');
    return;
  }

  currentUser = {
    email,
    loggedInAt: Date.now()
  };

  localStorage.setItem(USER_KEY, JSON.stringify(currentUser));
  checkLoginState();

  if (messageBox) {
    messageBox.textContent = 'Login saved successfully. Redirecting...';
  }

  showToast('Login saved successfully!');
  setTimeout(() => {
    window.location.href = 'index.html';
  }, 700);
}

function handleLogout(event) {
  if (event) event.preventDefault();
  localStorage.removeItem(USER_KEY);
  currentUser = null;
  checkLoginState();
  showToast('Logged out successfully');
  setTimeout(() => {
    window.location.href = 'login.html';
  }, 500);
}

function checkLoginState() {
  document.querySelectorAll('.nav-login-link').forEach(link => {
    if (currentUser) {
      link.textContent = 'My Account (Logout)';
      link.href = '#';
      link.onclick = handleLogout;
      link.title = currentUser.email;
    } else {
      link.textContent = 'Login';
      link.href = 'login.html';
      link.onclick = null;
      link.title = '';
    }
  });
}

// --- UTILITY ---
function showToast(message) {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }

  toast.textContent = message;
  toast.classList.add('show');

  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 1800);
}

// Run on every page
window.addToCart = addToCart;
window.changeQty = changeQty;
window.changeQtyByIndex = changeQtyByIndex;
window.clearCart = clearCart;
window.checkoutOnWhatsApp = checkoutOnWhatsApp;
window.handleLogin = handleLogin;
window.handleLogout = handleLogout;

document.addEventListener('DOMContentLoaded', () => {
  updateCartUI();
  checkLoginState();

  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }
});

// --- Scroll Animation ---
document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('burger-canvas');
    if (!canvas) return;
    
    const context = canvas.getContext('2d');
    const overlayContent = document.querySelector('.overlay-content');
    const frameCount = 118;
    // Images are inside the 'frame burger' folder one level up
    const currentFrame = index => `../frame burger/ezgif-frame-${index.toString().padStart(3, '0')}.jpg`;

    const images = [];
    const burger = { frame: 0 };

    for (let i = 1; i <= frameCount; i++) {
      const img = new Image();
      img.src = currentFrame(i);
      images.push(img);
    }

    images[0].onload = () => {
        canvas.width = images[0].width;
        canvas.height = images[0].height;
        canvas.style.filter = 'blur(15px)';
        renderBurger();
    };

    function renderBurger() {
        context.clearRect(0, 0, canvas.width, canvas.height);
        if(images[burger.frame]) {
            context.drawImage(images[burger.frame], 0, 0);
        }
    }

    window.addEventListener('scroll', () => {
        const scrollContainer = document.querySelector('.scroll-container');
        if(!scrollContainer) return;

        const maxScroll = scrollContainer.offsetHeight - window.innerHeight;
        if (maxScroll <= 0) return;

        let scrollFraction = window.scrollY / maxScroll;
        if (scrollFraction > 1) scrollFraction = 1;
        if (scrollFraction < 0) scrollFraction = 0;

        const frameIndex = Math.min(
            frameCount - 1,
            Math.floor(scrollFraction * frameCount)
        );

        requestAnimationFrame(() => {
            if (burger.frame !== frameIndex) {
                burger.frame = frameIndex;
                renderBurger();
            }
            
            const blurAmount = Math.max(0, 15 - (scrollFraction * 100));
            if (blurAmount > 0) {
                canvas.style.filter = `blur(${blurAmount}px)`;
            } else if (canvas.style.filter !== 'none') {
                canvas.style.filter = 'none';
            }
            
            if (scrollFraction > 0.05) {
                overlayContent.style.opacity = Math.max(1 - (scrollFraction - 0.05) * 10, 0);
            } else {
                overlayContent.style.opacity = 1;
            }
        });
    });
});
