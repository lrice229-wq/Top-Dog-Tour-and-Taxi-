const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

for (const page of ['faq.html', 'rates.html', 'resorts.html']) {
  const source = fs.readFileSync(page, 'utf8');
  const topLink = source.match(/<a href="([^"]+)" class="td-call wave-btn"/);
  assert.ok(topLink, `${page}: missing request button`);
  assert.ok(!topLink[1].includes('resort='), `${page}: general request preselects a resort`);
}
const tourPage = fs.readFileSync('tours.html', 'utf8');
const scripts = [...tourPage.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const tourCode = scripts.find(s => s.includes("get('tourInputs').addEventListener"));
assert.ok(tourCode, 'tour calculator script not found');
const nodes = {
  tourGuests: {valueAsNumber:4}, tourChildren:{valueAsNumber:0}, tourHours:{valueAsNumber:2},
  tourTotal:{textContent:''}, tourDetail:{textContent:''}, tourOffer:{textContent:''},
  tourRequest:{href:''}, tourInputs:{addEventListener:(event,handler)=>{nodes.refresh=handler;}}
};
const events={};
const sandbox={document:{documentElement:{lang:'en'},getElementById:id=>nodes[id],addEventListener:(event,fn)=>{events[event]=fn;}},window:{addEventListener:()=>{}},encodeURIComponent,Number};
vm.runInNewContext(tourCode,sandbox);
assert.equal(nodes.tourTotal.textContent,'$320');
assert.match(nodes.tourRequest.href,/^sms:\+17867199870\?body=/);
assert.match(decodeURIComponent(nodes.tourRequest.href),/Guests: 4, including under 7: 0\. Hours: 2\. Standard estimate: \$320/);
nodes.tourGuests.valueAsNumber=3; nodes.tourChildren.valueAsNumber=1; nodes.tourHours.valueAsNumber=1;nodes.refresh();
assert.equal(nodes.tourTotal.textContent,'$80');
assert.match(decodeURIComponent(nodes.tourRequest.href),/Guests: 3, including under 7: 1\. Hours: 1\. Standard estimate: \$80/);
sandbox.document.documentElement.lang='es'; events['topdog:language']();
assert.match(decodeURIComponent(nodes.tourRequest.href),/Personas: 3, menores de 7 incluidos: 1/);
nodes.tourGuests.valueAsNumber=7; nodes.refresh();
assert.equal(nodes.tourTotal.textContent,'Revise los datos');
assert.match(nodes.tourRequest.href,/^sms:\+17867199870\?body=/);
console.log('Booking links and tour text checks passed.');
