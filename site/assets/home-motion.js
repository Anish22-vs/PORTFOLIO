(function initializeHomeMotion() {
  const progress = document.querySelector(".scroll-progress");
  const strip = document.querySelector(".tools-strip");
  const toggle = strip.querySelector(".tools-toggle");
  const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
  let frame = 0;
  let paused = false;

  function updateProgress() {
    frame = 0;
    const page = document.documentElement;
    const scrollRange = page.scrollHeight - page.clientHeight;
    const fraction = scrollRange > 0 ? window.scrollY / scrollRange : 0;
    progress.style.setProperty("--scroll-progress", Math.max(0, Math.min(1, fraction)));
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

  if (motion.matches && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("scroll-arrived");
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.15 });
    document.querySelectorAll("[data-scroll-reveal]").forEach((item) => observer.observe(item));
  }
})();
