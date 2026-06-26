/* =====================================================================
   CONDUIT — script.js
   Zero-dependency vanilla JS. No external UI/animation libraries.
   All motion runs on native CSS transitions; JS only toggles classes
   or sets the numeric target (e.g. max-height) the CSS animates to.
   ===================================================================== */
(function () {
  'use strict';

  /* -------------------------------------------------------------------
     1) MOBILE NAV
     ------------------------------------------------------------------- */
  var menuToggle = document.getElementById('menuToggle');
  var mobileNav = document.getElementById('mobileNav');
  var mobileNavClose = document.getElementById('mobileNavClose');

  function openMobileNav() {
    mobileNav.hidden = false;
    menuToggle.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }
  function closeMobileNav() {
    mobileNav.hidden = true;
    menuToggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }
  menuToggle.addEventListener('click', openMobileNav);
  mobileNavClose.addEventListener('click', closeMobileNav);
  mobileNav.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', closeMobileNav);
  });

  /* -------------------------------------------------------------------
     2) FEATURE 1 — Matrix-driven pricing & currency switcher
     Strict rule: changing currency/cycle must NEVER re-render the
     parent or surrounding layout. We only ever mutate the specific
     text nodes holding price strings via textContent — nothing else
     in the DOM is touched, so there is no reflow of sibling cards,
     no innerHTML rebuild, no component remount.
     ------------------------------------------------------------------- */

  // Multi-dimensional configuration matrix: base rate × currency ×
  // regional tariff × billing-cycle discount. No price is hardcoded
  // per currency/cycle combination — every number below is computed.
  var CURRENCY_MATRIX = {
    USD: { symbol: '$', fx: 1,     tariff: 1.00, decimals: 0 },
    EUR: { symbol: '€', fx: 0.92,  tariff: 1.08, decimals: 0 },
    INR: { symbol: '₹', fx: 83.1,  tariff: 0.78, decimals: 0 }
  };

  var TIER_MATRIX = {
    pulse: { base: 29 },
    flow:  { base: 79 },
    scale: { base: 199 }
  };

  var ANNUAL_DISCOUNT = 0.20; // flat 20% annual multiplier

  var pricingState = { currency: 'USD', cycle: 'monthly' };

  function computeMonthlyPrice(tierKey, currencyKey, cycle) {
    var tier = TIER_MATRIX[tierKey];
    var cur = CURRENCY_MATRIX[currencyKey];
    var raw = tier.base * cur.fx * cur.tariff;
    if (cycle === 'annual') {
      raw = raw * (1 - ANNUAL_DISCOUNT);
    }
    return raw;
  }

  function formatAmount(value, currencyKey) {
    var cur = CURRENCY_MATRIX[currencyKey];
    var rounded = Math.round(value);
    return cur.symbol + rounded.toLocaleString('en-US');
  }

  // Isolated update: touches only [data-price] / [data-note] text nodes.
  function refreshPrices() {
    var tierKeys = Object.keys(TIER_MATRIX);
    for (var i = 0; i < tierKeys.length; i++) {
      var key = tierKeys[i];
      var monthly = computeMonthlyPrice(key, pricingState.currency, pricingState.cycle);
      var priceEl = document.querySelector('[data-price="' + key + '"]');
      var noteEl = document.querySelector('[data-note="' + key + '"]');
      if (priceEl) priceEl.textContent = formatAmount(monthly, pricingState.currency);
      if (noteEl) {
        if (pricingState.cycle === 'annual') {
          var annualTotal = monthly * 12;
          noteEl.textContent = 'Billed ' + formatAmount(annualTotal, pricingState.currency) + ' / year';
        } else {
          noteEl.textContent = 'Billed monthly';
        }
      }
    }
  }

  function setSegmentedThumb(group, activeBtn) {
    var thumb = group.querySelector('.segmented-thumb');
    if (!thumb) return;
    thumb.style.width = activeBtn.offsetWidth + 'px';
    thumb.style.transform = 'translateX(' + (activeBtn.offsetLeft - 4) + 'px)';
  }

  function wireSegmented(groupId, dataAttr, onChange) {
    var group = document.getElementById(groupId);
    if (!group) return;
    var buttons = Array.prototype.slice.call(group.querySelectorAll('.segmented-btn'));

    function activate(btn, announce) {
      buttons.forEach(function (b) {
        var isActive = b === btn;
        b.classList.toggle('is-active', isActive);
        b.setAttribute('aria-checked', isActive ? 'true' : 'false');
      });
      setSegmentedThumb(group, btn);
      if (announce) onChange(btn.dataset[dataAttr]);
    }

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () { activate(btn, true); });
    });

    // initialize thumb position after layout
    requestAnimationFrame(function () {
      var current = group.querySelector('.segmented-btn.is-active') || buttons[0];
      setSegmentedThumb(group, current);
    });

    window.addEventListener('resize', function () {
      var current = group.querySelector('.segmented-btn.is-active') || buttons[0];
      setSegmentedThumb(group, current);
    });
  }

  wireSegmented('cycleToggle', 'cycle', function (val) {
    pricingState.cycle = val;
    refreshPrices();
  });
  wireSegmented('currencyToggle', 'currency', function (val) {
    pricingState.currency = val;
    refreshPrices();
  });

  refreshPrices(); // initial paint

  /* -------------------------------------------------------------------
     3) FEATURE 2 — Bento-to-Accordion with Context Lock
     One DOM structure for both layouts: CSS repositions it into a
     bento grid on desktop and an accordion list on mobile. JS tracks
     which item is "active" (hovered/focused on desktop, opened on
     mobile) and, when the breakpoint flips, carries that exact index
     across so the right panel opens smoothly on the other side.
     ------------------------------------------------------------------- */
  var featureGrid = document.getElementById('featureGrid');
  var featureItems = Array.prototype.slice.call(featureGrid.querySelectorAll('.feature-item'));
  var mq = window.matchMedia('(max-width: 767px)');
  var activeFeatureIndex = 0;

  function isMobile() { return mq.matches; }

  function clearActiveStyling() {
    featureItems.forEach(function (item) { item.classList.remove('is-active'); });
  }

  function highlightDesktop(index) {
    clearActiveStyling();
    var item = featureItems[index];
    if (item) item.classList.add('is-active');
  }

  function closeAllAccordion(exceptIndex) {
    featureItems.forEach(function (item, i) {
      if (i === exceptIndex) return;
      var trigger = item.querySelector('.feature-trigger');
      var panel = item.querySelector('.feature-panel');
      item.classList.remove('is-open');
      trigger.setAttribute('aria-expanded', 'false');
      panel.style.maxHeight = '0px';
    });
  }

  function openAccordion(index, smooth) {
    var item = featureItems[index];
    if (!item) return;
    closeAllAccordion(index);
    var trigger = item.querySelector('.feature-trigger');
    var panel = item.querySelector('.feature-panel');
    item.classList.add('is-open');
    trigger.setAttribute('aria-expanded', 'true');
    // Native CSS transition animates between 0 and the measured height.
    panel.style.maxHeight = panel.scrollHeight + 'px';
    activeFeatureIndex = index;
    if (smooth) {
      item.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  // Desktop interaction: hovering / focusing a node sets the active index.
  featureItems.forEach(function (item, index) {
    item.addEventListener('mouseenter', function () {
      if (!isMobile()) {
        activeFeatureIndex = index;
        highlightDesktop(index);
      }
    });
    item.addEventListener('focusin', function () {
      activeFeatureIndex = index;
      if (!isMobile()) highlightDesktop(index);
    });

    var trigger = item.querySelector('.feature-trigger');
    trigger.addEventListener('click', function () {
      if (!isMobile()) return; // desktop cards are static, not togglable
      var isOpen = item.classList.contains('is-open');
      if (isOpen) {
        item.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
        item.querySelector('.feature-panel').style.maxHeight = '0px';
      } else {
        openAccordion(index, false);
      }
    });
  });

  // The Context Lock Constraint: on breakpoint crossing, transfer the
  // exact active index to the other layout's active/open state.
  function handleBreakpointChange(e) {
    if (e.matches) {
      // Just became mobile: open the accordion panel for whatever was
      // active/hovered on desktop, smoothly, via the native transition.
      clearActiveStyling();
      requestAnimationFrame(function () {
        openAccordion(activeFeatureIndex, true);
      });
    } else {
      // Just became desktop: re-apply the highlighted bento card and
      // collapse any leftover accordion panel state.
      featureItems.forEach(function (item) {
        var trigger = item.querySelector('.feature-trigger');
        var panel = item.querySelector('.feature-panel');
        item.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
        panel.style.maxHeight = '';
      });
      highlightDesktop(activeFeatureIndex);
    }
  }
  mq.addEventListener('change', handleBreakpointChange);

  // Initial state on load
  if (isMobile()) {
    openAccordion(0, false);
  } else {
    highlightDesktop(0);
  }

  // Keep open accordion panel height correct if content reflows (e.g. font load)
  window.addEventListener('resize', function () {
    if (isMobile()) {
      var openItem = featureGrid.querySelector('.feature-item.is-open');
      if (openItem) {
        var panel = openItem.querySelector('.feature-panel');
        panel.style.maxHeight = panel.scrollHeight + 'px';
      }
    }
  });

  /* -------------------------------------------------------------------
     4) Testimonial carousel (chevron-left / chevron-right)
     ------------------------------------------------------------------- */
  var testimonials = document.getElementById('testimonials');
  var prevBtn = document.getElementById('testimPrev');
  var nextBtn = document.getElementById('testimNext');

  function scrollTestimonials(dir) {
    var card = testimonials.querySelector('.testimonial');
    if (!card) return;
    var amount = card.getBoundingClientRect().width + 20;
    testimonials.scrollBy({ left: dir * amount, behavior: 'smooth' });
  }
  prevBtn.addEventListener('click', function () { scrollTestimonials(-1); });
  nextBtn.addEventListener('click', function () { scrollTestimonials(1); });

  /* -------------------------------------------------------------------
     5) FAQ accordion + live search
     ------------------------------------------------------------------- */
  var faqList = document.getElementById('faqList');
  var faqItems = Array.prototype.slice.call(faqList.querySelectorAll('.faq-item'));

  faqItems.forEach(function (item) {
    var trigger = item.querySelector('.faq-trigger');
    var panel = item.querySelector('.faq-panel');
    trigger.addEventListener('click', function () {
      var isOpen = item.classList.contains('is-open');
      // accordion behaviour: close others
      faqItems.forEach(function (other) {
        if (other === item) return;
        other.classList.remove('is-open');
        other.querySelector('.faq-trigger').setAttribute('aria-expanded', 'false');
        other.querySelector('.faq-panel').style.maxHeight = '0px';
      });
      if (isOpen) {
        item.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
        panel.style.maxHeight = '0px';
      } else {
        item.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
        panel.style.maxHeight = panel.scrollHeight + 'px';
      }
    });
  });

  var faqSearch = document.getElementById('faqSearch');
  var faqClear = document.getElementById('faqClear');
  var faqEmpty = document.getElementById('faqEmpty');
  var faqEmptyTerm = document.getElementById('faqEmptyTerm');

  function filterFaq() {
    var term = faqSearch.value.trim().toLowerCase();
    faqClear.hidden = term.length === 0;
    var visibleCount = 0;
    faqItems.forEach(function (item) {
      var text = item.textContent.toLowerCase();
      var match = term === '' || text.indexOf(term) !== -1;
      item.style.display = match ? '' : 'none';
      if (match) visibleCount++;
    });
    faqEmpty.hidden = visibleCount !== 0;
    if (visibleCount === 0) faqEmptyTerm.textContent = faqSearch.value.trim();
  }
  faqSearch.addEventListener('input', filterFaq);
  faqClear.addEventListener('click', function () {
    faqSearch.value = '';
    filterFaq();
    faqSearch.focus();
  });

  /* -------------------------------------------------------------------
     6) Scroll-to-top
     ------------------------------------------------------------------- */
  var scrollTopBtn = document.getElementById('scrollTop');
  var lastToggle = false;
  window.addEventListener('scroll', function () {
    var shouldShow = window.scrollY > 600;
    if (shouldShow !== lastToggle) {
      scrollTopBtn.hidden = false;
      scrollTopBtn.classList.toggle('is-visible', shouldShow);
      lastToggle = shouldShow;
    }
  }, { passive: true });
  scrollTopBtn.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

})();
