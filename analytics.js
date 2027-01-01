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

  // Only constant labels and coarse journey stages enter this event stream.
  // Direct receipts are counted separately from contact clicks. Approvals stay private.
  const record = (name, area, details = {}) => gtag('event', name, {
    send_to: measurementId,
    page_location: pageLocation,
    page_referrer: pageReferrer,
    site_language: document.documentElement.lang === 'es' ? 'es' : 'en',
    link_area: area,
    transport_type: 'beacon',
    ...details
  });
  const form = document.getElementById?.('rideForm');
  const flow = form?.dataset.mode === 'quick' ? 'quick_quote' : 'request';
  let started = false;
  let reviewed = false;
  let contacted = false;
  let reportedExit = false;
  if (form) {
    function start(event) {
      if (!event.isTrusted || !event.target.matches('input,select')) return;
      if (!started) record(flow + '_start', 'main');
      started = true;
    }
    form.addEventListener('input', start);
    form.addEventListener('change', start);
    form.addEventListener('topdog:reviewed', () => {
      if (!reviewed) record(flow + '_review', 'main');
      reviewed = true;
    });
    form.addEventListener('topdog:received', () => {
      contacted = true;
      record('request_received', 'main');
    });
    form.addEventListener('topdog:text', () => {
      contacted = true;
      record('sms_click','main');
      record('request_contact','main',{contact_method:'sms'});
    });
    window.addEventListener('pagehide', () => {
      if (!started || contacted || reportedExit) return;
      reportedExit = true;
      record(flow + '_abandon', 'main', {last_step: reviewed ? 'review' : 'details'});
    });
  }

  // Record deliberate calculator use, ignoring default values, translation and page restores.
  const airportInputs = ['airportDirection','airportZone','destination','airportPeople','people','airportChildren','airportDeposit'];
  const localInputs = ['pickupZone','dropZone','localPeople','localChildren'];
  let lastResult = '';
  function fare(tool) {
    let result = 'estimate';
    if (tool === 'airport' || tool === 'local') {
      const action = document.getElementById(tool === 'airport' ? 'bookEstimate' : 'bookLocal');
      if (!action || action.hidden) return;
      if (action.dataset.result === 'custom') result = 'custom_quote';
    } else if (tool === 'tour' && !document.getElementById('tourTotal')?.textContent.startsWith('$')) return;
    // Only compare rendered estimates locally. Do not pass routes, prices or input values to GA.
    const display = document.getElementById('estimateNote') || document.getElementById('details') ||
      document.getElementById('breakdown') || document.getElementById('tourDetail');
    const key = tool + ':' + result + ':' + (display?.textContent || '');
    if (lastResult === key) return;
    lastResult = key;
    record(result === 'estimate' ? 'fare_calculate' : 'fare_custom_quote', 'main', {calculator: tool});
  }
  document.addEventListener('change', event => {
    if (!event.isTrusted) return;
    const input = event.target;
    if (airportInputs.includes(input.id) || input.name === 'tripType') fare('airport');
    else if (localInputs.includes(input.id)) fare('local');
    else if (input.closest('#tourInputs')) fare('tour');
    else if (['grocerySize','storeChoice'].includes(input.id) &&
      /^\$[1-9]/.test(document.getElementById('total')?.textContent || '')) fare('grocery');
  });

  document.addEventListener('click', event => {
    const target = event.target;
    if (event.isTrusted && target.id === 'calculateRate') fare('airport');
    if (event.isTrusted && target.id === 'calculateGrocery') fare('grocery');
    if (form && target.id === 'whatsapp' && reviewed) {
      contacted = true;
      record('whatsapp_click','main');
      record(flow + '_contact','main',{contact_method:'whatsapp'});
      return;
    }
    if (form && target.id === 'copy') {
      contacted = true;
      record(flow + '_copy','main');
    }
    const link = target && target.closest && target.closest('a[href]');
    if (!link) return;
    const area = link.closest('footer') ? 'footer' : link.closest('main') ? 'main' : 'navigation';
    let eventName;
    if (link.protocol === 'tel:') eventName = 'phone_click';
    else if (link.protocol === 'sms:') eventName = 'sms_click';
    else if (link.protocol === 'mailto:') eventName = 'email_click';
    else if (link.origin === 'https://wa.me') eventName = 'whatsapp_click';
    else if (link.origin === siteOrigin && link.pathname === '/request.html') {
      eventName = link.search && new URL(link.href).searchParams.get('quote') === 'quick'
        ? 'quick_quote_click' : 'request_click';
    } else if (link.origin === 'https://calendar.app.google') eventName = 'calendar_click';
    if (!eventName) return;
    record(eventName, area);
    if (form && ['phone_click','sms_click','email_click','whatsapp_click'].includes(eventName)) {
      contacted = true;
      if (reviewed && link.closest('#send')) record(flow + '_contact',area,{contact_method:eventName.split('_')[0]});
    }
  });
  document.addEventListener('submit', event => {
    if (event.target.id === 'localFare' && event.isTrusted) fare('local');
    // Also support a cached pre-update request page that has no review event.
    if (event.target.id === 'rideForm' && !event.target.dataset?.mode) record('request_review', 'main');
  });
})();
