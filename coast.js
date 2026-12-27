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
  const languageButton = document.getElementById('btnEs');
  if (languageButton) {
    for (const button of document.querySelectorAll('.td-languages button')) {
      button.addEventListener('click', () => {
        for (const other of document.querySelectorAll('.td-languages button')) {
          other.setAttribute('aria-pressed', String(button === other));
        }
      });
    }
  }
})();
