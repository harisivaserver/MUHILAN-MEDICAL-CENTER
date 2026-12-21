/**
 * MUHILAN MEDICAL CENTER — Search, Filter, Sort & Product Card Renderer
 */

(function () {
  function getRxBadgeHtml(p) {
    if (p.rxStatus === 'RESTRICTED') {
      return '<span class="mmc-badge mmc-badge-restricted"><i class="bi bi-exclamation-octagon-fill"></i> Restricted / Hospital</span>';
    }
    if (p.rxStatus === 'RX') {
      return '<span class="mmc-badge mmc-badge-rx"><i class="bi bi-file-medical"></i> Rx Required</span>';
    }
    return '<span class="mmc-badge mmc-badge-otc"><i class="bi bi-check-circle-fill"></i> OTC</span>';
  }

  function getStockClass(availability) {
    if (availability === 'In Stock') return 'mmc-stock-in';
    if (availability === 'Limited Stock') return 'mmc-stock-low';
    return 'mmc-stock-out';
  }

  window.MMC_CATALOGUE = {
    renderProductCard(p, wrapperClass = 'col-sm-6 col-md-4 col-xl-3') {
      const inWish = window.MMC_WISHLIST && window.MMC_WISHLIST.has(p.id);
      const esc = window.MMC_FORMAT.escapeHtml;
      const actionBtn = p.restricted
        ? `<a href="upload-prescription.html?medicine=${encodeURIComponent(p.name)}" class="btn btn-sm btn-outline-danger fw-semibold"><i class="bi bi-shield-lock me-1"></i>Verify Rx</a>`
        : `<button type="button" class="btn btn-sm btn-mmc-primary" onclick="window.MMC_CART.addItem('${p.id}', 1)"><i class="bi bi-cart-plus me-1"></i>Add to Cart</button>`;

      return `
        <div class="${wrapperClass}">
          <div class="mmc-product-card">
            <div class="mmc-product-img-box">
              <div class="mmc-product-badges">
                ${getRxBadgeHtml(p)}
                ${p.discountPct > 0 ? `<span class="mmc-badge mmc-badge-discount">-${p.discountPct}%</span>` : ''}
              </div>
              <button type="button" class="mmc-wishlist-toggle ${inWish ? 'active' : ''}" data-wishlist-id="${p.id}" onclick="window.MMC_WISHLIST.toggle('${p.id}', this)" title="Add to Wishlist" aria-label="Toggle wishlist">
                <i class="bi ${inWish ? 'bi-heart-fill' : 'bi-heart'}"></i>
              </button>
              <a href="product-details.html?id=${encodeURIComponent(p.id)}" class="w-100 h-100 d-block">
                <img src="${p.image}" alt="${esc(p.name)}" loading="lazy">
              </a>
            </div>
            <div class="mmc-product-body">
              <div class="mmc-product-cat">${esc(p.categoryName)}</div>
              <h3 class="mmc-product-title">
                <a href="product-details.html?id=${encodeURIComponent(p.id)}">${esc(p.name)}</a>
              </h3>
              <div class="mmc-product-meta">${esc(p.brandName)} • ${esc(p.genericName)}</div>
              <div class="mmc-product-specs">
                <span class="mmc-spec-chip">${esc(p.strength)}</span>
                <span class="mmc-spec-chip">${esc(p.packSize)}</span>
                <span class="mmc-spec-chip">${esc(p.dosageForm)}</span>
              </div>
              <div class="mmc-product-price-row">
                <div>
                  <span class="mmc-price-current">${window.MMC_FORMAT.currency(p.price)}</span>
                  ${p.mrp > p.price ? `<span class="mmc-price-old">${window.MMC_FORMAT.currency(p.mrp)}</span>` : ''}
                </div>
                <span class="mmc-stock-status ${getStockClass(p.availability)}">${esc(p.availability)}</span>
              </div>
              <div class="mmc-product-actions">
                ${actionBtn}
                <a href="product-details.html?id=${encodeURIComponent(p.id)}" class="btn btn-sm btn-outline-secondary" title="View Details">Details</a>
              </div>
            </div>
          </div>
        </div>
      `;
    },

    initShopPage() {
      const grid = document.getElementById('mmcShopGrid');
      if (!grid || !window.MMC_PRODUCTS) return;

      const params = new URLSearchParams(window.location.search);
      const searchInput = document.getElementById('shopSearchInput');
      const catSelect = document.getElementById('filterCategory');
      const typeSelect = document.getElementById('filterShopType');
      const conditionSelect = document.getElementById('filterCondition');
      const brandSelect = document.getElementById('filterBrand');
      const dosageSelect = document.getElementById('filterDosage');
      const rxSelect = document.getElementById('filterRx');
      const availSelect = document.getElementById('filterAvailability');
      const priceRange = document.getElementById('filterMaxPrice');
      const priceLabel = document.getElementById('filterMaxPriceLabel');
      const sortSelect = document.getElementById('shopSortSelect');
      const resultCountEl = document.getElementById('shopResultCount');
      const resetBtn = document.getElementById('resetFiltersBtn');

      // Populate dynamic select options
      if (catSelect) {
        window.MMC_CATEGORIES.forEach((c) => {
          catSelect.insertAdjacentHTML('beforeend', `<option value="${c.id}">${window.MMC_FORMAT.escapeHtml(c.name)}</option>`);
        });
      }
      if (typeSelect) {
        window.MMC_SHOP_TYPES.forEach((t) => {
          typeSelect.insertAdjacentHTML('beforeend', `<option value="${t.name}">${window.MMC_FORMAT.escapeHtml(t.name)}</option>`);
        });
      }
      if (conditionSelect) {
        const conditions = [...new Set(window.MMC_PRODUCTS.map((p) => p.condition))].sort();
        conditions.forEach((c) => {
          conditionSelect.insertAdjacentHTML('beforeend', `<option value="${c}">${window.MMC_FORMAT.escapeHtml(c)}</option>`);
        });
      }
      if (brandSelect) {
        const brands = [...new Set(window.MMC_PRODUCTS.map((p) => p.brandName))].sort();
        brands.forEach((b) => {
          brandSelect.insertAdjacentHTML('beforeend', `<option value="${b}">${window.MMC_FORMAT.escapeHtml(b)}</option>`);
        });
      }
      if (dosageSelect) {
        const forms = [...new Set(window.MMC_PRODUCTS.map((p) => p.dosageForm))].sort();
        forms.forEach((f) => {
          dosageSelect.insertAdjacentHTML('beforeend', `<option value="${f}">${window.MMC_FORMAT.escapeHtml(f)}</option>`);
        });
      }

      // Apply URL query parameters
      if (params.get('q') && searchInput) searchInput.value = params.get('q');
      if (params.get('category') && catSelect) catSelect.value = params.get('category');
      if (params.get('type') && typeSelect) typeSelect.value = params.get('type');
      if (params.get('condition') && conditionSelect) conditionSelect.value = params.get('condition');
      if (params.get('rx') && rxSelect) rxSelect.value = params.get('rx');

      const applyFilters = () => {
        const q = (searchInput?.value || '').trim().toLowerCase();
        const cat = catSelect?.value || '';
        const sType = typeSelect?.value || '';
        const cond = conditionSelect?.value || '';
        const brand = brandSelect?.value || '';
        const dosage = dosageSelect?.value || '';
        const rx = rxSelect?.value || '';
        const avail = availSelect?.value || '';
        const maxPrice = Number(priceRange?.value || 5500);
        const sort = sortSelect?.value || 'popularity';

        if (priceLabel) priceLabel.textContent = `Up to ₹${maxPrice.toLocaleString('en-IN')}`;

        let filtered = window.MMC_PRODUCTS.filter((p) => {
          if (q) {
            const hay = `${p.name} ${p.genericName} ${p.brandName} ${p.categoryName} ${p.condition} ${p.dosageForm}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          if (cat && p.categoryId !== cat) return false;
          if (sType && p.shopType !== sType) return false;
          if (cond && p.condition !== cond) return false;
          if (brand && p.brandName !== brand) return false;
          if (dosage && p.dosageForm !== dosage) return false;
          if (rx && p.rxStatus !== rx) return false;
          if (avail && p.availability !== avail) return false;
          if (p.price > maxPrice) return false;
          return true;
        });

        if (sort === 'price-asc') filtered.sort((a, b) => a.price - b.price);
        else if (sort === 'price-desc') filtered.sort((a, b) => b.price - a.price);
        else if (sort === 'name-asc') filtered.sort((a, b) => a.name.localeCompare(b.name));
        else filtered.sort((a, b) => b.popularity - a.popularity);

        if (resultCountEl) {
          resultCountEl.textContent = `Showing ${filtered.length} of ${window.MMC_PRODUCTS.length} items`;
        }

        if (!filtered.length) {
          grid.innerHTML = `
            <div class="col-12">
              <div class="mmc-empty-state">
                <i class="bi bi-search fs-1 text-primary opacity-50 d-block mb-2"></i>
                <h5 class="fw-bold">No matching medicines found</h5>
                <p class="text-muted small mb-3">Try clearing one or more filters or searching by generic molecule name.</p>
                <button type="button" class="btn btn-mmc-primary btn-sm" id="inlineResetBtn">Reset All Filters</button>
              </div>
            </div>
          `;
          const inlineBtn = document.getElementById('inlineResetBtn');
          if (inlineBtn) inlineBtn.addEventListener('click', resetAll);
          return;
        }

        grid.innerHTML = filtered.map((p) => this.renderProductCard(p, 'col-sm-6 col-xl-4')).join('');
      };

      const resetAll = () => {
        if (searchInput) searchInput.value = '';
        [catSelect, typeSelect, conditionSelect, brandSelect, dosageSelect, rxSelect, availSelect].forEach((el) => {
          if (el) el.value = '';
        });
        if (priceRange) priceRange.value = 5500;
        if (sortSelect) sortSelect.value = 'popularity';
        applyFilters();
      };

      [searchInput, catSelect, typeSelect, conditionSelect, brandSelect, dosageSelect, rxSelect, availSelect, priceRange, sortSelect]
        .filter(Boolean)
        .forEach((el) => {
          el.addEventListener('input', applyFilters);
          el.addEventListener('change', applyFilters);
        });

      if (resetBtn) resetBtn.addEventListener('click', resetAll);

      applyFilters();
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    window.MMC_CATALOGUE.initShopPage();
  });
})();
