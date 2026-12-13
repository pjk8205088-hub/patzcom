(() => {
  const key = 'patzcom-language';
  const getLang = () => localStorage.getItem(key) || (navigator.language?.toLowerCase().startsWith('ko') ? 'ko' : 'en');
  function apply() {
    const lang = getLang();
    const ko = lang === 'ko';
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-en][data-ko]').forEach((node) => {
      const next = node.getAttribute(ko ? 'data-ko' : 'data-en');
      if(node.textContent !== next) node.textContent = next;
    });
    document.title = ko ? '쇼핑몰 정책 | PATZCOM' : 'Store Policies | PATZCOM';
    document.querySelectorAll('.policy-nav a').forEach((node) => node.setAttribute('aria-label', node.textContent.trim()));
    document.querySelectorAll('.ftr h4').forEach((node) => {
      if (node.textContent.trim() === 'Seller information' || node.textContent.trim() === '판매자 정보') node.textContent = ko ? '사업자 정보' : 'Seller information';
    });
  }
  window.addEventListener('storage', (event) => { if (event.key === key) apply(); });
  window.addEventListener('patzcom:language-change', apply);
  apply();
})();
