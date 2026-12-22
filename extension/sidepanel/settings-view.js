// The settings view inside the panel: the site list (on/off, order, edit,
// remove), the add form, export and import, the keyboard shortcut, tips and
// reset.
// Every change is saved to storage; the panel and the background worker
// pick it up from there.

import { hostOf } from '../shared/sites.js';
import { buildCustomSite, exportSites, importSites, saveSites } from '../shared/settings.js';
import { hasAccess, requestAccess } from '../shared/permissions.js';
import { siteIcon } from './site-icon.js';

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
  edit: 'M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4',
  remove: 'M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13',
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

  function renderEditForm(site) {
    const form = document.createElement('form');
    form.className = 'site-form inline';
    form.noValidate = true;
    form.innerHTML = `
      <label><span>Address</span> <input name="url" type="text" inputmode="url" autocomplete="off" required></label>
      <label><span>Name</span> <input name="name" type="text" autocomplete="off"></label>
      <p class="form-error" role="alert" hidden></p>
      <div class="button-row">
        <button class="button primary" type="submit">Save</button>
        <button class="button" type="button" data-cancel>Cancel</button>
      </div>`;
    form.url.value = site.url;
    form.name.value = site.name;
    form.querySelector('[data-cancel]').addEventListener('click', () => {
      editingId = null;
      render();
    });
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      try {
        const updated = buildCustomSite({ name: form.name.value, url: form.url.value }, site);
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
    queueMicrotask(() => form.url.focus());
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

    const actions = document.createElement('div');
    actions.className = 'site-actions';
    if (!site.builtIn) {
      actions.append(
        iconButton(`Edit ${site.name}`, ICONS.edit, () => {
          editingId = site.id;
          render();
        }),
        iconButton(`Remove ${site.name}`, ICONS.remove, () => {
          // Ask on the row itself: the side panel can't rely on confirm().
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
          actions.replaceWith(confirmRow);
          yes.focus();
        }),
      );
    }

    row.append(handle, icon, label, toggle, actions);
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

  function focusAdd() {
    addForm.url.focus();
  }

  return { render, focusAdd };
}
