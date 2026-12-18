(() => {
  const state = {
    images: [], videoFile: null, videoPath: null, videoName: '',
    posterFile: null, posterPath: null, videoMode: 'yt',
    originalDate: null, publishedAt: null, adminPosts: []
  };
  const maxImages = 8;
  const mediaMax = 24 * 1024 * 1024;
  const icon = (name, hidden = true) => {
    const el = document.createElement('i');
    el.className = `fa-solid ${name}`;
    if (hidden) el.setAttribute('aria-hidden', 'true');
    return el;
  };
  const byId = id => document.getElementById(id);
  const node = (tag, className, text) => { const el = document.createElement(tag); if (className) el.className = className; if (text) el.textContent = text; return el; };
  const newBtn = (text, className = 'btn btn-outline btn-sm') => {
    const b = document.createElement('button'); b.type = 'button'; b.className = className; b.textContent = text; return b;
  };
  const safeMediaUrl = value => {
    try { const url = new URL(String(value || ''), location.href); return ['http:', 'https:'].includes(url.protocol) ? url.href : ''; }
    catch (_) { return ''; }
  };
  const fileToBlob = file => file;
  const setStatus = (message, type = 'alert-load') => {
    const host = byId('blogPublishStatus');
    if (!host) return;
    host.textContent = message;
    host.className = `alert show ${type}`;
    host.setAttribute('role', 'status');
  };
  const setPosterStatus = message => { const el = byId('blogPosterStatus'); if (el) el.textContent = message; };
  const objectUrl = item => item.file ? (item.preview || (item.preview = URL.createObjectURL(item.file))) : safeMediaUrl(item.path);

  function cleanupImage(item) { if (item?.preview?.startsWith('blob:')) URL.revokeObjectURL(item.preview); }
  function moveImage(from, to) {
    if (to < 0 || to >= state.images.length || from === to) return;
    const [image] = state.images.splice(from, 1);
    state.images.splice(to, 0, image);
    renderImageList(); blogUpdatePreview();
  }
  function renderImageList() {
    const host = byId('blogImageList');
    if (!host) return;
    host.replaceChildren();
    state.images.forEach((item, index) => {
      const row = document.createElement('div'); row.className = 'blog-media-item'; row.draggable = true; row.dataset.imageIndex = String(index);
      const img = document.createElement('img'); img.src = objectUrl(item) || ''; img.alt = item.alt || 'Image preview'; img.loading = 'lazy';
      const fields = document.createElement('div'); fields.className = 'blog-media-fields';
      const alt = document.createElement('input'); alt.type = 'text'; alt.maxLength = 180; alt.value = item.alt || ''; alt.placeholder = 'Describe the image (required)'; alt.setAttribute('aria-label', `Alt text for image ${index + 1}`);
      alt.addEventListener('input', () => { item.alt = alt.value; img.alt = item.alt || 'Image preview'; blogUpdatePreview(); });
      const caption = document.createElement('input'); caption.type = 'text'; caption.maxLength = 160; caption.value = item.caption || ''; caption.placeholder = 'Caption (optional)'; caption.setAttribute('aria-label', `Caption for image ${index + 1}`);
      caption.addEventListener('input', () => { item.caption = caption.value; });
      fields.append(alt, caption);
      const remove = newBtn('Remove'); remove.setAttribute('aria-label', `Remove image ${index + 1}`);
      remove.addEventListener('click', () => { cleanupImage(item); state.images.splice(index, 1); renderImageList(); blogUpdatePreview(); });
      const actions = document.createElement('div'); actions.className = 'blog-media-actions';
      const up = newBtn('↑', 'btn-icon'); up.setAttribute('aria-label', `Move image ${index + 1} earlier`); up.disabled = index === 0; up.addEventListener('click', () => moveImage(index, index - 1));
      const down = newBtn('↓', 'btn-icon'); down.setAttribute('aria-label', `Move image ${index + 1} later`); down.disabled = index === state.images.length - 1; down.addEventListener('click', () => moveImage(index, index + 1));
      actions.append(up, down, remove);
      row.addEventListener('dragstart', event => { event.dataTransfer.setData('text/plain', String(index)); row.classList.add('is-dragging'); });
      row.addEventListener('dragend', () => row.classList.remove('is-dragging'));
      row.addEventListener('dragover', event => { event.preventDefault(); row.classList.add('is-drop-target'); });
      row.addEventListener('dragleave', () => row.classList.remove('is-drop-target'));
      row.addEventListener('drop', event => { event.preventDefault(); row.classList.remove('is-drop-target'); const from = Number(event.dataTransfer.getData('text/plain')); if (Number.isInteger(from)) moveImage(from, index); });
      row.append(img, fields, actions); host.append(row);
    });
  }

  async function processImageFiles(files, input) {
    files = Array.from(files || []).filter(file => file.type.startsWith('image/'));
    if (!files.length) return;
    if (state.images.length + files.length > maxImages) {
      setStatus(`A post can have up to ${maxImages} images. Remove an image or choose fewer files.`, 'alert-bad');
      if (input) input.value = ''; return;
    }
    setStatus('Preparing images…');
    try {
      for (const file of files) {
        if (!file.type.startsWith('image/')) throw new Error(`${file.name} is not an image.`);
        const compressed = await compressImage(file, 1600, .8);
        state.images.push({ file: compressed, path: null, alt: '', caption: '', name: file.name, preview: URL.createObjectURL(compressed) });
      }
      renderImageList(); blogUpdatePreview(); setStatus('Images ready. Add descriptive alt text before publishing.', 'alert-ok');
    } catch (error) { setStatus(error.message || 'Could not prepare that image.', 'alert-bad'); }
    finally { if (input) input.value = ''; }
  }

  async function blogHandleImageSelect(event) {
    const files = Array.from(event.target.files || []);
    if (files.some(file => !file.type.startsWith('image/'))) { setStatus('Choose image files for the photo area.', 'alert-bad'); event.target.value = ''; return; }
    await processImageFiles(files, event.target);
  }

  function setVideoMode(mode) {
    state.videoMode = mode;
    byId('blogVidYt')?.classList.toggle('active', mode === 'yt');
    byId('blogVidUp')?.classList.toggle('active', mode === 'upload');
    if (byId('blogVideoYtWrap')) byId('blogVideoYtWrap').style.display = mode === 'yt' ? 'block' : 'none';
    if (byId('blogVideoUpWrap')) byId('blogVideoUpWrap').style.display = mode === 'upload' ? 'block' : 'none';
    blogUpdatePreview();
  }

  async function createPosterFromVideo(file) {
    const url = URL.createObjectURL(file);
    try {
      const video = document.createElement('video'); video.muted = true; video.preload = 'metadata'; video.src = url;
      await new Promise((resolve, reject) => { video.onloadeddata = resolve; video.onerror = () => reject(new Error('A poster frame could not be generated.')); });
      try { video.currentTime = Math.min(.35, Math.max(0, (video.duration || 1) / 4)); } catch (_) {}
      await new Promise(resolve => { if (video.readyState >= 2) resolve(); else { video.onseeked = resolve; setTimeout(resolve, 700); } });
      const canvas = document.createElement('canvas');
      const scale = Math.min(1, 1400 / Math.max(video.videoWidth || 1, video.videoHeight || 1));
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale)); canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      const ctx = canvas.getContext('2d'); if (!ctx) return null;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      return await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .8));
    } catch (_) { return null; }
    finally { URL.revokeObjectURL(url); }
  }

  async function blogHandleVideoSelect(event) {
    await processVideoFile(event.target.files?.[0], event.target);
  }

  async function processVideoFile(file, input) {
    if (!file) return;
    if (!file.type.startsWith('video/')) { setStatus('Choose a valid video file.', 'alert-bad'); if (input) input.value = ''; return; }
    if (file.size > 20 * 1024 * 1024) { setStatus('Video must be 20 MB or smaller.', 'alert-bad'); if (input) input.value = ''; return; }
    state.videoFile = file; state.videoPath = null; state.videoName = file.name; state.posterPath = null; state.posterFile = null;
    byId('blogVideoFileName').textContent = `${file.name} (${(file.size / 1024 / 1024).toFixed(1)} MB)`;
    byId('blogVideoPreviewWrap').style.display = 'flex';
    setVideoMode('upload'); setPosterStatus('Generating poster frame…');
    state.posterFile = await createPosterFromVideo(file);
    setPosterStatus(state.posterFile ? 'Poster frame ready. Choose another image below to replace it.' : 'Choose a poster image below for the video preview.');
    blogUpdatePreview(); if (input) input.value = '';
  }

  function installDropzone(id, accept, handler) {
    const zone = byId(id); if (!zone) return;
    for (const eventName of ['dragenter', 'dragover']) zone.addEventListener(eventName, event => { event.preventDefault(); zone.classList.add('is-dragover'); });
    for (const eventName of ['dragleave', 'dragend']) zone.addEventListener(eventName, event => { if (!event.relatedTarget || !zone.contains(event.relatedTarget)) zone.classList.remove('is-dragover'); });
    zone.addEventListener('drop', event => { event.preventDefault(); zone.classList.remove('is-dragover'); const files = Array.from(event.dataTransfer?.files || []); if (accept === 'image') handler(files, byId('blogImageFile')); else handler(files[0], byId('blogVideoFile')); });
  }

  async function blogHandlePosterSelect(event) {
    const file = event.target.files?.[0]; if (!file) return;
    try { state.posterFile = await compressImage(file, 1400, .8); state.posterPath = null; setPosterStatus(`Poster ready · ${file.name}`); blogUpdatePreview(); }
    catch (error) { setStatus(error.message || 'Could not prepare the poster image.', 'alert-bad'); }
    finally { event.target.value = ''; }
  }

  function clearVideo() {
    state.videoFile = null; state.videoPath = null; state.videoName = ''; state.posterFile = null; state.posterPath = null;
    if (byId('blogVideoFile')) byId('blogVideoFile').value = '';
    if (byId('blogPosterFile')) byId('blogPosterFile').value = '';
    if (byId('blogVideoPreviewWrap')) byId('blogVideoPreviewWrap').style.display = 'none';
    if (byId('blogVideoFileName')) byId('blogVideoFileName').textContent = '';
    setPosterStatus(''); blogUpdatePreview();
  }

  function clearImages() {
    state.images.forEach(cleanupImage); state.images = [];
    if (byId('blogImageFile')) byId('blogImageFile').value = '';
    renderImageList(); blogUpdatePreview();
  }

  function linkifyText(raw) {
    const parts = String(raw).split(/(https?:\/\/[^\s<]+)/gi);
    return parts.map(part => {
      if (!/^https?:\/\//i.test(part)) return escapeHtml(part);
      const trailing = (part.match(/[),.!?;:]+$/) || [''])[0];
      const candidate = trailing ? part.slice(0, -trailing.length) : part;
      try {
        const url = new URL(candidate);
        if (!['http:', 'https:'].includes(url.protocol)) return escapeHtml(part);
        return `<a href="${escapeHtml(url.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(candidate)}</a>${escapeHtml(trailing)}`;
      } catch (_) { return escapeHtml(part); }
    }).join('');
  }

  function blogUpdatePreview() {
    const box = byId('blogPreviewBox'); if (!box) return;
    const title = byId('blogTitle').value.trim();
    const tag = byId('blogTag').value.trim() || 'Reflection';
    const text = byId('blogContent').value.trim();
    const quote = byId('blogQuote').value.trim();
    box.replaceChildren();
    if (!title && !text && !state.images.length && !state.videoFile && !state.videoPath && !byId('blogVideoUrl').value.trim()) {
      box.textContent = 'Start writing to preview the feed card and post.'; return;
    }
    const meta = document.createElement('div'); meta.className = 'blog-tag'; meta.textContent = `${tag} · ${state.videoMode === 'upload' && (state.videoFile || state.videoPath) ? 'Video' : state.images.length ? `${state.images.length} image${state.images.length > 1 ? 's' : ''}` : 'Reflection'}`;
    const h = document.createElement('h3'); h.textContent = title || 'Post title';
    const p = document.createElement('p'); p.textContent = text.split(/\n\s*\n/).map(line => line.trim()).find(Boolean) || 'Your first paragraph will be the feed preview.';
    box.append(meta, h, p);
    if (state.images[0]) { const img=document.createElement('img');img.src=objectUrl(state.images[0]);img.alt=state.images[0].alt||'Preview image';img.loading='lazy';img.style.cssText='display:block;width:min(100%,220px);max-height:150px;object-fit:cover;border-radius:10px;margin:8px 0';box.append(img); }
    else if (state.posterFile) { const img=document.createElement('img');img.src=URL.createObjectURL(state.posterFile);img.alt='Video poster preview';img.style.cssText='display:block;width:min(100%,220px);max-height:150px;object-fit:cover;border-radius:10px;margin:8px 0';box.append(img); }
    if (quote) { const q=document.createElement('blockquote');q.textContent=quote;box.append(q); }
  }

  const escAttr = value => escapeHtml(String(value || ''));
  function buildArticle(id, title, tag, content, quote, lang, originalDate, publishedAt, images, videoPath, videoUrl, posterPath) {
    const now = new Date();
    const iso = publishedAt || now.toISOString();
    const label = originalDate || formatDateTime(now);
    const h1Class = lang === 'bn' ? 'article-h1-bn' : 'article-h1';
    const paragraphs = content.split(/\n\s*\n/).map(value => value.trim()).filter(Boolean);
    const imageHtml = images.length > 1
      ? `\n        <div class="article-gallery" data-layout="grid">\n${images.map(image => `          <figure><img src="${escAttr(image.path)}" alt="${escAttr(image.alt)}" loading="lazy" decoding="async">${image.caption ? `<figcaption>${escAttr(image.caption)}</figcaption>` : ''}</figure>`).join('\n')}\n        </div>`
      : images.length === 1
        ? `\n        <div class="article-image"><img src="${escAttr(images[0].path)}" alt="${escAttr(images[0].alt)}" loading="lazy" decoding="async">${images[0].caption ? `<p class="article-caption">${escAttr(images[0].caption)}</p>` : ''}</div>` : '';
    let videoHtml = '';
    if (videoPath) videoHtml = `\n        <div class="article-video"><video controls preload="none" src="${escAttr(videoPath)}"${posterPath ? ` poster="${escAttr(posterPath)}"` : ''} aria-label="Video for ${escAttr(title)}"></video></div>`;
    else if (videoUrl) {
      const ytId = extractYouTubeId(videoUrl);
      if (ytId) videoHtml = `\n        <div class="article-video"><iframe src="https://www.youtube-nocookie.com/embed/${ytId}" title="${escAttr(title)} video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen loading="lazy"></iframe></div>`;
    }
    const pHtml = paragraphs.map(value => `        <p class="article-p">${linkifyText(value)}</p>`).join('\n\n');
    const quoteHtml = quote ? `\n        <div class="article-quote"><p>${escAttr(quote)}</p></div>` : '';
    return `<!-- POST:${id}:START -->
      <article class="article reveal visible" id="${escAttr(id)}" data-post-format="2" data-published-at="${escAttr(iso)}" data-language="${lang === 'bn' ? 'bn' : 'en'}">
        <div class="article-meta"><span class="article-tag">${escAttr(tag || 'Reflection')}</span><time class="article-date" datetime="${escAttr(iso)}">${escAttr(label)}</time></div>
        <h1 class="${h1Class}">${escAttr(title)}</h1>${imageHtml}${videoHtml}

${pHtml}${quoteHtml}
      </article>
<!-- POST:${id}:END -->`;
  }

  async function githubApi(path, options = {}, timeout = 60000) {
    requireConnection();
    const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(`${API_BASE}${path}`, { ...options, headers: { ...getAuthHeaders(), ...(options.headers || {}) }, signal: controller.signal, cache: 'no-store' });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        const message = body.message || `GitHub API error ${response.status}`;
        if (response.status === 409 || response.status === 422) throw new Error(`GitHub detected a concurrent update. Reload the post list and try again. (${message})`);
        throw new Error(message);
      }
      return response.status === 204 ? null : response.json();
    } catch (error) {
      if (error.name === 'AbortError') throw new Error('GitHub request timed out. Check your connection and try again.');
      throw error;
    } finally { clearTimeout(timer); }
  }

  async function commitBlogAndMedia(expectedSha, updates, message) {
    const owner = localStorage.getItem('gh_owner'), repo = localStorage.getItem('gh_repo');
    const repoInfo = await githubApi(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, {}, 30000);
    const branch = repoInfo.default_branch;
    if (!branch) throw new Error('The repository default branch could not be found.');
    const ref = await githubApi(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/ref/heads/${encodeURIComponent(branch)}`);
    const parentSha = ref.object.sha;
    const current = await githubApi(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/blog.html?ref=${encodeURIComponent(branch)}`);
    if (current.sha !== expectedSha) throw new Error('The Blog file changed in GitHub while you were editing. Reload the post list and try again.');
    const commit = await githubApi(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/commits/${parentSha}`);
    const treeItems = [];
    for (const item of updates) {
      if (item.delete) {
        treeItems.push({ path: item.path, mode: '100644', type: 'blob', sha: null });
        continue;
      }
      const body = item.encoding === 'base64'
        ? { content: item.content, encoding: 'base64' }
        : { content: item.content, encoding: 'utf-8' };
      if (item.onStart) item.onStart();
      let blob;
      try { blob = await githubApi(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/blobs`, { method: 'POST', body: JSON.stringify(body) }, 90000); }
      catch (error) { if (item.onError) item.onError(); throw error; }
      treeItems.push({ path: item.path, mode: '100644', type: 'blob', sha: blob.sha });
      if (item.onProgress) item.onProgress();
    }
    const tree = await githubApi(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees`, { method: 'POST', body: JSON.stringify({ base_tree: commit.tree.sha, tree: treeItems }) }, 60000);
    const newCommit = await githubApi(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/commits`, { method: 'POST', body: JSON.stringify({ message, tree: tree.sha, parents: [parentSha] }) }, 60000);
    await githubApi(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/refs/heads/${encodeURIComponent(branch)}`, { method: 'PATCH', body: JSON.stringify({ sha: newCommit.sha, force: false }) }, 30000);
    return newCommit;
  }

  function addMediaUpdate(updates, path, blob, index, total) {
    return new Promise(async (resolve, reject) => {
      try {
        const base64 = await readFileAsBase64(fileToBlob(blob));
        const label = path.split('/').pop();
        updates.push({ path, content: base64, encoding: 'base64', onStart: () => updateUploadProgress(label, 'Uploading'), onProgress: () => updateUploadProgress(label, 'Uploaded'), onError: () => updateUploadProgress(label, 'Failed') });
        resolve(path);
      } catch (error) { reject(error); }
    });
  }

  function updateUploadProgress(name, status) {
    const host = byId('blogUploadProgress'); if (!host) return;
    host.hidden = false;
    let item = Array.from(host.children).find(row => row.dataset.name === name);
    if (!item) { item = document.createElement('li'); item.dataset.name = name; const label = document.createElement('span'); label.textContent = name; const stateLabel = document.createElement('span'); stateLabel.className = 'blog-upload-state'; item.append(label, stateLabel); host.append(item); }
    item.querySelector('.blog-upload-state').textContent = status;
    item.classList.toggle('is-complete', status === 'Uploaded');
    item.classList.toggle('is-failed', status === 'Failed');
  }

  function extractPostMedia(article) {
    const images = Array.from(article.querySelectorAll('.article-gallery figure, .article-image')).map(container => {
      const img = container.querySelector('img');
      if (!img) return null;
      return { path: img.getAttribute('src') || '', alt: img.getAttribute('alt') || '', caption: container.querySelector('figcaption')?.textContent.trim() || container.querySelector('.article-caption')?.textContent.trim() || '' };
    }).filter(Boolean);
    const video = article.querySelector('.article-video video');
    let youtube = '';
    const iframe = article.querySelector('.article-video iframe');
    if (iframe) { const match = (iframe.getAttribute('src') || '').match(/embed\/([\w-]{11})/); if (match) youtube = `https://www.youtube.com/watch?v=${match[1]}`; }
    return { images, videoPath: video?.getAttribute('src') || null, posterPath: video?.getAttribute('poster') || null, youtube };
  }

  function currentLocalMedia(content) {
    const paths = new Set();
    const marker = /<!-- POST:([\w-]+):START -->([\s\S]*?)<!-- POST:\1:END -->/g;
    let match;
    while ((match = marker.exec(content))) {
      const doc = new DOMParser().parseFromString(match[2], 'text/html');
      doc.querySelectorAll('.article-image img, .article-gallery img, .article-video video[src], .article-video video[poster]').forEach(el => {
        for (const attr of el.tagName === 'VIDEO' ? ['src', 'poster'] : ['src']) {
          const value = el.getAttribute(attr) || '';
          if (value.startsWith('uploads/')) paths.add(value);
        }
      });
    }
    return paths;
  }

  async function existingUploadPaths(paths) {
    if (!paths.size) return [];
    const owner = localStorage.getItem('gh_owner'), repo = localStorage.getItem('gh_repo');
    const info = await githubApi(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`);
    const branch = info.default_branch;
    const ref = await githubApi(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/ref/heads/${encodeURIComponent(branch)}`);
    const commit = await githubApi(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/commits/${ref.object.sha}`);
    const tree = await githubApi(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${commit.tree.sha}?recursive=1`);
    const existing = new Set((tree.tree || []).map(entry => entry.path));
    return Array.from(paths).filter(path => existing.has(path));
  }

  function removeOldMediaUpdates(oldContent, newContent, updates) {
    const before = currentLocalMedia(oldContent), after = currentLocalMedia(newContent);
    const removed = Array.from(before).filter(path => !after.has(path));
    return existingUploadPaths(new Set(removed)).then(paths => {
      paths.forEach(path => updates.push({ path, delete: true }));
      return paths.length;
    }).catch(() => 0);
  }

  function mimeExtension(file) {
    const ext = (file.name.split('.').pop() || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    return ['mp4', 'webm', 'mov', 'm4v', 'ogv'].includes(ext) ? ext : (file.type === 'video/webm' ? 'webm' : 'mp4');
  }

  function toAltCaptionItems(images) {
    const empty = images.find((image, index) => !String(image.alt || '').trim());
    return empty ? images.findIndex(image => !String(image.alt || '').trim()) + 1 : -1;
  }

  async function savePost(editing) {
    const title = byId('blogTitle').value.trim();
    const tag = byId('blogTag').value.trim() || 'Reflection';
    const contentText = byId('blogContent').value.trim();
    const quote = byId('blogQuote').value.trim();
    const lang = blogCurrentLang === 'bn' ? 'bn' : 'en';
    const media = state.images;
    const missingAlt = toAltCaptionItems(media);
    if (!title || !contentText) { setStatus('Add a title and at least one paragraph before saving.', 'alert-bad'); return; }
    if (missingAlt >= 0) { setStatus(`Add descriptive alt text for image ${missingAlt}.`, 'alert-bad'); document.querySelectorAll('.blog-media-fields input[aria-label^="Alt text"]')[missingAlt]?.focus(); return; }
    if (media.length > maxImages) { setStatus(`A post can have up to ${maxImages} images.`, 'alert-bad'); return; }
    if (!localStorage.getItem('gh_token')) { setStatus('Connect in My Profile before saving a post.', 'alert-bad'); return; }
    let videoUrl = '';
    let activeVideo = null, activePoster = null;
    if (state.videoMode === 'yt') {
      const raw = byId('blogVideoUrl').value.trim();
      try { videoUrl = raw ? normalizeYoutubeUrl(raw) : ''; } catch (error) { setStatus(error.message, 'alert-bad'); return; }
    } else {
      activeVideo = state.videoFile;
      activePoster = state.posterFile;
      if (!activeVideo && !state.videoPath && byId('blogVideoFile').files.length) activeVideo = byId('blogVideoFile').files[0];
    }
    const assetsSize = media.reduce((sum, item) => sum + (item.file?.size || 0), 0) + (activeVideo?.size || 0) + (activePoster?.size || 0);
    if (assetsSize > mediaMax) { setStatus('Compressed media for one post must total 24 MB or less.', 'alert-bad'); return; }

    const button = byId('blogPublishBtn'); button.disabled = true;
    const progress = byId('blogUploadProgress'); if (progress) { progress.replaceChildren(); progress.hidden = true; }
    const editingId = editing ? blogEditingId : null;
    const id = editingId || `post-${Date.now()}`;
    const titleForMessage = title;
    setStatus(editing ? 'Preparing your changes…' : 'Preparing your post…');
    try {
      const file = await getFile('blog.html');
      if (!file) throw new Error('blog.html could not be loaded.');
      let content = file.content;
      let start = -1, end = -1;
      if (editing) {
        const startTag = `<!-- POST:${id}:START -->`, endTag = `<!-- POST:${id}:END -->`;
        start = content.indexOf(startTag); end = content.indexOf(endTag);
        if (start < 0 || end < start) throw new Error('This post no longer exists. Reload the post list.');
      } else if (!content.includes(BLOG_INSERT_MARK)) throw new Error('Admin insert marker is missing from blog.html.');

      const updates = [];
      const mediaPaths = [];
      const total = media.filter(item => item.file).length + Number(!!activeVideo) + Number(!!activePoster);
      let mediaIndex = 0;
      for (let index = 0; index < media.length; index++) {
        const item = media[index];
        if (item.file) {
          mediaIndex++;
          const path = `uploads/${id}-image-${index + 1}-${Date.now()}.jpg`;
          await addMediaUpdate(updates, path, item.file, mediaIndex, total); mediaPaths.push({ ...item, path });
        } else mediaPaths.push(item);
      }
      let videoPath = state.videoMode === 'upload' ? state.videoPath : null;
      let posterPath = state.videoMode === 'upload' ? state.posterPath : null;
      if (activeVideo) {
        mediaIndex++;
        const path = `uploads/${id}-video-${Date.now()}.${mimeExtension(activeVideo)}`;
        await addMediaUpdate(updates, path, activeVideo, mediaIndex, total); videoPath = path;
      }
      if (activePoster) {
        mediaIndex++;
        const path = `uploads/${id}-poster-${Date.now()}.jpg`;
        await addMediaUpdate(updates, path, activePoster, mediaIndex, total); posterPath = path;
      }
      const currentPost = editing ? (() => {
        const marker = content.slice(start, end);
        const doc = new DOMParser().parseFromString(marker.slice(marker.indexOf('-->') + 3), 'text/html');
        return doc.querySelector('article');
      })() : null;
      const existingPublishedAt = currentPost?.dataset.publishedAt || new Date().toISOString();
      const originalLabel = currentPost?.querySelector('.article-date')?.textContent.trim() || null;
      const block = buildArticle(id, title, tag, contentText, quote, lang, originalLabel, existingPublishedAt, mediaPaths, videoPath, videoUrl, posterPath).trim();
      const updatedContent = editing
        ? content.slice(0, start) + block + content.slice(content.indexOf(`<!-- POST:${id}:END -->`, end) + `<!-- POST:${id}:END -->`.length)
        : content.replace(BLOG_INSERT_MARK, BLOG_INSERT_MARK + '\n\n' + block);
      updates.unshift({ path: 'blog.html', content: updatedContent, encoding: 'utf-8' });
      setStatus('Creating one GitHub commit for the post and its media…');
      const removed = await removeOldMediaUpdates(content, updatedContent, updates);
      await commitBlogAndMedia(file.sha, updates, `${editing ? 'Update' : 'Publish'} blog post: ${titleForMessage}`);
      const successMessage = removed
        ? `${editing ? 'Post updated' : 'Post published'} and ${removed} unused media file${removed === 1 ? '' : 's'} removed in the same commit.`
        : (editing ? 'Post updated. Text and media were saved together.' : 'Post published. Text and media were saved together.');
      cancelEdit();
      await loadPostsList();
      setStatus(successMessage, 'alert-ok');
    } catch (error) {
      setStatus(`Could not ${editing ? 'save' : 'publish'} the post. ${error.message}`, 'alert-bad');
    } finally { button.disabled = false; }
  }

  function cancelEdit() {
    blogEditingId = null; blogEditingOriginalDateTime = null;
    state.images.forEach(cleanupImage); state.images = [];
    state.videoFile = null; state.videoPath = null; state.videoName = ''; state.posterFile = null; state.posterPath = null;
    state.originalDate = null; state.publishedAt = null; state.videoMode = 'yt';
    if (byId('blogFormTitle')) byId('blogFormTitle').textContent = 'New Post';
    byId('blogEditingFlag')?.classList.remove('show');
    if (byId('blogPublishBtnText')) byId('blogPublishBtnText').textContent = 'Publish';
    ['blogTitle', 'blogTag', 'blogContent', 'blogQuote', 'blogVideoUrl', 'blogVideoFile', 'blogPosterFile', 'blogImageFile'].forEach(id => { const el=byId(id); if (el) el.value=''; });
    if (byId('blogVideoPreviewWrap')) byId('blogVideoPreviewWrap').style.display='none';
    if (byId('blogVideoFileName')) byId('blogVideoFileName').textContent='';
    setPosterStatus(''); renderImageList(); setVideoMode('yt'); setLang('en'); blogUpdatePreview();
    const status=byId('blogPublishStatus'); if(status) status.className='alert';
  }

  function setLang(lang) {
    blogCurrentLang = lang === 'bn' ? 'bn' : 'en';
    byId('blogLangEn')?.classList.toggle('active', blogCurrentLang === 'en');
    byId('blogLangBn')?.classList.toggle('active', blogCurrentLang === 'bn');
    blogUpdatePreview();
  }

  function blogDeletePostV3(id, title) {
    blogPendingDeleteId = id; blogPendingDeleteTitle = title; blogPendingDeleteIsPost = true;
    byId('deleteModalTitle').textContent = title;
    byId('deleteModal').classList.add('show'); document.body.classList.add('modal-open');
  }

  async function handleDelete(button) {
    if (!blogPendingDeleteIsPost || !blogPendingDeleteId) { closeDeleteModal(); return; }
    const id = blogPendingDeleteId, title = blogPendingDeleteTitle;
    button.disabled = true;
    try {
      const file = await getFile('blog.html');
      if (!file) throw new Error('blog.html could not be loaded.');
      const startTag = `<!-- POST:${id}:START -->`, endTag = `<!-- POST:${id}:END -->`;
      const start = file.content.indexOf(startTag), end = file.content.indexOf(endTag);
      if (start < 0 || end < start) throw new Error('This post no longer exists. Reload the post list.');
      const after = file.content.slice(0, start) + file.content.slice(end + endTag.length);
      const updates = [{ path: 'blog.html', content: after, encoding: 'utf-8' }];
      const removed = await removeOldMediaUpdates(file.content, after, updates);
      setStatus('Removing the post and unshared media in one GitHub commit…');
      await commitBlogAndMedia(file.sha, updates, `Delete blog post: ${title}`);
      if (blogEditingId === id) cancelEdit();
      closeDeleteModal(); await loadPostsList();
      setStatus(`Post removed${removed ? ` with ${removed} unused media file${removed === 1 ? '' : 's'}` : ''}.`, 'alert-ok');
    } catch (error) { setStatus(`Could not delete this post. ${error.message}`, 'alert-bad'); }
    finally { button.disabled = false; button.innerHTML = 'Delete'; }
  }

  function renderAdminPosts() {
    const list = byId('blogPostsList'); if (!list) return;
    const query = (byId('blogAdminSearch')?.value || '').trim().toLocaleLowerCase();
    const topic = byId('blogAdminTopicFilter')?.value || '';
    const status = byId('blogAdminStatusFilter')?.value || '';
    const rows = state.adminPosts.filter(post => (!query || `${post.title} ${post.tag} ${post.text}`.toLocaleLowerCase().includes(query)) && (!topic || post.tag === topic) && (!status || status === 'published'));
    const count = byId('blogAdminPostCount'); if (count) count.textContent = `${rows.length} ${rows.length === 1 ? 'post' : 'posts'}`;
    list.replaceChildren();
    if (!rows.length) { list.append(node('div', 'item-empty', state.adminPosts.length ? 'No posts match these filters.' : 'No posts yet. Publish the first reflection from the Compose tab.')); return; }
    for (const post of rows) {
      const row = node('article', 'blog-admin-post-row');
      if (post.thumb) { const img = document.createElement('img'); img.className = 'blog-admin-post-thumb'; img.src = post.thumb; img.alt = ''; img.loading = 'lazy'; img.onerror = () => img.remove(); row.append(img); }
      const body = node('div', 'blog-admin-post-body');
      const title = node('h3', 'blog-admin-post-title', post.title);
      const meta = node('p', 'blog-admin-post-meta', `${post.tag} · ${post.date || 'Date not set'} · ${post.mediaCount ? `${post.mediaCount} media item${post.mediaCount === 1 ? '' : 's'} · ` : ''}`);
      const badge = node('span', 'blog-admin-status', 'Published'); meta.append(badge);
      const excerpt = node('p', 'blog-admin-post-excerpt', post.text);
      body.append(title, meta, excerpt);
      const actions = node('div', 'blog-admin-row-actions');
      const edit = newBtn('Edit', 'btn btn-outline btn-sm'); edit.dataset.baction = 'edit'; edit.dataset.bid = post.id; edit.setAttribute('aria-label', `Edit ${post.title}`); edit.append(icon('fa-pen'));
      const remove = newBtn('Delete', 'btn-icon danger'); remove.title = `Delete ${post.title}`; remove.setAttribute('aria-label', `Delete ${post.title}`); remove.dataset.baction = 'delete'; remove.dataset.bid = post.id; remove.dataset.btitle = post.title; remove.append(icon('fa-trash'));
      actions.append(edit, remove); row.append(body, actions); list.append(row);
    }
  }

  async function loadPostsList() {
    const list = byId('blogPostsList'); if (!list) return;
    if (!localStorage.getItem('gh_token')) { list.textContent = 'Connect in My Profile to load and edit posts.'; return; }
    list.replaceChildren(); const loading=node('div','item-empty','Loading posts…'); list.append(loading);
    try {
      const file=await getFile('blog.html'); if(!file) throw new Error('blog.html could not be loaded.');
      const regex=/<!-- POST:([\w-]+):START -->([\s\S]*?)<!-- POST:\1:END -->/g;
      const rows=[]; let match;
      while((match=regex.exec(file.content))!==null){
        const doc=new DOMParser().parseFromString(match[2],'text/html'); const article=doc.querySelector('article'); if(!article)continue;
        const title=article.querySelector('.article-h1,.article-h1-bn')?.textContent.trim()||'(untitled)';
        const tag=article.querySelector('.article-tag')?.textContent.trim()||'Reflection';
        const date=article.querySelector('.article-date')?.textContent.trim()||'';
        const id=match[1];
        const image = article.querySelector('.article-image img,.article-gallery img');
        const video = article.querySelector('.article-video video');
        const text = Array.from(article.querySelectorAll('.article-p')).map(p => p.textContent.trim()).join(' ');
        rows.push({ id, title, tag, date, text, thumb: image?.getAttribute('src') || video?.getAttribute('poster') || '', mediaCount: article.querySelectorAll('.article-image img,.article-gallery img,.article-video video,.article-video iframe').length });
      }
      state.adminPosts = rows;
      const select = byId('blogAdminTopicFilter');
      if (select) { const selected = select.value; select.replaceChildren(new Option('All topics', '')); Array.from(new Set(rows.map(post => post.tag))).sort((a,b) => a.localeCompare(b)).forEach(tag => select.add(new Option(tag, tag))); select.value = rows.some(post => post.tag === selected) ? selected : ''; }
      renderAdminPosts();
    } catch(error) { list.replaceChildren(node('div','item-empty',`Posts could not be loaded. ${error.message}`)); }
  }

  async function startEdit(id) {
    try {
      const file=await getFile('blog.html'); if(!file)throw new Error('blog.html could not be loaded.');
      const startTag=`<!-- POST:${id}:START -->`,endTag=`<!-- POST:${id}:END -->`;
      const start=file.content.indexOf(startTag),end=file.content.indexOf(endTag,start);
      if(start<0||end<0)throw new Error('This post no longer exists. Reload the post list.');
      const raw=file.content.slice(start+startTag.length,end); const doc=new DOMParser().parseFromString(raw,'text/html'); const article=doc.querySelector('article');
      if(!article)throw new Error('The post content could not be read.');
      const heading=article.querySelector('.article-h1,.article-h1-bn');
      const tag=article.querySelector('.article-tag')?.textContent.trim()||'';
      const paragraphs=Array.from(article.querySelectorAll('.article-p')).map(p=>p.textContent.trim()).filter(Boolean);
      const quote=article.querySelector('.article-quote p')?.textContent.trim()||article.querySelector('.article-signoff')?.textContent.trim()||'';
      const media=extractPostMedia(article);
      state.images=media.images.map(image=>({file:null,path:image.path,alt:image.alt,caption:image.caption,name:image.path.split('/').pop()}));
      state.videoPath=media.videoPath; state.posterPath=media.posterPath;
      state.publishedAt=article.dataset.publishedAt||null; state.originalDate=article.querySelector('.article-date')?.textContent.trim()||null;
      state.videoMode=media.videoPath?'upload':'yt'; state.videoFile=null; state.posterFile=null;
      if(byId('blogTitle'))byId('blogTitle').value=heading?.textContent.trim()||'';
      if(byId('blogTag'))byId('blogTag').value=tag;
      if(byId('blogContent')) { byId('blogContent').value=paragraphs.join('\n\n'); autoGrowContent(); }
      if(byId('blogQuote'))byId('blogQuote').value=quote;
      if(byId('blogVideoUrl'))byId('blogVideoUrl').value=media.youtube;
      if(byId('blogVideoFileName'))byId('blogVideoFileName').textContent=media.videoPath?`Existing video · ${media.videoPath.split('/').pop()}`:'';
      if(byId('blogVideoPreviewWrap'))byId('blogVideoPreviewWrap').style.display=media.videoPath?'flex':'none';
      setPosterStatus(media.posterPath?'Existing poster is attached.':'No poster image attached.');
      renderImageList(); setLang(heading?.classList.contains('article-h1-bn')?'bn':'en'); setVideoMode(media.videoPath?'upload':'yt');
      blogEditingId=id; blogEditingOriginalDateTime=state.originalDate;
      if(byId('blogFormTitle'))byId('blogFormTitle').textContent='Edit Post';
      byId('blogEditingFlag')?.classList.add('show');
      if(byId('blogEditingTitle'))byId('blogEditingTitle').textContent=heading?.textContent.trim()||'';
      if(byId('blogPublishBtnText'))byId('blogPublishBtnText').textContent='Save Changes';
      blogUpdatePreview(); switchBlogTab('write');
      setStatus('Post loaded. Existing writing and media are preserved unless you edit or remove them.','alert-ok');
    } catch(error) { setStatus(`Could not load this post. ${error.message}`,'alert-bad'); }
  }

  window.blogHandleImageSelect=blogHandleImageSelect;
  window.blogClearImage=clearImages;
  window.blogSetVideoMode=setVideoMode;
  window.blogHandleVideoSelect=blogHandleVideoSelect;
  window.blogHandlePosterSelect=blogHandlePosterSelect;
  window.blogClearVideo=clearVideo;
  window.blogUpdatePreview=blogUpdatePreview;
  window.blogSetLang=setLang;
  window.blogSubmitPost=()=>savePost(!!blogEditingId);
  window.blogCancelEdit=cancelEdit;
  window.blogDeletePost=blogDeletePostV3;
  window.blogLoadPostsList=loadPostsList;
  window.blogStartEditPost=startEdit;
  window.blogV3HandleDelete=handleDelete;

  function autoGrowContent() { const field = byId('blogContent'); if (!field) return; field.style.height = 'auto'; field.style.height = `${field.scrollHeight}px`; }
  byId('blogContent')?.addEventListener('input', autoGrowContent);
  byId('blogAdminSearch')?.addEventListener('input', renderAdminPosts);
  byId('blogAdminTopicFilter')?.addEventListener('change', renderAdminPosts);
  byId('blogAdminStatusFilter')?.addEventListener('change', renderAdminPosts);
  byId('blogImageDropZone')?.addEventListener('click', event => { if (event.target !== byId('blogImageFile')) byId('blogImageFile')?.click(); });
  byId('blogVideoDropZone')?.addEventListener('click', event => { if (event.target !== byId('blogVideoFile')) byId('blogVideoFile')?.click(); });
  installDropzone('blogImageDropZone', 'image', processImageFiles);
  installDropzone('blogVideoDropZone', 'video', processVideoFile);
  window.addEventListener('load', autoGrowContent, { once: true });
  renderImageList();
})();
