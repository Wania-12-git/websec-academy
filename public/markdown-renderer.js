(() => {
  'use strict';

  function escapeHTML(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderInline(value) {
    let text = escapeHTML(value);

    text = text.replace(
      /`([^`]+)`/g,
      '<code>$1</code>'
    );

    text = text.replace(
      /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,
      '<a href="$2" rel="noopener noreferrer">$1</a>'
    );

    text = text.replace(
      /\*\*(.+?)\*\*/g,
      '<strong>$1</strong>'
    );

    text = text.replace(
      /__(.+?)__/g,
      '<strong>$1</strong>'
    );

    text = text.replace(
      /\*(.+?)\*/g,
      '<em>$1</em>'
    );

    text = text.replace(
      /_(.+?)_/g,
      '<em>$1</em>'
    );

    return text;
  }

  function render(markdown) {
    const lines = String(markdown || '')
      .replace(/\r\n/g, '\n')
      .split('\n');

    const output = [];

    let paragraph = [];
    let listType = null;
    let inCode = false;
    let codeLines = [];

    function flushParagraph() {
      if (!paragraph.length) return;

      output.push(
        `<p>${paragraph.map(renderInline).join('<br>')}</p>`
      );

      paragraph = [];
    }

    function closeList() {
      if (!listType) return;

      output.push(`</${listType}>`);
      listType = null;
    }

    function flushCode() {
      const code = escapeHTML(codeLines.join('\n'));

      output.push(
        `<pre><code>${code}</code></pre>`
      );

      codeLines = [];
      inCode = false;
    }

    for (const line of lines) {
      const trimmed = line.trim();

      if (inCode) {
        if (trimmed.startsWith('```')) {
          flushCode();
        } else {
          codeLines.push(line);
        }

        continue;
      }

      if (trimmed.startsWith('```')) {
        flushParagraph();
        closeList();
        inCode = true;
        continue;
      }

      if (!trimmed) {
        flushParagraph();
        closeList();
        continue;
      }

      const heading = trimmed.match(/^(#{1,6})\s+(.+)$/);

      if (heading) {
        flushParagraph();
        closeList();

        const level = heading[1].length;

        output.push(
          `<h${level}>${renderInline(heading[2])}</h${level}>`
        );

        continue;
      }

      const unordered = trimmed.match(/^[-*+]\s+(.+)$/);
      const ordered = trimmed.match(/^\d+\.\s+(.+)$/);

      if (unordered || ordered) {
        flushParagraph();

        const nextType = unordered ? 'ul' : 'ol';

        if (listType !== nextType) {
          closeList();
          listType = nextType;
          output.push(`<${listType}>`);
        }

        const item = unordered
          ? unordered[1]
          : ordered[1];

        output.push(`<li>${renderInline(item)}</li>`);

        continue;
      }

      const quote = trimmed.match(/^>\s?(.*)$/);

      if (quote) {
        flushParagraph();
        closeList();

        output.push(
          `<blockquote><p>${renderInline(quote[1])}</p></blockquote>`
        );

        continue;
      }

      closeList();
      paragraph.push(trimmed);
    }

    flushParagraph();
    closeList();

    if (inCode) {
      flushCode();
    }

    return output.join('\n');
  }

  window.markdownRenderer = {
    render
  };

})();