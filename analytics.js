// Supply the site's GA4 stream ID only after disabling enhanced measurement
// for outbound URLs and form events. Request messages must stay out of GA.
(() => {
  const measurementId = '';
  if (!/^G-[A-Z0-9]+$/.test(measurementId)) return;
  const page = document.querySelector('link[rel="canonical"]')?.href || location.origin + location.pathname;
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag('js', new Date());
  gtag('config', measurementId, {
    page_location: page, page_referrer: '', allow_google_signals:false, allow_ad_personalization_signals:false
  });
  document.head.appendChild(script);
  function log(name, area, service) {
    gtag('event', name, {site_language:document.documentElement.lang, link_area:area,
      service, page_location:page, transport_type:'beacon'});
  }
  const service = document.querySelector('.trip-form')?.dataset.service || 'general';
  if (service === 'stay') log('weekly_rates_view','main',service);
  document.addEventListener('trip:metric', event => {
    if (['booking_start','weekly_estimate_complete','tour_estimate_complete','request_review'].includes(event.detail?.name))
      log(event.detail.name,'main',service);
  });
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link) return;
    const area = link.closest('.trip-review') ? 'review' : link.closest('footer') ? 'footer' :
      link.closest('.td-intro') ? 'hero' : link.closest('main') ? 'main' : 'navigation';
    if (link.protocol === 'tel:') log('phone_click',area,service);
    else if (link.protocol === 'sms:') log('sms_click',area,service);
    else if (link.origin === 'https://wa.me') log('whatsapp_click',area,service);
    else if (link.origin === 'https://calendar.app.google') log('booking_click',area,service);
    else if (link.pathname.endsWith('/tours.html')) log('tour_cta_click',area,'tour');
    else if (link.pathname.endsWith('/cruise-pickup.html')) log('cruise_pickup_click',area,'cruise');
  }, {capture:true});
})();
