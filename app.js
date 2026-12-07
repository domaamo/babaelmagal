/* BABA ELMAGAL — shared code for all pages (v3).
   One app.js, imported by every page. No innerHTML with data values:
   everything is built with DOM methods and textContent, so a value in
   the JSON or a term in the address bar can never inject markup. */

(function () {
  "use strict";

  var DATA_URL = "data/products.json";
  var CART_KEY = "bem_cart_v1";
  var SVG_NS = "http://www.w3.org/2000/svg";
  var warnedPlaceholder = false;
  var resolvedData = null;
  var memoryCart = [];
  var dataPromise = null;

  /* ---------- tiny DOM helpers ---------- */

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function whatsappIcon() {
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("width", "16");
    svg.setAttribute("height", "16");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    var use = document.createElementNS(SVG_NS, "use");
    use.setAttribute("href", "#icon-whatsapp");
    svg.appendChild(use);
    return svg;
  }

  function countLabel(count) {
    return count === 1 ? "1 style" : count + " styles";
  }

  /* ---------- data ---------- */

  function loadData() {
    if (!dataPromise) {
      dataPromise = fetch(DATA_URL)
        .then(function (response) {
          if (!response.ok) throw new Error("HTTP " + response.status);
          return response.json();
        })
        .then(function (data) {
          resolvedData = data;
          return data;
        });
    }
    return dataPromise;
  }

  function money(n) {
    return String(n) + " EGP";
  }

  function isPlaceholder(number) {
    return !number || /[^0-9]/.test(number);
  }

  /* Build the wa.me URL for a plain message string. Returns null (and
     warns in the console exactly once) while the number is the placeholder. */
  function waLink(message, data) {
    var d = data || resolvedData;
    if (!d || !d.brand) return null;
    var number = d.brand.whatsappNumber || "";
    if (isPlaceholder(number)) {
      if (!warnedPlaceholder) {
        warnedPlaceholder = true;
        console.warn(
          "BABA ELMAGAL: WhatsApp number is still the placeholder (" +
            number +
            "). Replace whatsappNumber in data/products.json to enable ordering."
        );
      }
      return null;
    }
    return "https://wa.me/" + number + "?text=" + encodeURIComponent(message);
  }

  function singleMessage(product, colour, size) {
    var msg = "Hello, I'd like to order: " + product.name;
    if (colour) msg += ", colour " + colour;
    if (size) msg += ", size " + size;
    return msg;
  }

  /* Validation from section 12: unknown category, duplicated slug and
     inactive products are silently skipped instead of crashing. A product
     with an empty images array still renders, on a plain #F1EFEC block. */
  function activeProducts(data) {
    var ids = {};
    (data.categories || []).forEach(function (c) {
      ids[c.id] = true;
    });
    var seen = {};
    return (data.products || []).filter(function (p) {
      if (!p || p.active !== true) return false;
      if (!ids[p.category]) return false;
      if (seen[p.slug]) return false;
      seen[p.slug] = true;
      return true;
    });
  }

  function byCategory(data, id) {
    return activeProducts(data).filter(function (p) {
      return p.category === id;
    });
  }

  function featuredProducts(data) {
    return activeProducts(data).filter(function (p) {
      return p.featured === true;
    });
  }

  function findProduct(data, slug) {
    var list = activeProducts(data);
    for (var i = 0; i < list.length; i++) {
      if (list[i].slug === slug) return list[i];
    }
    return null;
  }

  function categoryById(data, id) {
    var list = data.categories || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  /* ---------- search ---------- */

  function normalize(str) {
    return String(str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function searchProducts(data, term) {
    var words = normalize(term)
      .trim()
      .split(/\s+/)
      .filter(function (w) {
        return w.length > 0;
      });
    if (words.length === 0) return activeProducts(data);
    var names = {};
    (data.categories || []).forEach(function (c) {
      names[c.id] = c.name;
    });
    return activeProducts(data).filter(function (p) {
      var hay = normalize(
        [p.name, names[p.category] || "", (p.tags || []).join(" ")].join(" ")
      );
      return words.every(function (w) {
        if (hay.indexOf(w) !== -1) return true;
        /* Simple plurals: "jackets" also tries "jacket". */
        if (w.length > 1 && w.charAt(w.length - 1) === "s") {
          var singular = w.slice(0, -1);
          if (hay.indexOf(singular) !== -1) return true;
        }
        return false;
      });
    });
  }

  /* ---------- cart (localStorage bem_cart_v1, in-memory fallback) ---------- */

  function storageAvailable() {
    try {
      var t = "__bem_test__";
      localStorage.setItem(t, "1");
      localStorage.removeItem(t);
      return true;
    } catch (e) {
      return false;
    }
  }

  var cartStoreOK = storageAvailable();

  function readCart() {
    if (!cartStoreOK) return memoryCart.slice();
    try {
      var raw = localStorage.getItem(CART_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(function (it) {
        return (
          it &&
          typeof it.id === "string" &&
          typeof it.key === "string" &&
          Number.isInteger(it.qty)
        );
      });
    } catch (e) {
      return [];
    }
  }

  function writeCart(items) {
    if (cartStoreOK) {
      try {
        localStorage.setItem(CART_KEY, JSON.stringify(items));
      } catch (e) {
        /* Storage full or blocked: keep working in memory. */
        memoryCart = items.slice();
      }
    } else {
      memoryCart = items.slice();
    }
  }

  function cartKey(id, colour, size) {
    return [id, colour || "", size || ""].join("|");
  }

  function updateCartCount() {
    var bubbles = document.querySelectorAll(".cart-count");
    var n = cart.count();
    bubbles.forEach(function (b) {
      b.textContent = String(n);
      b.hidden = n === 0;
    });
  }

  var cart = {
    get: function () {
      return readCart();
    },
    add: function (item) {
      var items = readCart();
      var key = cartKey(item.id, item.colour, item.size);
      var found = null;
      items.forEach(function (it) {
        if (it.key === key) found = it;
      });
      if (found) {
        found.qty = Math.min(10, found.qty + (item.qty || 1));
      } else {
        items.push({
          key: key,
          id: item.id,
          colour: item.colour || "",
          size: item.size || "",
          qty: Math.max(1, Math.min(10, item.qty || 1)),
        });
      }
      writeCart(items);
      updateCartCount();
      return items;
    },
    setQty: function (key, qty) {
      var items = readCart();
      items.forEach(function (it) {
        if (it.key === key) it.qty = Math.max(1, Math.min(10, qty));
      });
      writeCart(items);
      updateCartCount();
      return items;
    },
    remove: function (key) {
      var items = readCart().filter(function (it) {
        return it.key !== key;
      });
      writeCart(items);
      updateCartCount();
      return items;
    },
    count: function () {
      return readCart().reduce(function (sum, it) {
        return sum + it.qty;
      }, 0);
    },
    total: function (data) {
      var d = data || resolvedData;
      if (!d) return 0;
      var byId = {};
      activeProducts(d).forEach(function (p) {
        byId[p.id] = p;
      });
      return readCart().reduce(function (sum, it) {
        var p = byId[it.id];
        return p ? sum + p.price * it.qty : sum;
      }, 0);
    },
    clear: function () {
      writeCart([]);
      updateCartCount();
    },
  };

  /* ---------- shared rendering ---------- */

  function badgeClass(product) {
    if (product.badgeStyle === "dark") return "badge badge-dark";
    return "badge badge-new";
  }

  function coverImage(product) {
    return product.images && product.images[0] ? product.images[0] : "";
  }

  /* The "Order on WhatsApp" line under a card. On a card no colour or size
     is chosen, so the message carries the name only. Disabled while the
     WhatsApp number is still the placeholder. */
  function orderLine(product, data, colour, size) {
    var url = waLink(singleMessage(product, colour, size), data);
    var line;
    if (url) {
      line = el("a", "order-line");
      line.href = url;
      line.target = "_blank";
      line.rel = "noopener noreferrer";
    } else {
      line = el("span", "order-line order-line--disabled");
      line.setAttribute("aria-disabled", "true");
    }
    line.appendChild(whatsappIcon());
    line.appendChild(document.createTextNode("Order on WhatsApp"));
    return line;
  }

  function renderCard(product, data) {
    var currency = (data.brand && data.brand.currency) || "EGP";
    var card = el("article", "product-card");

    var mediaLink = el("a", "product-media");
    mediaLink.href = "product.html?p=" + encodeURIComponent(product.slug);
    mediaLink.setAttribute("aria-label", product.name);
    var src = coverImage(product);
    if (src) {
      var img = el("img");
      img.src = src;
      img.alt = product.name;
      img.width = 800;
      img.height = 1000;
      img.loading = "lazy";
      img.decoding = "async";
      mediaLink.appendChild(img);
    }
    if (product.badge) {
      mediaLink.appendChild(el("span", badgeClass(product), product.badge));
    }
    card.appendChild(mediaLink);

    var meta = el("div", "product-meta");
    var nameH = el("h3", "product-name");
    var nameLink = el("a", null, product.name);
    nameLink.href = "product.html?p=" + encodeURIComponent(product.slug);
    nameH.appendChild(nameLink);
    meta.appendChild(nameH);
    var price = el("p", "product-price", String(product.price) + " ");
    price.appendChild(el("span", "currency", currency));
    meta.appendChild(price);
    card.appendChild(meta);

    card.appendChild(orderLine(product, data));
    return card;
  }

  function renderCategories(data) {
    var grid = document.getElementById("category-grid");
    if (!grid) return;
    grid.textContent = "";
    var products = activeProducts(data);
    (data.categories || []).forEach(function (category) {
      var count = products.filter(function (p) {
        return p.category === category.id;
      }).length;

      var tile = el("a", "category-tile");
      tile.href = "category.html?c=" + encodeURIComponent(category.id);

      var img = el("img");
      img.src = category.image;
      img.alt = category.name;
      img.width = 1000;
      img.height = 1000;
      img.loading = "lazy";
      img.decoding = "async";
      tile.appendChild(img);

      var text = el("span", "category-text");
      text.appendChild(el("span", "category-name", category.name));
      text.appendChild(el("span", "category-count", countLabel(count)));
      tile.appendChild(text);

      grid.appendChild(tile);
    });
  }

  /* Footer contact links come from the data file. While the WhatsApp number
     is still the placeholder the link stays a plain span, never a dead link. */
  function setFooterLinks(data) {
    var brand = data.brand || {};
    var wa = document.getElementById("footer-whatsapp");
    if (wa) {
      var url = waLink("Hello!", data);
      if (url) {
        var a = el("a", null, "WhatsApp");
        a.href = url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        wa.replaceWith(a);
      }
    }
    var ig = document.getElementById("footer-instagram");
    if (ig && brand.instagram) ig.href = brand.instagram;
    var fb = document.getElementById("footer-facebook");
    if (fb && brand.facebook) fb.href = brand.facebook;
  }

  /* ---------- header: mobile menu + active nav ---------- */

  function setActiveNav(key) {
    document.querySelectorAll(".nav-link").forEach(function (a) {
      a.classList.toggle(
        "is-active",
        key !== null && a.getAttribute("data-nav") === key
      );
    });
  }

  function initMenu() {
    var header = document.querySelector(".site-header");
    var button = document.querySelector(".menu-btn");
    if (!header || !button) return;
    function close() {
      header.classList.remove("nav-open");
      button.setAttribute("aria-expanded", "false");
    }
    button.addEventListener("click", function () {
      var open = header.classList.toggle("nav-open");
      button.setAttribute("aria-expanded", open ? "true" : "false");
    });
    header.querySelectorAll(".nav-link").forEach(function (link) {
      link.addEventListener("click", close);
    });
    var form = header.querySelector(".mobile-search");
    if (form) form.addEventListener("submit", close);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        close();
        button.focus();
      }
    });
  }

  /* ---------- homepage ---------- */

  function initHome(data) {
    setActiveNav("newest");
    renderCategories(data);
    var section = document.getElementById("best-sellers");
    var grid = document.getElementById("product-grid");
    if (!section || !grid) return;
    var featured = featuredProducts(data);
    if (featured.length === 0) {
      section.hidden = true;
      return;
    }
    grid.textContent = "";
    featured.forEach(function (p) {
      grid.appendChild(renderCard(p, data));
    });
  }

  /* ---------- category page ---------- */

  function initCategory(data) {
    var params = new URLSearchParams(location.search);
    var c = params.get("c") || "";
    var sortParam = params.get("sort") || "newest";
    var cat = c ? categoryById(data, c) : null;

    var head = document.getElementById("category-head");
    var bar = document.getElementById("filter-bar");
    var grid = document.getElementById("product-grid");
    var emptyEl = document.getElementById("empty-state");
    var notFoundEl = document.getElementById("category-not-found");

    if (c && !cat) {
      document.title = "Category not found | BABA ELMAGAL";
      if (head) head.hidden = true;
      if (bar) bar.hidden = true;
      if (grid) grid.hidden = true;
      if (notFoundEl) notFoundEl.hidden = false;
      setActiveNav(null);
      return;
    }

    var title = cat ? cat.name : "All products";
    document.title = title + " | BABA ELMAGAL";
    setActiveNav(cat ? cat.id : sortParam === "newest" ? "newest" : null);

    var crumb = document.getElementById("crumb-current");
    if (crumb) crumb.textContent = title;
    var h1 = document.getElementById("category-title");
    if (h1) h1.textContent = title;

    var base = c ? byCategory(data, c) : activeProducts(data);
    var state = {
      colours: new Set(),
      sizes: new Set(),
      sort: ["newest", "price-asc", "price-desc"].indexOf(sortParam) !== -1
        ? sortParam
        : "newest",
    };
    /* Restore filter state from the URL when it is there. */
    (params.get("colours") || "")
      .split(",")
      .filter(Boolean)
      .forEach(function (v) {
        state.colours.add(v);
      });
    (params.get("sizes") || "")
      .split(",")
      .filter(Boolean)
      .forEach(function (v) {
        state.sizes.add(v);
      });

    /* Chips are built from the colours/sizes present in the result set. */
    var colourNames = [];
    var sizeNames = [];
    base.forEach(function (p) {
      (p.colours || []).forEach(function (col) {
        if (colourNames.indexOf(col.name) === -1) colourNames.push(col.name);
      });
      (p.sizes || []).forEach(function (s) {
        if (sizeNames.indexOf(s) === -1) sizeNames.push(s);
      });
    });

    var colourRow = document.getElementById("colour-chips");
    var sizeRow = document.getElementById("size-chips");
    var colourGroup = colourRow ? colourRow.closest(".filter-group") : null;
    var sizeGroup = sizeRow ? sizeRow.closest(".filter-group") : null;
    if (colourNames.length === 0 && colourGroup) colourGroup.hidden = true;
    if (sizeNames.length === 0 && sizeGroup) sizeGroup.hidden = true;

    function colourHex(name) {
      var found = null;
      base.forEach(function (p) {
        (p.colours || []).forEach(function (col) {
          if (col.name === name) found = col.hex;
        });
      });
      return found || "#CCCCCC";
    }

    function makeChip(label, isColour, on) {
      var chip = el("button", "chip" + (isColour ? " chip--colour" : ""), null);
      chip.type = "button";
      chip.setAttribute("aria-pressed", "false");
      if (isColour) {
        var sw = el("span", "chip-swatch");
        sw.style.backgroundColor = colourHex(label);
        chip.appendChild(sw);
        chip.appendChild(document.createTextNode(label));
      } else {
        chip.textContent = label;
      }
      chip.addEventListener("click", function () {
        if (on) {
          state.colours.has(label)
            ? state.colours.delete(label)
            : state.colours.add(label);
        } else {
          state.sizes.has(label)
            ? state.sizes.delete(label)
            : state.sizes.add(label);
        }
        chip.setAttribute(
          "aria-pressed",
          (on ? state.colours.has(label) : state.sizes.has(label))
            ? "true"
            : "false"
        );
        render();
      });
      return chip;
    }

    if (colourRow) {
      colourNames.forEach(function (name) {
        var chip = makeChip(name, true, true);
        if (state.colours.has(name)) chip.setAttribute("aria-pressed", "true");
        colourRow.appendChild(chip);
      });
    }
    if (sizeRow) {
      sizeNames.forEach(function (name) {
        var chip = makeChip(name, false, false);
        if (state.sizes.has(name)) chip.setAttribute("aria-pressed", "true");
        sizeRow.appendChild(chip);
      });
    }

    var sortSelect = document.getElementById("sort-select");
    if (sortSelect) {
      sortSelect.value = state.sort;
      sortSelect.addEventListener("change", function () {
        state.sort = sortSelect.value;
        render();
      });
    }

    var clearBtn = document.getElementById("clear-filters");
    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        state.colours.clear();
        state.sizes.clear();
        state.sort = "newest";
        if (sortSelect) sortSelect.value = "newest";
        document.querySelectorAll(".chip").forEach(function (chip) {
          chip.setAttribute("aria-pressed", "false");
        });
        render();
      });
    }

    function render() {
      var list = base.filter(function (p) {
        if (state.colours.size > 0) {
          var hasColour = (p.colours || []).some(function (col) {
            return state.colours.has(col.name);
          });
          if (!hasColour) return false;
        }
        if (state.sizes.size > 0) {
          var hasSize = (p.sizes || []).some(function (s) {
            return state.sizes.has(s);
          });
          if (!hasSize) return false;
        }
        return true;
      });
      if (state.sort === "price-asc") {
        list = list.slice().sort(function (a, b) {
          return a.price - b.price;
        });
      } else if (state.sort === "price-desc") {
        list = list.slice().sort(function (a, b) {
          return b.price - a.price;
        });
      }
      /* "Newest" is the order in the data file. */

      if (grid) {
        grid.textContent = "";
        list.forEach(function (p) {
          grid.appendChild(renderCard(p, data));
        });
      }
      var countEl = document.getElementById("category-count");
      if (countEl) countEl.textContent = countLabel(list.length);
      if (emptyEl) emptyEl.hidden = list.length !== 0;
      if (clearBtn) {
        clearBtn.hidden =
          state.colours.size === 0 &&
          state.sizes.size === 0 &&
          state.sort === "newest";
      }
      /* Mirror the state in the URL without reloading. Rendering never
         depends on the URL; the state above is the source of truth. */
      var url = new URL(location.href);
      if (c) url.searchParams.set("c", c);
      else url.searchParams.delete("c");
      if (state.sort !== "newest") url.searchParams.set("sort", state.sort);
      else url.searchParams.delete("sort");
      if (state.colours.size > 0)
        url.searchParams.set("colours", Array.from(state.colours).join(","));
      else url.searchParams.delete("colours");
      if (state.sizes.size > 0)
        url.searchParams.set("sizes", Array.from(state.sizes).join(","));
      else url.searchParams.delete("sizes");
      history.replaceState(null, "", url);
    }

    render();
  }

  /* ---------- product page ---------- */

  function initProduct(data) {
    var params = new URLSearchParams(location.search);
    var slug = params.get("p") || "";
    var product = slug ? findProduct(data, slug) : null;
    var host = document.getElementById("product-detail");
    var notFoundEl = document.getElementById("product-not-found");

    if (!product) {
      document.title = "Product not found | BABA ELMAGAL";
      if (host) host.hidden = true;
      if (notFoundEl) notFoundEl.hidden = false;
      setActiveNav(null);
      return;
    }

    document.title = product.name + " | BABA ELMAGAL";
    setActiveNav(product.category);
    if (!host) return;
    host.textContent = "";

    var detail = el("div", "product-detail");
    host.appendChild(detail);

    /* Gallery */
    var gallery = el("div", "product-gallery");
    var main = el("div", "gallery-main");
    var mainImg = el("img");
    var images = product.images && product.images.length > 0 ? product.images : [];
    if (images.length > 0) {
      mainImg.src = images[0];
      mainImg.alt = product.name;
      mainImg.width = 800;
      mainImg.height = 1000;
    }
    main.appendChild(mainImg);
    gallery.appendChild(main);

    var thumbs = el("div", "gallery-thumbs");
    if (images.length <= 1) thumbs.hidden = true;
    images.forEach(function (src, i) {
      var thumb = el("button", "thumb" + (i === 0 ? " is-active" : ""));
      thumb.type = "button";
      thumb.setAttribute("aria-label", "View image " + (i + 1));
      thumb.setAttribute("aria-pressed", i === 0 ? "true" : "false");
      var timg = el("img");
      timg.src = src;
      timg.alt = product.name;
      timg.width = 64;
      timg.height = 80;
      timg.loading = "lazy";
      timg.decoding = "async";
      thumb.appendChild(timg);
      thumb.addEventListener("click", function () {
        mainImg.src = src;
        thumbs.querySelectorAll(".thumb").forEach(function (t) {
          t.classList.remove("is-active");
          t.setAttribute("aria-pressed", "false");
        });
        thumb.classList.add("is-active");
        thumb.setAttribute("aria-pressed", "true");
      });
      thumbs.appendChild(thumb);
    });
    gallery.appendChild(thumbs);
    detail.appendChild(gallery);

    /* Details */
    var info = el("div", "product-info");
    if (product.badge) {
      info.appendChild(el("span", badgeClass(product), product.badge));
    }
    info.appendChild(el("h1", "product-title", product.name));
    var price = el(
      "p",
      "product-price-lg",
      String(product.price) + " "
    );
    price.appendChild(
      el("span", "currency", (data.brand && data.brand.currency) || "EGP")
    );
    info.appendChild(price);

    var selectedColour = "";
    var selectedSize = "";
    var colours = product.colours || [];
    var sizes = product.sizes || [];

    if (colours.length > 0) {
      info.appendChild(el("p", "option-label", "Colour"));
      var swatches = el("div", "swatch-row");
      colours.forEach(function (col) {
        var sw = el("button", "swatch");
        sw.type = "button";
        sw.style.backgroundColor = col.hex;
        sw.setAttribute("aria-label", col.name);
        sw.setAttribute("aria-pressed", "false");
        sw.addEventListener("click", function () {
          selectedColour = col.name;
          swatches.querySelectorAll(".swatch").forEach(function (s) {
            s.setAttribute("aria-pressed", "false");
          });
          sw.setAttribute("aria-pressed", "true");
          colourName.textContent = col.name;
          refreshButtons();
        });
        swatches.appendChild(sw);
      });
      info.appendChild(swatches);
      var colourName = el("p", "selected-colour", "");
      info.appendChild(colourName);
    }

    if (sizes.length > 0) {
      info.appendChild(el("p", "option-label", "Size"));
      var sizeRow = el("div", "size-row");
      sizes.forEach(function (s) {
        var chip = el("button", "size-chip", s);
        chip.type = "button";
        chip.setAttribute("aria-pressed", "false");
        chip.addEventListener("click", function () {
          selectedSize = s;
          sizeRow.querySelectorAll(".size-chip").forEach(function (c) {
            c.setAttribute("aria-pressed", "false");
          });
          chip.setAttribute("aria-pressed", "true");
          refreshButtons();
        });
        sizeRow.appendChild(chip);
      });
      info.appendChild(sizeRow);
    }

    info.appendChild(el("h2", "details-heading", "Details"));
    info.appendChild(
      el("p", "product-description", product.description || "")
    );

    var actions = el("div", "product-actions");
    var addBtn = el("button", "btn btn-primary btn-block", "Add to cart");
    addBtn.type = "button";
    var waBtn = el("a", "btn btn-secondary btn-block btn--disabled", "Order on WhatsApp");
    waBtn.setAttribute("aria-disabled", "true");
    var hint = el("p", "hint-line", "Choose a colour and size first");
    actions.appendChild(addBtn);
    actions.appendChild(waBtn);
    actions.appendChild(hint);
    info.appendChild(actions);

    function refreshButtons() {
      var needColour = colours.length > 0;
      var needSize = sizes.length > 0;
      var ready = Boolean(
        (!needColour || selectedColour) && (!needSize || selectedSize)
      );
      addBtn.disabled = !ready;
      hint.hidden = ready;
      if (ready) {
        var url = waLink(
          singleMessage(product, selectedColour, selectedSize),
          data
        );
        if (url) {
          waBtn.href = url;
          waBtn.target = "_blank";
          waBtn.rel = "noopener noreferrer";
          waBtn.removeAttribute("aria-disabled");
          waBtn.classList.remove("btn--disabled");
          return;
        }
      }
      waBtn.removeAttribute("href");
      waBtn.setAttribute("aria-disabled", "true");
      waBtn.classList.add("btn--disabled");
    }

    addBtn.addEventListener("click", function () {
      if (addBtn.disabled) return;
      cart.add({
        id: product.id,
        colour: selectedColour,
        size: selectedSize,
        qty: 1,
      });
      addBtn.textContent = "Added to cart";
      setTimeout(function () {
        addBtn.textContent = "Add to cart";
      }, 1500);
    });
    waBtn.addEventListener("click", function (e) {
      if (!waBtn.getAttribute("href")) e.preventDefault();
    });

    var back = el("a", "back-link text-link", "Back to category");
    back.href =
      "category.html?c=" + encodeURIComponent(product.category);
    info.appendChild(back);

    detail.appendChild(info);
    refreshButtons();
  }

  /* ---------- cart page ---------- */

  function cartMessage(data, items) {
    var byId = {};
    activeProducts(data).forEach(function (p) {
      byId[p.id] = p;
    });
    var lines = ["Hello, I'd like to order:"];
    var total = 0;
    items.forEach(function (it) {
      var p = byId[it.id];
      if (!p) return;
      var line = "- " + it.qty + " x " + p.name;
      if (it.colour) line += ", colour " + it.colour;
      if (it.size) line += ", size " + it.size;
      line += ", " + p.price + " EGP each";
      lines.push(line);
      total += p.price * it.qty;
    });
    lines.push("Total: " + total + " EGP");
    return lines.join("\n");
  }

  function initCart(data) {
    document.title = "Your cart | BABA ELMAGAL";
    setActiveNav(null);

    var byId = {};
    activeProducts(data).forEach(function (p) {
      byId[p.id] = p;
    });
    /* Lines pointing to a missing or inactive product are dropped silently. */
    var items = cart.get().filter(function (it) {
      return byId[it.id];
    });
    if (items.length !== cart.get().length) writeCart(items);

    var emptyEl = document.getElementById("cart-empty");
    var contentEl = document.getElementById("cart-content");
    var listEl = document.getElementById("cart-list");
    var totalEl = document.getElementById("cart-total-amount");
    var orderBtn = document.getElementById("cart-order");

    function render() {
      items = cart.get().filter(function (it) {
        return byId[it.id];
      });
      if (items.length === 0) {
        if (emptyEl) emptyEl.hidden = false;
        if (contentEl) contentEl.hidden = true;
        return;
      }
      if (emptyEl) emptyEl.hidden = true;
      if (contentEl) contentEl.hidden = false;
      if (!listEl) return;
      listEl.textContent = "";

      items.forEach(function (it) {
        var p = byId[it.id];
        var row = el("li", "cart-row");

        var thumbLink = el("a", "cart-thumb");
        thumbLink.href = "product.html?p=" + encodeURIComponent(p.slug);
        var thumb = el("img");
        var src = coverImage(p);
        if (src) thumb.src = src;
        thumb.alt = p.name;
        thumb.width = 80;
        thumb.height = 100;
        thumb.loading = "lazy";
        thumb.decoding = "async";
        thumbLink.appendChild(thumb);
        row.appendChild(thumbLink);

        var info = el("div", "cart-info");
        var nameLink = el("a", "cart-name", p.name);
        nameLink.href = "product.html?p=" + encodeURIComponent(p.slug);
        info.appendChild(nameLink);
        var variant = [];
        if (it.colour) variant.push(it.colour);
        if (it.size) variant.push(it.size);
        if (variant.length > 0) {
          info.appendChild(el("p", "cart-variant", variant.join(" · ")));
        }
        info.appendChild(el("p", "cart-price", money(p.price)));
        row.appendChild(info);

        var qtyWrap = el("div", "cart-qty");
        qtyWrap.appendChild(el("span", "qty-label", "Quantity"));
        var stepper = el("div", "qty-stepper");
        var minus = el("button", "qty-btn", "−");
        minus.type = "button";
        minus.setAttribute("aria-label", "Decrease quantity");
        minus.disabled = it.qty <= 1;
        var qtyVal = el("span", "qty-value", String(it.qty));
        var plus = el("button", "qty-btn", "+");
        plus.type = "button";
        plus.setAttribute("aria-label", "Increase quantity");
        plus.disabled = it.qty >= 10;
        minus.addEventListener("click", function () {
          cart.setQty(it.key, it.qty - 1);
          render();
        });
        plus.addEventListener("click", function () {
          cart.setQty(it.key, it.qty + 1);
          render();
        });
        stepper.appendChild(minus);
        stepper.appendChild(qtyVal);
        stepper.appendChild(plus);
        qtyWrap.appendChild(stepper);
        row.appendChild(qtyWrap);

        var removeBtn = el("button", "remove-btn", "Remove");
        removeBtn.type = "button";
        removeBtn.addEventListener("click", function () {
          cart.remove(it.key);
          render();
        });
        row.appendChild(removeBtn);

        listEl.appendChild(row);
      });

      if (totalEl) totalEl.textContent = money(cart.total(data));
      if (orderBtn) {
        var url = waLink(cartMessage(data, items), data);
        if (url) {
          orderBtn.href = url;
          orderBtn.target = "_blank";
          orderBtn.rel = "noopener noreferrer";
          orderBtn.removeAttribute("aria-disabled");
          orderBtn.classList.remove("btn--disabled");
        } else {
          orderBtn.removeAttribute("href");
          orderBtn.setAttribute("aria-disabled", "true");
          orderBtn.classList.add("btn--disabled");
        }
      }
    }

    render();
  }

  /* ---------- search page ---------- */

  function initSearch(data) {
    document.title = "Search | BABA ELMAGAL";
    setActiveNav(null);
    var input = document.getElementById("search-input");
    var form = document.getElementById("search-form");
    var grid = document.getElementById("product-grid");
    var heading = document.getElementById("search-heading");
    var emptyEl = document.getElementById("search-empty");
    var emptyText = document.getElementById("search-empty-text");
    if (!input || !grid) return;

    var params = new URLSearchParams(location.search);
    input.value = params.get("q") || "";
    input.focus();

    var debounce = null;

    function run() {
      var term = input.value;
      var trimmed = term.trim();
      var results = searchProducts(data, term);
      if (heading) {
        heading.textContent =
          trimmed === ""
            ? "All products"
            : results.length === 1
            ? "1 result"
            : results.length + " results";
      }
      grid.textContent = "";
      if (results.length === 0) {
        if (emptyEl) emptyEl.hidden = false;
        if (emptyText) {
          emptyText.textContent = 'No results for "' + trimmed + '".';
        }
      } else {
        if (emptyEl) emptyEl.hidden = true;
        results.forEach(function (p) {
          grid.appendChild(renderCard(p, data));
        });
      }
      var url = new URL(location.href);
      if (trimmed) url.searchParams.set("q", trimmed);
      else url.searchParams.delete("q");
      history.replaceState(null, "", url);
    }

    input.addEventListener("input", function () {
      clearTimeout(debounce);
      debounce = setTimeout(run, 120);
    });
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        clearTimeout(debounce);
        run();
      });
    }
    run();
  }

  /* ---------- boot ---------- */

  initMenu();
  updateCartCount();

  var page = document.body.getAttribute("data-page") || "";

  loadData()
    .then(function (data) {
      setFooterLinks(data);
      if (page === "home") initHome(data);
      else if (page === "category") initCategory(data);
      else if (page === "product") initProduct(data);
      else if (page === "cart") initCart(data);
      else if (page === "search") initSearch(data);
      /* faq: nothing data-driven */
    })
    .catch(function (error) {
      console.error("BABA ELMAGAL: could not load " + DATA_URL, error);
      var note = document.getElementById("load-error");
      if (note) note.hidden = false;
    });
})();
