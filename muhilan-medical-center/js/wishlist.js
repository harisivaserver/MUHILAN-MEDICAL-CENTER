/**
 * MUHILAN MEDICAL CENTER — Wishlist Module (localStorage backed)
 */

(function () {
  const getKey = () => window.MMC_STORAGE.KEYS.WISHLIST;

  window.MMC_WISHLIST = {
    getIds() {
      return window.MMC_STORAGE.get(getKey(), []);
    },

    has(productId) {
      return this.getIds().includes(productId);
    },

    toggle(productId, btnEl) {
      const ids = this.getIds();
      const idx = ids.indexOf(productId);
      let added = false;

      if (idx === -1) {
        ids.push(productId);
        added = true;
        window.mmcToast('Saved to your Wishlist.', 'success');
      } else {
        ids.splice(idx, 1);
        window.mmcToast('Removed from Wishlist.', 'info');
      }

      window.MMC_STORAGE.set(getKey(), ids);
      if (window.mmcUpdateBadges) window.mmcUpdateBadges();

      if (btnEl) {
        btnEl.classList.toggle('active', added);
        const icon = btnEl.querySelector('i');
        if (icon) {
          icon.className = added ? 'bi bi-heart-fill' : 'bi bi-heart';
        }
      }

      document.querySelectorAll(`[data-wishlist-id="${productId}"]`).forEach((el) => {
        el.classList.toggle('active', added);
        const ic = el.querySelector('i');
        if (ic) ic.className = added ? 'bi bi-heart-fill' : 'bi bi-heart';
      });

      this.renderWishlistPage();
      return added;
    },

    renderWishlistPage() {
      const host = document.getElementById('mmcWishlistGrid');
      if (!host) return;

      const ids = this.getIds();
      const products = (window.MMC_PRODUCTS || []).filter((p) => ids.includes(p.id));

      if (!products.length) {
        host.innerHTML = `
          <div class="col-12">
            <div class="mmc-empty-state">
              <i class="bi bi-heart fs-1 text-danger opacity-50 d-block mb-3"></i>
              <h4 class="fw-bold mb-2">Your Wishlist is Empty</h4>
              <p class="text-muted mb-4">Save medicines and healthcare essentials here for quick access later.</p>
              <a href="shop.html" class="btn btn-mmc-primary"><i class="bi bi-bag-plus me-2"></i>Explore Catalogue</a>
            </div>
          </div>
        `;
        return;
      }

      host.innerHTML = products.map((p) => window.MMC_CATALOGUE.renderProductCard(p, 'col-sm-6 col-md-4 col-lg-3')).join('');
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    window.MMC_WISHLIST.renderWishlistPage();
  });
})();
