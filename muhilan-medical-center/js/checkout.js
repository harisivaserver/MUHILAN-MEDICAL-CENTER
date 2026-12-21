/**
 * MUHILAN MEDICAL CENTER — Multi-Step Checkout Controller
 * Orders, prices, stock and payment status are resolved by the backend.
 * The visible step layout is unchanged.
 */

(function () {
  let currentStep = 1;
  let selectedPayment = 'COD';

  function renderStepUI() {
    document.querySelectorAll('.mmc-step-pane').forEach((pane) => {
      pane.classList.toggle('d-none', Number(pane.dataset.step) !== currentStep);
    });

    document.querySelectorAll('.mmc-step-item').forEach((stepEl) => {
      const s = Number(stepEl.dataset.step);
      stepEl.classList.remove('active', 'completed');
      if (s === currentStep) stepEl.classList.add('active');
      else if (s < currentStep) stepEl.classList.add('completed');
    });
  }

  function populateSavedContext() {
    const user = window.MMC_STORAGE.get(window.MMC_STORAGE.KEYS.USER, null);
    const addresses = window.MMC_STORAGE.get(window.MMC_STORAGE.KEYS.ADDRESSES, []);
    const prescriptions = window.MMC_STORAGE.get(window.MMC_STORAGE.KEYS.PRESCRIPTIONS, []);

    if (user) {
      const nameEl = document.getElementById('coFullName');
      const emailEl = document.getElementById('coEmail');
      const phoneEl = document.getElementById('coPhone');
      if (nameEl && !nameEl.value) nameEl.value = user.name || '';
      if (emailEl && !emailEl.value) emailEl.value = user.email || '';
      if (phoneEl && !phoneEl.value) phoneEl.value = user.phone || '';
    }

    const savedAddrBox = document.getElementById('coSavedAddresses');
    if (savedAddrBox && addresses.length) {
      savedAddrBox.innerHTML = `
        <div class="mb-3">
          <label class="form-label small fw-bold">Select a Saved Address (Optional)</label>
          <select class="form-select form-select-sm" id="coSavedAddressSelect">
            <option value="">-- Enter new address below --</option>
            ${addresses.map((a, idx) => `<option value="${idx}">${window.MMC_FORMAT.escapeHtml(a.label)}: ${window.MMC_FORMAT.escapeHtml(a.street)}, ${window.MMC_FORMAT.escapeHtml(a.city)}</option>`).join('')}
          </select>
        </div>
      `;
      document.getElementById('coSavedAddressSelect').addEventListener('change', (e) => {
        const idx = e.target.value;
        if (idx === '') return;
        const addr = addresses[Number(idx)];
        if (!addr) return;
        document.getElementById('coStreet').value = addr.street || '';
        document.getElementById('coCity').value = addr.city || '';
        document.getElementById('coState').value = addr.state || '';
        document.getElementById('coPostal').value = addr.postal || '';
      });
    }

    const rxSelectBox = document.getElementById('coRxAttachmentHost');
    const totals = window.MMC_CART.getTotals();
    if (rxSelectBox) {
      const approved = prescriptions.filter((rx) =>
        !rx.verificationStatus || ['Approved', 'Pending Pharmacist Review'].includes(rx.status)
      );
      if (!totals.hasRxItems) {
        rxSelectBox.innerHTML = `
          <div class="alert alert-success small mb-0">
            <i class="bi bi-check-circle-fill me-1"></i> All items in your order are Over-the-Counter (OTC). No prescription upload is required.
          </div>
        `;
      } else if (prescriptions.length) {
        rxSelectBox.innerHTML = `
          <div class="mmc-rx-notice-box">
            <div class="fw-bold text-primary small mb-1"><i class="bi bi-file-earmark-medical me-1"></i>Prescription Required for Rx Medicines</div>
            <label class="form-label small mb-1">Attach Uploaded Prescription for Pharmacist Review:</label>
            <select class="form-select form-select-sm" id="coSelectedRxId">
              ${prescriptions.map((rx) => `<option value="${window.MMC_FORMAT.escapeHtml(rx.dbId || rx.id)}">${window.MMC_FORMAT.escapeHtml(rx.fileName)} — Dr. ${window.MMC_FORMAT.escapeHtml(rx.doctorName || 'Not specified')} (${window.MMC_FORMAT.escapeHtml(rx.status)})</option>`).join('')}
            </select>
            ${approved.length ? '' : '<div class="small text-danger mt-1">A pharmacist must approve a prescription before Rx medicines are dispatched.</div>'}
          </div>
        `;
      } else {
        rxSelectBox.innerHTML = `
          <div class="alert alert-warning small mb-0 d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div>
              <strong><i class="bi bi-exclamation-triangle-fill me-1"></i>Prescription Required:</strong>
              Your cart includes Rx medicines. Please upload a valid doctor's prescription before submitting your order.
            </div>
            <a href="upload-prescription.html" class="btn btn-sm btn-mmc-primary">Upload Prescription Now</a>
          </div>
        `;
      }
    }

    const merchant = (window.MMC_API && window.MMC_API.paymentConfig().merchantUpiId) || '';
    const upiText = document.getElementById('mmcUpiMerchantId');
    if (upiText) upiText.textContent = merchant || 'Not configured — contact support for payment instructions';
    const upiHint = document.getElementById('mmcUpiInstructions');
    if (upiHint && !merchant) {
      upiHint.textContent = 'Direct UPI is unavailable until the merchant UPI ID is configured by the administrator.';
    }
  }

  function renderOrderSummary() {
    const totals = window.MMC_CART.getTotals();
    const sidebar = document.getElementById('coSidebarSummary');
    const step3List = document.getElementById('coStep3Items');

    if (!totals.items.length) {
      const container = document.getElementById('mmcCheckoutContainer');
      if (container) {
        container.innerHTML = `
          <div class="mmc-empty-state">
            <img src="assets/images/empty-cart.svg" alt="Empty Cart" style="max-width:190px;" class="mb-3">
            <h4 class="fw-bold">No Items in Cart for Checkout</h4>
            <p class="text-muted mb-3">Add medicines to your cart before proceeding to checkout.</p>
            <a href="shop.html" class="btn btn-mmc-primary">Shop Medicines</a>
          </div>
        `;
      }
      return;
    }

    const itemsHtml = totals.items.map((item) => `
      <div class="d-flex justify-content-between align-items-center py-2 border-bottom small">
        <div class="d-flex align-items-center gap-2">
          <img src="${item.image}" alt="${window.MMC_FORMAT.escapeHtml(item.name)}" width="42" height="42" class="rounded border">
          <div>
            <div class="fw-bold">${window.MMC_FORMAT.escapeHtml(item.name)}</div>
            <div class="text-muted">${item.qty} × ${window.MMC_FORMAT.currency(item.price)} ${item.prescriptionRequired ? '<span class="badge bg-primary-subtle text-primary">Rx</span>' : ''}</div>
          </div>
        </div>
        <div class="fw-bold">${window.MMC_FORMAT.currency(item.price * item.qty)}</div>
      </div>
    `).join('');

    if (step3List) step3List.innerHTML = itemsHtml;

    if (sidebar) {
      sidebar.innerHTML = `
        <h5 class="fw-bold mb-3">Price Breakdown</h5>
        <div class="small mb-3">${itemsHtml}</div>
        <div class="d-flex justify-content-between small mb-1">
          <span class="text-muted">Items Subtotal</span>
          <span class="fw-semibold">${window.MMC_FORMAT.currency(totals.subtotal)}</span>
        </div>
        <div class="d-flex justify-content-between small mb-2">
          <span class="text-muted">Delivery Charges</span>
          <span class="fw-semibold ${totals.delivery === 0 ? 'text-success' : ''}">${totals.delivery === 0 ? 'FREE' : window.MMC_FORMAT.currency(totals.delivery)}</span>
        </div>
        <hr>
        <div class="d-flex justify-content-between align-items-center">
          <span class="fw-bold">Grand Total</span>
          <span class="fw-bold fs-5 text-primary">${window.MMC_FORMAT.currency(totals.grandTotal)}</span>
        </div>
      `;
    }

    const upiAmount = document.getElementById('upiPayAmount');
    if (upiAmount) upiAmount.textContent = window.MMC_FORMAT.currency(totals.grandTotal);
  }

  function validateStep(step) {
    if (step === 1) {
      const form = document.getElementById('coStep1Form');
      return window.MMC_VALIDATION.validateRequiredForm(form);
    }
    if (step === 2) {
      const form = document.getElementById('coStep2Form');
      return window.MMC_VALIDATION.validateRequiredForm(form);
    }
    if (step === 3) {
      const totals = window.MMC_CART.getTotals();
      const prescriptions = window.MMC_STORAGE.get(window.MMC_STORAGE.KEYS.PRESCRIPTIONS, []);
      if (totals.hasRxItems && prescriptions.length === 0) {
        window.mmcToast('Please upload a prescription before proceeding with Rx medicines.', 'warning');
        return false;
      }
      if (selectedPayment === 'Direct UPI' && !(window.MMC_API && window.MMC_API.paymentConfig().merchantUpiId)) {
        window.mmcToast('Direct UPI is not configured. Choose another payment method.', 'warning');
        return false;
      }
      return true;
    }
    return true;
  }

  function idempotencyKey() {
    const key = 'mmc_checkout_idem_v1';
    let value = sessionStorage.getItem(key);
    if (!value) {
      value = (window.crypto && crypto.randomUUID)
        ? crypto.randomUUID()
        : 'mmc-' + Date.now() + '-' + Math.random().toString(36).slice(2);
      sessionStorage.setItem(key, value);
    }
    return value;
  }

  async function placeOrder() {
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) return;
    if (!window.MMC_API || !window.MMC_API.isAuthenticated()) {
      window.mmcToast('Please sign in before submitting an order.', 'warning');
      setTimeout(() => { window.location.href = 'login.html'; }, 900);
      return;
    }

    const button = document.getElementById('placeOrderBtn');
    const totals = window.MMC_CART.getTotals();
    const upiRefInput = document.getElementById('upiReferenceId');
    const upiReference = (upiRefInput?.value || '').trim();
    const addresses = window.MMC_STORAGE.get(window.MMC_STORAGE.KEYS.ADDRESSES, []);
    const selectedAddressIndex = document.getElementById('coSavedAddressSelect')?.value;
    const selectedAddress = selectedAddressIndex === undefined || selectedAddressIndex === ''
      ? null
      : addresses[Number(selectedAddressIndex)];
    const prescriptionId = document.getElementById('coSelectedRxId')?.value || null;

    const payload = {
      items: totals.items.map((item) => ({ product_id: item.id, quantity: item.qty })),
      address_id: selectedAddress?.dbId || null,
      delivery_address: selectedAddress?.dbId ? null : {
        full_name: document.getElementById('coFullName').value.trim(),
        phone: document.getElementById('coPhone').value.trim(),
        email: document.getElementById('coEmail').value.trim(),
        address_line_1: document.getElementById('coStreet').value.trim(),
        city: document.getElementById('coCity').value.trim(),
        state: document.getElementById('coState').value.trim(),
        postal_code: document.getElementById('coPostal').value.trim(),
        notes: document.getElementById('coNotes').value.trim()
      },
      payment_method: selectedPayment,
      prescription_id: prescriptionId,
      upi_reference_id: selectedPayment === 'Direct UPI' ? upiReference : null,
      idempotency_key: idempotencyKey(),
      notes: document.getElementById('coNotes').value.trim()
    };

    try {
      if (button) button.disabled = true;
      const order = await window.MMC_API.createOrder(payload);

      if (selectedPayment === 'Online Payment') {
        try {
          const flow = await window.MMC_API.request('/api/payments/create-order', {
            method: 'POST', body: { order_id: order.dbId }
          });
          order.gatewayOrderId = flow.gatewayOrderId || null;
          order.gatewayKey = flow.gatewayKey || null;
          window.mmcToast('Gateway order created. Complete payment to confirm your order.', 'info');
        } catch (error) {
          window.mmcToast('Order saved, but the payment gateway is unavailable. Contact support to complete payment.', 'warning');
        }
      } else if (selectedPayment === 'Direct UPI') {
        try {
          const flow = await window.MMC_API.request('/api/payments/create-order', {
            method: 'POST', body: { order_id: order.dbId }
          });
          order.upiPaymentReference = flow.paymentReference || null;
        } catch { /* the order already recorded the submitted UTR */ }
      }

      const orders = window.MMC_STORAGE.get(window.MMC_STORAGE.KEYS.ORDERS, []);
      orders.unshift(order);
      window.MMC_STORAGE.set(window.MMC_STORAGE.KEYS.ORDERS, orders);
      window.MMC_STORAGE.set(window.MMC_STORAGE.KEYS.LAST_ORDER, order);
      sessionStorage.removeItem('mmc_checkout_idem_v1');
      window.MMC_CART.clear();
      window.location.href = 'order-confirmation.html';
    } catch (error) {
      window.mmcToast(error.message || 'Unable to place this order. Please review your cart and try again.', 'danger');
    } finally {
      if (button) button.disabled = false;
    }
  }

  function refresh() {
    if (!document.getElementById('mmcCheckoutContainer')) return;
    renderOrderSummary();
    populateSavedContext();
    renderStepUI();
  }

  function bindEvents() {
    document.querySelectorAll('[data-next-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!validateStep(currentStep)) {
          window.mmcToast('Please complete the required details in this step.', 'warning');
          return;
        }
        currentStep = Math.min(4, Number(btn.dataset.nextStep));
        renderStepUI();
        window.scrollTo({ top: 120, behavior: 'smooth' });
      });
    });

    document.querySelectorAll('[data-prev-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentStep = Math.max(1, Number(btn.dataset.prevStep));
        renderStepUI();
      });
    });

    document.querySelectorAll('.mmc-pay-option').forEach((card) => {
      card.addEventListener('click', () => {
        document.querySelectorAll('.mmc-pay-option').forEach((c) => c.classList.remove('selected'));
        card.classList.add('selected');
        selectedPayment = card.dataset.method;
        const radio = card.querySelector('input[type="radio"]');
        if (radio) radio.checked = true;

        document.getElementById('upiDetailsPanel')?.classList.toggle('d-none', selectedPayment !== 'Direct UPI');
        document.getElementById('onlineDemoPanel')?.classList.toggle('d-none', selectedPayment !== 'Online Payment');
      });
    });

    const copyUpiBtn = document.getElementById('copyUpiBtn');
    if (copyUpiBtn) {
      copyUpiBtn.addEventListener('click', () => {
        const merchant = (window.MMC_API && window.MMC_API.paymentConfig().merchantUpiId) || '';
        if (!merchant) {
          window.mmcToast('No merchant UPI ID is configured.', 'warning');
          return;
        }
        navigator.clipboard?.writeText(merchant);
        window.mmcToast('Merchant UPI ID copied.', 'info');
      });
    }

    const placeOrderBtn = document.getElementById('placeOrderBtn');
    if (placeOrderBtn) placeOrderBtn.addEventListener('click', placeOrder);

    window.addEventListener('mmc:cart-updated', refresh);
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!document.getElementById('mmcCheckoutContainer')) return;
    refresh();
    bindEvents();
  });
})();
