import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {districts,places,uses,amenities,pair,takeaway} from '../public/data.js';
test('The sample inventory is complete, with valid categories and map pairs',()=>{
  assert.equal(new Set(districts.map(d=>d.id)).size,4);
  assert.equal(new Set(districts.map(d=>d.map)).size,4);
  for(const d of districts) {
    assert.equal(d.places.length,places.length);
    assert.equal(d.land.length,uses.length);
    assert.equal(d.land.reduce((x,y)=>x+y),100);
    assert.ok([...d.places,...d.land,d.lines,d.minutes].every(x=>Number.isInteger(x)&&x>=0));
    for (const key of ['a','b']) assert.ok(existsSync('public/maps/map'+d.map+key+'.webp'));
  }
});
test('All 12 orders load by URL. Recommendations are independent of column order',()=>{
  const notes = new Set();
  for (const a of districts) for (const b of districts) if (a!==b) {
    assert.deepEqual(pair('?a='+a.id+'&b='+b.id),[a,b]);
    const note = takeaway(a,b);
    assert.equal(takeaway(b,a),note);
    const closer = a.minutes<b.minutes?a:b;
    assert.ok(note.startsWith((amenities(closer)===Math.max(amenities(a),amenities(b))?'Start with ':'Choose ')+closer.name));
    for (const n of [Math.abs(a.minutes-b.minutes),Math.abs(a.land[0]-b.land[0]),Math.abs(amenities(a)-amenities(b))])
      assert.ok(n>0 && note.includes(String(n)));
    notes.add(note);
  }
  assert.equal(notes.size,6);
});
test('Duplicate and unknown choices always produce two distinct districts',()=>{
  for(const q of ['','?a=north-quay&b=north-quay','?a=unknown','?a=eastbank&b=old-town','?a=mill-park&b=mill-park']){
    const [a,b] = pair(q);
    assert.ok(a&&b&&a!==b);
  }
});
