import {mkdirSync, writeFileSync, existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {projects, notes, experiments, email, profiles, reviews, fiverrStats} from './content.mjs';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const esc = text => text.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const svg = (d, c='') => `<svg class="${c}" aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const arrow = svg('M4.5 12h15M13 5.5l6.5 6.5-6.5 6.5');
const external = svg('M5.5 18.5l13-13m-11 0h11v11','external');
const cross = svg('M4 4l16 16M20 4L4 20','cross');
const down = `<svg width="21" height="21" fill="currentColor" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 7v9m-4-4 4 4 4-4" fill="none" stroke="var(--paper)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const visit = (url,label,cls='') => `<a class="${cls}" href="${url}" target="_blank" rel="noopener noreferrer">${esc(label)}${external}</a>`;
const mail = `<a class="underline" href="mailto:${email}">${email}</a>`;
const logo = '<a class="brand" href="/">Avi Yansah</a>';
const navigation = [['Home','/'],['Case Studies','/#work'],['Design Notes','/#notes'],['Playground','/#playground'],['About','/about/']];
const links = (first=0) => navigation.slice(first).map(([name,url],i)=>`<a href="${url}" style="--i:${i}">${name}</a>`).join('\n');
const contactTrigger = (label, cls='') => `<button type="button" class="${cls}" data-case-contact aria-haspopup="dialog" aria-controls="case-contact" aria-expanded="false">${label}</button>`;
const contactPanel = `<dialog class="contact-drawer" id="case-contact" aria-labelledby="contact-title">
  <div class="drawer-head"><h2 id="contact-title">Contact</h2><button type="button" class="icon close" data-case-dismiss aria-label="Close contact panel">${cross}</button></div>
  <form class="case-contact-form" data-email="${email}">
    <p class="drawer-sentence">
      I’m <input name="name" aria-label="Your name" placeholder="your name" autocomplete="name" maxlength="120" required autofocus>,
      and I’d like help with <select name="kind" aria-label="Project type" required>
        <option value="" selected disabled>choose one</option><option>Website design &amp; build</option><option>Landing page</option><option>Online store</option><option>Product design or web app</option><option>Something else</option>
      </select>.
      I’m with <input name="company" aria-label="Company (optional)" placeholder="company (optional)" autocomplete="organization" maxlength="120">.
      You can reach me at <input name="email" type="email" aria-label="Your email" placeholder="your email" autocomplete="email" maxlength="254" required>.
    </p>
    <label class="drawer-label" for="contact-note">Anything else? <span>Optional</span></label>
    <textarea id="contact-note" name="note" maxlength="1300" rows="5" placeholder="What are you building? A little context or your ideal timeline is helpful."></textarea>
    <p class="character-count"><span data-case-count>0</span>/1300</p>
    <p class="drawer-help">This opens a draft in your email app. Nothing is sent here.</p>
    <button class="drawer-send" type="submit">Open email draft</button>
    <button type="button" class="drawer-copy underline" data-case-copy>Copy message instead</button>
    <p class="drawer-status" data-case-status aria-live="polite"></p>
  </form>
  <div class="drawer-links"><p>Prefer email? ${mail}</p><a class="underline" href="/Avi-Yansah-CV.pdf" download="Avi-Yansah-CV.pdf">${down} Download résumé (PDF)</a></div>
</dialog>`;
const head = (isCase=false) => `
<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="wrap bar">${logo}<div class="tools">
  ${isCase ? contactTrigger("Contact","contact underline") : `<a class="contact underline" href="mailto:${email}">Contact</a>`}
  <button type="button" class="hamburger icon" aria-label="Open menu" aria-controls="navigation" aria-expanded="false" aria-haspopup="dialog"><span></span></button>
</div></div></header>
<dialog id="navigation" class="menu" aria-label="Navigation">
  <div class="bar wrap">${logo}<button type="button" class="icon close" autofocus aria-label="Close menu">${cross}</button></div>
  <div class="menu-content"><nav aria-label="Main">${links()}</nav>${mail}</div>
</dialog>
${isCase ? contactPanel : ""}`;
const foot = `
<footer class="footer"><div class="wrap">
  <div>${logo}<nav aria-label="Footer">${links(1)}</nav></div>
  <div>${mail}<nav aria-label="Social profiles">${profiles.map(([name,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a>`).join('')}</nav></div>
