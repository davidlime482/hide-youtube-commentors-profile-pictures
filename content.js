(() => {
  const commentTags = new Set([
    "YTD-COMMENT-VIEW-MODEL",
    "YTD-COMMENT-RENDERER"
  ]);

  function scan(root) {
    root.querySelectorAll("img").forEach((img) => {
      const src = img.currentSrc || img.src || "";
      if (
        img.getAttribute("width") !== "40" ||
        !src.includes("yt3.ggpht.com")
      ) return;

      let node = img;
      let thumbnail = null;

      while (node) {
        if (
          node.nodeType === Node.ELEMENT_NODE &&
          node.id === "author-thumbnail"
        ) {
          thumbnail = node;
        }

        if (
          node.nodeType === Node.ELEMENT_NODE &&
          commentTags.has(node.tagName)
        ) {
          if (thumbnail) {
            thumbnail.style.setProperty("display", "none", "important");
          }
          break;
        }

        const tree = node.getRootNode();
        node = node.parentElement || tree.host || null;
      }
    });

    root.querySelectorAll("*").forEach((el) => {
      if (el.shadowRoot) scan(el.shadowRoot);
    });
  }

  setInterval(() => scan(document), 1000);
})();
