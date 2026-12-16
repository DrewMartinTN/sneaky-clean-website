import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const routes=['','about','shop','pop-up','host-a-pop-up','fleet-commercial',...JSON.parse(read('content/seo-pages.json')).map(p=>p.slug)];
const context={window:{}};
const prices=vm.runInNewContext(read('assets/js/membership-data.js')+'\n'+read('assets/detail/prices.js')+'\nJSON.stringify({catalog,plans})',context);
const {catalog,plans}=JSON.parse(prices);

test('all public detail pages have a single live booking and analytics setup',()=>{
  for(const slug of routes){
    const file=slug?slug+'/index.html':'index.html';
    const html=read(file);
    for(const asset of ['js/main.js','detail/prices.js','detail/site.js','detail/design.css']){
      assert.equal(html.split('"/assets/'+asset+'?').length,2,file+' '+asset);
    }
    assert.doesNotMatch(html,/private preview|preview inquiry|preview request|noindex,nofollow|127\.0\.0\.1|<script[^>]+src="[^"]*\/js\/booking\.js/i,file);
    for(const [,key] of html.matchAll(/data-book="([^"]+)"/g))assert(Object.hasOwn(catalog,key),key);
    if(['fleet-commercial','host-a-pop-up','pop-up'].includes(slug)){
      assert.match(html,/<form [^>]*(?:data-fleet-form|data-popup-form)/);
      assert.match(html,/data-form-success hidden/);
      assert(html.includes('/assets/js/'+(slug==='fleet-commercial'?'fleet':'popup')+'.js?'));
    }
  }
});

test('prices agree with the starting offers and all membership choices are in dollars',()=>{
  for(const key of ['interior','refresh','reset']){
    const price=catalog[key].tiers[0].price;
    assert.match(read('index.html'),new RegExp('data-book="'+key+'"><b>[^<]+</b>from <strong>\\$'+price+'</strong>'));
    assert.equal(catalog[key].tiers.length,3);
  }
  const membership=context.window.SneakyCleanMemberships;
  for(const plan of plans){
    for(const count of [1,2]){
      assert.equal(plan.prices[count]*100,membership.square.plans[plan.key].variants[count].priceCents);
    }
  }
  for(const tier of catalog.membership.tiers)assert.equal(tier.price*100,membership.initialCleanPerVehicleCents);
});

test('six complete comparison pairs and the live request handlers are present',()=>{
  const js=read('assets/detail/site.js');
  assert.doesNotMatch(js,/preview|sample times|127\.0\.0\.1/i);
  assert(js.includes("fetch(api+'/book'") && js.includes("fetch(api+'/availability'"));
  assert(js.includes('sneakyclean:booking-submitted') && js.includes('sneakyclean:booking-opened'));
  for(const file of ['santa-fe','truck','sedan','console','minivan','footwell']){
    for(const side of ['before','after'])assert(existsSync(new URL('../assets/detail/photos/'+file+'-'+side+'.webp',import.meta.url)));
  }
});