</div></footer>`;
function page(path,title,description,body,layout='detail'){
  const dark = layout === 'journal';
  const dir = 'dist/'+path;
  mkdirSync(dir,{recursive:true});
  writeFileSync(dir+'index.html',`<!doctype html>
<html lang="en" class="${dark?'dark':''}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="${dark?'#0a0a0a':'#f5f5f2'}">
<title>${esc(title)} — Avi Yansah</title>
<meta name="description" content="${esc(description)}">
<link rel="icon" type="image/svg+xml" href="/avi.svg">
<link rel="preload" href="/fonts/BDOGrotesk-Regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
<script>document.documentElement.classList.add('js')</script>
<script src="/site.js" defer></script>
</head>
<body class="${layout}">${head(layout === "work-detail")}
<main id="main" tabindex="-1">${body}</main>
${foot}
</body>
</html>
`);
}

const image = (id,alt='',lazy=true,priority=id==='selectcom') => {
  if(!existsSync(`dist/thumbs/${id}.webp`))throw new Error('Missing image '+id);
  return `<img src="/thumbs/${id}.webp" alt="${esc(alt)}" draggable="false" decoding="${priority==='case'?'auto':'async'}" ${lazy?'loading="lazy"':priority?'fetchpriority="high"':''}>`;
};
function cover(id,alt='',lazy=false){
  // The screens are screenshots. The mat, frame and lighting are drawn in CSS.
  const pic=image(id,alt,lazy);
  let surface=pic;
  if(id==='selectcom') surface=`<span class="grooves"></span><span class="device">${pic}</span>`;
  if(id==='panorama') surface=`<span class="model">${pic}</span>`;
  if(id==='quran') surface=`<span class="reader">${pic}</span>`;
  if(['enkai','metom','fiverr-web'].includes(id)) surface=`<span class="browser-shot">${pic}</span>`;
  return `<span class="art art-${id}">${surface}</span>`;
}
const caption = p => `<span class="caption"><strong>${p.title}</strong><span>${esc(p.category)}</span></span>`;
const button = (dir,name) => `<button class="round ${dir}" type="button" aria-label="${name}">${svg('M9 6l6 6-6 6')}</button>`;
function carousel(slides,label,mode=''){
  return `<section class="carousel ${mode}" aria-label="${label}" aria-roledescription="carousel" tabindex="0" ${mode==='featured'?'id="work"':''}>
    <div class="stage"><div class="track">
    ${slides.map(({media,url,name},i)=>`<div class="slide" role="group" aria-roledescription="slide" aria-label="${i+1} of ${slides.length}" data-title="${esc(name)}">${url?
       `<a href="${url}" draggable="false" class="project">${media}</a>`:
       `<div class="still">${media}</div>`}</div>`).join('\n')}
    </div></div>
    <div class="controls">${button('prev','Previous slide')}<span class="dots" aria-hidden="true">${slides.map(()=>'<i></i>').join('')}</span>${button('next','Next slide')}</div>
    <span class="sr" data-status aria-live="polite" aria-atomic="true"></span>
  </section>`;
}
const intro = (label,copy,cta='') => `<div class="intro">
   <h2 data-rise>${label}</h2>
   <p data-rise style="--dy:24px;--delay:65ms">${copy}</p>
   ${cta}
 </div>`;
const board = (extra=false)=>experiments.map((exp,i)=>{
  const shot=extra?exp.other:exp.key;
  return `<a href="${exp.url}" target="_blank" rel="noopener noreferrer" class="demo ${exp.key} ${extra?'alternate':''}" aria-label="Open ${exp.title} concept${extra?', '+exp.second:''}" ${extra?'tabindex="-1" aria-hidden="true"':''}>
    ${image(shot,extra?exp.second:exp.alt)}
    ${extra?'':`<span class="demo-name"><strong>${exp.title}</strong><span>Concept ${external}</span></span>`}
  </a>`;
}).join('\n');
const showButton=`<button type="button" class="expand icon" aria-label="Expand playground" aria-controls="viewer" aria-haspopup="dialog">${svg('M14 4h6v6m0-6-6.5 6.5M10 20H4v-6m0 6 6.5-6.5')}</button>`;
const viewer=`<dialog id="viewer" aria-label="Playground projects">
  <div class="viewer-head"><strong>Playground</strong><button type="button" autofocus class="icon close" aria-label="Close gallery">${cross}</button></div>
  <div class="showcase">
  ${experiments.map(e=>`<figure hidden>${image(e.key,e.alt)}<figcaption>${visit(e.url,e.title)}<span>Concept</span></figcaption></figure>`).join('')}
  </div><div class="viewer-controls">${button('prev','Previous concept')}<span aria-live="polite"></span>${button('next','Next concept')}</div>
