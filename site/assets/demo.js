// The example panel on the landing page: click a tab (or use the arrow
// keys) to switch sites, the same way the real panel works.
document.addEventListener('DOMContentLoaded', () => {
  const tablist = document.querySelector('.mock-tabs');
  if (!tablist) return;
  const tabs = [...tablist.querySelectorAll('[role="tab"]')];
  const indicator = tablist.querySelector('.mock-indicator');

  function moveIndicator(tab) {
    const x = tab.offsetLeft + (tab.offsetWidth - indicator.offsetWidth) / 2;
    indicator.style.transform = `translateX(${x}px)`;
  }

  function select(tab, focus) {
    for (const other of tabs) {
      const selected = other === tab;
      other.setAttribute('aria-selected', String(selected));
      other.tabIndex = selected ? 0 : -1;
      document.getElementById(other.getAttribute('aria-controls')).hidden = !selected;
    }
    moveIndicator(tab);
    if (focus) tab.focus();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(tab, false));
    tab.addEventListener('keydown', (event) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      select(tabs[(index + step + tabs.length) % tabs.length], true);
    });
  });

  const current = tabs.find((tab) => tab.getAttribute('aria-selected') === 'true') ?? tabs[0];
  moveIndicator(current);
  window.addEventListener('resize', () => moveIndicator(tabs.find((t) => t.tabIndex === 0)));
});
