// Use the homepage for the shared shell and keep per-route canonical, social and search metadata.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import './detail-catalog.mjs';
const read=file=>readFileSync(file,'utf8');
const main=read('index.html');
const areas=JSON.parse(read('content/seo-pages.json'));
const plain=html=>html.replace(/<[^>]+>/g,' ').replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#39;',"'").replace(/\s+/g,' ').trim();
const files={'pop-up':'popup','host-a-pop-up':'popup','fleet-commercial':'fleet',shop:'shop'};

function render(file,body,extra){
  let head=read(file).split('</head>')[0]
    .replace(/\s*<link rel="(?:stylesheet|preload)"[^>]*>/g,'')
    .replace(/\s*<script (?:defer )?src="\/assets\/(?:detail|js)\/[^"]+"(?: defer)?><\/script>/g,'')
    .replace(/<meta name="theme-color"[^>]*>/,'<meta name="theme-color" content="#fcfcf8">')
    .replace(/<meta name="viewport"[^>]*>/,'<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">');
  if(!head.includes("gtag('config', 'AW-17685937498');")){
    head=head.replace("gtag('config', 'G-8ZBE3LNX5E');","$&\n    gtag('config', 'AW-17685937498');");
  }
  // Keep the existing inline analytics bootstrap, without allowing arbitrary
  // inline scripts on pages that can open a Square card form.
  const hashes=Array.from(head.matchAll(/<script>([\s\S]*?)<\/script>/g),
    m=>"'sha256-"+createHash('sha256').update(m[1]).digest('base64')+"'").join(' ');
  const csp=[
    "default-src 'self'",
    "script-src 'self' "+hashes+" https://www.googletagmanager.com https://www.googleadservices.com https://www.google.com https://web.squarecdn.com https://sandbox.web.squarecdn.com",
    "connect-src 'self' https://sneaky-clean-field-sync.sneaky-clean-tn.workers.dev https://sneaky-clean-booking.drew-martin331.workers.dev https://formsubmit.co https://web.squarecdn.com https://sandbox.web.squarecdn.com https://pci-connect.squareup.com https://pci-connect.squareupsandbox.com https://o160250.ingest.sentry.io https://www.googletagmanager.com https://*.google-analytics.com https://*.google.com https://*.g.doubleclick.net https://pagead2.googlesyndication.com https://www.googleadservices.com https://ad.doubleclick.net",
    "frame-src 'self' https://web.squarecdn.com https://sandbox.web.squarecdn.com https://www.googletagmanager.com",
    "style-src 'self' 'unsafe-inline' https://web.squarecdn.com https://sandbox.web.squarecdn.com",
    "font-src 'self' https://cash-f.squarecdn.com https://square-fonts-production-f.squarecdn.com https://d1g145x70srn7h.cloudfront.net",
    "img-src 'self' data: https://web.squarecdn.com https://sandbox.web.squarecdn.com https://www.sneakycleantn.com https://www.googletagmanager.com https://*.google-analytics.com https://*.google.com https://*.g.doubleclick.net https://www.googleadservices.com https://pagead2.googlesyndication.com",
    "base-uri 'none'","object-src 'none'","form-action 'self' https://formsubmit.co"
  ].join('; ');
  head=head.replace(/\s*<meta http-equiv="Content-Security-Policy"[^>]*>/g,'')
    .replace('<meta charset="utf-8">','<meta charset="utf-8">\n  <meta http-equiv="Content-Security-Policy" content="'+csp+'">');
  const faq=Array.from(body.matchAll(/<details[^>]*><summary>(.*?)<\/summary><p>(.*?)<\/p><\/details>/g),
    m=>({'@type':'Question',name:plain(m[1]),acceptedAnswer:{'@type':'Answer',text:plain(m[2])}}));
  head=head.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,(script,source)=>{
    const schema=JSON.parse(source);
    for(const node of schema['@graph']||[schema]){
      if(node['@type']==='FAQPage'){
        if(!faq.length)throw Error('Missing visible FAQs on '+file);
        node.mainEntity=faq;
      }
    }
    return '<script type="application/ld+json">'+JSON.stringify(schema,null,2).replaceAll('<','\\u003c')+'</script>';
  });
  head=head.trimEnd()+'\n'+[
    '<link rel="preload" href="/assets/detail/fonts/bricolage-grotesque.woff2" as="font" type="font/woff2" crossorigin>',
    '<link rel="preload" href="/assets/detail/fonts/fraunces.woff2" as="font" type="font/woff2" crossorigin>',
    '<link rel="stylesheet" href="/assets/detail/design.css?v=20261229">',
    '<script src="/assets/js/main.js?v=20261216" defer></script>',
    '<script src="/assets/detail/prices.js?v=20261229" defer></script>',
    '<script src="/assets/detail/site.js?v=20261229" defer></script>',
    ...(extra?['<script src="/assets/js/'+extra+'.js?v=20261216" defer></script>']:[])
  ].map(tag=>'  '+tag).join('\n');
  writeFileSync(file,head+'\n</head>\n'+body.trim()+'\n');
}
function add(slug,content){
  let body=main.slice(main.indexOf('<body>'))
    .replaceAll('href="#top" class="brand"','href="/" class="brand"')
    .replaceAll('href="shop/"','href="/shop/"')
    .replace(/<main id="main">[\s\S]*?<\/main>/,()=>'<main id="main">'+content+'</main>');
  body=body.replace(/href="#([a-z-]+)"/g,(match,id)=>id.startsWith('sc-')||body.includes(' id="'+id+'"')?match:'href="/#'+id+'"');
  render(slug+'/index.html',body,files[slug]);
}
render('index.html',main.slice(main.indexOf('<body>')));
for(const slug of Object.keys(files)){
  const content=read(slug+'/index.html').match(/<main id="main">([\s\S]*?)<\/main>/)[1];
  add(slug,content);
}
const arrow = '<svg><use href="#arrow"/></svg>';
const esc = str => str.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const photo = (file,alt) => '<img class="feature" src="/assets/detail/photos/'+file+'.webp" alt="'+esc(alt)+'">';
const pair = main.match(/<figure class="showcase"[\s\S]+?<\/figure>/)[0];
const quick = main.match(/<div class="quick"[\s\S]+?<\/div>/)[0];
const toHome = '<a class="btn primary" href="/#packages">Compare services '+arrow+'</a>';
const sms = '<a class="btn outline" href="sms:+17178709439">'+ '<svg><use href="#chat"/></svg>Text a photo</a>';
const book = (key,txt) => '<button class="btn primary" data-book="'+key+'">'+txt+' '+arrow+'</button>';
const actions = (cta,alt=sms) => '<div class="actions">'+cta+alt+'</div>';
const hero = (label,h1,accent,description,cta,media) =>
  '<section class="wrap hero local"><div class="intro"><span class="kicker">'+label+'</span><h1>'+h1+' <em>'+accent+'</em></h1><p class="lead">'+description+'</p>'+cta+'</div>'+media+'</section>';
