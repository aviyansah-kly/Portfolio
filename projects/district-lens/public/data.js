// Distances, counts and parcel shares are fictional inputs. Totals and
// decision prompts are derived, so they stay consistent when a pair changes.
export const places = ['Cafés & restaurants','Shops & groceries','Parks & recreation','Health & services'];
export const uses = ['Residential','Commercial','Civic','Open space'];
export const districts = [
  {id:'north-quay',name:'North Quay',map:1,station:'Quay Central',minutes:4,lines:3,places:[18,12,4,8],land:[32,46,10,12]},
  {id:'eastbank',name:'Eastbank',map:2,station:'Eastbank Square',minutes:8,lines:2,places:[22,17,7,10],land:[54,22,9,15]},
  {id:'mill-park',name:'Mill Park',map:3,station:'Old Mill',minutes:12,lines:1,places:[7,9,8,5],land:[58,10,8,24]},
  {id:'south-wharf',name:'South Wharf',map:4,station:'Wharf Exchange',minutes:6,lines:2,places:[27,19,6,12],land:[35,43,13,9]}
];
export const amenities = district => district.places.reduce((sum,n)=>sum+n,0);
export function pair(search) {
  const params = new URLSearchParams(search);
  const pick = key => districts.find(d => d.id === params.get(key));
  const a = pick('a') || districts[0];
  const b = pick('b');
  return [a, (b && a !== b) ? b : districts.find(d => d !== a)];
}
export function takeaway(a,b) {
  const [rail,other] = a.minutes < b.minutes ? [a,b] : [b,a];
  const [more,less] = amenities(a)>amenities(b) ? [a,b] : [b,a];
  const mins = other.minutes - rail.minutes;
  const count = amenities(more)-amenities(less);
  const residential = a.land[0]>b.land[0] ? a : b;
  const share = Math.abs(a.land[0]-b.land[0]);
  const access = rail === more ?
    'Start with '+rail.name+'. The walk to rail is '+mins+' minutes shorter and there are '+count+' more amenities within a 10‑minute walk.' :
    'Choose '+rail.name+' for rail access ('+mins+' minutes closer) or '+more.name+' for '+count+' more amenities within a 10‑minute walk.';
  return access+' The residential share is '+share+' percentage points higher in '+residential.name+'.';
}
