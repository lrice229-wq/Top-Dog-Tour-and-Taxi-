// Local rates depend on the distance between zones, not the airport group threshold.
(() => {
  const byId = id => document.getElementById(id);
  const pickup = byId('pickupZone');
  const drop = byId('dropZone');
  const people = byId('localPeople');
  const children = byId('localChildren');
  const total = byId('total');
  const note = byId('breakdown');
  const action = byId('bookLocal');
  const rates = [8, 13, 18, 23];

  function refresh() {
    const t = (en, es) => document.documentElement.lang === 'es' ? es : en;
    const count = people.valueAsNumber;
    const free = children.valueAsNumber;
    const validCount = Number.isSafeInteger(count) && count > 0;
    const validFree = Number.isSafeInteger(free) && free >= 0 && free <= count;
    if (!validCount || !validFree) {
      total.textContent = t('Check group size', 'Revise el grupo');
      note.textContent = !validCount
        ? t('Enter the total number of passengers, including children.', 'Indique el total de pasajeros, incluidos los niños.')
        : t('Enter a whole number of children from 0 to the group size.', 'Indique cuántos niños hay, desde 0 hasta el total de pasajeros.');
      action.hidden = true;
      action.removeAttribute('href');
      return;
    }

    const paying = count - free;
    const rate = rates[Math.abs(Number(pickup.value) - Number(drop.value))];
    const route = pickup.selectedOptions[0].text + ' → ' + drop.selectedOptions[0].text;
    const group = t('Passengers', 'Pasajeros') + ' ' + count + ' · ' + t('Under 7', 'Menores de 7') + ' ' + free;
    const custom = !rate || count > 6 || !paying;
    action.dataset.result = custom ? 'custom' : 'estimate';
    if (custom) {
      total.textContent = t('Custom quote', 'Cotización personalizada');
      note.textContent = t('Send your pickup address, destination and group details so we can confirm the ride and fare.',
                           'Envíenos el punto de partida, el destino y los datos del grupo para confirmar el viaje y la tarifa.');
    } else {
      total.textContent = '$' + (paying * rate).toFixed(2);
      const childLabel = free === 1
        ? t(' child under 7 rides free', ' menor de 7 viaja gratis')
        : t(' children under 7 ride free', ' menores de 7 viajan gratis');
      note.textContent = route + '\n' + paying + ' × $' + rate +
        (free ? '\n' + free + childLabel : '');
    }

    const message = t('Hi Top Dog! Local ride', '¡Hola Top Dog! Viaje local') + ' · ' + route + '\n' +
      group + '\n' + (custom ? t('Please send a quote.', 'Solicito una cotización.') : t('Estimate ', 'Estimado ') + total.textContent) +
      t('\nDate and time:   Exact addresses: ', '\nFecha y hora:   Direcciones exactas: ');
    action.href = 'sms:+17867199870?body=' + encodeURIComponent(message);
    action.textContent = custom ? t('Text for a custom quote', 'Pedir cotización por SMS') : t('Text to confirm this ride', 'Confirmar por SMS');
    action.hidden = false;
  }

  const form = byId('localFare');
  form.addEventListener('input', refresh);
  form.addEventListener('change', refresh);
  form.addEventListener('submit', event => {
    event.preventDefault();
    refresh();
    byId('localResult').focus();
  });
  window.addEventListener('pageshow', refresh);
  refresh();
})();
