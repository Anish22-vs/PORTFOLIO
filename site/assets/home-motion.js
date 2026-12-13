(function initializeHomeMotion() {
  const progress = document.querySelector(".scroll-progress");
  const hero = document.querySelector(".hero");
  const strip = document.querySelector(".tools-strip");
  const toggle = strip.querySelector(".tools-toggle");
  const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  let frame = 0;
  let paused = false;

  function updateProgress() {
    frame = 0;
    const page = document.documentElement;
    const scrollRange = page.scrollHeight - page.clientHeight;
    const fraction = scrollRange > 0 ? window.scrollY / scrollRange : 0;
    progress.style.setProperty("--scroll-progress", Math.max(0, Math.min(1, fraction)));
    if (motion.matches) {
      hero.style.setProperty("--hero-depth", Math.min(18, Math.max(0, window.scrollY * .045)) + "px");
    }
  }

  function requestProgressUpdate() {
    if (!frame) frame = window.requestAnimationFrame(updateProgress);
  }

  function syncToolsMotion() {
    strip.classList.toggle("tools-motion", motion.matches);
    strip.classList.toggle("tools-paused", paused);
    toggle.hidden = !motion.matches;
    toggle.setAttribute("aria-label", paused ? "Resume skills scroll" : "Pause skills scroll");
  }

  toggle.addEventListener("click", () => {
    paused = !paused;
    syncToolsMotion();
  });
  motion.addEventListener("change", syncToolsMotion);
  syncToolsMotion();

  window.addEventListener("scroll", requestProgressUpdate, { passive: true });
  window.addEventListener("resize", requestProgressUpdate);
  window.addEventListener("pageshow", requestProgressUpdate);
  if ("ResizeObserver" in window) {
    const pageObserver = new ResizeObserver(requestProgressUpdate);
    pageObserver.observe(document.body);
  }
  updateProgress();

  const revealTargets = document.querySelectorAll(
    "[data-scroll-reveal], main .section-heading, .projects .card, .skill-grid .skills, .contact .wrap"
  );
  const observer = "IntersectionObserver" in window && new IntersectionObserver((entries) => {
    if (!motion.matches) return;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("scroll-arrived");
      observer.unobserve(entry.target);
    }
  }, { threshold: .12 });

  function syncRevealMotion() {
    if (!observer) return;
    observer.disconnect();
    if (motion.matches) {
      for (const item of revealTargets) {
        if (!item.classList.contains("scroll-arrived")) observer.observe(item);
      }
    }
  }

  let pointerFrame = 0;
  let surface;
  let pointerX;
  let pointerY;

  function clearPointer(target = surface) {
    if (!target || target !== surface) return;
    target.removeAttribute("data-pointer-light");
    if (target === hero) {
      target.style.removeProperty("--hero-x");
      target.style.removeProperty("--hero-y");
    }
    surface = undefined;
  }

  function paintPointer() {
    pointerFrame = 0;
    if (!surface || !motion.matches || !finePointer.matches) return;
    const bounds = surface.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const x = (pointerX - bounds.left) / bounds.width;
    const y = (pointerY - bounds.top) / bounds.height;

    if (surface === hero) {
      surface.style.setProperty("--hero-x", ((x - .5) * 24).toFixed(2) + "px");
      surface.style.setProperty("--hero-y", ((y - .5) * 18).toFixed(2) + "px");
    } else {
      surface.style.setProperty("--spot-x", (x * 100).toFixed(1) + "%");
      surface.style.setProperty("--spot-y", (y * 100).toFixed(1) + "%");
      if (surface.matches(".card")) {
        surface.style.setProperty("--card-tilt-x", ((.5 - y) * 10).toFixed(1) + "deg");
        surface.style.setProperty("--card-tilt-y", ((x - .5) * 12).toFixed(1) + "deg");
      }
      surface.setAttribute("data-pointer-light", "");
    }
  }

  for (const target of [hero, ...document.querySelectorAll(".projects .card, .skill-grid .skills")]) {
    target.addEventListener("pointermove", (event) => {
      if (!motion.matches || !finePointer.matches || event.pointerType !== "mouse") return;
      if (surface !== target) clearPointer();
      surface = target;
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (!pointerFrame) pointerFrame = window.requestAnimationFrame(paintPointer);
    }, { passive: true });
    target.addEventListener("pointerleave", () => clearPointer(target));
  }

  finePointer.addEventListener("change", () => clearPointer());
  motion.addEventListener("change", () => {
    syncToolsMotion();
    syncRevealMotion();
    clearPointer();
    if (!motion.matches) hero.style.removeProperty("--hero-depth");
    requestProgressUpdate();
  });
  syncRevealMotion();
})();