</dialog>`;
const reviewSource=profiles.find(([name])=>name==='Fiverr')[1]+'#reviews_header_as_seller';
const reviewDate=new Intl.DateTimeFormat('en-US',{month:'short',year:'numeric',timeZone:'UTC'});
function testimonial({quote,user,country,date,rating}){
  const stars=Array.from({length:rating},(_,i)=>
    `<path transform="translate(${i*13})" d="M6 0.4 7.7 4l4 .54-2.9 2.8.69 4L6 9.45l-3.5 1.9.7-4L.3 4.54 4.3 4Z"/>`).join('');
  return `<figure class="review">
    <blockquote cite="${reviewSource}"><p>${esc(quote)}</p></blockquote>
    <figcaption>
      <span class="initial" aria-hidden="true">${esc(user[0].toUpperCase())}</span>
      <strong>${esc(user)}</strong>
      <svg role="img" aria-label="${rating} out of 5 stars" width="64" height="12" viewBox="0 0 64 12" fill="currentColor">${stars}</svg>
      <span>${esc(country)}</span>
      <span>Fiverr review · <time datetime="${date}">${reviewDate.format(new Date(date))}</time></span>
    </figcaption>
  </figure>`;
}
const heading = 'Good websites make the next step obvious. I design and build them.';
const heroDetail = 'I work with businesses and agencies on marketing sites, online stores, dashboards, and interactive web apps.';
const sellerMetrics = [
  ['Seller rating', fiverrStats.rating, reviewSource],
  ['Client reviews', fiverrStats.reviews, reviewSource],
  ['Orders completed', fiverrStats.orders, fiverrStats.ordersSource]
];
const sellerProof = `<dl class="seller-proof" data-rise aria-label="Fiverr seller stats">
  ${sellerMetrics.map(([label, value, source]) => `<div><dt>${label}</dt><dd><a href="${source}" target="_blank" rel="noopener noreferrer" aria-label="${value} ${label.toLowerCase()} on Fiverr">${value}</a></dd></div>`).join('')}
