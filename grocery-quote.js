// Preserve the selected store and fee when the language changes.
(() => {
  const type = document.getElementById('grocerySize');
  const store = document.getElementById('storeChoice');
  const fee = document.getElementById('total');
  const note = document.getElementById('breakdown');
  const whatsapp = document.getElementById('quoteWhatsapp');
  const prices = { addon: 20, small: 25, large: 35 };
  let quoted = false;

  function refresh() {
    const es = document.documentElement.lang === 'es';
    if (!quoted) {
      note.textContent = es
        ? 'Elija una opción y pulse «Calcular tarifa de compras».'
        : 'Choose a service option and tap Calculate Grocery Service.';
      return;
    }
    const price = '$' + prices[type.value].toFixed(2);
    const service = type.selectedOptions[0].text;
    const storeName = store.selectedOptions[0].text;
    fee.textContent = price;
    const details = es
      ? 'Tienda o servicio: ' + storeName + '\nTipo de pedido: ' + service + '\nTarifa estimada: ' + price
      : 'Store or service: ' + storeName + '\nOrder type: ' + service + '\nEstimated fee: ' + price;
    note.textContent = details + (es
      ? '\nEl precio final puede variar por esperas prolongadas, paradas adicionales, urgencias o encargos especiales.'
      : '\nFinal pricing may change for unusual waits, extra stops, rush timing, or special requests.');
    const greeting = es
      ? 'Hola, Top Dog. Necesito una cotización para compras en St. Thomas.'
      : 'Hi Top Dog, I need a St. Thomas grocery service quote.';
    whatsapp.href = 'https://wa.me/17867199870?text=' + encodeURIComponent(greeting + '\n' + details);
  }

  document.getElementById('calculateGrocery').addEventListener('click', () => {
    quoted = true;
    refresh();
  });
  type.addEventListener('change', refresh);
  store.addEventListener('change', refresh);
  document.addEventListener('topdog:language', refresh);
  refresh();
})();
