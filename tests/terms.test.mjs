import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');

test('terms list the inspection fees and preserve earlier bookings and the privacy date',()=>{
  const html=read('terms/index.html');
  const rows=[...html.matchAll(/<th scope="row">([^<]+)<\/th><td>([^<]+)<\/td>/g)];
  assert.deepEqual(rows.map(r=>r[2]),['$50','$75','$100+','$25–$75','$25–$75','$25–$75','$50–$150','$75–$150','$25–$50','$25–$50','$35 per additional 30 minutes']);
  for(const phrase of ['Effective December 29, 2026','Previously confirmed bookings retain','nonrefundable for customer cancellations','at least 24 hours','second customer-requested','unsafe weather','higher quote','do not forfeit the full monthly','within the service window','won’t charge twice','originally scheduled service','hazardous materials'])
    assert.ok(html.includes(phrase),phrase);
  assert.doesNotMatch(html,/deposit includes applicable tax|free transfer to a new available time/);
  assert.match(read('privacy/index.html'),/Effective October 29, 2026/);
});

test('booking pages have working policy anchors and allow the secure card form',()=>{
  for(const file of ['index.html','assets/detail/site.js','estimate/estimate.js','estimate/index.html']){
    const source=read(file);
    for(const [,id] of source.matchAll(/\/terms\/#([a-z-]+)/g))assert(read('terms/index.html').includes('id="'+id+'"'),file+' '+id);
    assert.doesNotMatch(source,/No payment today|No card or deposit is required to book/);
  }
  for(const slug of ['','about/','pop-up/','fleet-commercial/',...JSON.parse(read('content/seo-pages.json')).map(p=>p.slug+'/')]){
    const html=read(slug+'index.html');
    assert.match(html,/frame-src [^;]*https:\/\/web.squarecdn.com/);
    for(const [,code] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))
      assert(html.includes('sha256-'+createHash('sha256').update(code).digest('base64')));
  }
});
