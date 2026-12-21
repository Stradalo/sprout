/* The frame has an opaque origin. The Sprout viewer stores progress by topic. */
(() => {
  const values = new Map();
  const send = message => window.parent.postMessage(message, location.origin);
  const ready = new Promise(resolve => {
    if (window.parent === window) {
      resolve();
      return;
    }

    const retry = setInterval(request, 150);
    const deadline = setTimeout(finish, 1500);
    window.addEventListener("message", receive);
    request();

    function request() {
      send({ type: "sprout-math:read-progress" });
    }

    function receive(event) {
      if (event.source !== window.parent || event.origin !== location.origin || event.data?.type !== "sprout-math:progress") return;
      for (const [key, value] of Object.entries(event.data.values)) {
        if (typeof value === "string") values.set(key, value);
      }
      finish();
    }

    function finish() {
      clearInterval(retry);
      clearTimeout(deadline);
      window.removeEventListener("message", receive);
      resolve();
    }
  });

  window.SproutProgress = {
    ready,
    getItem: key => values.get(key) ?? null,
    setItem(key, value) {
      values.set(key, value);
      if (window.parent !== window) send({ type: "sprout-math:write-progress", key, value });
    },
  };
})();
