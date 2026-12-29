const guide = document.getElementById('guide');
for (const button of document.querySelectorAll('[data-guide]')) {
  button.addEventListener('click', () => guide.showModal());
}
guide.addEventListener('click', e => {
  if (e.target !== guide) return;
  const b = guide.getBoundingClientRect();
  if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) guide.close();
});
