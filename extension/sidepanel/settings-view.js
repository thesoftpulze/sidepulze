// The settings view inside the panel: the site list (on/off, order, edit,
// remove), the add form, export and import, the keyboard shortcut, tips and
// reset.
// Every change is saved to storage; the panel and the background worker
// pick it up from there.

import { hostOf } from '../shared/sites.js';
import { ICON_COLORS, buildCustomSite, cleanCustomIcon, exportSites, importSites, saveSites } from '../shared/settings.js';
import { hasAccess, requestAccess } from '../shared/permissions.js';
import { siteIcon } from './site-icon.js';
import { showMenu } from './context-menu.js';
import { MAX_WIDE_WIDTH, MIN_WIDE_WIDTH, saveWideWidth, wideWidth } from './popout.js';
import {
  CHANGELOG_URL,
  UPDATING_URL,
  checkForUpdate,
  currentVersion,
  installedFromFolder,
  setUpdateCheck,
  updateCheckEnabled,
} from '../shared/updates.js';

const $ = (id) => document.getElementById(id);

// Two entries count as the same only when they open the same page, so two
// pages of one site (like claude.ai and claude.ai/duet) can each have a tab.
function addressKey(url) {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const path = parsed.pathname.replace(/\/+$/, '');
    return `${host}${path}${parsed.search}`;
  } catch {
    return url;
  }
}

function findSameAddress(sites, url, exceptId) {
  const key = addressKey(url);
  return sites.find((item) => item.id !== exceptId && addressKey(item.url) === key);
}

function iconButton(label, path, onClick, { disabled = false } = {}) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'icon-button';
  button.title = label;
  button.setAttribute('aria-label', label);
  button.disabled = disabled;
  button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
  button.addEventListener('click', onClick);
  return button;
}

const ICONS = {
  more: 'M5 12h.01M12 12h.01M19 12h.01',
};

