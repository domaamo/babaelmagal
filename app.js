/* BABA ELMAGAL — renders categories and products from data/products.json.
   No innerHTML with data values: everything is built with DOM methods
   and textContent, so a value in the JSON can never inject markup. */

(function () {
  "use strict";

  var DATA_URL = "data/products.json";
  var SVG_NS = "http://www.w3.org/2000/svg";
  var warnedPlaceholder = false;

  /* ---------- helpers ---------- */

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

  /* Returns a wa.me URL, or null when the number is still the placeholder.
     Warns in the console exactly once in that case. */
  function whatsappUrl(number, productName) {
    var isPlaceholder = !number || /[^0-9]/.test(number);
    if (isPlaceholder) {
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
    var message = "Hi, I'd like to order: " + productName;
    return "https://wa.me/" + number + "?text=" + encodeURIComponent(message);
  }

  function countLabel(count) {
    return count === 1 ? "1 style" : count + " styles";
  }

  function badgeClass(badge) {
    if (badge === "New") return "badge badge-new";
    return "badge badge-dark"; /* "Best Seller" and "Milton" */
  }

  /* ---------- rendering (one function, takes the data object) ---------- */

  function render(data) {
    var brand = data.brand || {};
    var categories = Array.isArray(data.categories) ? data.categories : [];
    var products = Array.isArray(data.products) ? data.products : [];
    var currency = brand.currency || "EGP";
    var number = brand.whatsappNumber || "";

    renderCategories(categories, products);
    renderProducts(products, number, currency);
  }

  function renderCategories(categories, products) {
    var grid = document.getElementById("category-grid");
    if (!grid) return;
    grid.textContent = "";

    categories.forEach(function (category) {
      var count = products.filter(function (p) {
        return p.category === category.id;
      }).length;

      var tile = el("a", "category-tile");
      tile.href = "#products";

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

  function renderProducts(products, number, currency) {
    var grid = document.getElementById("product-grid");
    if (!grid) return;
    grid.textContent = "";

    products.forEach(function (product) {
      if (product.available === false) return;

      var url = whatsappUrl(number, product.name);
      var card = url ? el("a", "product-card") : el("article", "product-card");
      if (url) {
        card.href = url;
        card.target = "_blank";
        card.rel = "noopener noreferrer";
      }

      var media = el("div", "product-media");
      var img = el("img");
      img.src = product.image;
      img.alt = product.name;
      img.width = 800;
      img.height = 1000;
      img.loading = "lazy";
      img.decoding = "async";
      media.appendChild(img);

      if (product.badge) {
        media.appendChild(el("span", badgeClass(product.badge), product.badge));
      }
      card.appendChild(media);

      var meta = el("div", "product-meta");
      meta.appendChild(el("h3", "product-name", product.name));
      var price = el("p", "product-price", String(product.price) + " ");
      price.appendChild(el("span", "currency", currency));
      meta.appendChild(price);
      card.appendChild(meta);

      var order = url
        ? el("span", "order-line")
        : el("span", "order-line order-line--disabled");
      order.appendChild(whatsappIcon());
      order.appendChild(document.createTextNode("Order on WhatsApp"));
      if (!url) order.setAttribute("aria-disabled", "true");
      card.appendChild(order);

      grid.appendChild(card);
    });
  }

  /* ---------- mobile menu ---------- */

  function initMenu() {
    var header = document.querySelector(".site-header");
    var button = document.querySelector(".menu-btn");
    if (!header || !button) return;
    button.addEventListener("click", function () {
      var open = header.classList.toggle("nav-open");
      button.setAttribute("aria-expanded", open ? "true" : "false");
    });
    header.querySelectorAll(".nav-link").forEach(function (link) {
      link.addEventListener("click", function () {
        header.classList.remove("nav-open");
        button.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ---------- boot ---------- */

  initMenu();

  fetch(DATA_URL)
    .then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    })
    .then(render)
    .catch(function (error) {
      console.error("BABA ELMAGAL: could not load " + DATA_URL, error);
      var note = document.getElementById("load-error");
      if (note) note.hidden = false;
    });
})();
