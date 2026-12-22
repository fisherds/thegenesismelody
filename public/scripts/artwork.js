// Artwork page: renders scripts/artwork_data.json into the item list and the sidebar thumbnails.
(function () {
  const list = document.getElementById('gm-art-list');
  const toc = document.getElementById('gm-toc');
  const tocItems = Array.from(toc.querySelectorAll('li[data-section]'));

  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  const isStub = s => !s || /^TODO/i.test(s);

  // Real source URL when we have one; imagekit ones are resized on the fly.
  function imgUrl(item, width) {
    if (item.imagekit_url) return item.imagekit_url + '?tr=w-' + width + ',q-70';
    return item.original_url || item.served_image;
  }

  // The blurb: one field, a blank line starts a new paragraph. "TODO…" shows as a gold stub.
  function blurb(text) {
    if (isStub(text)) return '<p class="gm-art-stub">' + esc(text || 'TODO') + '</p>';
    return String(text).split(/\n\s*\n/).map(t => '<p>' + inline(t.trim()) + '</p>').join('');
  }

  // Tiny markdown for blurbs: [text](https://…) becomes a link (new tab), *text* becomes italic.
  function inline(t) {
    return esc(t)
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
  }

  // What Open in New Tab opens: imagekit when we have it (it can be resized), else the original file.
  function sourceUrl(item) {
    return item.imagekit_url || item.original_url || null;
  }

  // Small tag before Open in New Tab: does the how-to at the bottom of the page work on this URL?
  function sizeTag(item) {
    if (item.imagekit_url) {
      return '<a class="gm-art-tag" href="#image-urls" title="This URL can be resized: see Using BibleProject Image URLs below">ImageKit: resizable</a>';
    }
    return '<span class="gm-art-tag" title="Always the full file: this server can\u2019t resize it">Full size only</span>';
  }

  function renderItem(item) {
    // A one-off item written straight in artwork.html: <template id="gm-art-custom-ID">.
    // The JSON entry still gives it its place on the page and its sidebar thumbnail.
    const custom = document.getElementById('gm-art-custom-' + item.id);
    if (custom) {
      return '<article class="gm-art-item gm-art-custom" id="' + esc(item.id) + '">' + custom.innerHTML + '</article>';
    }
    const link = item.bibleproject_page;
    const img = '<img src="' + esc(imgUrl(item, 480)) + '" alt="' + esc(item.alt_text) + '" loading="lazy">';
    const button = link ? '<p><a class="gm-art-link" href="' + esc(link) + '" target="_blank" rel="noopener">' +
      esc(item.media_label || 'Visit BibleProject') + ' →</a></p>' : '';
    const url = sourceUrl(item);
    return '<article class="gm-art-item" id="' + esc(item.id) + '">' +
      '<h3 class="gm-art-title">' + esc(item.title) + '</h3>' +
      '<p class="gm-art-subtitle">' + esc(item.subtitle || '') + '</p>' +
      '<div class="gm-art-row">' +
        '<div class="gm-art-img">' + (link ? '<a href="' + esc(link) + '" target="_blank" rel="noopener">' + img + '</a>' : img) + '</div>' +
        '<div class="gm-art-text">' + blurb(item.description) + button + '</div>' +
      '</div>' +
      '<div class="gm-art-foot">' +
        '<span class="gm-art-credit">Credit: ' + esc(item.credit) + '</span>' +
        (url ? '<span class="gm-art-foot-right">' + sizeTag(item) +
          '<a class="gm-ik-open" href="' + esc(url) + '" target="_blank" rel="noopener">Open in New Tab</a></span>' : '') +
      '</div>' +
    '</article>';
  }

  fetch('scripts/artwork_data.json')
    .then(r => r.json())
    .then(data => {
      const bySection = {};
      data.images.forEach(i => (bySection[i.section] = bySection[i.section] || []).push(i));

      // The sidebar shows only the major sections; each one collects the thumbnails of
      // its whole group (itself plus the subsections under it). The page keeps the
      // subsection headings, so each piece still shows where it appears in the article.
      const groups = [];
      tocItems.forEach(li => {
        if (li.classList.contains('major') || !groups.length) groups.push({ major: li, sections: [] });
        groups[groups.length - 1].sections.push(li);
      });

      let html = '';
      groups.forEach(({ major, sections }) => {
        const majorLink = major.querySelector('a');
        const groupItems = sections.flatMap(li => bySection[li.dataset.section] || []);
        if (!groupItems.length) {
          // No artwork in this whole group: keep the outline, but dim it and don't link anywhere.
          major.classList.add('gm-no-art');
          majorLink.removeAttribute('href');
          return;
        }
        html += '<h1 class="gm-art-section major" id="' + esc(major.dataset.section) + '">' + esc(majorLink.textContent) + '</h1>';
        sections.forEach(li => {
          const items = bySection[li.dataset.section];
          if (!items) return;
          if (li !== major) {
            html += '<h2 class="gm-art-section" id="' + esc(li.dataset.section) + '">' + esc(li.querySelector('a').textContent) + '</h2>';
          }
          html += items.map(renderItem).join('');
        });

        const thumbs = document.createElement('div');
        thumbs.className = 'gm-toc-thumbs';
        // Neighboring items with the same nav_group share one stacked thumbnail
        const stacks = [];
        groupItems.forEach(i => {
          const last = stacks[stacks.length - 1];
          if (i.nav_group && last && last[0].nav_group === i.nav_group) last.push(i);
          else stacks.push([i]);
        });
        thumbs.innerHTML = stacks.map(g => {
          const imgs = g.map(i => '<img src="' + esc(imgUrl(i, 96)) + '" alt="" loading="lazy">').join('');
          if (g.length === 1) {
            return '<a href="#' + esc(g[0].id) + '" title="' + esc(g[0].title) + '">' + imgs + '</a>';
          }
          return '<a class="gm-toc-stack" href="#' + esc(g[0].id) + '" data-ids="' + esc(g.map(i => i.id).join(' ')) +
            '" title="' + esc(g[0].nav_group + ' (' + g.length + ')') + '">' + imgs + '</a>';
        }).join('');
        major.appendChild(thumbs);
      });
      list.innerHTML = html;

      // Re-apply a #hash now that the targets exist (e.g. artwork.html#foreword-tree)
      if (location.hash) {
        const t = document.getElementById(location.hash.slice(1));
        if (t) { t.scrollIntoView(); location.hash = location.hash; }
      }
      setupScrollspy();
    })
    .catch(err => { list.innerHTML = '<p>Could not load artwork data.</p>'; console.error(err); });

  // Highlight the thumbnail of the item currently on screen
  function setupScrollspy() {
    const thumbLinks = Array.from(toc.querySelectorAll('.gm-toc-thumbs a'));
    const obs = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        thumbLinks.forEach(a => {
          const ids = a.dataset.ids ? a.dataset.ids.split(' ') : [a.getAttribute('href').slice(1)];
          a.classList.toggle('active', ids.includes(e.target.id));
        });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    document.querySelectorAll('.gm-art-item').forEach(el => obs.observe(el));
  }

  // Drawer (same behavior as the article page)
  const overlay = document.getElementById('gm-toc-overlay');
  function openDrawer() {
    toc.classList.add('open');
    overlay.style.display = 'block';
    requestAnimationFrame(() => overlay.classList.add('open'));
  }
  function closeDrawer() {
    toc.classList.remove('open');
    overlay.classList.remove('open');
    overlay.addEventListener('transitionend', () => { overlay.style.display = 'none'; }, { once: true });
  }
  document.getElementById('gm-hamburger').addEventListener('click', openDrawer);
  overlay.addEventListener('click', closeDrawer);
  toc.addEventListener('click', e => { if (e.target.closest('a[href]')) closeDrawer(); });
})();
