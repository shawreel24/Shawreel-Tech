(() => {
  const menuToggle = document.querySelector(".menu-toggle");
  const mobileMenu = document.querySelector(".mobile-menu");
  const pageContent = [...document.querySelectorAll("main, footer")];
  const mobileViewport = window.matchMedia("(max-width: 767px)");
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* --------------------------------------------------------------------------
     Mobile Navigation & Focus Management
     -------------------------------------------------------------------------- */
  function setMenu(open, returnFocus = false) {
    if (!menuToggle || !mobileMenu) return;
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.querySelector("span").textContent = open ? "Close" : "Menu";
    mobileMenu.setAttribute("aria-hidden", String(!open));
    mobileMenu.inert = !open;
    mobileMenu.classList.toggle("is-open", open);
    document.body.classList.toggle("menu-open", open);
    pageContent.forEach((node) => {
      node.inert = open;
    });

    if (open) {
      requestAnimationFrame(() => {
        if (menuToggle.getAttribute("aria-expanded") === "true") {
          mobileMenu.querySelector("a")?.focus();
        }
      });
    } else if (returnFocus) {
      menuToggle.focus();
    }
  }

  menuToggle?.addEventListener("click", () => {
    setMenu(menuToggle.getAttribute("aria-expanded") !== "true", true);
  });

  mobileMenu?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      setMenu(false);
      if (link.hash) {
        const target = document.getElementById(link.hash.slice(1));
        if (target) {
          target.setAttribute("tabindex", "-1");
          target.focus({ preventScroll: true });
          target.addEventListener(
            "blur",
            () => target.removeAttribute("tabindex"),
            { once: true }
          );
        }
      }
    });
  });

  document.querySelectorAll(".site-header .wordmark").forEach((link) => {
    link.addEventListener("click", () => setMenu(false));
  });

  mobileViewport.addEventListener("change", (event) => {
    if (!event.matches) setMenu(false);
  });

  document.addEventListener("keydown", (event) => {
    if (menuToggle?.getAttribute("aria-expanded") !== "true") return;
    if (event.key === "Escape") {
      event.preventDefault();
      setMenu(false, true);
    }
    if (event.key === "Tab") {
      const focusable = [
        ...document.querySelectorAll(
          ".site-header a, .site-header button, .mobile-menu a"
        ),
      ].filter((node) => node.getClientRects().length > 0);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  /* --------------------------------------------------------------------------
     Footer Year
     -------------------------------------------------------------------------- */
  document.querySelectorAll("[data-year]").forEach((node) => {
    node.textContent = new Date().getFullYear();
  });

  /* --------------------------------------------------------------------------
     Scroll Reveals
     -------------------------------------------------------------------------- */
  const reveals = [...document.querySelectorAll(".reveal")];
  let revealObserver;

  const showReveal = (node) => {
    node.classList.remove("is-pending");
    revealObserver?.unobserve(node);
  };

  if (!motionPreference.matches && "IntersectionObserver" in window) {
    document.querySelectorAll("main > section").forEach((section) => {
      section.querySelectorAll(".reveal").forEach((node, index) => {
        node.style.setProperty(
          "--reveal-delay",
          `${Math.min(index, 3) * 140}ms`
        );
      });
    });

    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) showReveal(entry.target);
        });
      },
      { threshold: 0, rootMargin: "0px 0px -64px 0px" }
    );

    reveals.forEach((node) => {
      if (node.getBoundingClientRect().bottom <= 0) return;
      node.classList.add("is-pending");
      revealObserver.observe(node);
      node.addEventListener("focusin", () => showReveal(node));
    });
  }

  motionPreference.addEventListener("change", (event) => {
    if (event.matches) {
      revealObserver?.disconnect();
      reveals.forEach(showReveal);
    }
  });

  /* --------------------------------------------------------------------------
     Active Section Nav Highlighting
     -------------------------------------------------------------------------- */
  const navLinks = [...document.querySelectorAll(".desktop-nav a[href^='#']")];
  const observedSections = navLinks
    .map((link) => document.getElementById(link.getAttribute("href").slice(1)))
    .filter(Boolean);

  if ("IntersectionObserver" in window && observedSections.length) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          navLinks.forEach((link) => {
            if (link.getAttribute("href") === `#${id}`) {
              link.setAttribute("aria-current", "location");
            } else {
              link.removeAttribute("aria-current");
            }
          });
        });
      },
      { rootMargin: "-40% 0px -50% 0px", threshold: 0 }
    );

    observedSections.forEach((section) => navObserver.observe(section));
  }

  /* --------------------------------------------------------------------------
     Interactive 3D Word Sphere
     -------------------------------------------------------------------------- */
  const globe = document.querySelector("[data-word-globe]");
  if (globe) {
    const items = [...globe.querySelectorAll("span")];
    const count = items.length;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    // Distribute words evenly on a unit sphere via Fibonacci lattice
    const points = items.map((el, i) => {
      const y = count === 1 ? 0 : 1 - ((i + 0.5) / count) * 2;
      const radiusAtY = Math.sqrt(1 - y * y);
      const theta = goldenAngle * i;
      return {
        el,
        x: Math.cos(theta) * radiusAtY,
        y,
        z: Math.sin(theta) * radiusAtY,
      };
    });

    let velX = 0.0022;
    let velY = 0.0038;
    const baseVelX = 0.0012;
    const baseVelY = 0.0032;

    let dragging = false;
    let movedDuringDrag = false;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let activePointerId = null;

    function rotatePoint(p, rx, ry) {
      // Rotate around Y axis
      const cosY = Math.cos(ry);
      const sinY = Math.sin(ry);
      const x1 = p.x * cosY - p.z * sinY;
      const z1 = p.x * sinY + p.z * cosY;

      // Rotate around X axis
      const cosX = Math.cos(rx);
      const sinX = Math.sin(rx);
      const y2 = p.y * cosX - z1 * sinX;
      const z2 = p.y * sinX + z1 * cosX;

      p.x = x1;
      p.y = y2;
      p.z = z2;
    }

    function renderGlobe() {
      const rect = globe.getBoundingClientRect();
      const radius = Math.min(rect.width, rect.height) * 0.42;

      if (!dragging && !motionPreference.matches) {
        velX += (baseVelX - velX) * 0.025;
        velY += (baseVelY - velY) * 0.025;
      } else if (!dragging) {
        velX *= 0.85;
        velY *= 0.85;
      }

      const rx = motionPreference.matches && !dragging ? 0 : velX;
      const ry = motionPreference.matches && !dragging ? 0 : velY;

      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        if (rx !== 0 || ry !== 0) {
          rotatePoint(p, rx, ry);
        }

        const depth = (p.z + 1) * 0.5; // 0 (back) -> 1 (front)
        const scale = 0.65 + depth * 0.5;
        const opacity = 0.16 + Math.pow(depth, 1.4) * 0.84;
        const px = p.x * radius;
        const py = p.y * radius;

        p.el.style.transform = `translate3d(-50%, -50%, 0) translate3d(${px.toFixed(
          2
        )}px, ${py.toFixed(2)}px, 0) scale(${scale.toFixed(3)})`;
        p.el.style.opacity = opacity.toFixed(3);
        p.el.style.zIndex = String(Math.round(depth * 100));
      }

      requestAnimationFrame(renderGlobe);
    }

    globe.addEventListener("pointerdown", (event) => {
      dragging = true;
      movedDuringDrag = false;
      activePointerId = event.pointerId;
      lastPointerX = event.clientX;
      lastPointerY = event.clientY;
      globe.classList.add("is-pointer-interaction");
      globe.setPointerCapture(event.pointerId);
    });

    globe.addEventListener("pointermove", (event) => {
      if (!dragging || event.pointerId !== activePointerId) return;
      const dx = event.clientX - lastPointerX;
      const dy = event.clientY - lastPointerY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) movedDuringDrag = true;

      velY = dx * 0.0045;
      velX = -dy * 0.0045;

      for (let i = 0; i < points.length; i++) {
        rotatePoint(points[i], velX, velY);
      }

      lastPointerX = event.clientX;
      lastPointerY = event.clientY;
    });

    function endDrag(event) {
      if (!dragging || event.pointerId !== activePointerId) return;
      dragging = false;
      activePointerId = null;
      if (!movedDuringDrag) {
        // Tap impulse
        velY += 0.045;
        velX -= 0.015;
      }
    }

    globe.addEventListener("pointerup", endDrag);
    globe.addEventListener("pointercancel", endDrag);

    globe.addEventListener("keydown", (event) => {
      const step = 0.09;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        velY = step;
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        velY = -step;
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        velX = step;
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        velX = -step;
      } else {
        return;
      }
      globe.classList.remove("is-pointer-interaction");
    });

    globe.classList.add("is-ready");
    requestAnimationFrame(renderGlobe);
  }

  /* --------------------------------------------------------------------------
     Ventures Selector & Aligned Detail Panel
     -------------------------------------------------------------------------- */
  const ventureSelector = document.querySelector(".venture-selector");
  if (ventureSelector) {
    const carousel = ventureSelector.querySelector(".venture-carousel");
    const row = ventureSelector.querySelector(".venture-row");
    const projects = [...row.querySelectorAll(".project")];
    const buttons = projects.map((p) => p.querySelector(".project__select"));
    const panels = buttons.map((b) =>
      document.getElementById(b.getAttribute("aria-controls"))
    );
    const previous = ventureSelector.querySelector(".venture-nav--previous");
    const next = ventureSelector.querySelector(".venture-nav--next");

    let selected = 0;
    let layoutFrame = 0;

    row.classList.toggle("has-many", projects.length > 4);
    ventureSelector.classList.add("is-enhanced");

    function updateNavVisibility() {
      const hasOverflow =
        !mobileViewport.matches && row.scrollWidth > row.clientWidth + 4;
      carousel.classList.toggle("has-overflow", hasOverflow);
      previous.hidden = !hasOverflow;
      next.hidden = !hasOverflow;
      previous.disabled = selected === 0;
      next.disabled = selected === projects.length - 1;
    }

    function positionDetails() {
      const panel = panels[selected];
      if (!panel) return;
      const bounds = ventureSelector.getBoundingClientRect();
      const icon = buttons[selected].getBoundingClientRect();
      const left = mobileViewport.matches
        ? 0
        : Math.max(
            0,
            Math.min(
              bounds.width - panel.offsetWidth,
              icon.left + icon.width / 2 - bounds.left - panel.offsetWidth / 2
            )
          );
      panel.style.setProperty("--detail-left", `${left}px`);
      updateNavVisibility();
    }

    function revealSelected(instant = false) {
      const item = projects[selected];
      if (!item || (!mobileViewport.matches && previous.hidden)) return;
      const bounds = row.getBoundingClientRect();
      const icon = item.getBoundingClientRect();
      const target = Math.max(
        0,
        row.scrollLeft +
          icon.left +
          icon.width / 2 -
          bounds.left -
          row.clientWidth / 2
      );
      row.scrollTo({
        left: target,
        behavior:
          instant || motionPreference.matches ? "instant" : "smooth",
      });
    }

    function selectVenture(index, { scroll = true } = {}) {
      selected = Math.max(0, Math.min(projects.length - 1, index));
      projects.forEach((project, i) => {
        const isCurrent = i === selected;
        project.classList.toggle("is-selected", isCurrent);
        buttons[i].setAttribute("aria-expanded", String(isCurrent));
        if (panels[i]) panels[i].hidden = !isCurrent;
      });

      cancelAnimationFrame(layoutFrame);
      layoutFrame = requestAnimationFrame(() => {
        positionDetails();
        if (scroll) revealSelected();
      });

      // Reposition after flex-grow transition settles
      setTimeout(positionDetails, 320);
    }

    buttons.forEach((button, index) => {
      button.addEventListener("click", () => selectVenture(index));
    });

    previous?.addEventListener("click", () => selectVenture(selected - 1));
    next?.addEventListener("click", () => selectVenture(selected + 1));

    window.addEventListener("resize", () => {
      cancelAnimationFrame(layoutFrame);
      layoutFrame = requestAnimationFrame(positionDetails);
    });

    selectVenture(0, { scroll: false });
  }

  /* --------------------------------------------------------------------------
     Clients Seamless Marquee
     -------------------------------------------------------------------------- */
  const marquee = document.querySelector(".client-marquee");
  if (marquee) {
    const track = marquee.querySelector(".client-track");
    const list = marquee.querySelector(".client-list");
    if (track && list) {
      const clone = list.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      track.appendChild(clone);
      marquee.classList.add("is-enhanced");

      function updateMarqueeMetrics() {
        const distance = list.getBoundingClientRect().width;
        const speedPxPerSec = 42;
        const duration = Math.max(14, distance / speedPxPerSec);
        marquee.style.setProperty("--client-distance", `${distance}px`);
        marquee.style.setProperty("--client-duration", `${duration.toFixed(2)}s`);
      }

      updateMarqueeMetrics();
      window.addEventListener("resize", updateMarqueeMetrics);

      if ("IntersectionObserver" in window && !motionPreference.matches) {
        const marqueeObserver = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              marquee.classList.toggle("is-playing", entry.isIntersecting);
            });
          },
          { threshold: 0.05 }
        );
        marqueeObserver.observe(marquee);
      } else if (!motionPreference.matches) {
        marquee.classList.add("is-playing");
      }
    }
  }

  /* --------------------------------------------------------------------------
     Editorial Detail & Project Inquiry Dialog
     -------------------------------------------------------------------------- */
  const dialog = document.getElementById("detail-dialog");
  const dialogEyebrow = document.getElementById("dialog-eyebrow");
  const dialogTitle = document.getElementById("dialog-title");
  const dialogBody = document.getElementById("dialog-body");

  const ventureData = {
    reelflow: {
      eyebrow: "Venture · 01",
      title: "ReelFlow",
      description:
        "An automated production and workflow orchestration engine built for teams managing high-volume media, approvals, and scheduled publishing without manual bottlenecks.",
      tags: ["Workflow Engine", "Queue Orchestration", "Web App"],
    },
    pulsegrid: {
      eyebrow: "Venture · 02",
      title: "PulseGrid",
      description:
        "Real-time telemetry and connected device monitoring designed for low-latency diagnostics, automated alerting, and resilient field hardware operations.",
      tags: ["Telemetry", "Edge Sync", "Diagnostics"],
    },
    coreledger: {
      eyebrow: "Venture · 03",
      title: "CoreLedger",
      description:
        "Offline-first billing, inventory, and operational ledger software engineered to run reliably in low-connectivity environments with instant local sync.",
      tags: ["Offline-First", "Desktop & Web", "Operations"],
    },
    framekit: {
      eyebrow: "Venture · 04",
      title: "FrameKit",
      description:
        "Bespoke interactive interfaces, motion-crafted design systems, and high-performance web applications built with zero template bloat.",
      tags: ["UI/UX Systems", "Motion Craft", "Frontend Architecture"],
    },
    syncdesk: {
      eyebrow: "Venture · 05",
      title: "SyncDesk",
      description:
        "A calm, structured workspace for distributed engineering and operations teams to track milestones, handoffs, and decisions in one place.",
      tags: ["Team Workspace", "Real-Time", "Productivity"],
    },
  };

  function openVentureDialog(key) {
    const data = ventureData[key];
    if (!data || !dialog) return;
    dialogEyebrow.textContent = data.eyebrow;
    dialogTitle.textContent = data.title;
    dialogBody.innerHTML = `
      <p>${data.description}</p>
      <div class="sheet__meta">
        ${data.tags.map((tag) => `<span class="sheet__tag">${tag}</span>`).join("")}
      </div>
    `;
    dialog.showModal();
  }

  function openInquiryDialog() {
    if (!dialog) return;
    const phoneDisplay = "+91 8119947383";
    const phoneHref = "tel:+918119947383";
    const whatsappHref =
      "https://wa.me/918119947383?text=Hi%20Shawreel%20Tech%2C%20I%27d%20like%20to%20discuss%20a%20project.";

    dialogEyebrow.textContent = "Consult";
    dialogTitle.textContent = "Book a call";
    dialogBody.innerHTML = `
      <p>Call or message us directly to discuss your website, app, or custom software project.</p>
      <div class="sheet__phone-box">
        <a class="sheet__phone" href="${phoneHref}">${phoneDisplay}</a>
        <div class="sheet__actions">
          <a class="sheet__submit" href="${phoneHref}">Call now ↗</a>
          <a class="sheet__secondary" href="${whatsappHref}" target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>
          <button class="sheet__secondary" type="button" id="copy-phone-btn">Copy number</button>
        </div>
      </div>
      <p class="sheet__fallback">
        Prefer email? Write to <a href="mailto:shawreel4@gmail.com">shawreel4@gmail.com ↗</a>
      </p>
    `;

    const copyBtn = document.getElementById("copy-phone-btn");
    copyBtn?.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(phoneDisplay);
        copyBtn.textContent = "Copied ✓";
        setTimeout(() => {
          copyBtn.textContent = "Copy number";
        }, 2000);
      } catch {
        copyBtn.textContent = phoneDisplay;
      }
    });

    dialog.showModal();
  }

  document.querySelectorAll("[data-open-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openVentureDialog(btn.getAttribute("data-open-modal"));
    });
  });

  document.querySelectorAll("[data-open-inquiry]").forEach((btn) => {
    btn.addEventListener("click", openInquiryDialog);
  });

  dialog?.querySelector("[data-close-dialog]")?.addEventListener("click", () => {
    dialog.close();
  });

  dialog?.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
})();