const section = name => main.match(new RegExp('<section [^>]*id="'+name+'"[^>]*>[\\s\\S]*?</section>'))[0];
const prices=section('packages'), work=section('evidence'), reviews=section('reviews');
const closing=main.match(/<section class="closing">[\s\S]*?<\/section>/)[0];
const points = entries=>'<section class="wrap info-points">'+entries.map(([name,copy])=>'<article><svg><use href="#glint"/></svg><h3>'+esc(name)+'</h3><p>'+esc(copy)+'</p></article>').join('')+'</section>';
for(const p of areas){
  const city=esc(p.serviceArea.split(',')[0]);
  const faq='<section id="faq" class="wrap questions space"><div><span class="kicker">Common questions</span><h2>Before we arrive<span>.</span></h2></div><div>'+
    p.faqs.map((q,i)=>'<details'+(!i?' open':'')+'><summary>'+esc(q.question)+'</summary><p>'+esc(q.answer)+'</p></details>').join('')+'</div></section>';
  let body;
  if(p.slug.startsWith('mobile-detailing-')){
    body=hero('Middle Tennessee','Mobile detailing','in '+city+'.',esc(p.lead),quick+actions('<a class="btn primary" href="#packages">Compare &amp; book '+arrow+'</a>'),pair)+prices;
  }else if(p.slug.startsWith('interior-')){
    body=hero('Murfreesboro · Mobile detailing','A clean cabin,','from $150.','Crumbs between the seats, dirt on the mats, fingerprints on the glass. We tackle the inside of your car at home or work.',actions('<a class="btn primary" data-book="interior" href="'+p.bookingHref+'">Book Interior Only</a>'),pair)+
      points([['Coupe or sedan','$150 before tax · About 2 hours'],['Small SUV or truck','$180 before tax · About 2.5 hours'],['Large SUV or truck','$210 before tax · About 3 hours']])+prices;
  }else{
    const bike=p.slug.startsWith('motorcycle-');
    body=hero('Murfreesboro · By quote',bike?'Motorcycle':'Paint correction',''+(bike?'detailing.':'& ceramic care.'),esc(p.lead),
      actions(bike?book('rescue-quote','Request a quote'):book('ceramic-consult','Discuss a coating'),bike?sms:'<button class="btn outline" data-book="paint-correction-consult">Paint correction</button>'),
      bike?photo('motorcycle','Black motorcycle after a detail'):photo('porsche','Glossy gray Porsche after an exterior wash'))+
      points(p.sections.map(s=>[s.heading,s.body]));
  }
  const related='<nav class="wrap related" aria-label="Related services and results">'+
    p.relatedLinks.map(link=>'<a href="'+esc(link.href)+'">'+esc(link.title)+'</a>').join('')+'</nav>';
  add(p.slug,body+(p.slug.startsWith('ceramic-')||p.slug.startsWith('motorcycle-')?'':work)+reviews+faq+related+closing);
}
add('about',
  hero('Murfreesboro, Tennessee · Since 2025','Hi, I’m Drew.','I run Sneaky Clean.','I started Sneaky Clean in 2025 with a simple approach. Take care of the car, explain what it needs, and make the visit fit your day.',actions(toHome),photo('foam','A Porsche covered in foam during a wash'))+work+reviews+closing);
