(() => {
  const commentTags = new Set([
    "YTD-COMMENT-VIEW-MODEL",
    "YTD-COMMENT-RENDERER"
  ]);

  const liveChatTags = new Set([
    "YT-LIVE-CHAT-TEXT-MESSAGE-RENDERER",
    "YT-LIVE-CHAT-PAID-MESSAGE-RENDERER",
    "YT-LIVE-CHAT-PAID-STICKER-RENDERER",
    "YT-LIVE-CHAT-MEMBERSHIP-ITEM-RENDERER",
    "YT-LIVE-CHAT-LEGACY-PAID-MESSAGE-RENDERER",
    "YT-LIVE-CHAT-TICKER-PAID-MESSAGE-ITEM-RENDERER",
    "YTD-SPONSORSHIPS-LIVE-CHAT-GIFT-PURCHASE-ANNOUNCEMENT-RENDERER",
    "YTD-SPONSORSHIPS-LIVE-CHAT-GIFT-REDEMPTION-ANNOUNCEMENT-RENDERER"
  ]);

  const observedRoots = new WeakSet();

  function watch(root) {
    if (observedRoots.has(root)) return;
    observedRoots.add(root);

    new MutationObserver(() => scan(root)).observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["src", "width", "aria-label", "title", "id"]
    });
  }

  function hasCreatorBadge(comment) {
    const stack = [comment];

    while (stack.length) {
      const root = stack.pop();

      for (const el of root.querySelectorAll("*")) {
        if (el.shadowRoot) stack.push(el.shadowRoot);

        if (
          el.tagName === "YTD-AUTHOR-COMMENT-BADGE-RENDERER" ||
          el.id === "author-comment-badge"
        ) {
          const parts = [
            el.getAttribute("aria-label"),
            el.getAttribute("title"),
            el.textContent
          ];

          if (el.shadowRoot) {
            parts.push(el.shadowRoot.textContent);
            el.shadowRoot.querySelectorAll("[aria-label], [title]").forEach((child) => {
              parts.push(
                child.getAttribute("aria-label"),
                child.getAttribute("title")
              );
            });
          }

          const label = parts.filter(Boolean).join(" ").toLowerCase();
          if (label.includes("creator") || label.includes("channel owner")) {
            return true;
          }
        }
      }
    }

    return false;
  }

  function scan(root) {
    watch(root);

    // Hide live-chat avatars inside message, donation, sticker, and membership renderers.
    root.querySelectorAll("#author-photo").forEach((avatar) => {
      let node = avatar;

      while (node) {
        if (
          node.nodeType === Node.ELEMENT_NODE &&
          liveChatTags.has(node.tagName)
        ) {
          avatar.style.setProperty("display", "none", "important");
          break;
        }

        const tree = node.getRootNode();
        node = node.parentElement || tree.host || null;
      }
    });

    // Hide comment avatars, except for comments with a Creator badge.
    root.querySelectorAll("img").forEach((img) => {
      const src = img.currentSrc || img.src || "";

      if (
        img.getAttribute("width") !== "40" ||
        !src.includes("yt3.ggpht.com")
      ) {
        return;
      }

      let node = img;
      let thumbnail = null;

      while (node) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          if (node.id === "author-thumbnail") thumbnail = node;

          if (commentTags.has(node.tagName)) {
            if (thumbnail) {
              if (hasCreatorBadge(node)) {
                thumbnail.style.removeProperty("display");
              } else {
                thumbnail.style.setProperty("display", "none", "important");
              }
            }
            break;
          }
        }

        const tree = node.getRootNode();
        node = node.parentElement || tree.host || null;
      }
    });

    // Scan and observe nested shadow roots.
    root.querySelectorAll("*").forEach((el) => {
      if (el.shadowRoot) scan(el.shadowRoot);
    });
  }

  scan(document);
})();
