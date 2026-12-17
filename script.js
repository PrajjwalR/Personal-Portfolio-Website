(() => {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  /* ---------- Year ---------- */
  const year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- Hero entrance ---------- */
  $$("[data-hero]").forEach((el, i) => el.style.setProperty("--d", String(120 + i * 90)));
  const startDelay = reduceMotion ? 0 : 950; // matches the intro curtain
  window.setTimeout(() => root.classList.add("is-loaded"), startDelay);

  /* ---------- Theme ---------- */
  const themeBtn = $("#theme-toggle");
  const themeMeta = $('meta[name="theme-color"]');
  const applyThemeUi = () => {
    const dark = root.dataset.theme !== "light";
    themeBtn?.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    themeMeta?.setAttribute("content", dark ? "#07070c" : "#f7f7fb");
  };
  applyThemeUi();
  themeBtn?.addEventListener("click", () => {
    const next = root.dataset.theme === "light" ? "dark" : "light";
    const swap = () => {
      root.dataset.theme = next;
      applyThemeUi();
    };
    if (document.startViewTransition && !reduceMotion) document.startViewTransition(swap);
    else swap();
    try {
      localStorage.setItem("theme", next);
    } catch (e) {
      /* storage unavailable: theme still applies for this visit */
    }
  });

  /* ---------- Mobile menu ---------- */
  const burger = $("#burger");
  const links = $("#nav-links");
  const setMenu = (open) => {
    burger?.setAttribute("aria-expanded", String(open));
    burger?.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    links?.classList.toggle("is-open", open);
  };
  burger?.addEventListener("click", () => setMenu(burger.getAttribute("aria-expanded") !== "true"));
  $$("a", links).forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && burger?.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      burger.focus();
    }
  });
  document.addEventListener("click", (e) => {
    if (!links?.classList.contains("is-open")) return;
    if (!links.contains(e.target) && !burger.contains(e.target)) setMenu(false);
  });

  /* ---------- Scroll: progress bar, nav hide/show, timeline fill ---------- */
  const nav = $(".nav");
  const progress = $(".scroll-progress");
  const timeline = $(".timeline");
  let lastY = window.scrollY;
  let ticking = false;

  const onScroll = () => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

    // Only react to deliberate scrolling. Tiny shifts (scroll anchoring after a
    // layout change, trackpad jitter) must not flash the nav in and out.
    if (nav) {
      const delta = y - lastY;
      const menuOpen = links?.classList.contains("is-open");
      if (y < 240 || menuOpen) {
        nav.classList.remove("is-hidden");
        lastY = y;
      } else if (Math.abs(delta) > 12) {
        nav.classList.toggle("is-hidden", delta > 0);
        lastY = y;
      }
    } else {
      lastY = y;
    }

    if (timeline) {
      const r = timeline.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = (vh * 0.7 - r.top) / r.height;
      timeline.style.setProperty("--tl", String(Math.min(1, Math.max(0, p))));
    }
    ticking = false;
  };
  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(onScroll);
      }
    },
    { passive: true }
  );
  onScroll();

  /* ---------- Active nav link ---------- */
  const navLinks = $$(".nav__links a");
  const sections = navLinks.map((a) => $(a.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window) {
    const activeIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((a) => {
            const on = a.getAttribute("href") === `#${entry.target.id}`;
            a.classList.toggle("is-active", on);
            if (on) a.setAttribute("aria-current", "true");
            else a.removeAttribute("aria-current");
          });
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    sections.forEach((s) => activeIo.observe(s));
  }

  /* ---------- Reveal on scroll (with sibling stagger) ---------- */
  const reveals = $$(".reveal");
  const groups = new Map();
  reveals.forEach((el) => {
    const parent = el.parentElement;
    const idx = groups.get(parent) ?? 0;
    el.style.setProperty("--stagger", String(idx));
    groups.set(parent, idx + 1);
  });

  const counters = $$("[data-count]");
  const runCounter = (el) => {
    const target = Number(el.dataset.count);
    if (reduceMotion || !Number.isFinite(target)) {
      el.textContent = String(target);
      return;
    }
    const dur = target > 100 ? 1800 : 900;
    const t0 = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - t, 4);
      el.textContent = String(Math.round(target * eased));
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  if ("IntersectionObserver" in window) {
    if (!reduceMotion) counters.forEach((el) => (el.textContent = "0"));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          $$("[data-count]", entry.target).forEach(runCounter);
          io.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------- Role rotator (typewriter) ---------- */
  const rotator = $("#rotator");
  const roles = [
    "AI-powered products",
    "e-commerce dashboards",
    "WhatsApp-native tools",
    "full stack web apps",
    "things people use",
  ];
  if (rotator && !reduceMotion) {
    let r = 0;
    let c = roles[0].length;
    let deleting = true;
    let heroVisible = true;
    let timer = 0;
    const hero = $("#hero");
    if (hero && "IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => {
        heroVisible = entry.isIntersecting;
        if (heroVisible && !timer) timer = window.setTimeout(step, 400);
      }).observe(hero);
    }
    const step = () => {
      timer = 0;
      // Pause while the hero is off screen: no hidden work, no layout changes.
      if (!heroVisible) return;
      if (deleting) {
        c -= 1;
        if (c <= 0) {
          deleting = false;
          r = (r + 1) % roles.length;
        }
      } else {
        c += 1;
      }
      rotator.textContent = roles[r].slice(0, Math.max(0, c));
      let delay = deleting ? 35 : 70;
      if (!deleting && c >= roles[r].length) {
        deleting = true;
        delay = 2200;
      }
      timer = window.setTimeout(step, delay);
    };
    timer = window.setTimeout(step, 3200);
  }

  /* ---------- Pointer effects (desktop only) ---------- */
  if (finePointer && !reduceMotion) {
    // Ambient glow following the cursor
    const glow = $(".cursor-glow");
    let gx = window.innerWidth / 2;
    let gy = window.innerHeight / 2;
    let tx = gx;
    let ty = gy;
    const follow = () => {
      gx += (tx - gx) * 0.12;
      gy += (ty - gy) * 0.12;
      if (glow) glow.style.transform = `translate3d(${gx}px, ${gy}px, 0)`;
      requestAnimationFrame(follow);
    };
    window.addEventListener(
      "pointermove",
      (e) => {
        tx = e.clientX;
        ty = e.clientY;
        glow?.classList.add("is-on");
      },
      { passive: true }
    );
    document.addEventListener("pointerleave", () => glow?.classList.remove("is-on"));
    requestAnimationFrame(follow);

    // Spotlight cards
    $$(".spotlight").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${e.clientX - r.left}px`);
        card.style.setProperty("--my", `${e.clientY - r.top}px`);
      });
    });

    // 3D tilt
    $$("[data-tilt]").forEach((el) => {
      const max = el.classList.contains("portrait") ? 8 : 5;
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty("--ry", `${px * max * 2}deg`);
        el.style.setProperty("--rx", `${-py * max * 2}deg`);
      });
      el.addEventListener("pointerleave", () => {
        el.style.setProperty("--rx", "0deg");
        el.style.setProperty("--ry", "0deg");
      });
    });

    // Magnetic buttons
    $$(".magnetic").forEach((btn) => {
      btn.addEventListener("pointermove", (e) => {
        const r = btn.getBoundingClientRect();
        const x = e.clientX - (r.left + r.width / 2);
        const y = e.clientY - (r.top + r.height / 2);
        btn.style.setProperty("--bx", `${x * 0.22}px`);
        btn.style.setProperty("--by", `${y * 0.3}px`);
      });
      btn.addEventListener("pointerleave", () => {
        btn.style.setProperty("--bx", "0px");
        btn.style.setProperty("--by", "0px");
      });
    });
  }

  /* ---------- Copy email ---------- */
  const toast = $("#toast");
  let toastTimer;
  const showToast = (msg) => {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("is-on");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-on"), 2200);
  };
  const copyBtn = $("#copy-email");
  copyBtn?.addEventListener("click", async () => {
    const email = copyBtn.dataset.email || "";
    try {
      await navigator.clipboard.writeText(email);
      showToast("Email copied to clipboard ✓");
    } catch (e) {
      showToast(email);
    }
  });
})();
