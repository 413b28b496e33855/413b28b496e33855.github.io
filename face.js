// 0c0: the tab icon is a face (0 c 0) that blinks now and then. No network requests.
(() => {
  const link = document.querySelector('link[rel="icon"][type="image/svg+xml"]');
  if (!link || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const url = svg => "data:image/svg+xml," + encodeURIComponent(svg);
  const OPEN = url("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><style>.e{stroke:#d8dee4}.m{stroke:#7fd1b9}@media (prefers-color-scheme: light){.e{stroke:#1d2125}.m{stroke:#1f7a63}}</style><g class='e' fill='none' stroke-width='9' stroke-linecap='round'><ellipse cx='19' cy='50' rx='12' ry='22'/><ellipse cx='81' cy='50' rx='12' ry='22'/></g><path class='m' d='M56.4 51.6A9 9 0 1 0 56.4 64.4' fill='none' stroke-width='8' stroke-linecap='round'/></svg>"), SHUT = url("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><style>.e{stroke:#d8dee4}.m{stroke:#7fd1b9}@media (prefers-color-scheme: light){.e{stroke:#1d2125}.m{stroke:#1f7a63}}</style><g class='e' fill='none' stroke-width='9' stroke-linecap='round'><path d='M8 50h22M70 50h22'/></g><path class='m' d='M56.4 51.6A9 9 0 1 0 56.4 64.4' fill='none' stroke-width='8' stroke-linecap='round'/></svg>");
  link.href = OPEN;
  const blink = () => {
    if (!document.hidden) {
      link.href = SHUT;
      setTimeout(() => { link.href = OPEN; }, 170);
      if (Math.random() < 0.25) setTimeout(() => { link.href = SHUT; setTimeout(() => { link.href = OPEN; }, 150); }, 330);  // sometimes a double blink
    }
    setTimeout(blink, 3500 + Math.random() * 5500);
  };
  setTimeout(blink, 2000 + Math.random() * 2000);
})();
