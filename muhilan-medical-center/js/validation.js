/**
 * MUHILAN MEDICAL CENTER — Frontend Form Validation Utilities
 */

(function () {
  window.MMC_VALIDATION = {
    isValidEmail(email) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
    },
    isValidPhone(phone) {
      const digits = String(phone || '').replace(/\D/g, '');
      return digits.length >= 8 && digits.length <= 15;
    },
    setFeedback(inputEl, isValid, message = '') {
      if (!inputEl) return;
      inputEl.classList.remove('is-valid', 'is-invalid');
      inputEl.classList.add(isValid ? 'is-valid' : 'is-invalid');
      const feedback = inputEl.parentElement?.querySelector('.invalid-feedback');
      if (feedback && message) feedback.textContent = message;
    },
    validateRequiredForm(formEl) {
      let valid = true;
      formEl.querySelectorAll('[required]').forEach((el) => {
        const val = (el.value || '').trim();
        let fieldOk = val.length > 0;
        if (fieldOk && el.type === 'email') fieldOk = this.isValidEmail(val);
        if (fieldOk && el.dataset.validate === 'phone') fieldOk = this.isValidPhone(val);
        if (fieldOk && el.minLength > 0) fieldOk = val.length >= el.minLength;
        this.setFeedback(el, fieldOk);
        if (!fieldOk) valid = false;
      });
      return valid;
    }
  };
})();