export function createSettingsView({ getSites, getIcons, onAdded, onShowTips }) {
  const list = $('site-list');
  const addForm = $('add-form');
  let editingId = null;
  let dragId = null;

  async function save(sites) {
    await saveSites(sites);
  }

  let focusHandleOf = null; // after a keyboard move, focus that row's handle again

  function move(id, offset) {
    const sites = [...getSites()];
    const from = sites.findIndex((site) => site.id === id);
    const to = from + offset;
    if (from < 0 || to < 0 || to >= sites.length) return;
    const [site] = sites.splice(from, 1);
    sites.splice(to, 0, site);
    focusHandleOf = id;
    save(sites);
  }

  function clearDropMarks() {
    for (const row of list.querySelectorAll('.drop-before, .drop-after')) {
      row.classList.remove('drop-before', 'drop-after');
    }
  }

  async function setEnabled(site, enabled, checkbox) {
    // Turning a site on may need access to it first. This runs from the
    // checkbox click, so Chrome lets it ask.
    if (enabled && !(await hasAccess(site)) && !(await requestAccess([site]))) {
      checkbox.checked = false;
      return;
    }
    save(getSites().map((item) => (item.id === site.id ? { ...item, enabled } : item)));
  }

  function showError(form, message) {
    const error = form.querySelector('.form-error');
    error.textContent = message;
    error.hidden = !message;
  }

  // Turns a picture the user picked into a small square PNG, so it stays
  // light enough to keep with the site list.
  // Chrome can't decode SVG with createImageBitmap, so an SVG is drawn
  // through an <img> first. Either way the result is a plain PNG.
  async function loadPicture(file) {
    if (file.type !== 'image/svg+xml') return createImageBitmap(file);
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      if (!img.naturalWidth || !img.naturalHeight) {
        // An SVG without its own size: draw it as a square.
        img.width = 64;
        img.height = 64;
      }
      return img;
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }

  async function iconFromFile(file) {
    const bitmap = await loadPicture(file);
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    const scale = Math.max(size / (bitmap.width || size), size / (bitmap.height || size));
    const width = bitmap.width * scale;
    const height = bitmap.height * scale;
    context.drawImage(bitmap, (size - width) / 2, (size - height) / 2, width, height);
    return canvas.toDataURL('image/png');
  }

  // The icon part of the edit form: the site's own icon, letters or an
  // emoji on a coloured square, or a picture of your own.
  function renderIconChoice(site, onChange) {
    let choice = site.customIcon ? { ...site.customIcon } : null;
    const box = document.createElement('fieldset');
    box.className = 'icon-choice';
    box.innerHTML = `
      <legend>Icon</legend>
      <div class="icon-modes" role="radiogroup" aria-label="Icon">
        <label><input type="radio" name="icon-mode" value="site"> Site's Own</label>
        <label><input type="radio" name="icon-mode" value="text"> Letters</label>
        <label><input type="radio" name="icon-mode" value="image"> Picture</label>
      </div>
      <div class="icon-text" hidden>
        <input name="icon-text" type="text" maxlength="8" placeholder="Like D or 🤝" aria-label="Letters or emoji" autocomplete="off">
        <div class="icon-colors" role="radiogroup" aria-label="Colour"></div>
      </div>
      <div class="icon-image" hidden>
        <button class="button" type="button" data-pick>Choose a Picture</button>
        <input name="icon-file" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden>
      </div>
      <div class="icon-preview" aria-hidden="true"></div>`;
    const modes = box.querySelectorAll('input[name="icon-mode"]');
    const textPart = box.querySelector('.icon-text');
    const imagePart = box.querySelector('.icon-image');
    const textInput = box.querySelector('input[name="icon-text"]');
    const colors = box.querySelector('.icon-colors');
    const fileInput = box.querySelector('input[name="icon-file"]');
    const preview = box.querySelector('.icon-preview');
    let color = choice?.color ?? ICON_COLORS[0];

    for (const value of ICON_COLORS) {
      const swatch = document.createElement('button');
      swatch.type = 'button';
      swatch.className = 'swatch';
      swatch.style.background = value;
      swatch.setAttribute('aria-label', `Colour ${ICON_COLORS.indexOf(value) + 1}`);
      swatch.addEventListener('click', () => {
        color = value;
        update();
      });
      colors.append(swatch);
    }

    function mode() {
      return [...modes].find((input) => input.checked)?.value ?? 'site';
    }

    function update() {
      const current = mode();
      textPart.hidden = current !== 'text';
      imagePart.hidden = current !== 'image';
      [...colors.children].forEach((swatch, index) => swatch.setAttribute('aria-pressed', String(ICON_COLORS[index] === color)));
      if (current === 'text') choice = cleanCustomIcon({ text: textInput.value, color });
      else if (current === 'site') choice = null;
      else if (!choice?.image) choice = null;
      preview.replaceChildren(siteIcon({ ...site, customIcon: choice }, 'site-icon', getIcons()[site.id]));
      onChange(choice);
    }

    const start = site.customIcon?.image ? 'image' : site.customIcon?.text ? 'text' : 'site';
    for (const input of modes) {
      input.checked = input.value === start;
      input.addEventListener('change', update);
    }
    textInput.value = site.customIcon?.text ?? [...site.name.trim()][0]?.toUpperCase() ?? '';
    textInput.addEventListener('input', update);
    box.querySelector('[data-pick]').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files[0];
      fileInput.value = '';
      if (!file) return;
      try {
        choice = { image: await iconFromFile(file) };
      } catch {
        choice = null;
      }
      update();
    });
    update();
    return box;
  }

  function renderEditForm(site) {
    const form = document.createElement('form');
    form.className = 'site-form inline';
    form.noValidate = true;
    // Built-in sites keep their address and name; only the icon can change.
    form.innerHTML = site.builtIn
      ? `
      <p class="form-title"></p>
      <p class="form-error" role="alert" hidden></p>
      <div class="button-row">
        <button class="button primary" type="submit">Save</button>
        <button class="button" type="button" data-cancel>Cancel</button>
      </div>`
      : `
      <label><span>Address</span> <input name="url" type="text" inputmode="url" autocomplete="off" required></label>
      <label><span>Name</span> <input name="name" type="text" autocomplete="off"></label>
      <p class="form-error" role="alert" hidden></p>
      <div class="button-row">
        <button class="button primary" type="submit">Save</button>
        <button class="button" type="button" data-cancel>Cancel</button>
      </div>`;
    if (site.builtIn) form.querySelector('.form-title').textContent = site.name;
    let customIcon = site.customIcon ?? null;
    form.querySelector('.form-error').before(renderIconChoice(site, (icon) => (customIcon = icon)));
    if (!site.builtIn) {
      form.url.value = site.url;
      form.name.value = site.name;
    }
    form.querySelector('[data-cancel]').addEventListener('click', () => {
      editingId = null;
      render();
    });
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (site.builtIn) {
        editingId = null;
        await save(getSites().map((item) => (item.id === site.id ? { ...item, customIcon } : item)));
        return;
      }
      try {
        const updated = buildCustomSite({ name: form.name.value, url: form.url.value }, { ...site, customIcon });
        const same = findSameAddress(getSites(), updated.url, site.id);
        if (same) {
          showError(form, `That address is already in your list as ${same.name}.`);
          return;
        }
        if (!(await hasAccess(updated)) && !(await requestAccess([updated]))) {
          showError(form, `SidePulze needs access to ${hostOf(updated.url)} to show it. Save again and choose Allow.`);
          return;
        }
        editingId = null;
        await save(getSites().map((item) => (item.id === site.id ? updated : item)));
      } catch (error) {
        showError(form, error.message);
      }
    });
    queueMicrotask(() => (site.builtIn ? form.querySelector('input[name="icon-mode"]:checked') : form.url)?.focus());
    return form;
  }

  function renderRow(site, index, count) {
    const row = document.createElement('li');
    row.className = 'site-row';
    row.dataset.siteId = site.id;

    if (site.id === editingId) {
      row.append(renderEditForm(site));
      return row;
    }

    // Drag a row up or down to change the order. It lands above or below the
    // row it's dropped on, depending on which half it was over.
    row.draggable = true;
    row.addEventListener('dragstart', (event) => {
      dragId = site.id;
      row.classList.add('dragging');
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', site.name);
    });
    row.addEventListener('dragend', () => {
      dragId = null;
      row.classList.remove('dragging');
      clearDropMarks();
    });
    row.addEventListener('dragover', (event) => {
      if (!dragId || dragId === site.id) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      const box = row.getBoundingClientRect();
      const below = event.clientY > box.top + box.height / 2;
      clearDropMarks();
      row.classList.add(below ? 'drop-after' : 'drop-before');
    });
    row.addEventListener('dragleave', (event) => {
      if (!row.contains(event.relatedTarget)) row.classList.remove('drop-before', 'drop-after');
    });
    row.addEventListener('drop', (event) => {
      if (!dragId || dragId === site.id) return;
      event.preventDefault();
      const below = row.classList.contains('drop-after');
      clearDropMarks();
      const sites = [...getSites()];
      const from = sites.findIndex((item) => item.id === dragId);
      let to = sites.findIndex((item) => item.id === site.id) + (below ? 1 : 0);
      if (from < 0) return;
      if (from < to) to -= 1;
      if (to === from) return;
      const [moved] = sites.splice(from, 1);
      sites.splice(to, 0, moved);
      save(sites);
    });

    // The handle shows the row can be dragged. With the keyboard, focus it
    // and press the up or down arrow to move the site.
    const handle = document.createElement('button');
    handle.type = 'button';
    handle.className = 'drag-handle';
    handle.title = `Drag to Move ${site.name}`;
    handle.setAttribute('aria-label', `Move ${site.name}. Press the up or down arrow to move it, ${index + 1} of ${count}.`);
    handle.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/></svg>';
    handle.addEventListener('keydown', (event) => {
      const offset = { ArrowUp: -1, ArrowDown: 1 }[event.key];
      if (!offset) return;
      event.preventDefault();
      move(site.id, offset);
    });

    const icon = siteIcon(site, 'site-icon', getIcons()[site.id]);

    const label = document.createElement('div');
    label.className = 'site-label';
    const name = document.createElement('span');
    name.className = 'site-name';
    name.textContent = site.name;
    const host = document.createElement('span');
    host.className = 'site-host';
    host.textContent = hostOf(site.url)?.replace(/^www\./, '') ?? '';
    label.append(name, host);

    const toggle = document.createElement('label');
    toggle.className = 'toggle';
    toggle.title = site.enabled ? `Turn Off ${site.name}` : `Turn On ${site.name}`;
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = site.enabled;
    checkbox.setAttribute('aria-label', `Show ${site.name}`);
    checkbox.addEventListener('change', () => setEnabled(site, checkbox.checked, checkbox));
    const track = document.createElement('span');
    track.className = 'toggle-track';
    track.setAttribute('aria-hidden', 'true');
    toggle.append(checkbox, track);

    // Every row ends with its switch and a ⋯ menu, so the switches line up.
    // The menu holds Edit (or Change Icon for a built-in site) and Remove.
    const more = iconButton(`More for ${site.name}`, ICONS.more, () => {
      const box = more.getBoundingClientRect();
      showMenu(
        box.left,
        box.bottom + 4,
        [
          {
            label: site.builtIn ? 'Change Icon' : 'Edit',
            run: () => {
              editingId = site.id;
              render();
            },
          },
          ...(site.builtIn ? [] : ['separator', { label: `Remove ${site.name}`, run: () => askRemove() }]),
        ],
        more,
      );
    });
    more.classList.add('more-button');
    more.setAttribute('aria-haspopup', 'menu');

    // Ask on the row itself: the side panel can't rely on confirm().
    function askRemove() {
      const confirmRow = document.createElement('div');
      confirmRow.className = 'button-row confirm-row';
      const yes = document.createElement('button');
      yes.type = 'button';
      yes.className = 'button danger';
      yes.textContent = 'Remove';
      yes.addEventListener('click', () => save(getSites().filter((item) => item.id !== site.id)));
      const no = document.createElement('button');
      no.type = 'button';
      no.className = 'button';
      no.textContent = 'Keep';
      no.addEventListener('click', render);
      confirmRow.append(yes, no);
      toggle.replaceWith(confirmRow);
      more.remove();
      queueMicrotask(() => yes.focus());
    }

    row.append(handle, icon, label, toggle, more);
    return row;
  }

  function render() {
    const sites = getSites();
    list.replaceChildren(...sites.map((site, index) => renderRow(site, index, sites.length)));
    if (focusHandleOf) {
      list.querySelector(`[data-site-id="${CSS.escape(focusHandleOf)}"] .drag-handle`)?.focus();
      focusHandleOf = null;
    }
  }

  // Live preview while typing: the site's icon (or its first letter) and the
  // exact address it will open, so a typo shows up before you add it.
  const preview = addForm.querySelector('.add-preview');
  const note = addForm.querySelector('.add-note');
  function updatePreview() {
    showError(addForm, '');
    let site = null;
    try {
      site = buildCustomSite({ name: addForm.name.value, url: addForm.url.value });
    } catch {
      // Not a usable address yet.
    }
    preview.replaceChildren(site ? siteIcon(site, 'add-icon') : '');
    note.textContent = site ? `Opens ${site.url.replace(/\/$/, '')} as "${site.name}"` : '';
  }
  addForm.url.addEventListener('input', updatePreview);
  addForm.name.addEventListener('input', updatePreview);

  addForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    showError(addForm, '');
    try {
      const site = buildCustomSite({ name: addForm.name.value, url: addForm.url.value });
      const host = hostOf(site.url);
      const same = findSameAddress(getSites(), site.url);
      if (same) {
        throw new Error(`${site.url.replace(/^https:\/\//, '').replace(/\/$/, '')} is already in your list as ${same.name}.`);
      }
      if (!(await hasAccess(site)) && !(await requestAccess([site]))) {
        throw new Error(`SidePulze needs access to ${host} to show it. Add it again and choose Allow.`);
      }
      await save([...getSites(), site]);
      addForm.reset();
      updatePreview();
      onAdded?.(site.id);
    } catch (error) {
      showError(addForm, error.message);
    }
  });

  $('export-button').addEventListener('click', () => {
    const blob = new Blob([exportSites(getSites())], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'sidepulze-sites.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });

  const importFile = $('import-file');
  const backupMessage = $('backup-message');
  $('import-button').addEventListener('click', () => importFile.click());
  importFile.addEventListener('change', async () => {
    const file = importFile.files[0];
    importFile.value = '';
    if (!file) return;
    try {
      const sites = importSites(await file.text());
      await save(sites);
      backupMessage.textContent =
        `Imported ${sites.length} sites. Any site SidePulze can't reach yet asks for access when you open it.`;
    } catch (error) {
      backupMessage.textContent = error.message;
    }
    backupMessage.hidden = false;
  });

  chrome.commands.getAll().then((commands) => {
    const shortcut = commands.find((command) => command.name === '_execute_action')?.shortcut;
    $('shortcut-text').textContent = shortcut
      ? `Open SidePulze with ${shortcut}.`
      : 'No shortcut is set to open SidePulze.';
  });
  $('shortcut-button').addEventListener('click', () => {
    chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
  });

  $('tips-button').addEventListener('click', () => onShowTips?.());

  // Reset asks on the spot first, like removing a site. Clearing storage puts
  // back the built-in sites and forgets everything else, then the panel
  // starts again.
  const resetRow = $('reset-row');
  const resetButton = $('reset-button');
  resetButton.addEventListener('click', () => {
    const confirmRow = document.createElement('div');
    confirmRow.className = 'button-row';
    const yes = document.createElement('button');
    yes.type = 'button';
    yes.className = 'button danger';
    yes.textContent = 'Reset Now';
    yes.addEventListener('click', async () => {
      await chrome.storage.local.clear();
      location.reload();
    });
    const no = document.createElement('button');
    no.type = 'button';
    no.className = 'button';
    no.textContent = 'Keep My Sites';
    no.addEventListener('click', () => {
      resetRow.replaceChildren(resetButton);
      resetButton.focus();
    });
    resetRow.replaceChildren(yes, no);
    no.focus();
  });

  $('version').textContent = chrome.runtime.getManifest().version;

  // Pop-out window: the width it opens at, and goes back to from Narrow.
  const widthInput = $('wide-width');
  const widthMessage = $('width-message');
  wideWidth().then((width) => (widthInput.value = String(width)));
  widthInput.addEventListener('change', async () => {
    const asked = Number(widthInput.value);
    if (!Number.isFinite(asked) || !widthInput.value) {
      widthInput.value = String(await wideWidth());
      return;
    }
    const saved = await saveWideWidth(asked);
    widthInput.value = String(saved);
    widthMessage.textContent =
      saved === asked
        ? `Saved. The pop-out window opens ${saved} pixels wide.`
        : `Width can be ${MIN_WIDE_WIDTH} to ${MAX_WIDE_WIDTH} pixels, so it's set to ${saved}.`;
    widthMessage.hidden = false;
  });

  // Updates: a note at the top of settings when a newer version is out, a
  // dot on the settings button, and a switch to turn the check off.
  const updateNote = $('update-note');
  const updateSwitch = $('update-switch');
  const updateStatus = $('update-status');
  $('update-howto').href = UPDATING_URL;
  $('update-changes').href = CHANGELOG_URL;

  function showUpdate(result) {
    const newer = Boolean(result?.newer);
    updateNote.hidden = !newer;
    $('settings-button').classList.toggle('has-update', newer);
    if (newer) {
      $('update-title').textContent = `SidePulze ${result.latest} is out.`;
      $('update-text').textContent = `You have ${currentVersion()}.`;
    }
  }

  async function runCheck(force) {
    const result = await checkForUpdate({ force });
    showUpdate(result);
    return result;
  }

  installedFromFolder().then(async (fromFolder) => {
    if (!fromFolder) {
      // A store install updates itself, so the setting isn't needed.
      $('updates-title').closest('section').hidden = true;
      return;
    }
    updateSwitch.checked = await updateCheckEnabled();
    runCheck(false);
  });

  updateSwitch.addEventListener('change', async () => {
    await setUpdateCheck(updateSwitch.checked);
    if (updateSwitch.checked) runCheck(false);
    else showUpdate(null);
  });

  $('update-now').addEventListener('click', async () => {
    updateStatus.hidden = false;
    if (!updateSwitch.checked) {
      updateStatus.textContent = 'Turn on Check for Updates first.';
      return;
    }
    updateStatus.textContent = 'Checking…';
    const result = await runCheck(true);
    updateStatus.textContent = !result || result.failed
      ? "Couldn't reach GitHub just now. Try again later."
      : result.newer
        ? `SidePulze ${result.latest} is out. See How to Update at the top of settings.`
        : `You have the newest version, ${currentVersion()}.`;
  });

  // Add a Site folds away once you know it's there; the + button opens it.
  const addDetails = $('add-details');

  function focusAdd() {
    addDetails.open = true;
    addForm.url.focus();
  }

  return { render, focusAdd };
}
