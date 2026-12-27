// Set only after the owner supplies the GA4 web stream ID for Top Dog.
// With no ID, do not load a tag, create cookies or record clicks.
(() => {
  const measurementId = '';
  if (!/^G-[A-Z0-9]+$/.test(measurementId)) return;

  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag('js', new Date());
  gtag('config', measurementId, {
    page_location: document.querySelector('link[rel="canonical"]').href,
    allow_google_signals: false,
    allow_ad_personalization_signals: false
  });
  document.head.appendChild(script);

  // Count intent only. Never include the target URL, message, price or form values.
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link) return;
    let name;
    if (link.protocol === 'tel:') name = 'phone_click';
    else if (link.protocol === 'sms:') name = 'sms_click';
    else if (link.origin === 'https://wa.me') name = 'whatsapp_click';
    else if (link.origin === 'https://calendar.app.google') name = 'booking_click';
    else return;

    gtag('event', name, {
      site_language: document.documentElement.lang,
      link_area: link.closest('footer') ? 'footer' : link.closest('main') ? 'main' : 'navigation',
      transport_type: 'beacon'
    });
  }, { capture: true });
})();
