/* =========================================
   BANK APPLICATION - PHASE 6
   MODAL DRAWER COMPONENT
   ========================================= */

class ModalDrawer extends HTMLElement {

    static get observedAttributes() {
        return ["open", "title", "size"];
    }

    constructor() {
        super();

        this.attachShadow({ mode: "open" });

        this.handleKeyDown = this.handleKeyDown.bind(this);
    }

    connectedCallback() {
        this.render();

        document.addEventListener(
            "keydown",
            this.handleKeyDown
        );
    }

    disconnectedCallback() {
        document.removeEventListener(
            "keydown",
            this.handleKeyDown
        );
    }

    attributeChangedCallback() {
        if (this.shadowRoot) {
            this.render();
        }
    }

    get open() {
        return this.hasAttribute("open");
    }

    set open(value) {
        this.toggleAttribute("open", Boolean(value));
    }

    get title() {
        return this.getAttribute("title") || "Dialog";
    }

    set title(value) {
        this.setAttribute("title", value);
    }

    get size() {
        return this.getAttribute("size") || "medium";
    }

    set size(value) {
        this.setAttribute("size", value);
    }

    show() {
        this.open = true;
    }

    close() {
        this.open = false;

        this.dispatchEvent(
            new CustomEvent("modal-close", {
                bubbles: true,
                composed: true
            })
        );
    }

    handleKeyDown(event) {

        if (event.key === "Escape" && this.open) {
            this.close();
        }

    }

    render() {

        const isOpen = this.open;

        this.shadowRoot.innerHTML = `

            <style>

                :host {
                    display: ${isOpen ? "block" : "none"};
                    font-family: Arial, sans-serif;
                }

                .backdrop {
                    position: fixed;
                    inset: 0;
                    background: rgba(15, 23, 42, 0.55);

                    display: flex;
                    align-items: center;
                    justify-content: center;

                    padding: 20px;

                    z-index: var(--z-modal, 100);
                }

                .dialog {
                    background: var(--color-surface, white);

                    width: 100%;
                    max-height: 90vh;

                    overflow-y: auto;

                    border-radius: var(--radius-lg, 12px);

                    box-shadow: var(--shadow-lg);

                    animation: appear 0.2s ease;
                }

                .small {
                    max-width: 350px;
                }

                .medium {
                    max-width: 500px;
                }

                .large {
                    max-width: 750px;
                }

                .header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;

                    padding: 20px;

                    border-bottom: 1px solid var(--color-border);
                }

                h2 {
                    margin: 0;

                    font-size: 20px;

                    color: var(--color-text);
                }

                .close-button {
                    border: none;
                    background: transparent;

                    color: var(--color-text-muted);

                    font-size: 25px;

                    cursor: pointer;

                    padding: 4px 10px;
                }

                .close-button:hover {
                    color: var(--color-danger);
                }

                .content {
                    padding: 24px;
                }

                @keyframes appear {
                    from {
                        opacity: 0;
                        transform: translateY(10px);
                    }

                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }

                @media(max-width: 600px) {

                    .backdrop {
                        align-items: flex-end;
                        padding: 0;
                    }

                    .dialog {
                        max-width: 100%;
                        width: 100%;

                        border-radius: 16px 16px 0 0;

                        max-height: 85vh;
                    }

                }

            </style>

            ${isOpen ? `

                <div class="backdrop">

                    <section
                        class="dialog ${this.size}"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="modal-title"
                    >

                        <div class="header">

                            <h2 id="modal-title">
                                ${this.escapeHTML(this.title)}
                            </h2>

                            <button
                                class="close-button"
                                aria-label="Close dialog"
                                type="button"
                            >
                                &times;
                            </button>

                        </div>

                        <div class="content">

                            <slot></slot>

                        </div>

                    </section>

                </div>

            ` : ""}

        `;

        const backdrop =
            this.shadowRoot.querySelector(".backdrop");

        const closeButton =
            this.shadowRoot.querySelector(".close-button");

        if (closeButton) {
            closeButton.addEventListener(
                "click",
                () => this.close()
            );
        }

        if (backdrop) {

            backdrop.addEventListener("click", event => {

                if (event.target === backdrop) {
                    this.close();
                }

            });

        }

    }

    escapeHTML(value) {

        return String(value).replace(
            /[&<>"']/g,
            character => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            })[character]
        );

    }

}

if (!customElements.get("modal-drawer")) {

    customElements.define(
        "modal-drawer",
        ModalDrawer
    );

}

export default ModalDrawer;