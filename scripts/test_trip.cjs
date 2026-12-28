const assert = require('node:assert/strict');
const fs = require('node:fs');
const quote = require('../trip.js');
const source = fs.readFileSync(__dirname+'/../weekly-rates.html','utf8');
const rows = [...source.matchAll(/data-daily="(\d+)" data-stay="(\d+)"(.*?)<\/article>/g)]
  .map(([,daily,stay,card]) => {
    assert.ok(card.includes('One day · $'+daily) && card.includes('Full stay · $'+stay+'/day'));
    return {dataset:{daily,stay}};
  });
const first = Date.UTC(2026,11,29), last = Date.UTC(2027,0,2);
assert.equal(rows.length,4);
for (const [n,d,s] of [[2,100,90],[3,130,120],[4,150,140],[5,170,150],[6,170,150]]) {
  assert.equal(quote(rows,n,0,first,NaN,false).total,d);
  assert.deepEqual(quote(rows,n,0,first,last,true),{days:5,total:5*s,each:5*s/n,saved:5*(d-s)});
}
for (const n of [0,2.5,7,NaN]) assert.equal(quote(rows,n,0,first,last,true),null);
assert.equal(quote(rows,2,3,first,last,true),null);
assert.equal(quote(rows,3,0,last,first,true),null);
assert.equal(quote(rows,3,0,first,NaN,true),null);
assert.deepEqual(quote(rows,1,0,first,last,true),{days:5});
assert.deepEqual(quote(rows,4,1,first,last,true),{days:5});
console.log('Driver quote tests passed.');
