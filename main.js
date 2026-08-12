/**
 * Birthday invite — gate, nav, RSVP, wishes, songs, share, audio
 */
(() => {
  "use strict";

  const gate = document.getElementById("gate");
  const site = document.getElementById("site");
  const openBtn = document.getElementById("openInvite");
  const topbar = document.getElementById("topbar");
  const toggle = document.getElementById("navToggle");
  const drawer = document.getElementById("navDrawer");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const storage = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        /* ignore quota / private mode */
      }
    },
  };

  function burst(extra) {
    if (reduce || typeof confetti !== "function") return;
    const base = {
      particleCount: 110,
      spread: 78,
      origin: { y: 0.62 },
      colors: ["#ff4d6d", "#ffb703", "#2dd4bf", "#fff7f2", "#ff7a59"],
    };
    confetti({ ...base, ...extra });
    window.setTimeout(() => {
      confetti({
        ...base,
        particleCount: 50,
        angle: 60,
        origin: { x: 0, y: 0.7 },
      });
      confetti({
        ...base,
        particleCount: 50,
        angle: 120,
        origin: { x: 1, y: 0.7 },
      });
    }, 160);
  }

  function openInvite() {
    burst();
    gate?.classList.add("is-done");
    if (site) {
      site.hidden = false;
      site.classList.add("is-entering");
    }
    document.body.classList.remove("is-locked");
    window.setTimeout(() => {
      gate?.setAttribute("hidden", "");
    }, 600);
    // User gesture from opening the ticket — safe to start soft music
    if (audioBtn) audioBtn.hidden = false;
    startMusic(true);
  }

  openBtn?.addEventListener("click", openInvite);

  document.getElementById("replayIntro")?.addEventListener("click", () => {
    window.location.reload();
  });

  /* Nav drawer */
  function setNav(open) {
    if (!drawer || !toggle || !topbar) return;
    if (open) {
      drawer.hidden = false;
      drawer.classList.add("is-open");
      topbar.classList.add("is-open");
      toggle.setAttribute("aria-expanded", "true");
      document.body.style.overflow = "hidden";
    } else {
      drawer.classList.remove("is-open");
      topbar.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      document.body.style.overflow = "";
      window.setTimeout(() => {
        if (!drawer.classList.contains("is-open")) drawer.hidden = true;
      }, 280);
    }
  }

  toggle?.addEventListener("click", () => {
    const open = drawer?.hidden || !drawer?.classList.contains("is-open");
    setNav(Boolean(open));
  });

  drawer?.querySelectorAll("[data-close-nav], [data-nav-link]").forEach((el) => {
    el.addEventListener("click", () => setNav(false));
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setNav(false);
  });

  window.addEventListener(
    "scroll",
    () => topbar?.classList.toggle("is-scrolled", window.scrollY > 12),
    { passive: true }
  );

  /* Smooth anchors */
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      const id = anchor.getAttribute("href");
      if (!id || id === "#") return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      setNav(false);
      const offset = topbar ? topbar.offsetHeight + 8 : 0;
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: "smooth" });
    });
  });

  /* Magnetic buttons */
  if (!reduce) {
    document.querySelectorAll(".btn--magnetic").forEach((btn) => {
      btn.addEventListener("pointermove", (e) => {
        const rect = btn.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        btn.style.transform = `translate(${x * 0.18}px, ${y * 0.22}px)`;
      });
      btn.addEventListener("pointerleave", () => {
        btn.style.transform = "";
      });
    });
  }

  /* Soft hero parallax */
  if (!reduce) {
    const hero = document.getElementById("top");
    window.addEventListener(
      "scroll",
      () => {
        if (!hero) return;
        const y = window.scrollY;
        if (y > window.innerHeight) return;
        const orbs = hero.querySelectorAll(".hero__orb, .hero__bg");
        orbs.forEach((el, i) => {
          el.style.transform = `translate3d(0, ${y * (0.08 + i * 0.04)}px, 0)`;
        });
      },
      { passive: true }
    );
  }

  /* Reveals */
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -5% 0px" }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
  }

  /* Share */
  document.getElementById("shareBtn")?.addEventListener("click", async () => {
    const data = {
      title: "Միլենա · 25",
      text: "Դու հրավիրված ես ծննդյան երեկոյին։",
      url: window.location.href,
    };
    try {
      if (navigator.share) {
        await navigator.share(data);
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
        alert("Հղումը պատճենվել է");
      }
    } catch {
      /* user cancelled */
    }
  });

  /* Songs */
  const songForm = document.getElementById("songForm");
  const songList = document.getElementById("songList");
  const songEmpty = document.getElementById("songEmpty");
  const songCount = document.getElementById("songCount");
  const songHint = document.getElementById("songHint");
  const SONG_KEY = "bday-songs";
  const WISH_KEY = "bday-wishes";
  const SEED_KEY = "bday-seed-v2";

  const DEMO_SONGS = [
    { from: "Անի", artist: "The Weeknd", title: "Blinding Lights", at: 1 },
    { from: "Դավիթ", artist: "Dua Lipa", title: "Don't Start Now", at: 2 },
    { from: "Նարե", artist: "Calvin Harris", title: "Feel So Close", at: 3 },
    { from: "Արամ", artist: "Rüfüs Du Sol", title: "Innerbloom", at: 4 },
    { from: "Լիլիթ", artist: "Beyoncé", title: "Crazy In Love", at: 5 },
  ].map((s) => ({ ...s, track: `${s.artist} — ${s.title}` }));

  const DEMO_WISHES = [
    { name: "Անի", text: "Երջանիկ 25, Միլենա։ Թող այս տարին լինի ամենավառը։", at: 1 },
    { name: "Դավիթ", text: "Կյանքդ լիքը լավ մարդիկ, երաժշտություն և ուշ գիշերներ։", at: 2 },
    { name: "Նարե", text: "Շնորհավոր․ պահիր էն էներգիան, որ միշտ ունես։", at: 3 },
    { name: "Արամ", text: "Happy birthday․ dance floor-ը քոնն է այս գիշեր։", at: 4 },
  ];

  if (!storage.get(SEED_KEY, false)) {
    storage.set(SONG_KEY, DEMO_SONGS);
    storage.set(WISH_KEY, DEMO_WISHES);
    storage.set(SEED_KEY, true);
  }


  function songLabel(count) {
    if (count === 1) return "1 երգ";
    return `${count} երգ`;
  }

  function renderSongs() {
    if (!songList) return;
    const songs = storage.get(SONG_KEY, []);
    songList.innerHTML = songs
      .slice()
      .reverse()
      .map((s) => {
        const title = s.title || s.track || "";
        const artist = s.artist || "";
        const line = artist ? `${escapeHtml(artist)} — ${escapeHtml(title)}` : escapeHtml(title);
        return `<li><div><strong>${line}</strong><span class="song-meta">ավելացրել է ${escapeHtml(s.from)}</span></div></li>`;
      })
      .join("");

    if (songEmpty) songEmpty.hidden = songs.length > 0;
    if (songCount) songCount.textContent = songLabel(songs.length);
  }

  songForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(songForm);
    const from = String(fd.get("from") || "").trim();
    const artist = String(fd.get("artist") || "").trim();
    const title = String(fd.get("title") || "").trim();
    if (!from || !artist || !title) return;
    const songs = storage.get(SONG_KEY, []);
    songs.push({ from, artist, title, track: `${artist} — ${title}`, at: Date.now() });
    storage.set(SONG_KEY, songs.slice(-40));
    songForm.reset();
    renderSongs();
    if (songHint) {
      songHint.hidden = false;
      window.setTimeout(() => {
        songHint.hidden = true;
      }, 2200);
    }
  });

  renderSongs();

  /* Wishes */
  const wishForm = document.getElementById("wishForm");
  const wishWall = document.getElementById("wishWall");
  const wishEmpty = document.getElementById("wishEmpty");

  function renderWishes() {
    if (!wishWall) return;
    const wishes = storage.get(WISH_KEY, []);
    wishWall.innerHTML = wishes
      .slice()
      .reverse()
      .map(
        (w) =>
          `<li><strong>${escapeHtml(w.name)}</strong><span>${escapeHtml(w.text)}</span></li>`
      )
      .join("");
    if (wishEmpty) wishEmpty.hidden = wishes.length > 0;
  }

  wishForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(wishForm);
    const name = String(fd.get("name") || "").trim();
    const text = String(fd.get("text") || "").trim();
    if (!name || !text) return;
    const wishes = storage.get(WISH_KEY, []);
    wishes.push({ name, text, at: Date.now() });
    storage.set(WISH_KEY, wishes.slice(-50));
    wishForm.reset();
    renderWishes();
    burst();
  });

  renderWishes();

  /* RSVP */
  const rsvpForm = document.getElementById("rsvpForm");
  const rsvpOk = document.getElementById("rsvpOk");

  rsvpForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(rsvpForm);
    const entry = {
      name: String(fd.get("name") || "").trim(),
      status: String(fd.get("status") || "yes"),
      plus: String(fd.get("plus") || "").trim(),
      contact: String(fd.get("contact") || "").trim(),
      note: String(fd.get("note") || "").trim(),
      at: Date.now(),
    };
    if (!entry.name) return;
    const list = storage.get("bday-rsvp", []);
    list.push(entry);
    storage.set("bday-rsvp", list);
    if (rsvpOk) rsvpOk.hidden = false;
    rsvpForm.reset();
    const yes = rsvpForm.querySelector('input[value="yes"]');
    if (yes) yes.checked = true;
    burst();
  });

  /* Audio */
  const audio = document.getElementById("bgAudio");
  const audioBtn = document.getElementById("audioToggle");

  if (audio) {
    audio.volume = 0.32;
  }

  async function startMusic(fromGate) {
    if (!audio || !audioBtn) return;
    audioBtn.hidden = false;
    try {
      if (fromGate) audio.currentTime = 0;
      await audio.play();
      audioBtn.setAttribute("aria-pressed", "true");
      audioBtn.setAttribute("aria-label", "Անջատել երաժշտությունը");
      const label = audioBtn.querySelector(".audio-fab__label");
      if (label) label.textContent = "Off";
    } catch {
      audioBtn.setAttribute("aria-pressed", "false");
      const label = audioBtn.querySelector(".audio-fab__label");
      if (label) label.textContent = "On";
    }
  }

  function stopMusic() {
    if (!audio || !audioBtn) return;
    audio.pause();
    audioBtn.hidden = false;
    audioBtn.setAttribute("aria-pressed", "false");
    audioBtn.setAttribute("aria-label", "Միացնել երաժշտությունը");
    const label = audioBtn.querySelector(".audio-fab__label");
    if (label) label.textContent = "On";
  }

  audioBtn?.addEventListener("click", async () => {
    if (!audio) return;
    if (audio.paused) await startMusic(false);
    else stopMusic();
  });

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
})();
