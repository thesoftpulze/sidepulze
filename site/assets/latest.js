// Fills in the newest version number on the landing page, read from the
// changelog that the site deploy copies next to this page. If it can't be
// read, the page keeps its plain wording.
document.addEventListener('DOMContentLoaded', async () => {
  const targets = document.querySelectorAll('[data-template]');
  if (!targets.length) return;
  try {
    const response = await fetch('CHANGELOG.md', { cache: 'no-cache' });
    if (!response.ok) return;
    const version = (await response.text()).match(/^## (\d+\.\d+\.\d+)/m)?.[1];
    if (!version) return;
    for (const target of targets) target.textContent = target.dataset.template.replace('{v}', version);
  } catch {
    // Offline or blocked: keep the default text.
  }
});
