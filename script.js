const header = document.querySelector("[data-header]");
const nav = document.querySelector("[data-nav]");
const navToggle = document.querySelector("[data-nav-toggle]");
const toast = document.querySelector("[data-toast]");
const sections = Array.from(document.querySelectorAll("main > section"));
const routedIds = new Set(["home", "services", "journey", "team", "booking", "impact"]);
const homeSections = new Set(["home"]);
const homeSectionClasses = new Set(["intro", "announcements"]);

document.body.classList.add("is-routed");

const setHeaderState = () => {
  const currentRoute = getRouteFromHash();
  header.classList.toggle("scrolled", window.scrollY > 18 || currentRoute !== "home");
};

window.addEventListener("scroll", setHeaderState, { passive: true });

navToggle.addEventListener("click", () => {
  const isOpen = nav.classList.toggle("open");
  header.classList.toggle("open", isOpen);
  navToggle.setAttribute("aria-expanded", String(isOpen));
});

const closeNav = () => {
  nav.classList.remove("open");
  header.classList.remove("open");
  navToggle.setAttribute("aria-expanded", "false");
};

const getRouteFromHash = () => {
  const route = window.location.hash.replace("#", "");
  return routedIds.has(route) ? route : "home";
};

const setActiveRoute = (route, shouldPush = false) => {
  const targetRoute = routedIds.has(route) ? route : "home";

  if (shouldPush) {
    const nextHash = targetRoute === "home" ? "#home" : `#${targetRoute}`;
    if (window.location.hash !== nextHash) {
      history.pushState({ route: targetRoute }, "", nextHash);
    }
  }

  sections.forEach((section) => {
    const isHomeExtra = targetRoute === "home" && (
      homeSections.has(section.id) ||
      Array.from(homeSectionClasses).some((className) => section.classList.contains(className))
    );
    const isActive = section.id === targetRoute || isHomeExtra;
    section.classList.toggle("is-view-active", isActive);
    section.setAttribute("aria-hidden", String(!isActive));
  });

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    const linkRoute = link.getAttribute("href").slice(1);
    const isCurrent = linkRoute === targetRoute;
    if (isCurrent && routedIds.has(linkRoute)) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });

  closeNav();
  window.scrollTo(0, 0);
  setHeaderState();
};

document.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (!link) return;

  const route = link.getAttribute("href").slice(1);
  if (!routedIds.has(route)) return;

  event.preventDefault();
  setActiveRoute(route, true);
});

window.addEventListener("popstate", () => setActiveRoute(getRouteFromHash()));
setActiveRoute(getRouteFromHash());

document.querySelectorAll("[data-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    const type = button.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    document.querySelectorAll("[data-type]").forEach((card) => {
      card.classList.toggle("hidden", type !== "all" && card.dataset.type !== type);
    });
  });
});

const showToast = (message) => {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2600);
};

const getRecords = (key) => JSON.parse(localStorage.getItem(key) || "[]");
const setRecords = (key, records) => localStorage.setItem(key, JSON.stringify(records));

document.querySelectorAll("[data-form]").forEach((form) => {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());

    if (form.dataset.form === "booking") {
      const records = [data, ...getRecords("dtt-booking-records")];
      setRecords("dtt-booking-records", records);
      showToast("预约已记录，后续可接入后台或表格导出。");
    }

    form.reset();
  });
});

const animateCount = (node) => {
  const target = Number(node.dataset.count);
  const duration = 900;
  const start = performance.now();

  const tick = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    node.textContent = Math.round(target * progress);
    if (progress < 1) requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);
};

const countObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      animateCount(entry.target);
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.5 });

document.querySelectorAll("[data-count]").forEach((node) => countObserver.observe(node));
