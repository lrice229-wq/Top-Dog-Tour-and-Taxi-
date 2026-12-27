// All airport estimators use total passengers for the quote threshold.
(() => {
  const byId = id => document.getElementById(id);
  const direction = byId('airportDirection');
  const area = byId('airportZone') || byId('destination');
  const people = byId('airportPeople') || byId('people');
  const children = byId('airportChildren');
  const deposit = byId('airportDeposit');
  const total = byId('estimateTotal') || byId('total');
  const note = byId('estimateNote') || byId('breakdown') || byId('details');
  const action = byId('bookEstimate');
  const money = amount => '$' + amount.toFixed(2).replace(/\.00$/, '');
  const customFrom = 4;

  function refresh() {
    const es = document.documentElement.lang === 'es';
    const t = (en, sp) => es ? sp : en;
    const count = people.valueAsNumber;
    const free = children.valueAsNumber;
    const pickup = direction.value === 'pickup';
    const selected = area.options[area.selectedIndex];
    const destination = selected.text.split(' — ')[0];
    const price = Number(area.value);
    const addressNeeded = !Number.isFinite(price) || price <= 0;
    const group = count >= customFrom;
    const validCount = Number.isSafeInteger(count) && count > 0;
    const validFree = Number.isSafeInteger(free) && free >= 0 && free <= count;
    // Red Hook has a confirmed return fare. Other drop-offs need an individual quote.
    const byRequest = group || (!pickup && destination !== 'Red Hook');
    const custom = byRequest || addressNeeded || free === count;
    const canEstimate = validCount && validFree && !custom;
    // Keep the route selection, but remove price labels when no fixed rate applies.
    for (const option of area.options) {
      const name = option.text.split(' — ')[0];
      const label = group ? name : (!pickup && name !== 'Red Hook')
        ? name + t(' — by request', ' — por consulta') : option.text;
      if (option.label !== label) option.label = label;
    }
    const areaName = addressNeeded ? t('address to confirm', 'dirección por confirmar') : destination;
    const trip = pickup ? t('STT pickup to ', 'Recogida en STT hacia ') + areaName
                        : t('STT drop-off from ', 'Traslado a STT desde ') + areaName;
    byId('areaLabel').textContent = pickup ? t('Destination', 'Destino') : t('Pickup area', 'Zona de recogida');
    total.classList.toggle('needs-quote', !canEstimate);
    if (deposit) {
      byId('depositOptions').hidden = !canEstimate;
      byId('depositPanel').hidden = !canEstimate;
      if (!canEstimate) {
        deposit.value = 'no';
        byId('depositAirport').value = '';
      }
    }
    let message = t('Hi Top Dog! ', '¡Hola Top Dog! ') + trip + '. ';
    if (!validCount || (!validFree && !group)) {
      total.textContent = t('Check group size', 'Revise el grupo');
      note.textContent = !validCount
        ? t('Enter the total number of passengers, including children.', 'Indique el número total de pasajeros, incluidos los niños.')
        : t('Enter a whole number of children from 0 to the group size.', 'Indique cuántos niños hay, desde 0 hasta el total de pasajeros.');
      action.hidden = true;
      action.removeAttribute('href');
      return;
    }
    message += count + (count === 1 ? t(' passenger', ' pasajero') : t(' passengers', ' pasajeros'));
    if (validFree && free) message += t(', including ', ', incluidos ') + free + t(' under 7', ' menores de 7 años');
    message += '. ';
    if (custom) {
      total.textContent = t('Custom quote', 'Cotización personalizada');
      note.textContent = trip + ' · ' + count + (count === 1 ? t(' passenger. ', ' pasajero. ') : t(' passengers. ', ' pasajeros. ')) +
        (group ? t('Groups of 4 or more need a custom quote for airport pickups and drop-offs.', 'Los grupos de 4 o más necesitan una cotización personalizada para traslados desde o hacia el aeropuerto.')
               : t('Text us your trip details for a quote.', 'Envíenos los detalles de su viaje para una cotización.'));
      message += t('Please send a custom quote. ', 'Solicito una cotización personalizada. ');
    } else {
      const paying = count - free;
      const discount = deposit && deposit.value === 'yes';
      const subtotal = price * paying;
      const amount = money(discount ? subtotal * 0.9 : subtotal);
      total.textContent = amount;
      note.textContent = trip + ' · ' + paying + ' × ' + money(price) +
        (free ? ' + ' + free + t(' under 7 free', ' menores de 7 gratis') : '') +
        (discount ? ' = ' + money(subtotal) + t(' before 10% off', ' antes del 10% de descuento') : '');
      message += t('Estimate: ', 'Estimado: ') + amount + (discount ? t(' with 10% deposit discount', ' con descuento del 10% por depósito') : '') + '. ';
    }
    message += t('Date/time:   Flight:   Bags:   Exact address: ', 'Fecha/hora:   Vuelo:   Maletas:   Dirección exacta: ');
    action.hidden = false;
    action.textContent = custom ? t('Text for a custom quote', 'Pedir cotización por SMS') : t('Text this trip for a quote', 'Consultar viaje por SMS');
    action.href = 'sms:+17867199870?body=' + encodeURIComponent(message);
  }
  for (const control of [area, people, children, direction, deposit].filter(Boolean)) {
    control.addEventListener('input', refresh);
    control.addEventListener('change', refresh);
  }
  byId('calculateRate').addEventListener('click', refresh);
  window.addEventListener('pageshow', refresh);
  refresh();
})();
