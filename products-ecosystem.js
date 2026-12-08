/* ==========================================================================
   CodnestX Business Systems — Auto-Scrolling Product Slider & Hover Tooltip
   - Centers ScanX in the viewport on initial load
   - Smooth 60/120fps infinite auto-scroll with pause on hover/focus/toggle
   - Unclipped floating tooltip ("toolkit") following hovered/focused card
   ========================================================================== */
(function () {
  function initProductsEcosystem() {
    var section = document.getElementById("products-ecosystem-section");
    if (!section || section.dataset.cxProductsInit === "1") return;
    section.dataset.cxProductsInit = "1";

    var viewport = section.querySelector(".cx-products-viewport");
    var track = section.querySelector(".cx-products-track");
    var tooltip = document.getElementById("cx-product-tooltip");
    if (!viewport || !track) return;

    // Duplicate the base set of 5 cards into 3 seamless cycles (left, middle, right)
    var baseCards = Array.prototype.slice.call(track.children);
    var baseCount = baseCards.length;
    if (!baseCount) return;

    var leftFrag = document.createDocumentFragment();
    var rightFrag = document.createDocumentFragment();
    baseCards.forEach(function (card) {
      var c1 = card.cloneNode(true);
      c1.setAttribute("data-clone", "left");
      leftFrag.appendChild(c1);
      var c2 = card.cloneNode(true);
      c2.setAttribute("data-clone", "right");
      rightFrag.appendChild(c2);
    });
    track.insertBefore(leftFrag, track.firstChild);
    track.appendChild(rightFrag);

    var allCards = Array.prototype.slice.call(track.querySelectorAll(".cx-product-card"));
    var middleCards = allCards.slice(baseCount, baseCount * 2);
    var featuredCard = middleCards.find(function (c) {
      return c.classList.contains("is-featured");
    }) || middleCards[Math.floor(baseCount / 2)];

    var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var baseSpeed = reducedMotion ? 0 : 34; // px/sec silky auto-scroll
    var currentSpeed = 0;
    var targetSpeed = baseSpeed;
    var userPaused = reducedMotion;
    var hoverPaused = false;
    var holdUntil = performance.now() + 1400; // brief beat with ScanX dead-center first
    var isVisibleInView = true;

    var offset = 0;
    var cycleWidth = 0;
    var lastTime = performance.now();

    function measureCycle() {
      if (allCards.length < baseCount * 2) return 0;
      var firstMid = allCards[baseCount];
      var firstRight = allCards[baseCount * 2];
      return firstRight.offsetLeft - firstMid.offsetLeft;
    }

    function centerOnFeatured() {
      cycleWidth = measureCycle();
      if (!cycleWidth || !featuredCard) return;
      var vpWidth = viewport.clientWidth;
      var cardCenter = featuredCard.offsetLeft + featuredCard.offsetWidth / 2;
      offset = cardCenter - vpWidth / 2;
      applyTransform();
    }

    function normalizeOffset() {
      if (!cycleWidth) return;
      // Keep offset inside the middle cycle [cycleWidth * 0.5, cycleWidth * 1.5]
      while (offset >= cycleWidth * 1.5) offset -= cycleWidth;
      while (offset < cycleWidth * 0.5) offset += cycleWidth;
    }

    function applyTransform() {
      track.style.transform = "translate3d(" + (-offset).toFixed(2) + "px, 0, 0)";
    }

    // Controls
    var btnPrev = section.querySelector("[data-cx-products-prev]");
    var btnNext = section.querySelector("[data-cx-products-next]");
    var btnToggle = section.querySelector("[data-cx-products-toggle]");
    var toggleLabel = btnToggle ? btnToggle.querySelector("span") : null;
    var nudgeAnim = null;

    function updateToggleUI() {
      if (!btnToggle) return;
      btnToggle.setAttribute("aria-pressed", String(userPaused));
      if (toggleLabel) {
        toggleLabel.textContent = userPaused ? "Resume auto-scroll" : "Pause auto-scroll";
      }
      var iconPause = btnToggle.querySelector(".cx-icon-pause");
      var iconPlay = btnToggle.querySelector(".cx-icon-play");
      if (iconPause) iconPause.style.display = userPaused ? "none" : "inline-block";
      if (iconPlay) iconPlay.style.display = userPaused ? "inline-block" : "none";
    }

    function nudgeBy(deltaPx) {
      if (!cycleWidth) cycleWidth = measureCycle();
      var start = offset;
      var startT = performance.now();
      var duration = 460;
      holdUntil = Math.max(holdUntil, startT + duration + 600);
      nudgeAnim = function (now) {
        var p = Math.min(1, (now - startT) / duration);
        var eased = 1 - Math.pow(1 - p, 3);
        offset = start + deltaPx * eased;
        normalizeOffset();
        applyTransform();
        if (p >= 1) nudgeAnim = null;
      };
    }

    if (btnPrev) {
      btnPrev.addEventListener("click", function () {
        nudgeBy(-352);
      });
    }
    if (btnNext) {
      btnNext.addEventListener("click", function () {
        nudgeBy(352);
      });
    }
    if (btnToggle) {
      btnToggle.addEventListener("click", function () {
        userPaused = !userPaused;
        updateToggleUI();
      });
      updateToggleUI();
    }

    // Floating Tooltip ("Toolkit")
    var activeTooltipCard = null;
    var ttTitle = tooltip ? tooltip.querySelector(".cx-product-tooltip-title") : null;
    var ttBadge = tooltip ? tooltip.querySelector(".cx-product-tooltip-badge") : null;
    var ttDesc = tooltip ? tooltip.querySelector(".cx-product-tooltip-desc") : null;
    var ttTagline = tooltip ? tooltip.querySelector(".cx-product-tooltip-tagline") : null;
    var ttArrow = tooltip ? tooltip.querySelector(".cx-product-tooltip-arrow") : null;

    function positionTooltip(card) {
      if (!tooltip || !card) return;
      var rect = card.getBoundingClientRect();
      var ttRect = tooltip.getBoundingClientRect();
      var ttW = ttRect.width || 356;
      var ttH = ttRect.height || 156;
      var vw = window.innerWidth;
      var pad = 16;

      var centerX = rect.left + rect.width / 2;
      var left = Math.max(pad, Math.min(vw - ttW - pad, centerX - ttW / 2));

      var placeBelow = (window.innerHeight - rect.bottom) >= (ttH + 22);
      var rawTop = placeBelow ? rect.bottom + 14 : rect.top - ttH - 14;
      var top = Math.max(pad, Math.min(window.innerHeight - ttH - pad, rawTop));

      tooltip.classList.toggle("is-below", placeBelow);
      tooltip.style.left = Math.round(left) + "px";
      tooltip.style.top = Math.round(top) + "px";

      if (ttArrow) {
        var arrowX = Math.max(24, Math.min(ttW - 24, centerX - left));
        ttArrow.style.left = Math.round(arrowX) + "px";
      }
    }

    function showTooltip(card) {
      if (!tooltip || !card) return;
      activeTooltipCard = card;
      if (ttTitle) ttTitle.textContent = card.getAttribute("data-product-title") || "";
      if (ttBadge) ttBadge.textContent = card.getAttribute("data-product-badge") || "";
      if (ttDesc) ttDesc.textContent = card.getAttribute("data-product-desc") || "";
      if (ttTagline) {
        var tag = card.getAttribute("data-product-tagline") || "";
        ttTagline.textContent = tag;
        ttTagline.style.display = tag ? "block" : "none";
      }
      positionTooltip(card);
      tooltip.classList.add("is-visible");
      tooltip.setAttribute("aria-hidden", "false");
    }

    function hideTooltip() {
      activeTooltipCard = null;
      if (!tooltip) return;
      tooltip.classList.remove("is-visible");
      tooltip.setAttribute("aria-hidden", "true");
    }

    allCards.forEach(function (card) {
      card.addEventListener("mouseenter", function () {
        hoverPaused = true;
        showTooltip(card);
      });
      card.addEventListener("mouseleave", function () {
        hoverPaused = false;
        hideTooltip();
      });
      card.addEventListener("focus", function () {
        hoverPaused = true;
        showTooltip(card);
      });
      card.addEventListener("blur", function () {
        hoverPaused = false;
        hideTooltip();
      });
    });

    window.addEventListener("scroll", function () {
      if (activeTooltipCard) positionTooltip(activeTooltipCard);
    }, { passive: true });

    // Intersection observer so offscreen slider doesn't burn frames
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          isVisibleInView = entry.isIntersecting;
        });
      }, { rootMargin: "120px 0px" });
      io.observe(section);
    }

    // Center immediately and after fonts settle
    centerOnFeatured();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        centerOnFeatured();
      });
    }
    var resizeTimer = null;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        centerOnFeatured();
        if (activeTooltipCard) positionTooltip(activeTooltipCard);
      }, 120);
    });

    function tick(now) {
      var dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      if (nudgeAnim) {
        nudgeAnim(now);
      } else if (isVisibleInView && cycleWidth > 0) {
        var shouldRun = !userPaused && !hoverPaused && now >= holdUntil;
        targetSpeed = shouldRun ? baseSpeed : 0;
        currentSpeed += (targetSpeed - currentSpeed) * Math.min(1, dt * 7);
        if (Math.abs(currentSpeed) > 0.08) {
          offset += currentSpeed * dt;
          normalizeOffset();
          applyTransform();
        }
      }

      if (activeTooltipCard) {
        positionTooltip(activeTooltipCard);
      }

      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initProductsEcosystem);
  } else {
    initProductsEcosystem();
  }
})();