</dl>`;
page('','Product design & websites',heading+' '+heroDetail,`
  <section class="hero wrap">
    <h1 data-headline>Good websites make the next step obvious.<br> I design and build them.</h1>
    <p class="hero-detail" data-rise>${heroDetail}</p>
    <a class="secondary" href="/Avi-Yansah-CV.pdf" download="Avi-Yansah-CV.pdf">${down}<span>Download résumé</span></a>
  </section>
  ${carousel(projects.map((p,i)=>({name:p.title,url:'/work/'+p.slug+'/',media:cover(p.slug,'',i>1)+caption(p)})),'Selected case studies','featured')}
  <section class="wrap block" id="notes">
    ${intro('Design Notes','Working notes on the small decisions behind websites and digital products.', '<a data-rise style="--delay:130ms;--dy:10px" class="pill" href="/notes/">Explore</a>')}
    <div class="rows">${notes.map((n,i)=>`
      <a class="row" data-rise style="--dy:40px" href="/notes/#${n.id}"><h3>${n.title}</h3><span>${n.summary}</span>${arrow}</a>`).join('')}
    </div>
  </section>
  <section class="wrap block playground" id="playground">
    ${intro('Playground','Three experiments in motion, from a bottle of soda to a city block.')}
    <div class="board" data-rise>${board()}${board(true)}${showButton}</div>
    ${viewer}
  </section>
  <section class="wrap block testimonials" id="testimonials">
    <div class="testimonials-head">
    ${intro('Testimonials','Why clients come back.',
      `<p class="testimonial-detail" data-rise>From landing pages to complex web apps, my clients value the same things: taking their brief seriously and getting the details right.</p>
      <div class="testimonial-actions" data-rise>
        <a class="pill" href="mailto:${email}">Tell me about your project</a>
        <a class="underline testimonial-source" href="${reviewSource}" target="_blank" rel="noopener noreferrer">Read Fiverr reviews</a>
      </div>`)}
    ${sellerProof}
    </div>
    <div class="reviews" data-rise style="--dy:30px" role="region" aria-roledescription="carousel" aria-label="Fiverr reviews">
      <div class="review-window" tabindex="0" role="group" aria-label="Client testimonials. Use the arrow keys to browse.">
        <div class="review-track">${reviews.map(testimonial).join('\n')}</div>
      </div>
      <div class="controls">
        ${button('prev','Previous testimonial')}${button('next','Next testimonial')}
      </div>
      <span class="sr" data-status aria-live="polite" aria-atomic="true"></span>
    </div>
  </section>
