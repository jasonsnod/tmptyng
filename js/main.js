(function () {
    "use strict";

    /* ---- Custom cursor ---- */
    let cursor = document.getElementById("cursor");
    let cursorSmall = document.getElementById("cursor-small");
    let hasFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    if (hasFinePointer && cursor && cursorSmall) {
        window.addEventListener("mousemove", function (e) {
            let x = e.clientX + "px";
            let y = e.clientY + "px";
            cursor.style.transform = "translate3d(" + x + ", " + y + ", 0) translate(-50%, -50%)";
            cursorSmall.style.transform = "translate3d(" + x + ", " + y + ", 0) translate(-50%, -50%)";
        });
    }

    /* ---- Nav toggle ---- */
    let navToggle = document.getElementById("nav-toggle");
    let navCollapse = document.getElementById("nav-collapse");

    if (navToggle && navCollapse) {
        navToggle.addEventListener("click", function () {
            let isOpen = navToggle.getAttribute("aria-expanded") === "true";
            navToggle.setAttribute("aria-expanded", String(!isOpen));
            navCollapse.classList.toggle("is-open", !isOpen);
        });
    }

    /* ---- Side panel scroll spacer ---- */
    let sidePanel = document.querySelector(".side-panel");
    let sidePanelInner = document.querySelector(".side-panel-inner");
    let sidePanelSpacer = document.getElementById("side-panel-spacer");

    function sizeSidePanelSpacer() {
        if (!sidePanel || !sidePanelInner || !sidePanelSpacer) return;

        let paragraphs = sidePanelInner.querySelectorAll("p");
        if (!paragraphs.length) return;

        let lastParagraph = paragraphs[paragraphs.length - 1];
        let panelStyle = window.getComputedStyle(sidePanel);
        let gap = parseFloat(window.getComputedStyle(sidePanelInner).rowGap) || 0;
        let paddingBottom = parseFloat(panelStyle.paddingBottom) || 0;

        let available = sidePanel.clientHeight - lastParagraph.offsetHeight - gap - paddingBottom;
        sidePanelSpacer.style.height = Math.max(available, 0) + "px";
    }

    sizeSidePanelSpacer();
    window.addEventListener("load", sizeSidePanelSpacer);
    window.addEventListener("resize", sizeSidePanelSpacer);

    /* ---- Intro sequence ---- */
    let barFill = document.getElementById("intro-bar-fill");

    window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
            if (barFill) barFill.style.width = "100%";
        });
    });

    window.setTimeout(function () {
        document.body.classList.add("is-loaded");
    }, 1400);

    /* ---- Filmstrip / hero title cycle ---- */
    let items = Array.prototype.slice.call(document.querySelectorAll(".filmstrip-item"));
    let playhead = document.getElementById("filmstrip-playhead");
    let titleEl = document.getElementById("hero-title");

    let activeIndex = 0;

    function setActive(nextIndex) {
        if (nextIndex === activeIndex || !items[nextIndex]) return;
        activeIndex = nextIndex;

        items.forEach(function (item, i) {
            item.classList.toggle("is-active", i === activeIndex);
        });

        if (playhead) {
            let pct = (activeIndex / items.length) * 100;
            playhead.style.left = pct + "%";
        }

        if (titleEl) {
            titleEl.classList.add("is-swapping");
            window.setTimeout(function () {
                titleEl.textContent = items[activeIndex].dataset.title;
                titleEl.classList.remove("is-swapping");
            }, 200);
        }
    }

    items.forEach(function (item) {
        item.addEventListener("click", function () {
            setActive(Number(item.dataset.index));
        });
    });

    /* ---- Visuals tile grid ---- */
    let visualTiles = Array.prototype.slice.call(document.querySelectorAll(".visual-tile"));
    let activeTile = null;
    let expandedTile = null;
    let visualBackdrop = null;

    if (visualTiles.length) {
        visualBackdrop = document.createElement("div");
        visualBackdrop.className = "visual-backdrop";
        visualBackdrop.addEventListener("click", function () {
            if (expandedTile) expandedTile.collapse();
        });
        document.body.appendChild(visualBackdrop);
    }

    window.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && expandedTile) expandedTile.collapse();
    });

    function setupVisualTile(tile) {
        let frame = tile.querySelector(".visual-frame");
        let stage = tile.querySelector(".visual-stage");
        if (!frame || !stage) return;

        let slides = Array.prototype.slice.call(stage.querySelectorAll("video, img"));
        if (!slides.length) return;

        let title = tile.dataset.title || "visual";
        let current = 0;
        let opened = false;

        function isVideo(slide) {
            return slide.tagName === "VIDEO";
        }

        function updateLabel() {
            let slide = slides[current];
            let action = "View ";
            if (isVideo(slide)) action = slide.paused ? "Play " : "Pause ";
            let position = slides.length > 1 ? ", " + (current + 1) + " of " + slides.length : "";
            stage.setAttribute("aria-label", action + title + position);
            tile.classList.toggle("is-playing", isVideo(slide) && !slide.paused);
            tile.classList.toggle("is-video", isVideo(slide));
        }

        function startOver() {
            let slide = slides[current];
            if (isVideo(slide)) slide.currentTime = Number(slide.dataset.start) || 0;
        }

        function play() {
            if (!isVideo(slides[current])) return;
            if (slides[current].ended) startOver();
            let playing = slides[current].play();
            if (playing) playing.catch(function () {});
        }

        function pause() {
            if (isVideo(slides[current])) slides[current].pause();
        }

        function show(index) {
            pause();
            current = (index + slides.length) % slides.length;
            slides.forEach(function (slide, i) {
                slide.classList.toggle("is-current", i === current);
            });
            updateLabel();
        }

        function step(direction) {
            show(current + direction);
            startOver();
            play();
        }

        function addArrow(direction, className, label, mark) {
            let arrow = document.createElement("button");
            arrow.type = "button";
            arrow.className = "visual-arrow " + className;
            arrow.setAttribute("aria-label", label + " in " + title);
            arrow.textContent = mark;
            arrow.addEventListener("click", function () {
                step(direction);
            });
            frame.appendChild(arrow);
        }

        /* Play / pause icon shown on hover; clicks fall through to the stage button. */
        let toggleIcon = document.createElement("span");
        toggleIcon.className = "visual-toggle";
        toggleIcon.setAttribute("aria-hidden", "true");
        frame.appendChild(toggleIcon);

        if (slides.length > 1) {
            addArrow(-1, "visual-arrow--prev", "Previous", "\u2190");
            addArrow(1, "visual-arrow--next", "Next", "\u2192");
        }

        slides.filter(isVideo).forEach(function (video) {
            ["play", "pause", "ended"].forEach(function (type) {
                video.addEventListener(type, updateLabel);
            });
        });

        let expandButton = document.createElement("button");
        expandButton.type = "button";
        expandButton.className = "visual-expand";
        expandButton.setAttribute("aria-label", "Expand " + title);
        frame.appendChild(expandButton);

        function setExpanded(expanded) {
            let root = document.documentElement;
            let hasScrollbar = window.innerWidth > root.clientWidth;

            expandedTile = expanded ? controls : null;
            tile.classList.toggle("is-expanded", expanded);
            visualBackdrop.classList.toggle("is-open", expanded);
            expandButton.setAttribute("aria-label", (expanded ? "Close expanded " : "Expand ") + title);

            /* Hold the page still behind the expanded tile, without a scrollbar jump */
            root.style.scrollbarGutter = expanded && hasScrollbar ? "stable" : "";
            root.style.overflow = expanded ? "hidden" : "";

            /* Keep keyboard focus inside the expanded tile */
            let header = document.querySelector(".site-header");
            let caption = tile.querySelector(".visual-caption");
            visualTiles.concat(header, caption).forEach(function (el) {
                if (el && el !== tile) el.inert = expanded;
            });
        }

        let controls = {
            deactivate: function () {
                pause();
                tile.classList.remove("is-active");
            },
            collapse: function () {
                setExpanded(false);
            }
        };

        function activate() {
            if (activeTile) activeTile.deactivate();
            activeTile = controls;
            tile.classList.add("is-active");
            /* The still frame may come from mid-video, so start from the top. */
            if (!opened) startOver();
            opened = true;
            play();
        }

        expandButton.addEventListener("click", function () {
            let expand = expandedTile !== controls;
            setExpanded(expand);
            if (expand && activeTile !== controls) activate();
        });

        /* First click activates and plays; later clicks toggle play / pause. */
        stage.addEventListener("click", function (e) {
            if (activeTile !== controls) {
                activate();
                return;
            }
            /* Ignore the second half of a double-click, which would pause straight away. */
            if (e.detail > 1) return;
            if (isVideo(slides[current]) && !slides[current].paused) pause();
            else play();
        });

        show(0);
    }

    visualTiles.forEach(setupVisualTile);

    /* ---- Writings rolodex ---- */
    let rolodex = document.getElementById("rolodex");
    let rolodexCards = Array.prototype.slice.call(document.querySelectorAll(".rolodex-card"));
    let postOverlay = document.getElementById("post-overlay");
    let postPanelScroll = document.getElementById("post-panel-scroll");
    let postClose = document.getElementById("post-close");

    function openPost(card) {
        let template = card.querySelector("template");
        if (!template || !postPanelScroll || !postOverlay || !rolodex) return;

        postPanelScroll.innerHTML = "";
        postPanelScroll.appendChild(template.content.cloneNode(true));
        postPanelScroll.scrollTop = 0;

        rolodex.classList.add("is-hidden");
        postOverlay.classList.add("is-open");
        postOverlay.setAttribute("aria-hidden", "false");
    }

    function closePost() {
        if (!postOverlay || !rolodex) return;
        postOverlay.classList.remove("is-open");
        postOverlay.setAttribute("aria-hidden", "true");
        rolodex.classList.remove("is-hidden");
    }

    rolodexCards.forEach(function (card) {
        card.addEventListener("click", function () {
            openPost(card);
        });
    });

    if (postClose) {
        postClose.addEventListener("click", closePost);
    }

    if (postOverlay) {
        postOverlay.addEventListener("click", function (e) {
            if (e.target === postOverlay) closePost();
        });
    }

    window.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && postOverlay && postOverlay.classList.contains("is-open")) {
            closePost();
        }
    });
})();
