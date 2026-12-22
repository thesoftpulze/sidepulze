// A short tour of the panel: one tip at a time, each pointing at the part of
// the tab bar it explains. It opens by itself the first time, can be skipped
// at any point, moves forward and back, and comes back from Settings > Show Tips.

const SEEN_KEY = 'tipsSeen';

function steps({ inPopout, shortcut }) {
  return [
    {
      target: '#tab-bar',
      title: 'Your Sites, One Tab Each',
      text: 'Each tab is the real site, signed in with your own account. Click a tab to switch: nothing reloads, so you keep your place.',
    },
    {
      target: '#tab-bar',
      title: 'Right-Click or Drag a Tab',
      text: 'Right-click a tab to reload it, go back to its start page, or copy its address. Drag a tab along the bar to change the order.',
    },
    {
      target: '#add-button',
      title: 'Add Any Site',
      text: 'Click + and type an address, like notion.so. The new site opens in its own tab straight away.',
    },
    inPopout
      ? {
          target: '#popout-button',
          title: 'Back to the Side Panel',
          text: 'This window keeps every site loaded while it is minimized. The arrow button next to it switches the window to a narrow strip of icons and back. Click this button to go back to the side panel.',
        }
      : {
          target: '#popout-button',
          title: 'Pop Out to Keep Sites Loaded',
          text: 'Closing the side panel reloads the sites next time. Pop SidePulze out into its own window and minimize it to keep everything as it is.',
        },
    {
      target: '#settings-button',
      title: 'Settings',
      text: 'Turn sites on or off, drag them into order, back up your list, or reset SidePulze. You can see these tips again from here.',
    },
    {
      target: null,
      title: 'Open SidePulze Quickly',
      text: shortcut
        ? `Press ${shortcut} to open the panel from any page. That's the tour: you're ready to go.`
        : 'Set a keyboard shortcut in Settings to open the panel from any page. That\'s the tour: you\'re ready to go.',
    },
  ];
}

export async function tipsSeen() {
  const { [SEEN_KEY]: seen } = await chrome.storage.local.get(SEEN_KEY);
  return seen === true;
}

let open = null; // the tour on screen, so it never opens twice

/** Shows the tour from the first tip. */
export async function showTips({ inPopout = false } = {}) {
  if (open) return;
  const commands = await chrome.commands.getAll().catch(() => []);
  const shortcut = commands.find((command) => command.name === '_execute_action')?.shortcut;
  const list = steps({ inPopout, shortcut });
  const returnFocus = document.activeElement;
  let index = 0;

  const layer = document.createElement('div');
  layer.className = 'tips-layer';
  const spot = document.createElement('div');
  spot.className = 'tips-spot';
  spot.setAttribute('aria-hidden', 'true');
  const card = document.createElement('section');
  card.className = 'tips-card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  card.setAttribute('aria-labelledby', 'tips-heading');
  card.innerHTML = `
    <p class="tips-count"></p>
    <h2 id="tips-heading" tabindex="-1"></h2>
    <p class="tips-text"></p>
    <div class="tips-buttons">
      <button type="button" class="button tips-skip">Skip Tips</button>
      <span class="tips-nav">
        <button type="button" class="button tips-back">Back</button>
        <button type="button" class="button primary tips-next">Next</button>
      </span>
    </div>`;
  layer.append(spot, card);
  document.body.append(layer);

  const count = card.querySelector('.tips-count');
  const heading = card.querySelector('h2');
  const text = card.querySelector('.tips-text');
  const back = card.querySelector('.tips-back');
  const next = card.querySelector('.tips-next');
  const skip = card.querySelector('.tips-skip');

  function place() {
    const step = list[index];
    const target = step.target && document.querySelector(step.target);
    const box = target && !target.hidden ? target.getBoundingClientRect() : null;
    const margin = 8;
    if (box && box.width) {
      const pad = 3;
      spot.hidden = false;
      Object.assign(spot.style, {
        left: `${box.left - pad}px`,
        top: `${box.top - pad}px`,
        width: `${box.width + pad * 2}px`,
        height: `${box.height + pad * 2}px`,
      });
      layer.classList.remove('dim');
      const top = Math.min(box.bottom + 12, window.innerHeight - card.offsetHeight - margin);
      card.style.top = `${Math.max(margin, top)}px`;
    } else {
      spot.hidden = true;
      layer.classList.add('dim');
      card.style.top = `${Math.max(margin, (window.innerHeight - card.offsetHeight) / 2)}px`;
    }
  }

  function show(nextIndex) {
    index = nextIndex;
    const step = list[index];
    count.textContent = `Tip ${index + 1} of ${list.length}`;
    heading.textContent = step.title;
    text.textContent = step.text;
    back.disabled = index === 0;
    const last = index === list.length - 1;
    next.textContent = last ? 'Done' : 'Next';
    skip.hidden = last;
    place();
    heading.focus();
  }

  function close() {
    chrome.storage.local.set({ [SEEN_KEY]: true });
    window.removeEventListener('resize', place);
    document.removeEventListener('keydown', onKey, true);
    layer.remove();
    open = null;
    if (returnFocus?.isConnected) returnFocus.focus();
  }

  function onKey(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'ArrowRight' && event.target.tagName !== 'INPUT') {
      event.preventDefault();
      if (index < list.length - 1) show(index + 1);
    } else if (event.key === 'ArrowLeft' && event.target.tagName !== 'INPUT') {
      event.preventDefault();
      if (index > 0) show(index - 1);
    } else if (event.key === 'Tab') {
      // Keep the keyboard inside the tips card while it is open.
      const buttons = [...card.querySelectorAll('button')].filter((b) => !b.disabled && !b.hidden);
      const first = buttons[0];
      const lastButton = buttons[buttons.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === heading)) {
        event.preventDefault();
        lastButton.focus();
      } else if (!event.shiftKey && document.activeElement === lastButton) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  back.addEventListener('click', () => index > 0 && show(index - 1));
  next.addEventListener('click', () => (index < list.length - 1 ? show(index + 1) : close()));
  skip.addEventListener('click', close);
  // Clicking outside the card does nothing, so a stray click doesn't end the tour.
  layer.addEventListener('click', (event) => event.stopPropagation());
  window.addEventListener('resize', place);
  document.addEventListener('keydown', onKey, true);

  open = { close };
  show(0);
}
