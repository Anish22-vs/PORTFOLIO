(function initializePortfolioDetails() {
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const previews = document.querySelectorAll(".cert-preview, .case-media > a");
  const dialog = document.createElement("dialog");

  if (previews.length && typeof dialog.showModal === "function") {
    dialog.className = "media-viewer";
    dialog.setAttribute("aria-labelledby", "media-viewer-title");
    dialog.innerHTML =
      '<div class="media-viewer-header">' +
      '<h2 id="media-viewer-title">Image preview</h2>' +
      '<button type="button" class="button secondary media-viewer-close" autofocus>Close</button>' +
      '</div><img class="media-viewer-image" alt="">' +
      '<a class="media-viewer-source" target="_blank" rel="noopener" hidden>View Credential</a>';
    document.body.append(dialog);

    const title = dialog.querySelector("h2");
    const image = dialog.querySelector("img");
    const sourceLink = dialog.querySelector(".media-viewer-source");
    const close = dialog.querySelector("button");
    let trigger;
    let thumbnail;
    let zoom;
    let closing = false;

    function imageRect(element) {
      const box = element.getBoundingClientRect();
      if (getComputedStyle(element).objectFit !== "contain" || !element.naturalWidth) return box;
      const scale = Math.min(box.width / element.naturalWidth, box.height / element.naturalHeight);
      const width = element.naturalWidth * scale;
      const height = element.naturalHeight * scale;
      return { x: box.x + (box.width - width) / 2, y: box.y + (box.height - height) / 2, width, height };
    }

    function imageTransform(from, to) {
      if (!from.width || !from.height || !to.width || !to.height) return "";
      return "translate(" + (from.x - to.x) + "px, " + (from.y - to.y) +
        "px) scale(" + from.width / to.width + ", " + from.height / to.height + ")";
    }

    async function closeViewer() {
      if (!dialog.open || closing) return;
      closing = true;
      dialog.classList.add("is-closing");
      zoom?.cancel();
      if (motion.matches && image.animate) {
        const transform = imageTransform(imageRect(thumbnail), image.getBoundingClientRect());
        if (transform) {
          zoom = image.animate(
            [{ transform: "none" }, { transform }],
            { duration: 280, easing: "cubic-bezier(.36, 0, .4, 1)", fill: "both" }
          );
          await zoom.finished.catch(() => {});
        }
      }
      dialog.close();
    }

    close.addEventListener("click", closeViewer);
    dialog.addEventListener("cancel", event => {
      event.preventDefault();
      closeViewer();
    });
    dialog.addEventListener("click", event => {
      if (event.target === dialog) closeViewer();
    });
    dialog.addEventListener("close", () => {
      zoom?.cancel();
      zoom = undefined;
      dialog.classList.remove("is-closing");
      trigger?.focus({ preventScroll: true });
      trigger = undefined;
      thumbnail = undefined;
      closing = false;
    });

    for (const link of previews) {
      const photo = link.querySelector("img");
      if (!photo) continue;
      const credential = link.closest(".cert")?.querySelector("h3")?.textContent.trim();
      const caption = credential || photo.alt || "Image preview";
      link.setAttribute("aria-haspopup", "dialog");
      link.setAttribute("aria-label", "Expand " + caption);

      link.addEventListener("click", event => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
            event.ctrlKey || event.shiftKey || event.altKey || dialog.open) return;
        if (!photo.naturalWidth) return;
        event.preventDefault();
        trigger = link;
        thumbnail = photo;
        title.textContent = caption;
        image.alt = photo.alt || caption;
        image.width = photo.naturalWidth;
        image.height = photo.naturalHeight;
        image.src = photo.currentSrc || photo.src;
        const verification = credential && link.origin !== location.origin;
        sourceLink.hidden = !verification;
        if (verification) sourceLink.href = link.href;
        else sourceLink.removeAttribute("href");

        const before = imageRect(photo);
        dialog.showModal();
        if (!motion.matches || !image.animate) return;
        const transform = imageTransform(before, image.getBoundingClientRect());
        if (transform) {
          zoom = image.animate(
            [{ transform }, { transform: "none" }],
            { duration: 350, easing: "cubic-bezier(.18, .74, .24, 1)", fill: "backwards" }
          );
        }
      });
    }
  }

  const nav = document.querySelector(".nav");
  const targets = [...(nav?.querySelectorAll('a[href^="#"]:not(.monogram)') ?? [])];
  if (targets.length) {
    const indicator = document.createElement("span");
    indicator.className = "nav-highlight";
    indicator.hidden = true;
    indicator.setAttribute("aria-hidden", "true");
    nav.prepend(indicator);
    let selected;

    function positionHighlight() {
      if (!selected) return;
      indicator.style.width = selected.offsetWidth + "px";
      indicator.style.height = selected.offsetHeight + "px";
      indicator.style.transform = "translate(" + selected.offsetLeft + "px, " + selected.offsetTop + "px)";
    }

    function select(target) {
      if (selected !== target) selected?.removeAttribute("aria-current");
      selected = target;
      indicator.hidden = !selected;
      if (!selected) return;
      selected.setAttribute("aria-current", "location");
      positionHighlight();
    }

    function reflectHash() {
      select(targets.find(link => link.hash === location.hash));
    }

    for (const link of targets) {
      link.addEventListener("click", event => {
        if (!event.defaultPrevented && event.button === 0 && !event.metaKey &&
            !event.ctrlKey && !event.shiftKey && !event.altKey) select(link);
      });
    }
    addEventListener("hashchange", reflectHash);
    addEventListener("pageshow", reflectHash);
    if ("ResizeObserver" in window) new ResizeObserver(positionHighlight).observe(nav);
    else addEventListener("resize", positionHighlight);
    reflectHash();
  }

  const flows = document.querySelectorAll(".signal-flow");
  if (motion.matches && flows.length && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        if (motion.matches) entry.target.classList.add("signal-arrived");
        observer.unobserve(entry.target);
      }
    }, { threshold: .45 });
    flows.forEach(flow => observer.observe(flow));
  }
})();
