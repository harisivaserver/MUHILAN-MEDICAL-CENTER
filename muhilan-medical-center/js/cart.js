/**
 * MUHILAN MEDICAL CENTER — Shopping Cart Module (localStorage backed)
 */

(function () {
  const getKey = () => window.MMC_STORAGE.KEYS.CART;

  window.MMC_CART = {
    getItems() {
      return window.MMC_STORAGE.get(getKey(), []);
    },

    saveItems(items) {
      window.MMC_STORAGE.set(getKey(), items);
      if (window.mmcUpdateBadges) window.mmcUpdateBadges();
    },

    addItem(productId, qty = 1) {
      const product = (window.MMC_PRODUCTS || []).find((p) => p.id === productId);
      if (!product) {
        window.mmcToast('Product not found in catalogue.', 'danger');
        return false;
      }

      if (product.restricted) {
        window.mmcToast('Hospital/Specialist restricted medicine. Please submit a prescription verification request.', 'warning');
        setTimeout(() => {
          window.location.href = `upload-prescription.html?medicine=${encodeURIComponent(product.name)}`;
        }, 1200);
        return false;
      }

      if (product.stockQty === 0) {
        window.mmcToast('This item is currently out of stock.', 'warning');
        return false;
      }

      const items = this.getItems();
      const existing = items.find((i) => i.id === product.id);
      const addQty = Math.max(1, parseInt(qty, 10) || 1);

      if (existing) {
        existing.qty = Math.min(20, existing.qty + addQty);
      } else {
        items.push({
          id: product.id,
          name: product.name,
          brandName: product.brandName,
          strength: product.strength,
          packSize: product.packSize,
          price: product.price,
          image: product.image,
          prescriptionRequired: product.prescriptionRequired,
          rxStatus: product.rxStatus,
          qty: addQty
        });
      }

      this.saveItems(items);
      window.mmcToast(`${product.name} added to cart.`, 'success');
      return true;
    },

    updateQty(productId, deltaOrAbsolute, isAbsolute = false) {
      const items = this.getItems();
      const idx = items.findIndex((i) => i.id === productId);
      if (idx === -1) return;

      const nextQty = isAbsolute
        ? parseInt(deltaOrAbsolute, 10) || 1
        : items[idx].qty + deltaOrAbsolute;

      if (nextQty <= 0) {
        items.splice(idx, 1);
      } else {
        items[idx].qty = Math.min(20, nextQty);
      }
      this.saveItems(items);
      this.renderCartPage();
    },

    removeItem(productId) {
      const items = this.getItems().filter((i) => i.id !== productId);
      this.saveItems(items);
      window.mmcToast('Item removed from cart.', 'info');
      this.renderCartPage();
    },

    clear() {
      this.saveItems([]);
    },

    getTotals() {
      const items = this.getItems();
      const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
      const delivery = subtotal === 0 ? 0 : subtotal >= 499 ? 0 : 49;
      const grandTotal = subtotal + delivery;
      const hasRxItems = items.some((i) => i.prescriptionRequired);
      return { items, subtotal, delivery, grandTotal, hasRxItems };
    },

    renderCartPage() {
      const host = document.getElementById('mmcCartPageContainer');
      if (!host) return;

      const { items, subtotal, delivery, grandTotal, hasRxItems } = this.getTotals();
      const prescriptions = window.MMC_STORAGE.get(window.MMC_STORAGE.KEYS.PRESCRIPTIONS, []);
      const hasUploadedRx = prescriptions.length > 0;

      if (!items.length) {
        host.innerHTML = `
          <div class="mmc-empty-state my-3">
            <img src="assets/images/empty-cart.svg" alt="Empty Cart" style="max-width: 220px;" class="mb-3">
            <h4 class="fw-bold mb-2">Your Shopping Cart is Empty</h4>
            <p class="text-muted mb-4">Browse our complete pharmacy catalogue to add medicines and healthcare essentials.</p>
            <div class="d-flex flex-wrap justify-content-center gap-2">
              <a href="shop.html" class="btn btn-mmc-primary"><i class="bi bi-bag-plus me-2"></i>Browse Medicines</a>
              <a href="upload-prescription.html" class="btn btn-mmc-outline"><i class="bi bi-file-earmark-medical me-2"></i>Upload Prescription</a>
            </div>
          </div>
        `;
        return;
      }

      const rowsHtml = items.map((item) => `
        <div class="mmc-cart-row">
          <img src="${item.image}" alt="${window.MMC_FORMAT.escapeHtml(item.name)}" class="mmc-cart-thumb">
          <div>
            <a href="product-details.html?id=${encodeURIComponent(item.id)}" class="fw-bold text-dark d-block">
              ${window.MMC_FORMAT.escapeHtml(item.name)}
            </a>
            <div class="small text-muted">${window.MMC_FORMAT.escapeHtml(item.brandName)} • ${window.MMC_FORMAT.escapeHtml(item.strength)} • ${window.MMC_FORMAT.escapeHtml(item.packSize)}</div>
            <div class="mt-1">
              ${item.prescriptionRequired
                ? '<span class="mmc-badge mmc-badge-rx"><i class="bi bi-file-medical"></i> Prescription Required</span>'
                : '<span class="mmc-badge mmc-badge-otc"><i class="bi bi-check-circle"></i> OTC</span>'}
            </div>
          </div>
          <div class="text-nowrap fw-semibold text-muted small">
            Unit: <span class="text-dark fw-bold">${window.MMC_FORMAT.currency(item.price)}</span>
          </div>
          <div class="mmc-qty-stepper">
            <button type="button" onclick="window.MMC_CART.updateQty('${item.id}', -1)" aria-label="Decrease quantity">-</button>
            <input type="text" value="${item.qty}" readonly aria-label="Quantity">
            <button type="button" onclick="window.MMC_CART.updateQty('${item.id}', 1)" aria-label="Increase quantity">+</button>
          </div>
          <div class="d-flex align-items-center gap-3 justify-content-end">
            <div class="fw-bold text-primary text-nowrap">${window.MMC_FORMAT.currency(item.price * item.qty)}</div>
            <button type="button" class="btn btn-sm btn-outline-danger" onclick="window.MMC_CART.removeItem('${item.id}')" title="Remove">
              <i class="bi bi-trash"></i>
            </button>
          </div>
        </div>
      `).join('');

      host.innerHTML = `
        <div class="row g-4">
          <div class="col-lg-8">
            <div class="mmc-card p-3 p-md-4">
              <div class="d-flex justify-content-between align-items-center border-bottom pb-3 mb-2">
                <h5 class="fw-bold mb-0">Cart Items (${items.reduce((s, i) => s + i.qty, 0)})</h5>
                <a href="shop.html" class="small fw-semibold"><i class="bi bi-plus-circle me-1"></i>Add More Medicines</a>
              </div>
              ${rowsHtml}
            </div>

            ${hasRxItems ? `
              <div class="mmc-rx-notice-box mt-3 d-flex flex-wrap align-items-center justify-content-between gap-3">
                <div>
                  <div class="fw-bold text-primary"><i class="bi bi-file-earmark-medical me-1"></i> Prescription Verification Required</div>
                  <div class="small text-muted">
                    ${hasUploadedRx
                      ? `You have ${prescriptions.length} prescription file(s) attached for pharmacist review.`
                      : 'Your cart contains prescription-required medicines. Upload your prescription before placing the order.'}
                  </div>
                </div>
                <a href="upload-prescription.html" class="btn btn-sm ${hasUploadedRx ? 'btn-mmc-accent' : 'btn-mmc-primary'}">
                  <i class="bi bi-upload me-1"></i>${hasUploadedRx ? 'Manage Prescription' : 'Upload Prescription'}
                </a>
              </div>
            ` : ''}
          </div>

          <div class="col-lg-4">
            <div class="mmc-summary-card">
              <h5 class="fw-bold mb-3">Order Summary</h5>
              <div class="d-flex justify-content-between mb-2 small">
                <span class="text-muted">Subtotal</span>
                <span class="fw-semibold">${window.MMC_FORMAT.currency(subtotal)}</span>
              </div>
              <div class="d-flex justify-content-between mb-2 small">
                <span class="text-muted">Delivery Charges</span>
                <span class="fw-semibold ${delivery === 0 ? 'text-success' : ''}">
                  ${delivery === 0 ? 'FREE (Orders ≥ ₹499)' : window.MMC_FORMAT.currency(delivery)}
                </span>
              </div>
              <hr>
              <div class="d-flex justify-content-between align-items-center mb-3">
                <span class="fw-bold fs-6">Grand Total</span>
                <span class="fw-bold fs-5 text-primary">${window.MMC_FORMAT.currency(grandTotal)}</span>
              </div>

              <a href="checkout.html" class="btn btn-mmc-primary w-100 py-2 mb-2">
                Proceed to Checkout <i class="bi bi-arrow-right ms-1"></i>
              </a>
              <div class="text-center small text-muted mt-2">
                <i class="bi bi-shield-lock text-success me-1"></i> Pharmacist verification enforced for Rx items
              </div>
            </div>
          </div>
        </div>
      `;
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    window.MMC_CART.renderCartPage();
  });
})();
