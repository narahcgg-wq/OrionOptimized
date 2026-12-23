
document.documentElement.classList.add("js");

document.addEventListener("DOMContentLoaded", () => {
    // FOOTER YEAR
    const year = document.getElementById("year");

    if (year) {
        year.textContent = new Date().getFullYear();
    }

    // MOBILE NAVIGATION
    const menuToggle = document.querySelector(".menu-toggle");
    const mainNav = document.querySelector(".main-nav");
    const navLinks = document.querySelectorAll(".nav-link");

    function closeMenu() {
        if (!menuToggle || !mainNav) return;

        mainNav.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
    }

    if (menuToggle && mainNav) {
        menuToggle.addEventListener("click", () => {
            const isOpen = mainNav.classList.toggle("open");

            menuToggle.setAttribute(
                "aria-expanded",
                String(isOpen)
            );
        });

        navLinks.forEach(link => {
            link.addEventListener("click", closeMenu);
        });

        document.addEventListener("keydown", event => {
            if (event.key === "Escape") {
                closeMenu();
            }
        });
    }

    // NAVIGATION ACTIVE SECTION
    const sections = document.querySelectorAll(
        "main section[id]"
    );

    if ("IntersectionObserver" in window) {
        const sectionObserver = new IntersectionObserver(
            entries => {
                entries.forEach(entry => {
                    if (!entry.isIntersecting) return;

                    const currentId = entry.target.id;

                    navLinks.forEach(link => {
                        const isActive =
                            link.getAttribute("href") === `#${currentId}`;

                        link.classList.toggle("active", isActive);
                    });
                });
            },
            {
                rootMargin: "-35% 0px -55% 0px",
                threshold: 0
            }
        );

        sections.forEach(section => {
            sectionObserver.observe(section);
        });
    }

    // SCROLL REVEAL
    const revealElements = document.querySelectorAll(".reveal");

    if ("IntersectionObserver" in window) {
        const revealObserver = new IntersectionObserver(
            (entries, observer) => {
                entries.forEach(entry => {
                    if (!entry.isIntersecting) return;

                    entry.target.classList.add("visible");
                    observer.unobserve(entry.target);
                });
            },
            {
                threshold: 0.12
            }
        );

        revealElements.forEach(element => {
            revealObserver.observe(element);
        });
    } else {
        revealElements.forEach(element => {
            element.classList.add("visible");
        });
    }

    // INTERACTIVE CONCEPT PREVIEW
    const demoData = {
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
                </div>
            `
        },

        cleanup: {
            kicker: "SYSTEM CLEANUP",
            title: "Cleanup",
            description: "A cleaner way to manage system clutter.",
            content: `
                <div class="demo-panel">
                    <div class="demo-panel-heading">
                        <span>CLEANUP TOOLS</span>
                        <span class="panel-mark">02 / CLEAN</span>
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
                <div class="demo-stat-grid" style="margin-top:12px">
                    <div class="demo-stat">
                        <span>SCAN STATUS</span>
                        <strong class="red-text">Preview only</strong>
                        <small>No actual scan performed</small>
                    </div>
                    <div class="demo-stat">
                        <span>AVAILABLE TOOLS</span>
                        <strong>In development</strong>
                        <small>Not yet functional</small>
                    </div>
                </div>
            `
        },

        settings: {
            kicker: "CONFIGURATION",
            title: "Settings",
            description: "Your experience, your preferences.",
            content: `
                <div class="demo-panel">
                    <div class="demo-panel-heading">
                        <span>APPLICATION SETTINGS</span>
                        <span class="panel-mark">03 / CONFIG</span>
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
                <div class="demo-stat" style="margin-top:12px">
                    <span>APPLICATION VERSION</span>
                    <strong class="red-text">Not released</strong>
                    <small>Version details will be announced later.</small>
                </div>
            `
        }
    };

    const tabs = document.querySelectorAll(".demo-tab");
    const sidebarItems = document.querySelectorAll(".sidebar-item");

    const screenKicker = document.getElementById("screen-kicker");
    const screenTitle = document.getElementById("screen-title");
    const screenDesc = document.getElementById("screen-desc");
    const screenContent = document.getElementById("screen-content");

    function setDemoView(view) {
        const data = demoData[view];

        if (!data || !screenKicker || !screenTitle ||
            !screenDesc || !screenContent) {
            return;
        }

        screenKicker.textContent = data.kicker;
        screenTitle.textContent = "";
        
        const titleText = document.createTextNode(
            data.title
        );

        const titleDot = document.createElement("span");
        titleDot.textContent = ".";

        screenTitle.appendChild(titleText);
        screenTitle.appendChild(titleDot);

        screenDesc.textContent = data.description;

        // These templates are fixed application-owned strings.
        screenContent.innerHTML = data.content;

        tabs.forEach(tab => {
            tab.classList.toggle(
                "active",
                tab.dataset.view === view
            );
        });

        sidebarItems.forEach(item => {
            item.classList.toggle(
                "active",
                item.dataset.side === view
            );
        });
    }

    tabs.forEach(tab => {
        tab.addEventListener("click", () => {
            setDemoView(tab.dataset.view);
        });
    });

    sidebarItems.forEach(item => {
        item.addEventListener("click", () => {
            setDemoView(item.dataset.side);
        });
    });

    // FAQ: keep the accordion tidy.
    const faqItems = document.querySelectorAll(".faq details");

    faqItems.forEach(item => {
        item.addEventListener("toggle", () => {
            if (!item.open) return;

            faqItems.forEach(otherItem => {
                if (otherItem !== item) {
                    otherItem.open = false;
                }
            });
        });
    });

    // Make sure the default demo state is correct.
    setDemoView("overview");
});
