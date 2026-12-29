import {districts, places, uses, amenities, pair, takeaway} from './data.js';

const $ = id => document.getElementById(id);
const selects = [$('a'),$('b')];
const model = pair(location.search);
const keys = ['a','b'];

function element(tag, text, style) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (style) node.className = style;
  return node;
}
function setMetric(id, name, quantity, unit, detail) {
  const value = element('div',null,'value');
  value.append(element('span',name+', ','sr-only'),String(quantity),' ',element('span',unit));
  $(id).replaceChildren(value);
  if (detail) $(id).append(element('p',detail,'detail'));
}
function drawDistrict(d,i) {
  const key = keys[i];
  const select = selects[i];
  select.value = d.id;
  for (const option of select.options) option.disabled = option.value === model[1-i].id;
  const image = $('map-'+key);
  image.alt = 'Map of '+d.name+' highlighted in '+(i===0?'amber':'ink blue')+'. North is up.';
  image.src = '/maps/map'+d.map+key+'.webp';
  setMetric('rail-'+key,d.name,d.minutes,'min',d.station);
  $('rail-'+key).querySelector('.detail').append(element('span',d.lines+(d.lines===1?' line':' lines'),'lines'));
  setMetric('amenities-'+key,d.name,amenities(d),'places');
  const bar = element('div',null,'bar');
  bar.setAttribute('aria-hidden','true');
  d.land.forEach((share,j)=>{
    const segment = element('span',null,'use-'+j);
    segment.style.width = share+'%';
    segment.title = uses[j]+' · '+share+'%';
    bar.append(segment);
  });
  $('land-'+key).replaceChildren(bar);
}
function drawTable(key,labels) {
  const table = $(key+'-table');
  const head = document.createElement('thead');
  const body = document.createElement('tbody');
  const row = head.insertRow();
  for (const text of ['Category',...model.map(d=>d.name)]) {
    const th = element('th');
    th.scope='col';
    th.append(element('span',text,'sr-only'));
    row.append(th);
  }
  const land = key==='land';
  labels.forEach((label,i)=>{
    const row = body.insertRow();
    const th = element('th', label);
    th.scope = 'row';
    if (land) th.prepend(element('i',null,'use-'+i));
    row.append(th);
    for (const district of model) {
      row.insertCell().textContent = district[key][i]+(land?'%':'');
    }
  });
  table.replaceChildren(head,body);
}
function render(updateURL=true) {
  model.forEach(drawDistrict);
  drawTable('places',places);
  drawTable('land',uses);
  const [a,b] = model;
  $('summary').textContent = takeaway(a,b);
  if (updateURL) {
    const url = new URL(location.href);
    url.search = new URLSearchParams({a:a.id,b:b.id});
    history.replaceState(null,'',url);
  }
}
selects.forEach((select,i)=>{
  for(const d of districts) select.add(new Option(d.name,d.id));
  select.addEventListener('change',()=>{
    const next = districts.find(d=>d.id===select.value);
    if (next && next !== model[1-i]) model[i] = next;
    render();
  });
});
$('swap').addEventListener('click',()=>{model.reverse();render();});
render(false);
addEventListener('pageshow',e=>{if (e.persisted) render(false);});
