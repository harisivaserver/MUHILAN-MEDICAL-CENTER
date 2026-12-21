/**
 * MUHILAN MEDICAL CENTER — Backend API bridge.
 *
 * This file is deliberately additive. The existing rendering modules are not
 * rewritten: database-backed rows are fed into window.MMC_PRODUCTS /
 * MMC_CATEGORIES before the existing DOMContentLoaded renderers run, and the
 * cart/wishlist modules receive thin server-sync hooks.
 */

(function () {
  'use strict';

  const TOKEN_KEY = 'mmc_token_v1';
  const REFRESH_KEY = 'mmc_refresh_v1';
  const API_BASE = window.MMC_API_BASE_URL || '';
  const STORE = window.MMC_STORAGE || {
    KEYS: {
      CART: 'mmc_cart_v1', WISHLIST: 'mmc_wishlist_v1', USER: 'mmc_user_v1',
      ADDRESSES: 'mmc_addresses_v1', ORDERS: 'mmc_orders_v1',
      PRESCRIPTIONS: 'mmc_prescriptions_v1', LAST_ORDER: 'mmc_last_order_v1'
    },
    get(key, fallback) {
      try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
    },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* no-op */ } }
  };
  const KEYS = STORE.KEYS;

  let cartTotals = null;
  let merchantConfig = { merchantUpiId: '', onlineEnabled: false, upiEnabled: false };
  let integrationsApplied = false;

  function apiUrl(path) {
    return API_BASE.replace(/\/$/, '') + (path.startsWith('/') ? path : '/' + path);
  }

  function token() {
    try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; }
  }

  function isAuthenticated() {
    return Boolean(token());
  }

  function saveSession(data) {
    if (data && data.access_token) localStorage.setItem(TOKEN_KEY, data.access_token);
    if (data && data.refresh_token) localStorage.setItem(REFRESH_KEY, data.refresh_token);
    if (data && data.user) {
      const fullName = data.user.name || data.user.full_name ||
        (data.profile && data.profile.full_name) ||
        (data.user.email || '').split('@')[0];
      STORE.set(KEYS.USER, {
        id: data.user.id,
        name: fullName,
        email: data.user.email || (data.profile && data.profile.email) || '',
        phone: data.user.phone || (data.profile && data.profile.phone) || '',
        role: data.user.role || (data.profile && data.profile.role) || 'customer',
        token: data.access_token || token()
      });
    }
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(KEYS.USER);
    cartTotals = null;
  }

  async function request(path, options = {}) {
    const method = options.method || 'GET';
    const headers = Object.assign({ Accept: 'application/json' }, options.headers || {});
    let body = options.body;

    if (body !== undefined && body !== null && !(body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(body);
    }
    if (options.auth !== false && token()) headers.Authorization = 'Bearer ' + token();

    let response;
    try {
      response = await fetch(apiUrl(path), { method, headers, body, credentials: 'omit' });
    } catch (error) {
      const net = new Error('The backend service is unavailable. Please try again.');
      net.code = 'network_error';
      throw net;
    }

    let payload;
    try {
      payload = await response.json();
    } catch {
      const parse = new Error('The server returned an unexpected response.');
      parse.code = 'invalid_response';
      throw parse;
    }

    if (!response.ok || payload.success === false) {
      const err = new Error(payload.message || 'The request could not be completed.');
      err.status = response.status;
      err.code = payload.code || 'request_failed';
      err.details = payload.details;
      throw err;
    }
    return payload.data;
  }

  function showError(error) {
    if (window.mmcToast) window.mmcToast(error && error.message ? error.message : 'Request failed.', 'danger');
    else console.warn(error);
  }

  function formatDate(value) {
    if (!value) return '';
    const date = new Date(value);
    return isNaN(date.getTime()) ? String(value) : date.toLocaleString();
  }

  function rxStatusLabel(status) {
    return ({
      Pending: 'Pending Pharmacist Review',
      'Under Review': 'Under Pharmacist Review',
      Approved: 'Approved by Pharmacist',
      Rejected: 'Rejected by Pharmacist'
    })[status] || status || 'Pending Pharmacist Review';
  }

  function mapCartItem(item) {
    const product = (window.MMC_PRODUCTS || []).find((p) => p.id === item.id || p.dbId === item.dbId);
    return {
      id: item.id || (product && product.id),
      dbId: item.dbId || (product && product.dbId),
      cartItemId: item.cartItemId,
      name: item.name || (product && product.name),
      brandName: item.brandName || (product && product.brandName),
      strength: item.strength || (product && product.strength),
      packSize: item.packSize || (product && product.packSize),
      price: Number(item.price || 0),
      image: item.image || (product && product.image) || 'assets/images/cat-tablets.svg',
      prescriptionRequired: Boolean(item.prescriptionRequired),
      rxStatus: item.rxStatus || (product && product.rxStatus) || 'OTC',
      qty: Number(item.qty || 1)
    };
  }

  function mapPrescription(row) {
    return {
      id: row.id,
      dbId: row.id,
      fileName: row.file_name || String(row.file_url || 'prescription').split('/').pop(),
      fileType: row.file_type,
      customerName: '',
      contactNumber: '',
      doctorName: row.doctor_name || 'Not specified',
      requestedMedicine: '',
      instructions: row.customer_notes || '',
      submittedAt: formatDate(row.uploaded_at),
      status: rxStatusLabel(row.verification_status),
      verificationStatus: row.verification_status,
      signedUrl: row.signedUrl || null
    };
  }

  async function syncCart() {
    if (!isAuthenticated() || !window.MMC_CART) return;
    const local = window.MMC_CART.getItems() || [];
    let server = await request('/api/cart');

    // Preserve a guest cart by merging it into the authenticated cart.
    for (const item of local) {
      if (!server.items.some((s) => s.id === item.id || s.dbId === item.dbId)) {
        try {
          await request('/api/cart/add', { method: 'POST', body: { product_id: item.id, quantity: item.qty } });
        } catch (error) {
          // Restricted/inactive guest items must not block checkout.
          console.info('Guest cart item skipped:', item.id, error.message);
        }
      }
    }
    server = await request('/api/cart');
    for (const item of local) {
      const match = server.items.find((s) => s.id === item.id || s.dbId === item.dbId);
      if (match && match.qty !== item.qty) {
        try {
          await request('/api/cart/update/' + encodeURIComponent(match.cartItemId), {
            method: 'PUT', body: { quantity: item.qty }
          });
        } catch (error) { console.info('Cart quantity adjusted by server:', error.message); }
      }
    }
    server = await request('/api/cart');
    cartTotals = {
      subtotal: Number(server.subtotal || 0),
      delivery: Number(server.delivery || 0),
      grandTotal: Number(server.grandTotal || 0),
      hasRxItems: Boolean(server.hasRxItems)
    };
    STORE.set(KEYS.CART, server.items.map(mapCartItem));
    if (window.MMC_CART.renderCartPage) window.MMC_CART.renderCartPage();
    window.dispatchEvent(new CustomEvent('mmc:cart-updated', { detail: cartTotals }));
  }

  async function syncWishlist() {
    if (!isAuthenticated() || !window.MMC_WISHLIST) return;
    const local = window.MMC_WISHLIST.getIds() || [];
    let server = await request('/api/wishlist');
    for (const id of local) {
      if (!server.some((p) => p.id === id)) {
        try { await request('/api/wishlist/add', { method: 'POST', body: { product_id: id } }); }
        catch { /* ignore unavailable guest wishlist entries */ }
      }
    }
    server = await request('/api/wishlist');
    STORE.set(KEYS.WISHLIST, server.map((p) => p.id));
    if (window.MMC_WISHLIST.renderWishlistPage) window.MMC_WISHLIST.renderWishlistPage();
  }

  async function syncPrescriptions() {
    if (!isAuthenticated()) return;
    const list = await request('/api/prescriptions/my-prescriptions');
    STORE.set(KEYS.PRESCRIPTIONS, list.map(mapPrescription));
  }

  async function syncOrders() {
    if (!isAuthenticated()) return;
    const list = await request('/api/orders/my-orders');
    const mapped = list.map((order) => ({
      ...order,
      createdAt: formatDate(order.createdAt),
      items: (order.items || []).map((item) => ({ ...item, id: item.id || item.product_id }))
    }));
    STORE.set(KEYS.ORDERS, mapped);
    const requested = new URLSearchParams(window.location.search).get('order');
    const selected = requested ? mapped.find((o) => o.orderId === requested || o.dbId === requested) : mapped[0];
    if (selected) STORE.set(KEYS.LAST_ORDER, selected);
  }

  async function syncAddresses() {
    if (!isAuthenticated()) return;
    const list = await request('/api/addresses');
    STORE.set(KEYS.ADDRESSES, list.map((row) => ({
      label: row.address_type || 'Home',
      street: row.address_line_1 || '',
      city: row.city || '',
      state: row.state || '',
      postal: row.postal_code || '',
      dbId: row.id,
      full_name: row.full_name || '',
      phone: row.phone || ''
    })));
  }

  async function loadPaymentConfig() {
    try {
      merchantConfig = await request('/api/payments/config', { auth: false });
    } catch { /* payment methods stay disabled until configured */ }
  }

  function applyModuleHooks() {
    if (integrationsApplied) return;
    integrationsApplied = true;

    if (window.MMC_CART) {
      const cart = window.MMC_CART;
      const originalAdd = cart.addItem.bind(cart);
      const originalUpdate = cart.updateQty.bind(cart);
      const originalRemove = cart.removeItem.bind(cart);
      const originalClear = cart.clear.bind(cart);
      const originalTotals = cart.getTotals.bind(cart);

      cart.addItem = function (productId, qty) {
        const added = originalAdd(productId, qty);
        if (added && isAuthenticated()) syncCart().catch(showError);
        return added;
      };
      cart.updateQty = function (productId, delta, absolute) {
        const result = originalUpdate(productId, delta, absolute);
        if (isAuthenticated()) syncCart().catch(showError);
        return result;
      };
      cart.removeItem = function (productId) {
        const result = originalRemove(productId);
        if (isAuthenticated()) syncCart().catch(showError);
        return result;
      };
      cart.clear = function () {
        const result = originalClear();
        if (isAuthenticated()) {
          if (token()) request('/api/cart/clear', { method: 'DELETE' }).catch(() => {});
          cartTotals = null;
        }
        return result;
      };
      cart.getTotals = function () {
        const totals = originalTotals();
        return isAuthenticated() && cartTotals ? { ...totals, ...cartTotals } : totals;
      };
    }

    if (window.MMC_WISHLIST) {
      const wishlist = window.MMC_WISHLIST;
      const originalToggle = wishlist.toggle.bind(wishlist);
      wishlist.toggle = function (productId, btnEl) {
        const result = originalToggle(productId, btnEl);
        if (isAuthenticated()) {
          const added = result === true;
          request(added ? '/api/wishlist/add' : '/api/wishlist/remove/' + encodeURIComponent(productId), {
            method: added ? 'POST' : 'DELETE',
            body: added ? { product_id: productId } : undefined
          }).catch(showError);
        }
        return result;
      };
    }
  }

  async function refreshAccountData() {
    await Promise.allSettled([syncAddresses(), syncPrescriptions(), syncOrders(), syncWishlist(), syncCart()]);
  }

  const publicApi = {
    request,
    token,
    isAuthenticated,
    saveSession,
    clearSession,
    cartTotals: () => cartTotals,
    paymentConfig: () => merchantConfig,
    refreshAccountData,
    syncCart,
    syncWishlist,
    syncPrescriptions,
    syncOrders,
    syncAddresses,

    async login(email, password) {
      const data = await request('/api/auth/login', {
        method: 'POST', auth: false, body: { email, password }
      });
      saveSession(data);
      await refreshAccountData();
      return data;
    },

    async register(payload) {
      const data = await request('/api/auth/register', { method: 'POST', auth: false, body: payload });
      if (data.access_token) {
        const profile = data.profile || {};
        saveSession({
          ...data,
          user: data.user || {
            id: data.user_id,
            email: data.email,
            name: profile.full_name,
            phone: profile.phone,
            role: profile.role || 'customer'
          }
        });
        await refreshAccountData();
      }
      return data;
    },

    async forgotPassword(email) {
      return request('/api/auth/forgot-password', { method: 'POST', auth: false, body: { email } });
    },

    async logout() {
      try { if (token()) await request('/api/auth/logout', { method: 'POST' }); } catch { /* local logout always proceeds */ }
      clearSession();
    },

    async createOrder(payload) {
      return request('/api/orders/create', { method: 'POST', body: payload });
    },

    async uploadPrescription(formData) {
      return request('/api/prescriptions/upload', { method: 'POST', body: formData });
    },

    mapPrescription,
    rxStatusLabel,
    formatDate
  };

  window.MMC_API = publicApi;

  async function bootstrap() {
    // A stale demo session must never grant authenticated behaviour.
    if (!isAuthenticated() && STORE.get(KEYS.USER, null)) localStorage.removeItem(KEYS.USER);

    const tasks = [
      request('/api/products?page_size=100', { auth: false }).then((result) => {
        const products = result.items || [];
        if (!products.length || !window.MMC_PRODUCTS) return;
        window.MMC_PRODUCTS.length = 0;
        products.forEach((p) => window.MMC_PRODUCTS.push(p));
      }),
      request('/api/categories', { auth: false }).then((categories) => {
        if (!categories.length || !window.MMC_CATEGORIES) return;
        window.MMC_CATEGORIES.length = 0;
        categories.forEach((c) => window.MMC_CATEGORIES.push(c));
      }),
      loadPaymentConfig()
    ];

    await Promise.allSettled(tasks);
    applyModuleHooks();

    if (isAuthenticated()) {
      try {
        const me = await request('/api/auth/me');
        saveSession({ ...me, user: { ...me, id: me.id } });
      } catch {
        clearSession();
        if (window.mmcToast) window.mmcToast('Your session expired. Please sign in again.', 'warning');
      }
      await refreshAccountData().catch(showError);
    }
  }

  function gateFirstDomReady(event) {
    event.stopImmediatePropagation();
    document.removeEventListener('DOMContentLoaded', gateFirstDomReady, true);

    bootstrap()
      .catch((error) => {
        console.warn('MMC API bootstrap failed; keeping bundled catalogue fallback.', error);
        applyModuleHooks();
      })
      .finally(() => {
        document.dispatchEvent(new Event('DOMContentLoaded', { bubbles: true }));
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', gateFirstDomReady, true);
  } else {
    bootstrap().finally(() => document.dispatchEvent(new Event('DOMContentLoaded', { bubbles: true })));
  }
})();
