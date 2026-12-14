(() => {
  "use strict";

  function navigation() {
    const menu = document.querySelector(".menu-toggle");
    const nav = document.getElementById("main-nav");
    const links = Array.from(nav.querySelectorAll("a"));
    const sections = links.map(link => document.querySelector(link.hash));
    const narrow = matchMedia("(max-width: 800px)");

    function toggle(open) {
      nav.classList.toggle("open", open);
      menu.setAttribute("aria-expanded", String(open));
    }

    nav.classList.add("enhanced");
    menu.hidden = false;
    menu.addEventListener("click", () => toggle(!nav.classList.contains("open")));
    document.addEventListener("click", event => {
      if (!menu.contains(event.target)) toggle(false);
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && nav.classList.contains("open")) {
        toggle(false);
        menu.focus();
      }
    });
    document.addEventListener("focusin", event => {
      if (!event.target.closest(".site-header")) toggle(false);
    });
    narrow.addEventListener("change", () => toggle(false));

    let current = -1;
    let frame = 0;
    function updatePosition() {
      frame = 0;
      const line = Math.max(menu.closest("header").offsetHeight + 2, window.innerHeight * 0.25);
      const end = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      let active = -1;
      sections.forEach((section, index) => {
        if (section.getBoundingClientRect().top <= line || end) active = index;
      });
      if (current === active) return;
      current = active;
      links.forEach((link, index) => {
        if (index === current) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(updatePosition);
    }
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    if ("ResizeObserver" in window) new ResizeObserver(schedule).observe(document.body);
    schedule();
  }

  function catalogue() {
    const grid = document.getElementById("catalogue");
    const projects = Array.from(grid.querySelectorAll("article"));
    const filters = document.querySelectorAll("[data-filter]");
    const search = document.getElementById("project-search");
    const empty = document.getElementById("empty-results");
    const count = document.getElementById("work-count");
    const layouts = document.querySelector(".view-switch");
    const texts = projects.map(project => project.textContent.toLowerCase());
    let selected = "all";

    function apply() {
      const terms = search.value.trim().toLowerCase().split(/\s+/);
      let matches = 0;
      projects.forEach((project, i) => {
        const relevant = selected === "all" || project.dataset.category.split(" ").includes(selected);
        project.hidden = !relevant || !terms.every(word => texts[i].includes(word));
        if (!project.hidden) matches++;
      });
      filters.forEach(filter => filter.setAttribute("aria-pressed", String(filter.dataset.filter === selected)));
      count.textContent = matches + " of " + projects.length + " projects";
      count.classList.toggle("sr-only", matches === projects.length);
      empty.hidden = matches !== 0;
    }
    function reset() {
      search.value = "";
      selected = "all";
      apply();
    }

    filters.forEach(filter => filter.addEventListener("click", () => {
      selected = filter.dataset.filter;
      apply();
    }));
    search.addEventListener("input", apply);
    document.getElementById("reset-projects").addEventListener("click", () => {
      reset();
      search.focus();
    });
    const layoutButtons = layouts.querySelectorAll("button");
    layoutButtons.forEach(button => button.addEventListener("click", () => {
      grid.classList.toggle("list", button.dataset.view === "list");
      layoutButtons.forEach(item => item.setAttribute("aria-pressed", String(button === item)));
    }));
    window.addEventListener("hashchange", () => {
      const target = projects.find(p => "#" + p.id === location.hash);
      if (target?.hidden) {
        reset();
        target.scrollIntoView();
      }
    });
    document.getElementById("project-total").textContent = projects.length;
    document.getElementById("work-tools").hidden = false;
    layouts.hidden = false;
    apply();
  }

  function viewers() {
    const project = document.getElementById("project-viewer");
    const cover = document.getElementById("cover-viewer");
    if (typeof project.showModal !== "function") return;

    for (const dialog of [project, cover]) {
      dialog.querySelector("button").addEventListener("click", () => dialog.close());
      dialog.addEventListener("click", event => {
        if (event.target !== dialog) return;
        const box = dialog.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right ||
            event.clientY < box.top || event.clientY > box.bottom) dialog.close();
      });
    }

    const viewport = cover.querySelector(".figure-viewport");
    const image = viewport.querySelector("img");
    const zoom = cover.querySelector(".figure-zoom");
    function setZoom(enlarged, x = .5, y = .5) {
      viewport.classList.toggle("zoomed", enlarged);
      zoom.textContent = enlarged ? "Zoom out" : "Zoom in";
      if (enlarged) {
        viewport.scrollLeft = image.clientWidth * x - viewport.clientWidth / 2;
        viewport.scrollTop = image.clientHeight * y - viewport.clientHeight / 2;
      }
    }
    zoom.addEventListener("click", () => {
      setZoom(!viewport.classList.contains("zoomed"));
      if (viewport.classList.contains("zoomed")) viewport.focus({ preventScroll: true });
    });
    image.addEventListener("click", event => {
      setZoom(!viewport.classList.contains("zoomed"),
        event.offsetX / image.clientWidth, event.offsetY / image.clientHeight);
    });

    // Leave the native disclosure and real image link intact as fallbacks.
    document.querySelectorAll(".work-card").forEach(card => {
      const summary = card.querySelector("summary");
      const title = summary.querySelector(".project-title").textContent;
      const content = card.querySelector(".project-info");
      const link = content.querySelector(".cover-link");
      link.setAttribute("aria-label", "Enlarge cover: " + title);
      link.setAttribute("aria-haspopup", "dialog");
      summary.setAttribute("aria-haspopup", "dialog");
      summary.addEventListener("click", event => {
        event.preventDefault();
        project.querySelector("h2").textContent = title;
        const detail = content.cloneNode(true);
        detail.querySelector("img").loading = "eager";
        project.append(detail);
        project.showModal();
        project.scrollTop = 0;
      });
    });
    project.addEventListener("close", () => project.querySelector(".project-info")?.remove());
    project.addEventListener("click", event => {
      const link = event.target.closest(".cover-link");
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const source = link.querySelector("img");
      setZoom(false);
      image.src = source.src;
      image.alt = source.alt;
      cover.querySelector("h2").textContent = project.querySelector("h2").textContent;
      const parts = link.closest("figure").querySelectorAll("figcaption span");
      cover.querySelector("p").textContent = Array.from(parts, span => span.textContent).join(" · ");
      cover.showModal();
      cover.scrollTop = 0;
    });
  }

  navigation();
  catalogue();
  viewers();
})();
