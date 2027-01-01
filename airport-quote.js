// All airport estimators use total passengers for the quote threshold.
(() => {
  const byId = id => document.getElementById(id);
  const tripTypes = document.querySelectorAll('input[name="tripType"]');
  const direction = byId('airportDirection');
  const area = byId('airportZone') || byId('destination');
  const people = byId('airportPeople') || byId('people');
  const children = byId('airportChildren');
  const deposit = byId('airportDeposit');
  const total = byId('estimateTotal') || byId('total');
  const note = byId('estimateNote') || byId('breakdown') || byId('details');
  const action = byId('bookEstimate');
  const money = amount => '$' + amount.toFixed(2).replace(/\.00$/, '');
  // Only select a route that the calculator explicitly offers.
  const preset = new URLSearchParams(location.search).get('route');
  if (preset) {
    const option = Array.from(area.options).find(item => item.dataset.route === preset);
    if (option) option.selected = true;
  }
  const customFrom = 4;
  const minimumFare = 40;
  const depositRate = 0.20;

  function refresh() {
    const es = document.documentElement.lang === 'es';
    const t = (en, sp) => es ? sp : en;
    const count = people.valueAsNumber;
    const free = children.valueAsNumber;
    const roundTrip = document.querySelector('input[name="tripType"]:checked').value === 'roundtrip';
    const pickup = direction.value === 'pickup';
    const selected = area.options[area.selectedIndex];
    const destination = selected.text.split(' — ')[0];
    const price = Number(area.value);
    const addressNeeded = !Number.isFinite(price) || price <= 0;
    const group = count >= customFrom;
    const validCount = Number.isSafeInteger(count) && count > 0;
    const validFree = Number.isSafeInteger(free) && free >= 0 && free <= count;
    const custom = group || addressNeeded || free === count;
    action.dataset.result = custom ? 'custom' : 'estimate';
    const canEstimate = validCount && validFree && !custom;
    // Use the full trip fare before discount. Free children count for group size only.
    const paying = count - free;
    const oneWay = canEstimate ? price * paying : 0;
    const subtotal = oneWay * (roundTrip ? 2 : 1);
    const eligible = canEstimate && subtotal >= minimumFare;
    const discount = deposit && eligible && deposit.value === 'yes';
    // Show the price in the breakdown so long place names fit on phones.
    for (const option of area.options) {
      const name = option.text.split(' — ')[0];
      if (option.label !== name) option.label = name;
    }
    const areaName = addressNeeded ? t('address to confirm', 'dirección por confirmar') : destination;
    const airport = t('STT airport', 'Aeropuerto STT');
    const from = pickup ? airport : areaName;
    const to = pickup ? areaName : airport;
    const route = from + ' → ' + to + (roundTrip ? ' → ' + from : '');
    const type = roundTrip ? t('Round trip', 'Ida y vuelta') : t('One way', 'Solo ida');
    const trip = type + ' · ' + route;
    byId('directionLabel').textContent = roundTrip ? t('First ride', 'Primer trayecto') : t('Direction', 'Dirección');
    byId('areaLabel').textContent = pickup ? t('Destination', 'Destino') : t('Pickup area', 'Zona de recogida');
    total.classList.toggle('needs-quote', !canEstimate);
    if (deposit) {
      byId('depositOptions').hidden = !eligible;
      if (!eligible) deposit.value = 'no';
      byId('depositPanel').hidden = !discount;
      if (!discount) byId('depositAirport').value = '';
    }
    let message = t('Hi Top Dog! ', '¡Hola Top Dog! ') + trip + '. ';
    if (!validCount || !validFree) {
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
      const savings = discount ? Math.round(subtotal * 100 * 0.10) / 100 : 0;
      const amount = money(subtotal - savings);
      total.textContent = amount;
      const passengers = count + (count === 1 ? t(' passenger', ' pasajero') : t(' passengers', ' pasajeros'));
      let details = type + ' · ' + passengers + '\n' + route + '\n' +
        paying + ' × ' + money(price) +
        (free ? ' + ' + free + t(' under 7 free', ' menores de 7 gratis') : '');
      if (roundTrip) details += ' = ' + money(oneWay) + t(' each way', ' por trayecto');
      if (discount) {
        const discountedCents = Math.round((subtotal - savings) * 100);
        const depositCents = Math.round(subtotal * 100 * depositRate);
        const depositAmount = depositCents / 100;
        const balance = money((discountedCents - depositCents) / 100);
        details += (roundTrip ? t('\nRound trip ', '\nIda y vuelta ') : ' = ') + money(subtotal) +
          t('\nYou save 10% (', '\nAhorro del 10% (') + money(savings) + ')' +
          t('\nDiscounted total ', '\nTotal con descuento ') + amount +
          t('\n20% deposit after confirmation ', '\nDepósito del 20% tras la confirmación ') + money(depositAmount) +
          t('\nBalance after deposit ', '\nSaldo después del depósito ') + balance;
        message += t('I’d like the 20% deposit option. Estimated total after 10% off: ',
                     'Me interesa el depósito del 20%. Total estimado con el 10% de descuento: ') +
          amount + t('. Deposit: ', '. Depósito: ') + money(depositAmount) + t('. Balance after deposit: ', '. Saldo después del depósito: ') + balance + '. ';
      } else {
        if (deposit) {
          details += eligible
            ? t('\nNo deposit selected. ', '\nSin depósito seleccionado. ')
            : t('\nNo deposit or discount on fares under $40. ', '\nLas tarifas menores de $40 no llevan depósito ni descuento. ');
          details += t('$0 due now. Balance ', 'Nada que pagar ahora. Saldo ') + amount + '.';
        }
        message += t('Estimate: ', 'Estimado: ') + amount + '. ';
      }
      note.textContent = details;
    }
    if (roundTrip) message += t('First ride date/time:   Return date/time:   ', 'Fecha/hora de ida:   Fecha/hora de regreso:   ');
    else message += t('Date/time:   ', 'Fecha/hora:   ');
    message += t('Flight:   Bags:   Exact address: ', 'Vuelo:   Maletas:   Dirección exacta: ');
    action.hidden = false;
    action.textContent = custom ? t('Text for a custom quote', 'Pedir cotización por SMS') : t('Text this trip for a quote', 'Consultar viaje por SMS');
    action.href = 'sms:+17867199870?body=' + encodeURIComponent(message);
  }
  for (const control of [...tripTypes, area, people, children, direction, deposit].filter(Boolean)) {
    control.addEventListener('input', refresh);
    control.addEventListener('change', refresh);
  }
  byId('calculateRate').addEventListener('click', refresh);
  window.addEventListener('pageshow', refresh);
  refresh();
})();