`,'home');

const industries = {
  selectcom:'Telecommunications', panorama:'Commercial real estate', quran:'Digital publishing',
  enkai:'Retail & e-commerce', metom:'Interior design & build', 'fiverr-web':'Software as a service'
};
const clientNames = {selectcom:'Selectcom Telecom',panorama:'Panorama Advisory',quran:'Liputan6 / KLY',enkai:'Enkai Indonesia',metom:'Metom Design'};
const caseOutcomes = {
  selectcom:['The bilingual site moved to Cloudflare Pages.','The review covered responsive layouts, language switching and paths into enquiry forms.'],
  panorama:['The English and French homepages are live.','Both languages offer direct routes into brokerage and advisory.'],
  quran:['Readers can search chapters or jump straight to a verse.','The published reader includes a return-to-reading shortcut and verse audio.'],
  enkai:['The storefront redesign included a responsive WooCommerce implementation.','The checkout work simplified destination fields and added another way to sign in.'],
  metom:['The published website brings services and completed interiors together.','Visitors can move from browsing projects to requesting a consultation.'],
  'fiverr-web':['The design shows the product interface early, followed by features, pricing and questions.','The public Fiverr sample shows the design, not a live product release.']
};
const compositionNames=['hero','alternate','detail'];
function caseArtwork(id, alt, slug, style, lazy){
  const imgs = image(id,alt,lazy,lazy?false:'case');
  return `<div class="art case-art case-art-${slug} composition-${style}">
   <div class="case-art-light" aria-hidden="true"></div>
   <div class="case-art-screen">${imgs}</div>
  </div>`;
}
function caseGallery(p){
  const visual = p.slug === 'panorama' ? [p.figures[1],p.figures[2],p.figures[0]]
    : p.slug === 'quran' ? [p.figures[0],p.figures[2],p.figures[1]]
    : p.figures.length > 1 ? p.figures : [p.figures[0],[p.figures[0][0],p.figures[0][1]+' (detail)']];
  return carousel(visual.map(([id,alt],i)=>({name:alt,media:caseArtwork(id,alt,p.slug,compositionNames[i%3],i>0)})),p.title+' project gallery','screens feature-reel');
}
projects.forEach((p,i)=>{
  const next=projects[(i+1)%projects.length];
  const evidence=p.figures.slice(1);
  page('work/'+p.slug+'/', p.title,p.summary,`
   <div class="wrap title"><h1 data-headline>${p.title}</h1><p>${p.summary}</p></div>
   ${caseGallery(p)}
   <article class="wrap case">
     <div class="pair overview" data-rise>
       <dl>${[['Year',p.year],['Industry',industries[p.slug]],['Project',p.type]].map(([a,v])=>`<div><dt>${a}</dt><dd>${v}</dd></div>`).join('')}</dl>
       <div><p class="lead">${p.intro}</p><p>${p.credit}</p></div>
     </div>
     <section class="pair" data-rise><h2>The problem</h2><p>${p.problem}</p></section>
     <section class="pair case-decision" data-rise><h2>${p.decision}</h2><p>${p.rationale}</p></section>
     ${evidence.length ? `<div class="evidence ${p.slug}" data-rise>${evidence.map(([img,alt])=>`<figure>${image(img,alt)}<figcaption>${alt}</figcaption></figure>`).join('')}</div>` : ''}
     <section class="case-outcome" aria-label="Project outcome">
       <h2 class="case-kicker" data-rise>Outcome</h2>
       <ol class="outcome-list">${caseOutcomes[p.slug].map((item,n)=>`<li class="outcome-row" data-rise><span aria-hidden="true">${String(n+1).padStart(2,'0')}</span><p>${item}</p></li>`).join('')}</ol>
     </section>
     <section class="case-project-links" data-rise><h2 class="case-kicker">Project links</h2><div class="sources">${p.links.map(([label,url])=>visit(url,label)).join('')}</div></section>
     <section class="case-credits" data-rise><h2 class="case-kicker">Credits</h2><dl>
       <div><dt>Role</dt><dd>${p.role}</dd></div><div><dt>By</dt><dd>Avi Yansah</dd></div>
       <div><dt>${clientNames[p.slug] ? 'Client / brand' : 'Source'}</dt><dd>${clientNames[p.slug] ?? 'Fiverr portfolio'}</dd></div>
     </dl></section>
     <section class="case-closing" aria-label="Work together" data-rise>
       <div><h2>Work together</h2><p>Have a website or digital product in mind?</p>${contactTrigger('Get in touch','pill case-enquire')}</div>
       <a class="case-next" href="/work/${next.slug}/">
         <div class="next-panel-copy"><span>Next case study ${arrow}</span><strong>${next.title}</strong><p>${next.summary}</p></div>
         <div class="case-next-visual" aria-hidden="true">${cover(next.slug,'',true)}</div>
       </a>
     </section>
   </article>
  `,'work-detail');
});
page('notes/','Design Notes','Draft notes from three of my projects.',`
  <div class="wrap title"><h1 data-headline>Design Notes</h1><p>Three drafts from my design notebook.</p></div>
  <div class="wrap journal-body">${notes.map(n=>`
    <article class="pair" id="${n.id}" data-rise>
      <h2>${n.title}</h2>
      <div>${n.paragraphs.map(t=>`<p>${t}</p>`).join('')}
        <div class="sources"><a href="${n.link[0]}">${n.link[1]} ${arrow}</a></div>
      </div>
    </article>`).join('')}
    <a class="pill" href="/#notes">Back to home</a>
  </div>
`,'journal');
page('about/','About','Avi Yansah, product designer and web developer in Malang, Indonesia.',`
  <div class="wrap title"><h1 data-headline>About me</h1></div>
  <div class="wrap about-copy">
    <div class="pair"><h2>Avi Yansah</h2><div><p class="lead">I’m a product designer and web developer based in Malang, Indonesia.</p>
    <p>I lead a product design team at KapanLagi Youniverse. We work on the tools editors use to publish stories and the ways people read them.</p>
    <p>I also work with businesses and agencies on websites, from the first page structure to front-end development.</p></div></div>
    <div class="pair"><h2>Get in touch</h2><div>${mail}<div class="sources">${profiles.map(([label,url])=>visit(url,label)).join('')}</div></div></div>
  </div>
`);
