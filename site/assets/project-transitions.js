(function initializeProjectTransitions() {
  const root = document.documentElement;
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const supportsNavigation = "onpageswap" in window && "onpagereveal" in window;
  const projectPath = /^\/projects\/([a-z0-9-]+)(?:\.html)?\/?$/;
  const homePath = /^\/(?:index\.html)?$/;
  let activeTransition;

  function matchProject(url) {
    return new URL(url).pathname.match(projectPath)?.[1];
  }

  function isHome(url) {
    return homePath.test(new URL(url).pathname);
  }

  function animateNavigation(event) {
    const transition = event.viewTransition;
    if (!transition) return;
    const activation = event.activation ?? window.navigation?.activation;
    const from = activation?.from?.url;
    const to = activation?.entry?.url;
    const opening = from && to && isHome(from) && matchProject(to);
    const returning = from && to && isHome(to) && matchProject(from);

    if (!motion.matches || (!opening && !returning)) {
      transition.skipTransition();
      return;
    }

    const onHome = isHome(location.href);
    const slug = opening || returning;
    const card = onHome
      ? document.querySelector('[data-project-card="' + CSS.escape(slug) + '"]')
      : document.querySelector(".case-heading");
    if (!card) {
      transition.skipTransition();
      return;
    }

    if (returning && onHome) {
      // A reverse animation needs the destination card in the viewport before its snapshot.
      root.setAttribute("data-project-return", "");
      const box = card.getBoundingClientRect();
      if (box.top < 80 || box.bottom > window.innerHeight) {
        card.scrollIntoView({ behavior: "instant", block: "center" });
      }
    }

    activeTransition = transition;
    card.style.viewTransitionName = "project-feature";
    root.setAttribute("data-project-transition", "");
    const clean = () => {
      if (activeTransition !== transition) return;
      activeTransition = undefined;
      card.style.removeProperty("view-transition-name");
      root.removeAttribute("data-project-transition");
    };
    transition.finished.then(clean, clean);
    if (event.type === "pagereveal") {
      transition.ready.catch(() => {
        if (motion.matches) card.classList.add("case-enter");
      });
    }
  }

  if (supportsNavigation) {
    addEventListener("pageswap", animateNavigation);
    addEventListener("pagereveal", animateNavigation);
    addEventListener("pageshow", event => {
      if (!event.persisted) return;
      // Clear a snapshot name left behind by a frozen page after it goes offscreen.
      const activation = window.navigation?.activation;
      if (!activation?.from || !matchProject(activation.from.url)) {
        root.removeAttribute("data-project-return");
      }
    });
  } else if (motion.matches && document.referrer.startsWith(location.origin + "/")) {
    document.addEventListener("DOMContentLoaded", () => {
      document.querySelector(".case-heading")?.classList.add("case-enter");
    }, { once: true });
  }

  let pendingReveal;
  document.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey || !motion.matches) return;
    const link = event.target.closest('main a[href^="#"], .site-header a[href^="#"]');
    const id = link?.hash.slice(1);
    if (!id) return;
    const section = document.getElementById(id);
    const heading = section?.querySelector(".section-heading h2, .contact-intro h2, h1");
    if (!heading) return;

    const emphasize = () => {
      if (!motion.matches || !heading.animate) return;
      heading.getAnimations()
        .filter(animation => animation.id === "section-feedback")
        .forEach(animation => animation.cancel());
      const animation = heading.animate(
        [
          { textShadow: "0 0 0 #d8f69a00" },
          { textShadow: "0 0 1.25rem #d8f69a88", offset: .35 },
          { textShadow: "0 0 0 #d8f69a00" }
        ],
        { duration: 770, easing: "ease-out" }
      );
      animation.id = "section-feedback";
      heading.classList.add("heading-sweep");
      const clearSweep = () => heading.classList.remove("heading-sweep");
      animation.finished.then(clearSweep, clearSweep);
    };

    pendingReveal?.disconnect();
    if (!("IntersectionObserver" in window)) {
      emphasize();
      return;
    }
    pendingReveal = new IntersectionObserver((entries, observer) => {
      if (!entries[0].isIntersecting) return;
      observer.disconnect();
      emphasize();
    }, { rootMargin: "-65px 0px -16% 0px", threshold: .6 });
    pendingReveal.observe(heading);
  });
})();
