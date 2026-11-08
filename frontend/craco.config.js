// craco.config.js
const path = require("path");
const fs = require("fs");
require("dotenv").config();

const { renderMarketingPath, renderSitemap } = require("./seo/pages.js");

// Check if we're in development/preview mode (not production build)
// Craco sets NODE_ENV=development for start, NODE_ENV=production for build
const isDevServer = process.env.NODE_ENV !== "production";

// ---------------------------------------------------------------------------
// SPA route guard — fixes the "soft 404" SEO issue where every unknown path
// (e.g. /blog, /pricing, /zzz-not-real) was answering HTTP 200 with the
// homepage document via the default historyApiFallback behaviour.
//
// Only the app's real client-side routes should be rewritten to the SPA
// shell (200). Anything else gets a real HTTP 404 with a dedicated page.
// ---------------------------------------------------------------------------

// Exact client-side routes with no URL parameters (keep in sync with the
// <Route> list in src/App.js).
const SPA_EXACT_ROUTES = [
  "/",
  "/admin",
  "/auth",
  "/billing",
  "/checkins",
  "/delete-account",
  "/forgot-password",
  "/goals",
  "/help",
  "/history",
  "/memory",
  "/patterns",
  "/payment/cancel",
  "/payment/success",
  "/paywall",
  "/privacy",
  "/reset-password",
  "/terms",
];

// Routes with a dynamic :param segment — must match any value.
const SPA_PARAM_ROUTE_PATTERNS = [
  /^\/c\/[^/]+$/, // /c/:convId
  /^\/note\/[^/]+$/, // /note/:token
  /^\/share\/[^/]+$/, // /share/:token
  /^\/build\/[^/]+$/, // /build/:token (shared Workshop build)
];

function isKnownSpaRoute(pathname) {
  let p = pathname;
  if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
  if (p === "") p = "/";

  // /studio/:key is a catch-all — every /studio/* path (including nested
  // dynamic segments like /studio/writing/book-builder/:projectId) loads
  // the app.
  if (p === "/studio" || p.startsWith("/studio/")) return true;

  if (SPA_EXACT_ROUTES.includes(p)) return true;

  return SPA_PARAM_ROUTE_PATTERNS.some((re) => re.test(p));
}

let cachedNotFoundHtml = null;
function getNotFoundHtml() {
  if (cachedNotFoundHtml === null) {
    try {
      cachedNotFoundHtml = fs.readFileSync(
        path.resolve(__dirname, "public", "404.html"),
        "utf8"
      );
    } catch (err) {
      cachedNotFoundHtml =
        '<!doctype html><html><head><meta charset="utf-8"><title>Page not found — BrightMind</title>' +
        '<meta name="robots" content="noindex, follow"></head><body>' +
        '<h1>Page not found</h1><p><a href="/">Back to BrightMind</a></p></body></html>';
    }
  }
  return cachedNotFoundHtml;
}

function spaRouteGuardMiddleware(req, res, next) {
  try {
    if (req.method !== "GET" && req.method !== "HEAD") return next();

    let pathname;
    try {
      pathname = new URL(req.url, "http://localhost").pathname;
    } catch (err) {
      return next();
    }

    // Never touch API calls or webpack-dev-server's own internal endpoints.
    if (
      pathname.startsWith("/api/") ||
      pathname.startsWith("/sockjs-node") ||
      pathname.startsWith("/ws") ||
      pathname.startsWith("/__webpack")
    ) {
      return next();
    }

    // sitemap.xml is generated from the same route table that drives the
    // marketing pages below, so a page can never exist without being
    // listed. Takes priority over the static public/sitemap.xml file.
    if (pathname === "/sitemap.xml") {
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/xml; charset=utf-8");
      res.end(renderSitemap());
      return;
    }

    // Server-rendered (pre-JS) marketing pages: pricing/faq/studios/compare.
    // Each is a complete standalone HTML document — no React bundle — so
    // AI crawlers that don't execute JavaScript (GPTBot, PerplexityBot,
    // ClaudeBot) see the real title/meta/canonical/H1/body/JSON-LD in the
    // raw response. robots.txt and llms.txt are intentionally untouched —
    // they fall through to the dot-rule/static pipeline below unchanged.
    const marketing = renderMarketingPath(pathname);
    if (marketing) {
      res.statusCode = 200;
      res.setHeader("Content-Type", marketing.contentType);
      res.end(marketing.html);
      return;
    }

    if (isKnownSpaRoute(pathname)) {
      // Rewrite to the SPA shell, same effect as historyApiFallback, so
      // React Router renders the real page with a 200.
      req.url = "/";
      return next();
    }

    // Paths with a file extension on the last segment (robots.txt, main.js,
    // favicon.ico, static/css/..., etc.) are real asset requests — let the
    // normal static/webpack middleware pipeline handle them unchanged.
    const lastSegment = pathname.split("/").pop() || "";
    if (lastSegment.includes(".")) return next();

    // Anything else is an unknown app-like path: a real 404, not the
    // homepage document.
    res.statusCode = 404;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.end(getNotFoundHtml());
  } catch (err) {
    return next();
  }
}

// Environment variable overrides
const config = {
  enableHealthCheck: process.env.ENABLE_HEALTH_CHECK === "true",
};

// Conditionally load health check modules only if enabled
let WebpackHealthPlugin;
let setupHealthEndpoints;
let healthPluginInstance;

