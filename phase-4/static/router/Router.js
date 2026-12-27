/* =========================================
   PHASE 7 - VANILLA JAVASCRIPT ROUTER
   Hash Routing + Guards + Route Parameters
   ========================================= */

export class Router {

    constructor({ outlet, shell, fallback }) {

        this.outlet = outlet;
        this.shell = shell;
        this.fallback = fallback;

        this.routeList = [];
        this.currentCleanup = null;
        this.listeners = [];

        this.handleHashChange =
            this.handleHashChange.bind(this);
    }

    // Register application routes
    routes(routeList) {
        this.routeList = routeList;
        return this;
    }

    // Start router
    start() {

        window.addEventListener(
            "hashchange",
            this.handleHashChange
        );

        if (!window.location.hash) {
            this.navigate(
                this.fallback(),
                { replace: true }
            );
        } else {
            this.handleHashChange();
        }

        return this;
    }

    // Navigate to another route
    navigate(path, options = {}) {

        const { replace = false, query = {} } = options;

        const url = new URL(
            path,
            window.location.origin
        );

        Object.entries(query).forEach(([key, value]) => {
            url.searchParams.set(key, value);
        });

        const hash = "#" + url.pathname + url.search;

        if (replace) {
            window.location.replace(
                window.location.pathname +
                window.location.search +
                hash
            );
        } else {
            window.location.hash = hash;
        }
    }

    // Handle browser hash changes
    async handleHashChange() {

        const hash = window.location.hash || "#/login";

        const [rawPath, queryString = ""] =
            hash.slice(1).split("?");

        const path = rawPath || "/";

        const query = Object.fromEntries(
            new URLSearchParams(queryString)
        );

        const match = this.matchRoute(path);

        // Catch-all route
        if (!match) {
            this.navigate(
                this.fallback(),
                { replace: true }
            );
            return;
        }

        const { route, params } = match;

        const context = {
            path,
            params,
            query,
            router: this
        };

        // Execute route guards
        for (const guard of route.guards || []) {

            const result = await guard(context);

            if (result !== true) {

                if (typeof result === "string") {
                    this.navigate(result, {
                        replace: true
                    });
                }

                return;
            }
        }

        // Clean up previous page
        if (typeof this.currentCleanup === "function") {
            this.currentCleanup();
            this.currentCleanup = null;
        }

        // Update shared shell
        this.shell?.refreshAuthState?.();
        this.shell?.setActiveRoute?.(path);

        if (query.denied === "1") {
            this.shell?.showDenialBanner?.();
        } else {
            this.shell?.hideBanner?.();
        }

        // Render current page
        this.outlet.innerHTML = "";

        const cleanup = await route.render(
            this.outlet,
            context
        );

        if (typeof cleanup === "function") {
            this.currentCleanup = cleanup;
        }

        // Notify route listeners
        this.listeners.forEach(listener => {
            listener({ path, route, params, query });
        });
    }

    // Match route and extract parameters
    matchRoute(path) {

        for (const route of this.routeList) {

            const routeParts = route.path
                .split("/")
                .filter(Boolean);

            const pathParts = path
                .split("/")
                .filter(Boolean);

            if (routeParts.length !== pathParts.length) {
                continue;
            }

            const params = {};
            let matched = true;

            for (let i = 0; i < routeParts.length; i++) {

                const routePart = routeParts[i];
                const pathPart = pathParts[i];

                if (routePart.startsWith(":")) {

                    params[routePart.slice(1)] =
                        decodeURIComponent(pathPart);

                } else if (routePart !== pathPart) {

                    matched = false;
                    break;
                }
            }

            if (matched) {
                return { route, params };
            }
        }

        return null;
    }

    // Subscribe to route changes
    onChange(callback) {
        this.listeners.push(callback);
    }

    // Stop router
    stop() {

        window.removeEventListener(
            "hashchange",
            this.handleHashChange
        );

        if (typeof this.currentCleanup === "function") {
            this.currentCleanup();
            this.currentCleanup = null;
        }
    }
}