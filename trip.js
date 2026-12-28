// Rates are read from the visible comparison so the display and calculation agree.
function driverQuote(rows, guests, kids, first, last, full) {
  const days = full ? 1 + (last - first) / 86400000 : 1;
  if (!Number.isFinite(first) || !Number.isInteger(days) || days < 1 ||
      !Number.isInteger(guests) || guests < 1 || guests > 6 ||
      !Number.isInteger(kids) || kids < 0 || kids > guests) return null;
  if (kids || guests === 1) return {days};
  const row = rows[Math.min(guests, 5) - 2].dataset;
  const total = days * Number(full ? row.stay : row.daily);
  return {days, total, each: total / guests, saved: days * Number(row.daily) - total};
}

if (typeof document !== 'undefined') (() => {
  const form = document.querySelector('.trip-form');
  if (!form) return;
  const service = form.dataset.service;
  const id = key => document.getElementById(key);
  const field = key => id('trip-' + key);
  const t = (en, es) => document.documentElement.lang === 'es' ? es : en;
  const money = n => '$' + n.toFixed(2).replace(/\.00$/, '');
  const review = form.querySelector('.trip-review');
  const result = form.querySelector('output');
  const send = review.querySelectorAll('a');
  const source = id('bookLocal') || id('bookEstimate');
  const rows = document.querySelectorAll('.trip-rates article');
  const today = new Intl.DateTimeFormat('sv-SE', {timeZone:'America/St_Thomas'}).format(new Date());
  (field('date') || field('start')).min = today;
  let route;
  function selectRoute(link) {
    route = link;
    id('tourHours').value = link.dataset.hours;
    id('tourHours').dispatchEvent(new Event('input', {bubbles:true}));
  }
  if (service === 'tour') {
    const selected = new URLSearchParams(location.search).get('route');
    for (const link of document.querySelectorAll('[data-route]')) {
      if (link.dataset.route === selected) selectRoute(link);
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        selectRoute(link);
        location.hash = 'tour-price';
        id('tourGuests').focus({preventScroll:true});
      });
    }
  }
  function visible(control, show) {
    control.disabled = !show;
    control.parentElement.hidden = !show;
  }
  function refresh() {
    review.hidden = true;
    review.querySelector('pre').textContent = '';
    for (const a of send) a.removeAttribute('href');
    result.textContent = '';
    if (service === 'stay') {
      const full = field('plan').value === 'stay';
      const end = field('end');
      visible(end, full);
      visible(field('grocery'), full);
      end.min = field('start').value || today;
      field('kids').max = field('guests').value || '6';
      const quote = driverQuote(rows, field('guests').valueAsNumber, field('kids').valueAsNumber,
        field('start').valueAsNumber, end.valueAsNumber, full);
      if (!quote || !field('start').validity.valid) return false;
      const {days, total, each, saved} = quote;
      result.textContent = t('Service days: ','Días de servicio: ') + days + ' · ' + (total ?
        t('Group estimate ','Total estimado ') + money(total) + ' · ' + money(each) +
        t(' per person · Savings ',' por persona · Ahorro ') + money(saved) :
        t('Request a custom quote','Solicite una cotización'));
      return true;
    }
    if (service === 'tour') {
      if (id('tourTotal').dataset.valid !== 'true') return false;
      result.textContent = (route ? route.closest('article').querySelector('h3').textContent + ' · ' : '') +
        t('Guests: ','Personas: ') + id('tourGuests').value + t(' · Under 7: ',' · Menores de 7: ') +
        id('tourChildren').value + '\n' + id('tourDetail').textContent + ' · ' + id('tourTotal').textContent;
    }
    if (source) {
      if (field('return')) {
        const round = document.querySelector('input[name="tripType"]:checked')?.value === 'roundtrip';
        visible(field('return'), round);
        field('return').required = round;
        field('return').min = field('date').value && field('time').value ?
          field('date').value + 'T' + field('time').value : '';
      }
      if (source.hidden || !source.hasAttribute('href')) return false;
      const body = new URL(source.href).searchParams.get('body') || '';
      result.textContent = body.split(/First ride date\/time:|Return date\/time:|Date\/time:|Fecha\/hora|Date and time:|Fecha y hora:/)[0].trim();
      if (!result.textContent) return false;
    }
    return true;
  }
  const names = {stay:['Driver request','Solicitud de transporte'],tour:['Private tour','Excursión privada'],
    cruise:['Cruise pickup','Recogida en el puerto'],airport:['Airport ride','Traslado al aeropuerto'],local:['Local ride','Viaje local']};
  function track(name) {
    document.dispatchEvent(new CustomEvent('trip:metric', {detail:{name,service}}));
  }
  let started = false;
  let estimated = false;
  document.addEventListener('input', event => {
    if (!event.target.closest('.trip-form,#tourInputs,#localFare,#estimate,main input,main select')) return;
    const valid = refresh();
    if (!started) { track('booking_start'); started = true; }
    if (!estimated && valid && (service === 'tour' || service === 'stay')) {
      track(service === 'tour' ? 'tour_estimate_complete' : 'weekly_estimate_complete');
      estimated = true;
    }
  });
  for (const name of ['change','topdog:language']) document.addEventListener(name, refresh);
  window.addEventListener('pageshow', refresh);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!refresh()) {
      result.textContent = t('Please check the calculator entries above.','Revise los datos de la calculadora.');
      return;
    }
    const parts = [t(...names[service]),result.textContent];
    for (const input of form.querySelectorAll('input,select')) {
      if (input.disabled || !input.value.trim()) continue;
      const value = input.tagName === 'SELECT' ? input.selectedOptions[0].textContent : input.value.trim();
      parts.push(input.parentElement.querySelector('span').textContent + ': ' + value);
    }
    const text = parts.filter(Boolean).join('\n');
    review.querySelector('pre').textContent = text;
    const body = encodeURIComponent(text);
    send[0].href = 'https://wa.me/17867199870?text=' + body;
    send[1].href = 'sms:+17867199870?body=' + body;
    review.hidden = false;
    review.querySelector('pre').tabIndex = -1;
    review.querySelector('pre').focus();
    track('request_review');
  });
  refresh();
  form.hidden = false;
})();
if (typeof module !== 'undefined') module.exports = driverQuote;
