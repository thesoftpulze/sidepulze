// The settings view inside the panel: the site list (on/off, order, edit,
// remove), the add form, export and import, and the keyboard shortcut.
// Every change is saved to storage; the panel and the background worker
// pick it up from there.

import { hostOf } from '../shared/sites.js';
import { buildCustomSite, exportSites, importSites, saveSites } from '../shared/settings.js';
import { hasAccess, requestAccess } from '../shared/permissions.js';
import { siteIcon } from './site-icon.js';

const $ = (id) => document.getElementById(id);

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
  up: 'M12 19V5M6 11l6-6 6 6',
  down: 'M12 5v14M6 13l6 6 6-6',
  edit: 'M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4',
  remove: 'M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13',
};

export function createSettingsView({ getSites, getIcons, onAdded }) {
  const list = $('site-list');
  const addForm = $('add-form');
  let editingId = null;
  let dragId = null;

  async function save(sites) {
    await saveSites(sites);
  }

  function move(id, offset) {
    const sites = [...getSites()];
    const from = sites.findIndex((site) => site.id === id);
    const to = from + offset;
    if (from < 0 || to < 0 || to >= sites.length) return;
    const [site] = sites.splice(from, 1);
    sites.splice(to, 0, site);
    save(sites);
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

    row.draggable = true;
    row.addEventListener('dragstart', (event) => {
      dragId = site.id;
      row.classList.add('dragging');
      event.dataTransfer.effectAllowed = 'move';
    });
    row.addEventListener('dragend', () => {
      dragId = null;
      row.classList.remove('dragging');
    });
    row.addEventListener('dragover', (event) => {
      if (dragId && dragId !== site.id) event.preventDefault();
    });
    row.addEventListener('drop', (event) => {
      event.preventDefault();
      const sites = [...getSites()];
      const from = sites.findIndex((item) => item.id === dragId);
      const to = sites.findIndex((item) => item.id === site.id);
      if (from < 0 || to < 0) return;
      const [moved] = sites.splice(from, 1);
      sites.splice(to, 0, moved);
      save(sites);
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
    actions.append(
      iconButton(`Move ${site.name} Up`, ICONS.up, () => move(site.id, -1), { disabled: index === 0 }),
      iconButton(`Move ${site.name} Down`, ICONS.down, () => move(site.id, 1), { disabled: index === count - 1 }),
    );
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

    row.append(icon, label, toggle, actions);
    return row;
  }

  function render() {
    const sites = getSites();
    list.replaceChildren(...sites.map((site, index) => renderRow(site, index, sites.length)));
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
      if (getSites().some((item) => hostOf(item.url) === host)) {
        throw new Error(`${host} is already in your list.`);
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

  $('version').textContent = chrome.runtime.getManifest().version;

  function focusAdd() {
    addForm.url.focus();
  }

  return { render, focusAdd };
}
