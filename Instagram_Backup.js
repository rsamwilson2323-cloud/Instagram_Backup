(() => {
  if (!window.showDirectoryPicker) { alert("Use desktop Chrome or Edge."); return; }

  const store = window.__igStore || (window.__igStore = { media: new Map(), reels: new Map() });
  if (!store.dom) store.dom = new Map();
  if (!store.unmatched) store.unmatched = [];
  for (const k of [...store.media.keys()]) if (k.length > 11) store.media.delete(k);

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function waitFor(fn, ms = 6000, step = 250) {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      try { if (fn()) return true; } catch {}
      await sleep(step);
    }
    return false;
  }
  const safe = s => {
    let t = String(s)
      .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060\ufeff\ufffe\uffff<>:"/\\|?*]/g, "_")
      .trim().replace(/[. ]+$/, "");
    if (/^(con|prn|aux|nul|com\d|lpt\d)(\..*)?$/i.test(t)) t = "_" + t;
    if (t.length > 80) t = t.slice(0, 80).trim().replace(/[. ]+$/, "");
    return t || "untitled";
  };
  const tsOf = it => it.taken_at || it.taken_at_timestamp || 0;
  const dateOf = it => tsOf(it) ? new Date(tsOf(it) * 1000).toISOString().slice(0, 10) : "";
  const norm = c => (c && c.length > 11) ? c.slice(0, 11) : c;
  const inViewer = () => /\/(p|reel)\//.test(location.pathname);

  function mediaOf(item) {
    const one = m => {
      if (m.video_versions && m.video_versions.length) return { url: m.video_versions[0].url, ext: "mp4" };
      if (m.video_url) return { url: m.video_url, ext: "mp4" };
      if (m.media_type === 2 || m.product_type === "clips" || m.is_video) return null;
      const c = m.image_versions2 && m.image_versions2.candidates;
      if (c && c.length) return { url: c[0].url, ext: "jpg" };
      if (m.display_url) return { url: m.display_url, ext: "jpg" };
      if (m.display_resources && m.display_resources.length)
        return { url: m.display_resources[m.display_resources.length - 1].src, ext: "jpg" };
      return null;
    };
    let kids = null;
    if (item.carousel_media && item.carousel_media.length) kids = item.carousel_media;
    else if (item.edge_sidecar_to_children && item.edge_sidecar_to_children.edges)
      kids = item.edge_sidecar_to_children.edges.map(e => e.node);
    return (kids ? kids.map(one) : [one(item)]).filter(Boolean);
  }
  const expectedCount = item =>
    item.carousel_media_count ||
    (item.carousel_media && item.carousel_media.length) ||
    (item.edge_sidecar_to_children && item.edge_sidecar_to_children.edges.length) || 1;

  function addMedia(n) {
    const code = norm(n.code || n.shortcode);
    const files = mediaOf(n);
    const complete = files.length > 0 && files.length >= expectedCount(n);
    const old = store.media.get(code);
    const better = !old || (complete && !old.complete) ||
      (complete === old.complete && files.length > old.files.length);
    if (better) {
      store.media.set(code, {
        code,
        date: dateOf(n) || (old && old.date) || "",
        isReel: n.product_type === "clips" || (old && old.isReel) || false,
        owner: ((n.user && n.user.username) || (n.owner && n.owner.username) || (old && old.owner) || "").toLowerCase(),
        files, complete
      });
    } else if (old && !old.date && dateOf(n)) old.date = dateOf(n);
  }

  const hasMedia = n => n.image_versions2 || n.video_versions || n.carousel_media ||
    n.display_url || n.video_url || n.edge_sidecar_to_children || n.display_resources;

  function walk(n) {
    if (!n || typeof n !== "object") return;
    if (Array.isArray(n)) { n.forEach(walk); return; }
    if (typeof n.id === "string" && n.id.startsWith("highlight:")) {
      const key = n.id.split(":")[1];
      const r = store.reels.get(key) || { title: "", items: new Map() };
      if (n.title) r.title = n.title;
      if (Array.isArray(n.items)) {
        n.items.forEach(it => {
          const f = mediaOf(it);
          if (f.length) r.items.set(String(it.pk || it.id), { date: dateOf(it), files: f });
        });
      }
      store.reels.set(key, r);
      for (const k in n) if (k !== "items") walk(n[k]);
      return;
    }
    if ((n.code || n.shortcode) && typeof (n.code || n.shortcode) === "string") {
      if (hasMedia(n)) {
        addMedia(n);
        if (n.carousel_media || n.edge_sidecar_to_children) return;
      } else if (store.unmatched.length < 6) {
        store.unmatched.push(Object.keys(n).slice(0, 40).join(","));
      }
    }
    for (const k in n) walk(n[k]);
  }

  function scan(text) {
    text = String(text).replace(/^for \(;;\);/, "");
    try { walk(JSON.parse(text)); return; } catch {}
    text.split("\n").forEach(l => { try { walk(JSON.parse(l)); } catch {} });
  }
  function scanPageScripts() {
    document.querySelectorAll('script[type="application/json"]').forEach(s => {
      try { walk(JSON.parse(s.textContent)); } catch {}
    });
  }

  if (!window.__igHooked) {
    window.__igHooked = true;
    window.__igFetch = window.fetch.bind(window);
    const of = window.fetch;
    window.fetch = async function (...a) {
      const r = await of.apply(this, a);
      try {
        const u = String((a[0] && a[0].url) || a[0]);
        if (/api\/|graphql/.test(u)) r.clone().text().then(scan).catch(() => {});
      } catch {}
      return r;
    };
    const os = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.send = function () {
      this.addEventListener("load", () => {
        try { if (this.responseType === "" || this.responseType === "text") scan(this.responseText); } catch {}
      });
      return os.apply(this, arguments);
    };
  }

  document.getElementById("ig-backup-button")?.remove();
  const btn = document.createElement("button");
  btn.id = "ig-backup-button";
  btn.textContent = "Download Instagram Backup";
  Object.assign(btn.style, {
    position: "fixed", top: "20px", right: "20px", zIndex: "999999",
    padding: "15px 22px", background: "#7c3aed", color: "white",
    border: "0", borderRadius: "10px", fontSize: "15px", fontWeight: "bold", cursor: "pointer"
  });
  document.body.appendChild(btn);

  let saved = 0, skipped = 0, failed = 0, firstError = "";
  const fail = (what, e) => { failed++; if (!firstError) firstError = what + " -> " + (e && e.message || e); console.warn("Failed:", what, e); };

  async function saveFile(dir, name, url) {
    try { await dir.getFileHandle(name); skipped++; return; } catch {}
    const r = await window.__igFetch(url);
    if (!r.ok) throw new Error("HTTP " + r.status);
    const blob = await r.blob();
    if (!blob.size) throw new Error("empty file");
    const fh = await dir.getFileHandle(name, { create: true });
    const w = await fh.createWritable();
    await w.write(blob);
    await w.close();
    saved++;
  }

  const linkKinds = new Map();
  const tileAnchors = () => [...document.querySelectorAll('a[href*="/p/"], a[href*="/reel/"]')];
  function grabLinks() {
    tileAnchors().forEach(a => {
      const m = (a.getAttribute("href") || "").match(/\/(p|reel)\/([\w-]+)/);
      if (!m) return;
      const code = norm(m[2]);
      if (!linkKinds.has(code) || m[1] === "reel") linkKinds.set(code, m[1]);
      if (!store.media.has(code)) {
        store.media.set(code, { code, date: "", isReel: m[1] === "reel", owner: "", files: [], complete: false });
      } else if (m[1] === "reel") store.media.get(code).isReel = true;
    });
  }

  // Patient scroll: keeps going until no new items appear for ~15 seconds
  async function scrollAll(label) {
    let last = -1, same = 0;
    while (same < 6) {
      window.scrollBy(0, -400);
      await sleep(300);
      window.scrollTo(0, document.body.scrollHeight);
      await sleep(2500);
      grabLinks();
      const n = linkKinds.size;
      if (n === last) same++; else { same = 0; last = n; }
      btn.textContent = `${label}... ${n} posts/reels found`;
    }
    window.scrollTo(0, 0);
    await sleep(800);
  }

  function grabDomImages(code) {
    const root = document.querySelector('div[role="dialog"]') || document.querySelector("article") || document;
    const set = store.dom.get(code) || new Set();
    root.querySelectorAll("img").forEach(img => {
      const u = img.currentSrc || img.src || "";
      if (img.naturalWidth >= 400 && /cdninstagram|fbcdn/.test(u) && !/profile|s150x150|s64x64/.test(u)) set.add(u);
    });
    store.dom.set(code, set);
  }

  async function closeViewer() {
    const c = document.querySelector('svg[aria-label="Close"]');
    if (c) (c.closest('[role="button"],button') || c).click();
    else document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", keyCode: 27, bubbles: true }));
    let ok = await waitFor(() => !inViewer(), 2500);
    if (!ok) { history.back(); await waitFor(() => !inViewer(), 4000); }
    await sleep(500);
  }

  async function openOne(code, a) {
    a.scrollIntoView({ block: "center" });
    await sleep(300);
    a.click();
    await waitFor(() => inViewer(), 6000);
    await waitFor(() => { const p = store.media.get(code); return p && p.complete; }, 7000);
    grabDomImages(code);
    for (let i = 0; i < 25; i++) {
      const next = document.querySelector('button[aria-label="Next"], [aria-label="Next"][role="button"]');
      if (!next) break;
      const before = location.pathname;
      next.click();
      await sleep(700);
      if (location.pathname !== before) { history.back(); await sleep(800); break; }
      grabDomImages(code);
    }
    await closeViewer();
  }

  // Goes down the grid once, opening every wanted post; waits for more to load at the bottom
  async function processGrid(label, wanted) {
    window.scrollTo(0, 0);
    await sleep(600);
    let stuck = 0, doneN = 0;
    const total = wanted.size;
    while (wanted.size && stuck < 5) {
      grabLinks();
      const a = tileAnchors().find(x => {
        const m = (x.getAttribute("href") || "").match(/\/(?:p|reel)\/([\w-]+)/);
        return m && wanted.has(norm(m[1]));
      });
      if (a) {
        const m = (a.getAttribute("href") || "").match(/\/(?:p|reel)\/([\w-]+)/);
        const code = norm(m[1]);
        wanted.delete(code);
        doneN++;
        btn.textContent = `${label} ${doneN}/${total}`;
        const y = window.scrollY;
        try { await openOne(code, a); } catch (e) { console.warn("open failed", code, e); if (inViewer()) await closeViewer(); }
        if (Math.abs(window.scrollY - y) > 50) { window.scrollTo(0, y); await sleep(500); }
        stuck = 0;
      } else {
        const count = tileAnchors().length;
        const atBottom = window.scrollY + window.innerHeight >= document.body.scrollHeight - 5;
        if (atBottom) {
          window.scrollBy(0, -500);
          await sleep(500);
          window.scrollTo(0, document.body.scrollHeight);
          await sleep(2500);
          grabLinks();
          if (tileAnchors().length === count) stuck++; else stuck = 0;
        } else {
          window.scrollBy(0, Math.round(window.innerHeight * 0.8));
          await sleep(1000);
        }
      }
    }
  }

  btn.onclick = async () => {
    btn.disabled = true;
    saved = skipped = failed = 0; firstError = "";
    try {
      const parent = await window.showDirectoryPicker({ mode: "readwrite" });
      const guess = location.pathname.split("/").filter(Boolean)[0] || "";
      const username = (prompt("Instagram username (no @):", guess) || "").trim().replace(/^@/, "");
      if (!username) throw new Error("No username entered.");
      const uname = username.toLowerCase();
      const doHighlights = confirm("Download highlights too?\n\nOK = yes\nCancel = skip (use this if highlights are already saved)");

      const root = await parent.getDirectoryHandle(safe(username), { create: true });
      const postsDir = await root.getDirectoryHandle("Posts_and_Reels", { create: true });
      const hlDir = await root.getDirectoryHandle("Highlights", { create: true });
      const picDir = await root.getDirectoryHandle("Profile_Picture", { create: true });

      // Saved check: reels count as saved only if their .mp4 exists
      let names = [];
      const loadNames = async () => { names = []; for await (const [n] of postsDir.entries()) names.push(n); };
      await loadNames();
      const isSaved = p => names.some(n => n.includes(p.code) && (!p.isReel || n.toLowerCase().endsWith(".mp4")));
      const missingSet = () => new Set([...store.media.values()].filter(p => !p.complete && !isSaved(p)).map(p => p.code));

      const findTab = kind => {
        const links = [...document.querySelectorAll("a")];
        let t = links.find(a => {
          const h = (a.getAttribute("href") || "").toLowerCase();
          return kind === "reels" ? (/\/reels\/?$/.test(h) && h.includes(uname)) : (h === `/${uname}/`);
        });
        if (!t) t = [...document.querySelectorAll('a,[role="tab"]')]
          .find(a => new RegExp("^" + (kind === "reels" ? "reels" : "posts") + "$", "i").test((a.innerText || "").trim()));
        return t;
      };

      // 1) Posts tab: collect everything, then open what is missing
      scanPageScripts();
      grabLinks();
      await scrollAll("Scrolling posts");
      await processGrid("Opening posts", missingSet());

      // 2) Reels tab: ALWAYS visited
      let reelsFound = false;
      if (inViewer()) await closeViewer();
      const reelsTab = findTab("reels");
      if (reelsTab) {
        reelsFound = true;
        reelsTab.click();
        await waitFor(() => document.querySelector('a[href*="/reel/"]'), 12000);
        await sleep(1200);
        await scrollAll("Scrolling reels");
        await loadNames();
        await processGrid("Opening reels", missingSet());
      }

      // 3) One retry for anything still missing, on whichever tab is open
      await loadNames();
      const left = missingSet();
      if (left.size) await processGrid("Retrying", left);

      // 4) Highlights (optional)
      const hlTitles = {};
      if (doHighlights) {
        if (inViewer()) await closeViewer();
        const pt = findTab("posts");
        if (pt && reelsFound) { pt.click(); await sleep(2500); }
        window.scrollTo(0, 0);
        await sleep(1000);
        const seen = new Set();
        for (let guard = 0; guard < 100; guard++) {
          const a = [...document.querySelectorAll('a[href*="/stories/highlights/"]')]
            .find(x => !seen.has(x.getAttribute("href")));
          if (!a) break;
          const href = a.getAttribute("href");
          seen.add(href);
          const id = (href.match(/highlights\/(\d+)/) || [])[1];
          hlTitles[id] = (a.innerText || a.getAttribute("aria-label") || "").trim().split("\n")[0];
          btn.textContent = `Opening highlight ${seen.size}...`;
          a.click();
          await sleep(4000);
          history.back();
          await waitFor(() => !/stories/.test(location.pathname), 5000);
          await sleep(1200);
        }
      }

      try {
        const img = document.querySelector("header img");
        if (img) await saveFile(picDir, "profile_pic.jpg", img.currentSrc || img.src);
      } catch (e) { fail("profile picture", e); }

      // 5) Download posts and reels
      await loadNames();
      const rows = [["Type", "Date", "Link", "Files"]];
      const missing = [];
      let postCount = 0, incomplete = 0, fromScreen = 0;
      for (const p of store.media.values()) {
        if (p.owner && p.owner !== uname) continue;
        postCount++;
        let files = p.files;
        let viaDom = false;
        if (!files.length) {
          if (isSaved(p)) continue;
          const urls = [...(store.dom.get(p.code) || [])];
          if (urls.length && !p.isReel) { files = urls.map(u => ({ url: u, ext: "jpg" })); viaDom = true; fromScreen++; }
        }
        const link = `https://www.instagram.com/${p.isReel ? "reel" : "p"}/${p.code}/`;
        if (!files.length) {
          incomplete++; missing.push(link);
          fail(p.code, "no media data found"); continue;
        }
        if (!p.complete && !viaDom) incomplete++;
        const date = p.date || "nodate";
        const fnames = [];
        for (let i = 0; i < files.length; i++) {
          const suffix = files.length > 1 ? "_" + String(i + 1).padStart(2, "0") : "";
          const name = safe(`${date}_${p.code}${suffix}`) + "." + files[i].ext;
          fnames.push(name);
          try { await saveFile(postsDir, name, files[i].url); } catch (e) { fail(name, e); }
          btn.textContent = `Saving posts | saved ${saved}, failed ${failed}`;
        }
        rows.push([p.isReel ? "Reel" : (files.length > 1 ? "Carousel" : "Post"), date, link, fnames.join(" ")]);
        await sleep(100);
      }
      try {
        const csv = "\ufeff" + rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\r\n");
        const ch = await root.getFileHandle("links.csv", { create: true });
        const cw = await ch.createWritable(); await cw.write(csv); await cw.close();
        if (missing.length) {
          const mh = await root.getFileHandle("not_downloaded_links.txt", { create: true });
          const mw = await mh.createWritable(); await mw.write(missing.join("\r\n")); await mw.close();
          const dh = await root.getFileHandle("debug_keys.txt", { create: true });
          const dw = await dh.createWritable();
          await dw.write("Data shapes Instagram sent for posts without media:\r\n" + store.unmatched.join("\r\n") +
            "\r\n\nTotal JSON-captured posts: " + [...store.media.values()].filter(p => p.files.length).length);
          await dw.close();
        }
      } catch (e) { fail("links.csv", e); }

      // 6) Highlight files
      let hlCount = 0, hlItems = 0;
      const used = new Set();
      for (const [id, r] of store.reels) {
        if (!doHighlights || !r.items.size) continue;
        hlCount++;
        try {
          let title = safe(hlTitles[id] || r.title || "Highlight_" + id);
          while (used.has(title.toLowerCase())) title += "_2";
          used.add(title.toLowerCase());
          let dir;
          try { dir = await hlDir.getDirectoryHandle(title, { create: true }); }
          catch (e) { title = "Highlight_" + id; dir = await hlDir.getDirectoryHandle(title, { create: true }); }
          let n = 0;
          for (const it of r.items.values()) {
            n++; hlItems++;
            for (let i = 0; i < it.files.length; i++) {
              const name = `${String(n).padStart(3, "0")}_${it.date}${it.files.length > 1 ? "_" + (i + 1) : ""}.${it.files[i].ext}`;
              try { await saveFile(dir, name, it.files[i].url); } catch (e) { fail(title + "/" + name, e); }
              btn.textContent = `Highlight "${title}" | saved ${saved}, failed ${failed}`;
            }
            await sleep(100);
          }
        } catch (e) { fail("highlight " + id, e); }
      }

      const reelCount = [...store.media.values()].filter(p => p.isReel).length;
      btn.textContent = `Finished: ${saved} saved, ${failed} failed`;
      alert(
        `Finished.\nPosts/reels found: ${postCount} (reels among them: ${reelCount}, not readable: ${incomplete}, photos from screen: ${fromScreen})\n` +
        `Reels tab found: ${reelsFound ? "yes" : "NO"}\n` +
        `Highlights: ${hlCount} (${hlItems} items)\n` +
        `Saved: ${saved}  Already there: ${skipped}  Failed: ${failed}` +
        (firstError ? `\n\nFirst error: ${firstError}` : "") +
        (missing.length ? "\n\nSee not_downloaded_links.txt and debug_keys.txt in your folder." : "")
      );
    } catch (e) {
      console.error(e);
      alert("Backup stopped: " + e.message);
    } finally {
      btn.disabled = false;
    }
  };

  console.log("Ready. Click Profile in the left menu, wait for the grid, then click the purple button.");
})();