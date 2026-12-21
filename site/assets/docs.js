// On small screens the docs menu is a sideways row; bring the current page
// into view so you can see where you are.
document.addEventListener('DOMContentLoaded', () => {
  const current = document.querySelector('.docs-nav [aria-current="page"]');
  const row = current?.closest('ul');
  if (!current || !row || row.scrollWidth <= row.clientWidth) return;
  row.scrollLeft = current.offsetLeft - (row.clientWidth - current.offsetWidth) / 2;
});