if (config.enableHealthCheck) {
  WebpackHealthPlugin = require("./plugins/health-check/webpack-health-plugin");
  setupHealthEndpoints = require("./plugins/health-check/health-endpoints");
  healthPluginInstance = new WebpackHealthPlugin();
}

let webpackConfig = {
  eslint: {
    configure: {
      extends: ["plugin:react-hooks/recommended"],
      rules: {
        "react-hooks/rules-of-hooks": "error",
        "react-hooks/exhaustive-deps": "warn",
      },
    },
  },
  webpack: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
    configure: (webpackConfig) => {

      // Add ignored patterns to reduce watched directories
        webpackConfig.watchOptions = {
          ...webpackConfig.watchOptions,
          ignored: [
            '**/node_modules/**',
            '**/.git/**',
            '**/build/**',
            '**/dist/**',
            '**/coverage/**',
            '**/public/**',
        ],
      };

      // Add health check plugin to webpack if enabled
      if (config.enableHealthCheck && healthPluginInstance) {
        webpackConfig.plugins.push(healthPluginInstance);
      }
      return webpackConfig;
    },
  },
};

webpackConfig.devServer = (devServerConfig) => {
  // Add health check endpoints if enabled
  if (config.enableHealthCheck && setupHealthEndpoints && healthPluginInstance) {
    const originalSetupMiddlewares = devServerConfig.setupMiddlewares;

    devServerConfig.setupMiddlewares = (middlewares, devServer) => {
      // Call original setup if exists
      if (originalSetupMiddlewares) {
        middlewares = originalSetupMiddlewares(middlewares, devServer);
      }

      // Setup health endpoints
      setupHealthEndpoints(devServer, healthPluginInstance);

      return middlewares;
    };
  }

  // SPA route guard: real HTTP 404 for unknown paths instead of the
  // default historyApiFallback 200-for-everything behaviour.
  //
  // NOTE: this is registered via `onBeforeSetupMiddleware` (legacy, but
  // still invoked by webpack-dev-server) rather than `setupMiddlewares`,
  // because @emergentbase/visual-edits/craco wraps this same devServer
  // function afterwards and wholesale REPLACES `setupMiddlewares` with its
  // own (for the /ping and /edit-file dev-tool routes), which would
  // silently discard a guard registered that way. Registering directly on
  // devServer.app here runs before webpack's own dev middleware, static
  // file serving, and historyApiFallback are attached, so it sees (and can
  // short-circuit) every request first.
  const originalOnBeforeSetupMiddleware = devServerConfig.onBeforeSetupMiddleware;
  devServerConfig.onBeforeSetupMiddleware = (devServer) => {
    if (typeof originalOnBeforeSetupMiddleware === "function") {
      originalOnBeforeSetupMiddleware(devServer);
    }
    devServer.app.use(spaRouteGuardMiddleware);
  };

  return devServerConfig;
};

// Wrap with visual edits (automatically adds babel plugin, dev server, and overlay in dev mode)
//
// The visual-edits babel plugin stamps metadata attributes (x-line-number,
// x-file-name, x-component, ...) onto EVERY JSX element at compile time —
// including react-three-fiber's lowercase "host" elements (<mesh>, <group>,
// <icosahedronGeometry>, ...). R3F's reconciler treats unknown dashed prop
// names as nested object paths (e.g. "x-line-number" -> obj.x["line-number"])
// and throws trying to apply them to a three.js object, which crashes any
// page that mounts an R3F <Canvas> (the Workshop 3D cut-list view, the
// floating 3D Liquid Chrome companion). There's no file-exclude option on
// the plugin itself, so we wrap it: delegate to the real plugin for every
// file except the known R3F-only component files, which it now skips
// entirely (they get zero visual-edit metadata, which is fine — they are
// not meant to be visually click-edited anyway).
function makeFilteredVisualEditsPlugin(realPluginFactory, shouldSkip) {
  return function filteredVisualEditsPlugin(api, options) {
    const real = realPluginFactory(api, options);
    const wrapped = { ...real, visitor: {} };
    for (const key of Object.keys(real.visitor || {})) {
      const orig = real.visitor[key];
      wrapped.visitor[key] = function (path, state) {
        const filename = (state.filename || (state.file && state.file.opts && state.file.opts.filename) || "").replace(/\\/g, "/");
        if (shouldSkip(filename)) return;
        return orig.call(this, path, state);
      };
    }
    return wrapped;
  };
}
const R3F_FILE_EXCLUDE_RE = /[\\/]components[\\/](companion|workshop)[\\/]|Workshop3DParts\.jsx$/;

if (isDevServer) {
  try {
    const { withVisualEdits } = require("@emergentbase/visual-edits/craco");
    const rawVisualEditsBabelPlugin = require("@emergentbase/visual-edits/babel-plugin").default;
    webpackConfig = withVisualEdits(webpackConfig);
    if (webpackConfig.babel && Array.isArray(webpackConfig.babel.plugins)) {
      webpackConfig.babel.plugins = webpackConfig.babel.plugins.map((plugin) =>
        plugin === rawVisualEditsBabelPlugin
          ? makeFilteredVisualEditsPlugin(rawVisualEditsBabelPlugin, (filename) => R3F_FILE_EXCLUDE_RE.test(filename))
          : plugin
      );
    }
  } catch (err) {
    if (err.code === 'MODULE_NOT_FOUND' && err.message.includes('@emergentbase/visual-edits/craco')) {
      console.warn(
        "[visual-edits] @emergentbase/visual-edits not installed — visual editing disabled."
      );
    } else {
      throw err;
    }
  }
}

module.exports = webpackConfig;
