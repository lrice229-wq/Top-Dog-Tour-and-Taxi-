// Count visits and contact intent without including entered booking details.
(() => {
  const measurementId = 'G-EBSKGTXBS2';
  const siteOrigin = 'https://topdogtourandtaxi.com';
  if (location.origin !== siteOrigin) return;

  // Canonicals are site-authored, and do not contain a visitor's query or hash.
  const canonical = document.querySelector('link[rel="canonical"]');
  let pageLocation;
  try {
    const url = new URL(canonical && canonical.href);
    if (url.origin !== siteOrigin || !/^\/(?:[a-z0-9-]+\.html)?$/.test(url.pathname)) return;
    pageLocation = siteOrigin + url.pathname;
  } catch (_) {
    return;
  }

  // A previous site's URL may contain private text. Keep only the origin.
  let pageReferrer = '';
  try {
    const referrer = new URL(document.referrer);
    if (referrer.protocol === 'https:' || referrer.protocol === 'http:') {
      pageReferrer = referrer.origin + '/';
    }
  } catch (_) { /* direct visit */ }

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag('js', new Date());
  gtag('set', {
    page_location: pageLocation,
    page_referrer: pageReferrer,
    allow_google_signals: false,
    allow_ad_personalization_signals: false
  });
  gtag('config', measurementId, {
    page_location: pageLocation,
    page_referrer: pageReferrer,
    allow_google_signals: false,
    allow_ad_personalization_signals: false
  });

  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
  document.head.appendChild(script);

  const record = (name, area) => gtag('event', name, {
    send_to: measurementId,
    page_location: pageLocation,
    page_referrer: pageReferrer,
    site_language: document.documentElement.lang === 'es' ? 'es' : 'en',
    link_area: area,
    transport_type: 'beacon'
  });
  document.addEventListener('click', event => {
    const target = event.target;
    const link = target && target.closest && target.closest('a[href]');
    if (!link) return;
    const area = link.closest('footer') ? 'footer' : link.closest('main') ? 'main' : 'navigation';
    let eventName;
    if (link.protocol === 'tel:') eventName = 'phone_click';
    else if (link.protocol === 'sms:') eventName = 'sms_click';
    else if (link.protocol === 'mailto:') eventName = 'email_click';
    else if (link.origin === 'https://wa.me') eventName = 'whatsapp_click';
    else if (link.origin === siteOrigin && link.pathname === '/request.html') eventName = 'request_click';
    else if (link.origin === 'https://calendar.app.google') eventName = 'calendar_click';
    if (eventName) record(eventName, area);
  }, { capture: true });
  document.addEventListener('submit', event => {
    if (event.target && event.target.id === 'rideForm') record('request_review', 'main');
  }, { capture: true });
})();
