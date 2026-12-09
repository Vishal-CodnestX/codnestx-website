/* ==========================================================================
   CodnestX Business Systems — Instant-Start Product Slider (Zero Off-Screen rAF)
   - Centers ScanX in viewport on load and begins gliding immediately
   - Native scrollLeft positioning (zero wide-layer GPU texture downscaling/blur)
   - Stops rAF completely when off-screen or paused
   - Minimal 3-line popover on ScanX only (no hover tooltips on upcoming cards)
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
    var baseSpeed = reducedMotion ? 0 : 36;
    var currentSpeed = baseSpeed;
    var userPaused = reducedMotion;
    var hoverPaused = false;
    var holdUntil = 0;
    var rectInit = section.getBoundingClientRect();
    var isVisibleInView = rectInit.top < (window.innerHeight + 320) && rectInit.bottom > -320;
    var rafId = 0;
    var lastTime = performance.now();

    var offset = 0;
    var cycleWidth = 0;
    var lastAppliedX = null;

    function measureCycle() {
      if (allCards.length < baseCount * 2) return 0;
      return allCards[baseCount * 2].offsetLeft - allCards[baseCount].offsetLeft;
    }

    function applyScroll() {
      var px = Math.round(offset);
      if (px === lastAppliedX) return;
      lastAppliedX = px;
      viewport.scrollLeft = px;
      if (typeof syncHoverFromPointer === 'function' && pointerInsideViewport) syncHoverFromPointer();
    }

    function centerOnFeatured() {
      cycleWidth = measureCycle();
      if (!cycleWidth || !featuredCard) return;
      var vpWidth = viewport.clientWidth;
      var cardCenter = featuredCard.offsetLeft + featuredCard.offsetWidth / 2;
      offset = cardCenter - vpWidth / 2;
      lastAppliedX = null;
      applyScroll();
    }

    function normalizeOffset() {
      if (!cycleWidth) return;
      while (offset >= cycleWidth * 1.5) offset -= cycleWidth;
      while (offset < cycleWidth * 0.5) offset += cycleWidth;
    }

    var btnPrev = section.querySelector("[data-cx-products-prev]");
    var btnNext = section.querySelector("[data-cx-products-next]");
    var btnToggle = section.querySelector("[data-cx-products-toggle]");
    var toggleLabel = btnToggle ? btnToggle.querySelector("span") : null;
    var nudgeAnim = null;

    function ensureRunning() {
      if (rafId) return;
      if (document.hidden) return;
      if (!nudgeAnim && (!isVisibleInView || (userPaused && Math.abs(currentSpeed) <= 0.08))) return;
      if (!userPaused && !hoverPaused && performance.now() >= holdUntil && currentSpeed < baseSpeed * 0.5) {
        currentSpeed = baseSpeed;
      }
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }

    function updateToggleUI() {
      if (!btnToggle) return;
      btnToggle.setAttribute("aria-pressed", String(userPaused));
      if (toggleLabel) toggleLabel.textContent = userPaused ? "Resume" : "Pause";
      var iconPause = btnToggle.querySelector(".cx-icon-pause");
      var iconPlay = btnToggle.querySelector(".cx-icon-play");
      if (iconPause) iconPause.style.display = userPaused ? "none" : "inline-block";
      if (iconPlay) iconPlay.style.display = userPaused ? "inline-block" : "none";
      if (!userPaused) ensureRunning();
    }

    function nudgeBy(deltaPx) {
      if (!cycleWidth) cycleWidth = measureCycle();
      var start = offset;
      var startT = performance.now();
      var duration = 380;
      holdUntil = Math.max(holdUntil, startT + duration + 180);
      nudgeAnim = function (now) {
        var p = Math.min(1, (now - startT) / duration);
        var eased = 1 - Math.pow(1 - p, 3);
        offset = start + deltaPx * eased;
        normalizeOffset();
        applyScroll();
        if (p >= 1) nudgeAnim = null;
      };
      ensureRunning();
    }

    if (btnPrev) btnPrev.addEventListener("click", function () { nudgeBy(-328); });
    if (btnNext) btnNext.addEventListener("click", function () { nudgeBy(328); });
    if (btnToggle) {
      btnToggle.addEventListener("click", function () {
        userPaused = !userPaused;
        updateToggleUI();
      });
      updateToggleUI();
    }

    // Portal tooltip to document.body so position:fixed is never trapped in section stacking/transform
    if (tooltip && tooltip.parentElement !== document.body) {
      document.body.appendChild(tooltip);
    }

    // Minimal 2-Line Floating Tooltip (ScanX featured card ONLY)
    var activeTooltipCard = null;
    var pointerInsideViewport = false;
    var lastPointerX = -9999;
    var lastPointerY = -9999;
    var ttTitle = tooltip ? tooltip.querySelector(".cx-product-tooltip-title") : null;
    var ttDesc = tooltip ? tooltip.querySelector(".cx-product-tooltip-desc") : null;
    var ttArrow = tooltip ? tooltip.querySelector(".cx-product-tooltip-arrow") : null;

    function positionTooltip(card) {
      if (!tooltip || !card) return;
      var rect = card.getBoundingClientRect();
      var ttW = tooltip.offsetWidth || 264;
      var ttH = tooltip.offsetHeight || 74;
      var vw = window.innerWidth;
      var pad = 16;
      var centerX = rect.left + rect.width / 2;
      var left = Math.max(pad, Math.min(vw - ttW - pad, centerX - ttW / 2));
      var placeBelow = (window.innerHeight - rect.bottom) >= (ttH + 22);
      var rawTop = placeBelow ? rect.bottom + 12 : rect.top - ttH - 12;
      var top = Math.max(pad, Math.min(window.innerHeight - ttH - pad, rawTop));
      tooltip.classList.toggle("is-below", placeBelow);
      tooltip.style.left = Math.round(left) + "px";
      tooltip.style.top = Math.round(top) + "px";
      if (ttArrow) {
        ttArrow.style.left = Math.round(Math.max(20, Math.min(ttW - 20, centerX - left))) + "px";
      }
    }

    function showTooltip(card) {
      if (!tooltip || !card || !card.hasAttribute("data-product-title")) return;
      if (activeTooltipCard !== card) {
        activeTooltipCard = card;
        if (ttTitle) ttTitle.textContent = card.getAttribute("data-product-title") || "";
        if (ttDesc) {
          var rawDesc = card.getAttribute("data-product-desc") || "";
          var lines = rawDesc.split("|").map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 2);
          ttDesc.textContent = "";
          lines.forEach(function (lineText) {
            var span = document.createElement("span");
            span.className = "cx-product-tooltip-line";
            span.textContent = lineText;
            ttDesc.appendChild(span);
          });
        }
      }
      positionTooltip(card);
      tooltip.classList.add("is-visible");
      tooltip.setAttribute("aria-hidden", "false");
    }

    function hideTooltip() {
      if (!activeTooltipCard) return;
      activeTooltipCard = null;
      if (!tooltip) return;
      tooltip.classList.remove("is-visible");
      tooltip.setAttribute("aria-hidden", "true");
    }

    function findCardAtPoint(x, y) {
      if (x < 0 || y < 0) return null;
      var vpRect = viewport.getBoundingClientRect();
      if (x < vpRect.left || x > vpRect.right || y < vpRect.top || y > vpRect.bottom) return null;
      for (var i = 0; i < allCards.length; i++) {
        var r = allCards[i].getBoundingClientRect();
        if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
          return allCards[i];
        }
      }
      return null;
    }

    function syncHoverFromPointer() {
      if (!pointerInsideViewport) return;
      var hoveredCard = findCardAtPoint(lastPointerX, lastPointerY);
      if (hoveredCard) {
        hoverPaused = true;
        if (hoveredCard.classList.contains("is-featured")) {
          showTooltip(hoveredCard);
        } else {
          hideTooltip();
        }
      } else {
        if (hoverPaused) {
          hoverPaused = false;
          ensureRunning();
        }
        hideTooltip();
      }
    }

    viewport.addEventListener("pointermove", function (e) {
      pointerInsideViewport = true;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      syncHoverFromPointer();
    }, { passive: true });

    viewport.addEventListener("pointerleave", function () {
      pointerInsideViewport = false;
      hoverPaused = false;
      hideTooltip();
      ensureRunning();
    });

    allCards.forEach(function (card) {
      card.addEventListener("mouseenter", function (e) {
        pointerInsideViewport = true;
        if (typeof e.clientX === "number") {
          lastPointerX = e.clientX;
          lastPointerY = e.clientY;
        }
        hoverPaused = true;
        if (card.classList.contains("is-featured")) showTooltip(card);
      });
      card.addEventListener("mouseleave", function () {
        hoverPaused = false;
        hideTooltip();
        ensureRunning();
      });
      if (card.classList.contains("is-featured")) {
        card.addEventListener("focus", function () {
          hoverPaused = true;
          showTooltip(card);
        });
        card.addEventListener("blur", function () {
          hoverPaused = false;
          hideTooltip();
          ensureRunning();
        });
      }
    });

    // Reposition tooltip on page scroll if still hovered; hide if scrolled away
    window.addEventListener("scroll", function () {
      if (!activeTooltipCard) return;
      var r = activeTooltipCard.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) {
        hideTooltip();
        return;
      }
      if (pointerInsideViewport && lastPointerX >= 0) {
        if (lastPointerX < r.left || lastPointerX > r.right || lastPointerY < r.top || lastPointerY > r.bottom) {
          hoverPaused = false;
          hideTooltip();
          ensureRunning();
          return;
        }
      }
      positionTooltip(activeTooltipCard);
    }, { passive: true });

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          isVisibleInView = entry.isIntersecting;
          if (isVisibleInView) ensureRunning();
          else hideTooltip();
        });
      }, { rootMargin: "320px 0px" });
      io.observe(section);
    } else {
      isVisibleInView = true;
    }

    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && isVisibleInView) ensureRunning();
    });

    centerOnFeatured();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        if (!rafId) centerOnFeatured();
        ensureRunning();
      });
    }
    var resizeTimer = null;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        centerOnFeatured();
        if (activeTooltipCard) positionTooltip(activeTooltipCard);
      }, 150);
    });

    function tick(now) {
      rafId = 0;
      if (document.hidden) return;
      var dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      if (nudgeAnim) {
        nudgeAnim(now);
        rafId = requestAnimationFrame(tick);
        return;
      }

      if (!isVisibleInView || cycleWidth <= 0) {
        currentSpeed = 0;
        return;
      }

      var shouldRun = !userPaused && !hoverPaused && now >= holdUntil;
      var targetSpeed = shouldRun ? baseSpeed : 0;
      currentSpeed += (targetSpeed - currentSpeed) * Math.min(1, dt * 14);

      if (Math.abs(currentSpeed) > 0.08) {
        offset += currentSpeed * dt;
        normalizeOffset();
        applyScroll();
        rafId = requestAnimationFrame(tick);
      } else if (!userPaused && !hoverPaused && now < holdUntil) {
        rafId = requestAnimationFrame(tick);
      } else {
        currentSpeed = 0;
      }
    }

    ensureRunning();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initProductsEcosystem);
  } else {
    initProductsEcosystem();
  }
})();
