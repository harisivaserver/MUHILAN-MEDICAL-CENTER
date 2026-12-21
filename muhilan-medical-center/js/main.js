/**
 * MUHILAN MEDICAL CENTER — Core App Shell, Shared Header/Footer, Storage & Notifications
 */

(function () {
  const STORAGE_KEYS = {
    CART: 'mmc_cart_v1',
    WISHLIST: 'mmc_wishlist_v1',
    USER: 'mmc_user_v1',
    USERS_DB: 'mmc_users_db_v1',
    ADDRESSES: 'mmc_addresses_v1',
    ORDERS: 'mmc_orders_v1',
    PRESCRIPTIONS: 'mmc_prescriptions_v1',
    LAST_ORDER: 'mmc_last_order_v1'
  };

  window.MMC_STORAGE = {
    KEYS: STORAGE_KEYS,
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (e) {
        console.warn('LocalStorage write failed:', e);
      }
    }
  };

  window.MMC_FORMAT = {
    currency(amount) {
      return '₹' + Number(amount || 0).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });
    },
    escapeHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }
  };

  // Toast notification system
  window.mmcToast = function (message, type = 'success') {
    let container = document.getElementById('mmc-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'mmc-toast-container';
      container.className = 'mmc-toast-container';
      document.body.appendChild(container);
    }

    const iconMap = {
      success: 'bi-check-circle-fill text-success',
      warning: 'bi-exclamation-triangle-fill text-warning',
      danger: 'bi-x-circle-fill text-danger',
      info: 'bi-info-circle-fill text-info'
    };

    const toast = document.createElement('div');
    toast.className = `mmc-toast ${type === 'warning' ? 'toast-warning' : type === 'danger' ? 'toast-danger' : ''}`;
    toast.innerHTML = `
      <i class="bi ${iconMap[type] || iconMap.success} fs-5"></i>
      <div class="flex-grow-1">${window.MMC_FORMAT.escapeHtml(message)}</div>
      <button type="button" class="btn-close btn-close-white btn-sm" aria-label="Close"></button>
    `;
    toast.querySelector('.btn-close').addEventListener('click', () => toast.remove());
    container.appendChild(toast);

    setTimeout(() => {
      if (toast.parentNode) toast.remove();
    }, 3600);
  };

  // Render Shared Preloader, Topbar & Header
  function renderHeader() {
    const headerHost = document.getElementById('mmc-header-host');
    if (!headerHost) return;

    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const user = window.MMC_STORAGE.get(STORAGE_KEYS.USER, null);
    const navActive = (file) => (currentPage === file ? 'active' : '');

    headerHost.innerHTML = `
      <div class="mmc-topbar">
        <div class="container d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div class="d-flex align-items-center gap-2">
            <i class="bi bi-shield-check"></i>
            <span>Your Health, Our Priority | Order Your Medicines Online</span>
          </div>
          <div class="d-none d-md-flex align-items-center gap-3">
            <a href="tel:77849465656"><i class="bi bi-telephone me-1"></i>77849465656</a>
            <a href="mailto:jhfedgfeoeoghe@gmail.com"><i class="bi bi-envelope me-1"></i>jhfedgfeoeoghe@gmail.com</a>
          </div>
        </div>
      </div>

      <header class="mmc-header">
        <div class="mmc-header-main">
          <div class="container d-flex align-items-center justify-content-between gap-3">
            <div class="d-flex align-items-center gap-2">
              <button class="btn btn-outline-secondary btn-sm d-lg-none" type="button" data-bs-toggle="offcanvas" data-bs-target="#mmcMobileNav" aria-label="Open menu">
                <i class="bi bi-list fs-5"></i>
              </button>
              <a href="index.html" class="mmc-brand">
                <img src="assets/images/logo.png" alt="MUHILAN MEDICAL CENTER Logo" class="mmc-brand-logo">
                <div class="mmc-brand-text">
                  <span class="mmc-brand-name">MUHILAN MEDICAL CENTER</span>
                  <span class="mmc-brand-tagline">Trusted Online Pharmacy</span>
                </div>
              </a>
            </div>

            <div class="mmc-search-wrap d-none d-lg-block">
              <form class="mmc-search-group" id="mmcHeaderSearchForm" autocomplete="off">
                <input type="text" class="mmc-search-input" id="mmcHeaderSearchInput" placeholder="Search medicines, brands, generics, or conditions..." aria-label="Search medicines">
                <button type="submit" class="mmc-search-btn" aria-label="Search">
                  <i class="bi bi-search"></i>
                </button>
              </form>
              <div class="mmc-search-dropdown" id="mmcHeaderSearchDropdown"></div>
            </div>

            <div class="mmc-header-actions">
              <a href="${user ? 'account.html' : 'login.html'}" class="mmc-action-btn" title="${user ? 'My Account' : 'Login / Register'}">
                <i class="bi bi-person-circle fs-6"></i>
                <span class="mmc-action-label">${user ? window.MMC_FORMAT.escapeHtml(user.name.split(' ')[0]) : 'Account / Login'}</span>
              </a>
              <a href="wishlist.html" class="mmc-action-btn" title="Wishlist">
                <i class="bi bi-heart fs-6"></i>
                <span class="mmc-action-label">Wishlist</span>
                <span class="mmc-count-badge" id="mmcWishlistCount">0</span>
              </a>
              <a href="cart.html" class="mmc-action-btn mmc-cart-btn" title="Shopping Cart">
                <i class="bi bi-cart3 fs-6"></i>
                <span class="mmc-action-label">Cart</span>
                <span class="mmc-count-badge" id="mmcCartCount">0</span>
              </a>
            </div>
          </div>

          <!-- Mobile Search -->
          <div class="container d-lg-none mt-2">
            <form class="mmc-search-group" id="mmcMobileSearchForm" autocomplete="off">
              <input type="text" class="mmc-search-input" id="mmcMobileSearchInput" placeholder="Search medicines, brands, or generics..." aria-label="Mobile search">
              <button type="submit" class="mmc-search-btn" aria-label="Search">
                <i class="bi bi-search"></i>
              </button>
            </form>
          </div>
        </div>

        <nav class="mmc-navbar d-none d-lg-block" aria-label="Main navigation">
          <div class="container d-flex align-items-center">
            <ul class="mmc-nav-list">
              <li><a href="index.html" class="mmc-nav-link ${navActive('index.html')}"><i class="bi bi-house-door"></i> Home</a></li>
              <li><a href="shop.html" class="mmc-nav-link ${navActive('shop.html')}"><i class="bi bi-bag-plus"></i> Shop Medicines</a></li>
              <li><a href="categories.html" class="mmc-nav-link ${navActive('categories.html')}"><i class="bi bi-grid"></i> Categories</a></li>
              <li><a href="upload-prescription.html" class="mmc-nav-link ${navActive('upload-prescription.html')}"><i class="bi bi-file-earmark-medical"></i> Prescription Upload</a></li>
              <li><a href="about.html" class="mmc-nav-link ${navActive('about.html')}"><i class="bi bi-info-circle"></i> About Us</a></li>
              <li><a href="contact.html" class="mmc-nav-link ${navActive('contact.html')}"><i class="bi bi-headset"></i> Contact Us</a></li>
            </ul>
            <a href="upload-prescription.html" class="mmc-rx-cta-nav">
              <i class="bi bi-cloud-arrow-up-fill"></i> Quick Rx Upload
            </a>
          </div>
        </nav>
      </header>

      <!-- Mobile Offcanvas Drawer -->
      <div class="offcanvas offcanvas-start" tabindex="-1" id="mmcMobileNav" aria-labelledby="mmcMobileNavLabel">
        <div class="offcanvas-header border-bottom">
          <div class="d-flex align-items-center gap-2" id="mmcMobileNavLabel">
            <img src="assets/images/logo.png" alt="Logo" width="34" height="34" class="rounded">
            <span class="fw-bold text-primary">MUHILAN MEDICAL CENTER</span>
          </div>
          <button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button>
        </div>
        <div class="offcanvas-body d-flex flex-column gap-2">
          <a href="index.html" class="btn btn-light text-start fw-semibold"><i class="bi bi-house-door me-2 text-primary"></i>Home</a>
          <a href="shop.html" class="btn btn-light text-start fw-semibold"><i class="bi bi-bag-plus me-2 text-primary"></i>Shop Medicines</a>
          <a href="categories.html" class="btn btn-light text-start fw-semibold"><i class="bi bi-grid me-2 text-primary"></i>Categories</a>
          <a href="upload-prescription.html" class="btn btn-light text-start fw-semibold"><i class="bi bi-file-earmark-medical me-2 text-success"></i>Prescription Upload</a>
          <a href="orders.html" class="btn btn-light text-start fw-semibold"><i class="bi bi-box-seam me-2 text-primary"></i>My Orders</a>
          <a href="wishlist.html" class="btn btn-light text-start fw-semibold"><i class="bi bi-heart me-2 text-danger"></i>Wishlist</a>
          <a href="about.html" class="btn btn-light text-start fw-semibold"><i class="bi bi-info-circle me-2 text-primary"></i>About Us</a>
          <a href="contact.html" class="btn btn-light text-start fw-semibold"><i class="bi bi-headset me-2 text-primary"></i>Contact Us</a>
          <hr>
          <a href="${user ? 'account.html' : 'login.html'}" class="btn btn-mmc-primary"><i class="bi bi-person me-2"></i>${user ? 'My Account' : 'Login / Register'}</a>
        </div>
      </div>
    `;

    initHeaderSearch();
  }

  function initHeaderSearch() {
    const desktopForm = document.getElementById('mmcHeaderSearchForm');
    const desktopInput = document.getElementById('mmcHeaderSearchInput');
    const dropdown = document.getElementById('mmcHeaderSearchDropdown');
    const mobileForm = document.getElementById('mmcMobileSearchForm');
    const mobileInput = document.getElementById('mmcMobileSearchInput');

    const submitSearch = (q) => {
      const term = (q || '').trim();
      window.location.href = term ? `shop.html?q=${encodeURIComponent(term)}` : 'shop.html';
    };

    if (desktopForm && desktopInput) {
      desktopForm.addEventListener('submit', (e) => {
        e.preventDefault();
        submitSearch(desktopInput.value);
      });

      desktopInput.addEventListener('input', () => {
        if (!dropdown || !window.MMC_PRODUCTS) return;
        const q = desktopInput.value.trim().toLowerCase();
        if (q.length < 2) {
          dropdown.classList.remove('show');
          return;
        }

        const matches = window.MMC_PRODUCTS.filter((p) =>
          p.name.toLowerCase().includes(q) ||
          p.genericName.toLowerCase().includes(q) ||
          p.brandName.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          p.condition.toLowerCase().includes(q)
        ).slice(0, 7);

        if (!matches.length) {
          dropdown.innerHTML = `<div class="p-3 text-muted small">No medicines found for "<strong>${window.MMC_FORMAT.escapeHtml(q)}</strong>"</div>`;
        } else {
          dropdown.innerHTML = matches.map((p) => `
            <a href="product-details.html?id=${encodeURIComponent(p.id)}" class="mmc-search-item">
              <img src="${p.image}" alt="${window.MMC_FORMAT.escapeHtml(p.name)}">
              <div class="flex-grow-1">
                <div class="fw-bold small">${window.MMC_FORMAT.escapeHtml(p.name)}</div>
                <div class="text-muted" style="font-size:0.74rem;">${window.MMC_FORMAT.escapeHtml(p.brandName)} • ${window.MMC_FORMAT.escapeHtml(p.categoryName)}</div>
              </div>
              <div class="text-end">
                <div class="fw-bold small text-primary">${window.MMC_FORMAT.currency(p.price)}</div>
                <span class="badge ${p.rxStatus === 'OTC' ? 'bg-success-subtle text-success' : p.rxStatus === 'RESTRICTED' ? 'bg-danger-subtle text-danger' : 'bg-primary-subtle text-primary'}" style="font-size:0.65rem;">${p.rxStatus}</span>
              </div>
            </a>
          `).join('') + `
            <a href="shop.html?q=${encodeURIComponent(q)}" class="d-block text-center py-2 small fw-bold bg-light text-primary">
              View all search results <i class="bi bi-arrow-right"></i>
            </a>`;
        }
        dropdown.classList.add('show');
      });

      document.addEventListener('click', (e) => {
        if (!desktopForm.contains(e.target) && dropdown && !dropdown.contains(e.target)) {
          dropdown.classList.remove('show');
        }
      });
    }

    if (mobileForm && mobileInput) {
      mobileForm.addEventListener('submit', (e) => {
        e.preventDefault();
        submitSearch(mobileInput.value);
      });
    }
  }

  function renderFooter() {
    const footerHost = document.getElementById('mmc-footer-host');
    if (!footerHost) return;

    footerHost.innerHTML = `
      <footer class="mmc-footer">
        <div class="container">
          <div class="row g-4">
            <div class="col-lg-4 col-md-6">
              <div class="d-flex align-items-center gap-2 mb-3">
                <img src="assets/images/logo.png" alt="MUHILAN MEDICAL CENTER" width="40" height="40" class="rounded bg-white p-1">
                <div>
                  <div class="fw-bold text-white fs-6">MUHILAN MEDICAL CENTER</div>
                  <div class="text-info small">Your Health, Our Priority</div>
                </div>
              </div>
              <p class="text-secondary small mb-3">
                Online pharmacy and healthcare essentials storefront designed for convenient browsing, verified prescription submission, and responsible medicine ordering.
              </p>
              <div class="d-flex flex-column gap-1 small">
                <div><i class="bi bi-telephone-fill text-info me-2"></i><a href="tel:77849465656" class="text-light">77849465656</a></div>
                <div><i class="bi bi-envelope-fill text-info me-2"></i><a href="mailto:jhfedgfeoeoghe@gmail.com" class="text-light">jhfedgfeoeoghe@gmail.com</a></div>
              </div>
            </div>

            <div class="col-lg-2 col-md-6 col-6">
              <h6>Quick Links</h6>
              <ul class="mmc-footer-links">
                <li><a href="index.html">Home</a></li>
                <li><a href="shop.html">Shop Medicines</a></li>
                <li><a href="categories.html">All Categories</a></li>
                <li><a href="upload-prescription.html">Upload Prescription</a></li>
                <li><a href="about.html">About Us</a></li>
                <li><a href="contact.html">Contact Us</a></li>
              </ul>
            </div>

            <div class="col-lg-3 col-md-6 col-6">
              <h6>Customer Care</h6>
              <ul class="mmc-footer-links">
                <li><a href="account.html">My Account</a></li>
                <li><a href="orders.html">My Orders & Tracking</a></li>
                <li><a href="wishlist.html">Saved Wishlist</a></li>
                <li><a href="cart.html">Shopping Cart</a></li>
                <li><a href="login.html">Customer Login</a></li>
                <li><a href="register.html">Create Account</a></li>
              </ul>
            </div>

            <div class="col-lg-3 col-md-6">
              <h6>Policies & Compliance</h6>
              <ul class="mmc-footer-links">
                <li><a href="privacy-policy.html">Privacy Policy</a></li>
                <li><a href="terms.html">Terms & Conditions</a></li>
                <li><a href="refund-policy.html">Refund & Cancellation Policy</a></li>
                <li><a href="404.html">Help & Error Support</a></li>
              </ul>
              <div class="mt-3 p-2 rounded bg-dark border border-secondary border-opacity-25 small text-secondary">
                <i class="bi bi-info-circle text-info me-1"></i>
                Prescription medicines require qualified pharmacist verification before dispensing.
              </div>
            </div>
          </div>

          <div class="mmc-footer-bottom d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div>&copy; ${new Date().getFullYear()} MUHILAN MEDICAL CENTER. Frontend E-Commerce Platform.</div>
            <div>Ready for secure backend &amp; clinical verification integration.</div>
          </div>
        </div>
      </footer>
    `;
  }

  window.mmcUpdateBadges = function () {
    const cart = window.MMC_STORAGE.get(STORAGE_KEYS.CART, []);
    const wishlist = window.MMC_STORAGE.get(STORAGE_KEYS.WISHLIST, []);
    const totalQty = cart.reduce((sum, item) => sum + (Number(item.qty) || 1), 0);

    document.querySelectorAll('#mmcCartCount').forEach((el) => {
      el.textContent = totalQty;
    });
    document.querySelectorAll('#mmcWishlistCount').forEach((el) => {
      el.textContent = wishlist.length;
    });
  };

  function hidePreloader() {
    const preloader = document.getElementById('mmcPreloader');
    if (preloader) {
      setTimeout(() => preloader.classList.add('hidden'), 180);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    renderHeader();
    renderFooter();
    window.mmcUpdateBadges();
    hidePreloader();

    if (window.AOS) {
      window.AOS.init({ duration: 550, once: true, offset: 40 });
    }
  });
})();
