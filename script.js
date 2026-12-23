
(() => {
    "use strict";

    const $ = (selector, parent = document) => parent.querySelector(selector);
    const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];

    const views = {
        overview: {
            kicker: "YOUR SYSTEM",
            title: "Overview",
            description: "Your PC, at a glance.",
            content: `
                <div class="demo-stat-grid">
                    <div class="demo-stat">
                        <span>DEVICE</span>
                        <strong>Windows PC</strong>
                        <small>Illustrative preview</small>
                    </div>
                    <div class="demo-stat">
                        <span>STATUS</span>
                        <strong class="red-text">Concept</strong>
                        <small>Not connected to a PC</small>
                    </div>
                </div>
                <div class="demo-panel">
                    <div class="demo-panel-heading">
                        <span>QUICK ACCESS</span>
                        <span class="panel-mark">ORION / 01</span>
                    </div>
                    <div class="demo-quick-row">
                        <span>System management</span>
                        <span class="planned-pill">PLANNED</span>
                    </div>
                    <div class="demo-quick-row">
                        <span>Storage cleanup</span>
                        <span class="planned-pill">PLANNED</span>
                    </div>
                    <div class="demo-quick-row">
                        <span>Performance controls</span>
                        <span class="planned-pill">PLANNED</span>
                    </div>
                </div>`
        },

        cleanup: {
            kicker: "SYSTEM CLEANUP",
            title: "Cleanup",
            description: "A cleaner way to manage system clutter.",
            content: `
                <div class="demo-panel">
                    <div class="demo-panel-heading">
                        <span>CLEANUP TOOLS</span>
                        <span class="panel-mark">ORION / 02</span>
                    </div>
                    <div class="demo-quick-row">
                        <span>Temporary files</span>
                        <span class="planned-pill">PLANNED</span>
                    </div>
                    <div class="demo-quick-row">
                        <span>Cache management</span>
                        <span class="planned-pill">PLANNED</span>
                    </div>
                    <div class="demo-quick-row">
                        <span>Storage overview</span>
                        <span class="planned-pill">PLANNED</span>
                    </div>
                </div>
                <div class="demo-stat-grid">
                    <div class="demo-stat">
                        <span>SCAN STATUS</span>
                        <strong class="red-text">Preview only</strong>
                        <small>No actual scan performed</small>
                    </div>
                    <div class="demo-stat">
                        <span>TOOLS</span>
                        <strong>In development</strong>
                        <small>Not yet functional</small>
                    </div>
                </div>`
        },

        settings: {
            kicker: "CONFIGURATION",
            title: "Settings",
            description: "Your experience, your preferences.",
            content: `
                <div class="demo-panel">
                    <div class="demo-panel-heading">
                        <span>APPLICATION SETTINGS</span>
                        <span class="panel-mark">ORION / 03</span>
                    </div>
                    <div class="demo-quick-row">
                        <span>Appearance</span>
                        <span class="planned-pill">PLANNED</span>
                    </div>
                    <div class="demo-quick-row">
                        <span>Startup preferences</span>
                        <span class="planned-pill">PLANNED</span>
                    </div>
                    <div class="demo-quick-row">
                        <span>About Orion</span>
                        <span class="planned-pill">PLANNED</span>
                    </div>
                </div>
                <div class="demo-stat">
                    <span>APPLICATION VERSION</span>
                    <strong class="red-text">Not released</strong>
                    <small>Version details will be announced later.</small>
                </div>`
        }
    };

    function updateDemo(viewName) {
        const view = views[viewName];

        if (!view) return;

        const kicker = $("#screen-kicker");
        const title = $("#screen-title");
        const description = $("#screen-desc");
        const content = $("#screen-content");

        if (!kicker || !title || !description || !content) return;

        kicker.textContent = view.kicker;

        title.replaceChildren(document.createTextNode(view.title));

        const titleDot = document.createElement("span");
        titleDot.textContent = ".";
        title.appendChild(titleDot);

        description.textContent = view.description;

        // The templates above are fixed application-owned markup, not user input.
        content.innerHTML = view.content;

        $$("[data-side], [data-view]").forEach((button) => {
            const selected =
                button.dataset.side === viewName ||
                button.dataset.view === viewName;

            button.classList.toggle("active", selected);
            button.setAttribute("aria-pressed", String(selected));
        });
    }

    function initializeDemo() {
        $$("[data-side], [data-view]").forEach((button) => {
            button.addEventListener("click", () => {
                const viewName = button.dataset.side || button.dataset.view;
                updateDemo(viewName);
            });
        });

        updateDemo("overview");
    }

    function initializeMobileNavigation() {
        const toggle = $(".menu-toggle");
        const nav = $(".main-nav");

        if (!toggle || !nav) return;

        function closeMenu() {
            nav.classList.remove("open");
            toggle.setAttribute("aria-expanded", "false");
            toggle.setAttribute("aria-label", "Open navigation");
        }

        toggle.addEventListener("click", () => {
            const isOpen = nav.classList.toggle("open");

            toggle.setAttribute("aria-expanded", String(isOpen));
            toggle.setAttribute(
                "aria-label",
                isOpen ? "Close navigation" : "Open navigation"
            );
        });

        $$(".nav-link", nav).forEach((link) => {
            link.addEventListener("click", closeMenu);
        });

        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape") closeMenu();
        });

        document.addEventListener("click", (event) => {
            if (!nav.contains(event.target) && !toggle.contains(event.target)) {
                closeMenu();
            }
        });

        window.addEventListener("resize", () => {
            if (window.innerWidth > 768) closeMenu();
        });
    }

    function initializeRevealAnimations() {
        const elements = $$(".reveal");

        if (!("IntersectionObserver" in window)) {
            elements.forEach((element) => element.classList.add("visible"));
            return;
        }

        const observer = new IntersectionObserver((entries, currentObserver) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;

                entry.target.classList.add("visible");
                currentObserver.unobserve(entry.target);
            });
        }, {
            threshold: 0.12
        });

        elements.forEach((element) => observer.observe(element));
    }

    function initializeActiveNavigation() {
        const links = $$(".nav-link");
        const sections = $$(".hero[id], .features[id], .performance[id], .faq[id]");

        if (!("IntersectionObserver" in window) || !links.length) return;

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;

                links.forEach((link) => {
                    const active = link.getAttribute("href") === `#${entry.target.id}`;
                    link.classList.toggle("active", active);
                });
            });
        }, {
            rootMargin: "-35% 0px -55% 0px"
        });

        sections.forEach((section) => observer.observe(section));
    }

    function initializeFaq() {
        const questions = $$(".faq-list details");

        questions.forEach((question) => {
            question.addEventListener("toggle", () => {
                if (!question.open) return;

                questions.forEach((otherQuestion) => {
                    if (otherQuestion !== question) {
                        otherQuestion.open = false;
                    }
                });
            });
        });
    }

    function initializeYear() {
        const year = $("#year");

        if (year) {
            year.textContent = String(new Date().getFullYear());
        }
    }

    function initialize() {
        initializeYear();
        initializeDemo();
        initializeMobileNavigation();
        initializeRevealAnimations();
        initializeActiveNavigation();
        initializeFaq();

        document.documentElement.classList.add("js");
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initialize, { once: true });
    } else {
        initialize();
    }
})();
