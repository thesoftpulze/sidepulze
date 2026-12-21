// Shows CHANGELOG.md (copied next to this page when the site is published)
// as HTML. Handles the small set of Markdown the changelog uses: headings,
// bullet lists, paragraphs, links, `code`, **bold** and <kbd> keys.
(async () => {
  const target = document.getElementById('changelog');
  if (!target) return;

  const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const inline = (text) =>
    escape(text)
      .replace(/&lt;kbd&gt;(.*?)&lt;\/kbd&gt;/g, '<kbd>$1</kbd>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>')
      .replace(/(^|[\s(])(https:\/\/[^\s<)]+)/g, '$1<a href="$2">$2</a>');

  let markdown;
  try {
    const response = await fetch('CHANGELOG.md', { cache: 'no-cache' });
    if (!response.ok) throw new Error(response.status);
    markdown = await response.text();
  } catch {
    target.innerHTML =
      '<p>The changelog couldn\'t load here. Read it on <a href="https://github.com/thesoftpulze/sidepulze/blob/main/CHANGELOG.md">GitHub</a>.</p>';
    return;
  }

  const html = [];
  let list = false;
  const closeList = () => {
    if (list) html.push('</ul>');
    list = false;
  };
  // Skip the file's own title and intro: the page has its own.
  const lines = markdown.split('\n');
  const first = lines.findIndex((line) => line.startsWith('## '));
  for (const line of lines.slice(first < 0 ? 0 : first)) {
    if (line.startsWith('## ')) {
      closeList();
      const title = line.slice(3).trim() === 'Unreleased' ? 'Coming in the Next Version' : line.slice(3);
      html.push(`<h2>${inline(title)}</h2>`);
    } else if (line.startsWith('### ')) {
      closeList();
      html.push(`<h3>${inline(line.slice(4))}</h3>`);
    } else if (line.startsWith('- ')) {
      if (!list) html.push('<ul>');
      list = true;
      html.push(`<li>${inline(line.slice(2))}</li>`);
    } else if (line.trim()) {
      closeList();
      html.push(`<p>${inline(line)}</p>`);
    } else {
      closeList();
    }
  }
  closeList();
  target.innerHTML = html.join('\n');
})();
