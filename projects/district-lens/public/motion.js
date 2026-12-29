const preference = matchMedia('(prefers-reduced-motion: no-preference)');
if (!CSS.supports('animation-timeline: view()') && 'IntersectionObserver' in window) {
  const motion = document.querySelectorAll('[data-entrance], .facts article, #atlas .lens-map img, #visit .visit-photo img, #tradeoffs meter, #team .crew-photo, #try');
  const observer = new IntersectionObserver((entries) => {
    if (!preference.matches) return;
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      target.classList.add('motion-in');
      observer.unobserve(target);
    }
  }, { rootMargin:'0px 0px -8% 0px', threshold:.08 });
  function configure(){
    observer.disconnect();
    if (preference.matches) motion.forEach(node => {
      if (!node.classList.contains('motion-in')) observer.observe(node);
    });
  }
  preference.addEventListener('change',configure);
  configure();
}

