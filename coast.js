// Navigation is usable without JavaScript. Close the disclosure on Escape or an outside click.
(() => {
  const menus = [...document.querySelectorAll('.td-top details')];
  for (const menu of menus) {
    menu.addEventListener('toggle', () => {
      if (menu.open) for (const item of menus) if (item !== menu) item.open = false;
    });
  }
  document.addEventListener('click', event => {
    for (const menu of menus) {
      if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false;
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    for (const menu of menus) if (menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  const album = document.querySelector('.td-album');
  if (album) {
    const images = [...album.querySelectorAll('figure')];
    const status = album.querySelector('[role="status"]');
    let index = 0;
    for (const button of album.querySelectorAll('button')) {
      button.addEventListener('click', () => {
        images[index].hidden = true;
        index = (index + Number(button.dataset.step) + images.length) % images.length;
        images[index].hidden = false;
        status.textContent = (index + 1) + ' / ' + images.length + ' · ' + images[index].querySelector('img').alt;
      });
    }
    album.querySelector('.td-photo-nav').hidden = false;
  }
  // Keep the selected language on internal navigation and support shareable ?lang=es links.
  const languageButtons = document.querySelectorAll('.td-languages button');
  const pageTitle = document.title;
  const text = document.querySelectorAll('[data-en][data-es]');
  const attributes = [];
  for (const attribute of ['alt', 'aria-label', 'href']) {
    for (const element of document.querySelectorAll('[data-' + attribute + '-es]')) {
      attributes.push({
        element, attribute,
        en: element.getAttribute(attribute),
        es: element.getAttribute('data-' + attribute + '-es')
      });
    }
  }

  function applyLanguage(lang) {
    document.documentElement.lang = lang;
    document.title = lang === 'es' ? document.querySelector('title').dataset.es : pageTitle;
    for (const button of languageButtons) {
      button.classList.toggle('active', button.lang === lang);
      button.setAttribute('aria-pressed', String(button.lang === lang));
    }
    for (const element of text) element.textContent = element.dataset[lang];
    for (const item of attributes) item.element.setAttribute(item.attribute, item[lang]);
    for (const form of document.querySelectorAll('#airportDirection, #localFare')) {
      form.dispatchEvent(new Event('change'));
    }
    document.dispatchEvent(new Event('topdog:language'));
  }

  function storedLanguage() {
    try { return localStorage.getItem('topdog-language'); } catch { return null; }
  }
  function remember(lang) {
    try { localStorage.setItem('topdog-language', lang); } catch { /* Private storage may be disabled. */ }
  }
  for (const button of languageButtons) {
    button.addEventListener('click', () => {
      applyLanguage(button.lang);
      remember(button.lang);
      const url = new URL(location.href);
      if (url.searchParams.has('lang')) {
        url.searchParams.set('lang', button.lang);
        history.replaceState(history.state, '', url);
      }
    });
  }
  const requested = new URLSearchParams(location.search).get('lang');
  if (requested === 'en' || requested === 'es') {
    remember(requested);
    applyLanguage(requested);
  } else if (storedLanguage() === 'es') {
    applyLanguage('es');
  }
  window.addEventListener('pageshow', event => {
    const preferred = storedLanguage();
    if (event.persisted && (preferred === 'en' || preferred === 'es')) applyLanguage(preferred);
  });
})();
