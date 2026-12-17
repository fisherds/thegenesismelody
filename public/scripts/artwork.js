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

  function textBlock(text, cls) {
    if (isStub(text)) return '<p class="gm-art-stub ' + (cls || '') + '">' + esc(text || 'TODO') + '</p>';
    return '<p class="' + (cls || '') + '">' + esc(text) + '</p>';
  }

  function renderItem(item) {
    const link = item.bibleproject_page;
    const img = '<img src="' + esc(imgUrl(item, 480)) + '" alt="' + esc(item.alt_text) + '" loading="lazy">';
    let media = '';
    if (item.media_blurb !== null && item.media_blurb !== undefined) {
      media = '<div class="gm-art-media">' + textBlock(item.media_blurb) +
        (link ? '<p><a class="gm-art-link" href="' + esc(link) + '" target="_blank" rel="noopener">' +
          esc(item.media_label || 'Visit BibleProject') + ' →</a></p>' : '') + '</div>';
    }
    return '<article class="gm-art-item" id="' + esc(item.id) + '">' +
      '<h3 class="gm-art-title">' + esc(item.title) + '</h3>' +
      '<p class="gm-art-subtitle">' + esc(item.subtitle || '') + '</p>' +
      '<div class="gm-art-row">' +
        '<div class="gm-art-img">' + (link ? '<a href="' + esc(link) + '" target="_blank" rel="noopener">' + img + '</a>' : img) + '</div>' +
        '<div class="gm-art-text">' + textBlock(item.description) + media +
          '<p class="gm-art-credit">Credit: ' + esc(item.credit) + '</p>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  fetch('scripts/artwork_data.json')
    .then(r => r.json())
    .then(data => {
      const bySection = {};
      data.images.forEach(i => (bySection[i.section] = bySection[i.section] || []).push(i));

      let html = '';
      tocItems.forEach(li => {
        const id = li.dataset.section;
        const items = bySection[id];
        const a = li.querySelector('a');
        if (!items) {
          // No artwork in this section: keep the outline, but dim it and don't link anywhere.
          li.classList.add('gm-no-art');
          a.removeAttribute('href');
          return;
        }
        const tag = li.classList.contains('major') ? 'h1' : 'h2';
        html += '<' + tag + ' class="gm-art-section' + (tag === 'h1' ? ' major' : '') + '" id="' + id + '">' + esc(a.textContent) + '</' + tag + '>';
        html += items.map(renderItem).join('');

        const thumbs = document.createElement('div');
        thumbs.className = 'gm-toc-thumbs';
        thumbs.innerHTML = items.map(i =>
          '<a href="#' + esc(i.id) + '" title="' + esc(i.title) + '"><img src="' + esc(imgUrl(i, 96)) + '" alt="" loading="lazy"></a>').join('');
        li.appendChild(thumbs);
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
        thumbLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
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
