// Keep references to outside textbooks and resources out of the lesson frame.
document.addEventListener("click", event => {
  if (!(event.target instanceof Element)) return;
  const link = event.target.closest("a[href]");
  if (!link) return;

  const destination = new URL(link.href, location.href);
  if (!["http:", "https:"].includes(destination.protocol) || destination.origin === location.origin) return;

  link.target = "_blank";
  link.relList.add("noopener", "noreferrer");
}, { capture: true });

// Keep the lesson isolated while letting the surrounding Sprout page scroll.
if (window.parent !== window) {
  const root = document.documentElement;
  root.setAttribute("data-sprout-flow", "");
  let previousHeight = 0;
  let pending = 0;
  const send = message => window.parent.postMessage(message, location.origin);

  function reportHeight() {
    if (pending) return;
    pending = requestAnimationFrame(() => {
      pending = 0;
      const body = document.body;
      if (!body) return;
      const height = Math.ceil(Math.max(body.offsetHeight, body.scrollHeight));
      if (!height || height === previousHeight) return;
      previousHeight = height;
      send({ type: "sprout-math:layout", path: location.pathname, height });
    });
  }

  window.addEventListener("message", event => {
    if (event.source !== window.parent || event.origin !== location.origin || event.data?.type !== "sprout-math:viewport") return;
    const { top, height } = event.data;
    if (!Number.isFinite(top) || !Number.isFinite(height)) return;
    root.style.setProperty("--sprout-visible-top", Math.max(0, top) + "px");
    root.style.setProperty("--sprout-viewport-height", Math.max(1, height) + "px");
    // The parent may have attached its listener after our initial report.
    if (!event.data.scrollOnly) previousHeight = 0;
    reportHeight();
  });

  window.SproutMathScroll = element => {
    const top = element ? element.getBoundingClientRect().top + window.scrollY : 0;
    send({ type: "sprout-math:scroll", top: Math.max(0, top) });
  };

  if (["perpendicular-iso", "kombinatorika", "probability"].includes(root.dataset.study)) {
    addEventListener("hashchange", () => {
      if (Number.parseFloat(root.style.getPropertyValue("--sprout-visible-top")) > 0) {
        window.SproutMathScroll();
      }
    });
  }

  const observer = new ResizeObserver(reportHeight);
  observer.observe(document.body);
  addEventListener("load", reportHeight);
  document.fonts?.ready.then(reportHeight);
  reportHeight();
}
