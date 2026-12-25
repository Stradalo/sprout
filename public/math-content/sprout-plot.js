// Canvas cannot use CSS variables, so drawings ask for a color by name.
// The palette is in sprout-theme.css and follows the light or dark theme.
const sproutStyle = getComputedStyle(document.documentElement);
window.plotColor = name => sproutStyle.getPropertyValue("--plot-" + name).trim();
window.plotFont = (size, weight = 400) => `${weight} ${size}px ${sproutStyle.getPropertyValue("--sprout-font")}`;

// Every drawing already redraws on resize.
const redraw = () => dispatchEvent(new Event("resize"));
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", redraw);
document.fonts?.ready.then(redraw);
