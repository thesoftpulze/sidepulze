// A small menu: the tab menu (right-click, or the menu key or Shift+F10 on
// a focused tab) and the ⋯ menu on each site in settings. Arrow keys move, Enter picks, Escape
// or a click anywhere else closes it.

let open = null;

function close() {
  if (!open) return;
  open.menu.remove();
  document.removeEventListener('pointerdown', open.onOutside, true);
  window.removeEventListener('blur', close);
  open.returnFocus?.focus();
  open = null;
}

/**
 * Shows a menu at (x, y). Each item is { label, run, icon? } or the string
 * 'separator'. `icon` is an element shown before the label. `returnFocus` gets focus back when the menu closes.
 */
export function showMenu(x, y, items, returnFocus) {
  close();
  const menu = document.createElement('div');
  menu.className = 'context-menu';
  menu.role = 'menu';

  const buttons = [];
  for (const item of items) {
    if (item === 'separator') {
      const line = document.createElement('div');
      line.className = 'context-separator';
      line.role = 'separator';
      menu.append(line);
      continue;
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.role = 'menuitem';
    button.tabIndex = -1;
    if (item.icon) {
      button.classList.add('with-icon');
      const label = document.createElement('span');
      label.textContent = item.label;
      button.append(item.icon, label);
    } else {
      button.textContent = item.label;
    }
    if (item.current) button.setAttribute('aria-current', 'true');
    button.addEventListener('click', () => {
      close();
      item.run();
    });
    buttons.push(button);
    menu.append(button);
  }

  menu.addEventListener('keydown', (event) => {
    const index = buttons.indexOf(document.activeElement);
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      buttons[(index + step + buttons.length) % buttons.length].focus();
    } else if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault();
      close();
    }
  });

  document.body.append(menu);
  // Keep the menu inside the panel.
  const { width, height } = menu.getBoundingClientRect();
  menu.style.left = `${Math.max(4, Math.min(x, innerWidth - width - 4))}px`;
  menu.style.top = `${Math.max(4, Math.min(y, innerHeight - height - 4))}px`;

  const onOutside = (event) => {
    if (!menu.contains(event.target)) close();
  };
  document.addEventListener('pointerdown', onOutside, true);
  window.addEventListener('blur', close);
  open = { menu, onOutside, returnFocus };
  buttons[0]?.focus();
}
