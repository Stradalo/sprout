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
