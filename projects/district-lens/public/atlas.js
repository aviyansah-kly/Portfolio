import {districts, amenities} from './data.js';

const [north,east] = districts;
const notes = {
  rail: `Rail access: North Quay is ${north.minutes} minutes from its station on foot; Eastbank takes ${east.minutes}.`,
  places: `Walkable amenities: Eastbank has ${amenities(east)} places within ten minutes on foot; North Quay has ${amenities(north)}.`,
  land: `Commercial land: ${north.land[1]}% in North Quay, compared with ${east.land[1]}% in Eastbank.`
};
const controls = document.querySelector('.lens-controls');
const figure = document.querySelector('.lens-figure');
const note = document.querySelector('#lens-note');
const buttons = [...controls.querySelectorAll('[data-lens]')];
controls.addEventListener('click', event => {
  const button = event.target.closest('[data-lens]');
  if (!button) return;
  const {lens} = button.dataset;
  if (!Object.hasOwn(notes, lens) || figure.dataset.mode === lens) return;
  figure.dataset.mode = lens;
  for (const option of buttons) option.setAttribute('aria-pressed', String(button === option));
  note.textContent = notes[lens];
  if (matchMedia('(prefers-reduced-motion: no-preference)').matches && note.animate) {
    note.animate([{opacity:.55, transform:'translateY(5px)'}, {opacity:1,transform:'none'}],
      {duration:280,easing:'ease-out'});
  }
});
controls.hidden = false;
