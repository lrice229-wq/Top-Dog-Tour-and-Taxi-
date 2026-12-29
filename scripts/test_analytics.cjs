const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const code = fs.readFileSync('analytics.js', 'utf8');

function loadSite(origin = 'https://topdogtourandtaxi.com') {
  const handlers = {};
  const scripts = [];
  const sandbox = {
    URL,
    location: { origin, href: origin + '/request.html?name=Lauren&phone=12345#private' },
    window: {},
    document: {
      referrer: 'https://search.example/search?q=Lauren+12345',
      documentElement: { lang: 'en' },
      querySelector: () => ({ href: 'https://topdogtourandtaxi.com/request.html' }),
      createElement: () => ({}),
      head: { appendChild: el => scripts.push(el) },
      addEventListener: (kind, fn) => { handlers[kind] = fn; }
    }
  };
  vm.runInNewContext(code, sandbox);
  return { sandbox, handlers, scripts };
}

function anchor(href, area = 'main') {
  const parsed = new URL(href, 'https://topdogtourandtaxi.com');
  return {
    protocol: parsed.protocol, origin: parsed.origin, pathname: parsed.pathname,
    closest: selector => selector === 'footer' && area === 'footer' ? {} :
      selector === 'main' && area === 'main' ? {} : null
  };
}

const { sandbox, handlers, scripts } = loadSite();
assert.equal(scripts.length, 1);
assert.match(scripts[0].src, /G-EBSKGTXBS2/);
for (const href of [
  'https://wa.me/17867199870?text=Lauren+12345+private+trip',
  'sms:+17867199870?body=Lauren+12345+private+trip',
  'mailto:topdogtaxiandtoursstt@gmail.com?body=Lauren+12345+private+trip',
  'tel:+17867199870',
  'https://topdogtourandtaxi.com/request.html?service=tour&guest=Lauren',
]) {
  const a = anchor(href);
  handlers.click({ target: { closest: () => a } });
}
handlers.submit({ target: { id: 'rideForm', name: 'Lauren', phone: '12345' } });
const queue = Array.from(sandbox.window.dataLayer, args => Array.from(args));
const names = queue.filter(q => q[0] === 'event').map(q => q[1]);
assert.deepEqual(names, ['whatsapp_click', 'sms_click', 'email_click', 'phone_click', 'request_click', 'request_review']);
const serialized = JSON.stringify(queue);
for (const secret of ['Lauren', '12345', 'private+trip', '17867199870', 'guest=']) {
  assert.equal(serialized.includes(secret), false, `unexpected value ${secret}`);
}
assert.equal(queue.find(q => q[0] === 'config')[2].page_location, 'https://topdogtourandtaxi.com/request.html');
assert.equal(queue.find(q => q[0] === 'config')[2].page_referrer, 'https://search.example/');
assert.equal(loadSite('https://preview.example').scripts.length, 0);
console.log('Analytics click tracking checks passed.');
