import http from 'node:http';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { initializeEditorCatalog, readEditorCatalog, saveEditorProduct, uploadProductImage } from './lib/product-editor.mjs';
import {
  buildEbayConsentUrl,
  exchangeAuthorizationCode,
  getEbayConfig,
  readStoredEbayTokens,
  refreshUserAccessToken,
} from './lib/ebay-oauth.mjs';
import {
  getAdminSnapshot,
  getIntegrationStatus,
  getProductsSummary,
  lookupOrder,
  clearProductCache,
} from './lib/store-api.mjs';
import {
  normalizeCatalogPayload,
  saveCatalogSnapshot,
} from './lib/catalog-pages.mjs';
import {
  enrichProductsWithBrowseImages,
  fetchBrowseApi,
  hasEbayBrowseCredentials,
  isBrowseApiUrl,
} from './lib/ebay-browse.mjs';
import {
  capturePayPalOrder,
  createPayPalOrder,
  createStripeCheckoutSession,
  getPaymentConfig,
  retrieveStripeCheckoutSession,
  refundPayPalOrder,
} from './lib/payment-api.mjs';
import { sendOrderConfirmation, sendShippedNotice, sendSellerNewOrder, orderMailConfigured } from './lib/order-mail.mjs';
import { setOrderBuyer, claimOrderEmail, releaseOrderEmail, getOrderById, setOrderSettlement, addOrderRefund } from './lib/postgres.mjs';
import { processPayPalRefund } from './lib/paypal-refunds.mjs';
import { normalizeSandboxPaymentReport, sandboxReportNamespace, sandboxReportKey } from './lib/sandbox-payment-report.mjs';
import { fetchSettlement, refundPayment, retrieveBuyerDetails } from './lib/payment-api.mjs';
import { databaseConfigured, initializeDatabase, listOrders, listContactMessages, updateContactMessageStatus, recordOrder, saveCatalogSnapshotToDatabase, updateOrderFulfillment, updateOrderStatus, readState, writeState, deleteState, readImage, createContactMessage, markContactMessage } from './lib/postgres.mjs';
import { sendContactMessage } from './lib/contact-mail.mjs';
import { approveNicePay, createNicePayRequest, getNicePayConfig } from './lib/nicepay.mjs';
import { createPayverseRequest, getPayverseConfig, recordPayverseResult } from './lib/payverse.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const siteRoot = path.join(__dirname, 'work', 'abc11-site_1', 'site');
const port = Number(process.env.PORT || 4173);
const adminEmail = process.env.PATZCOM_ADMIN_EMAIL || 'partscombined@gmail.com';
const adminPassword = process.env.PATZCOM_ADMIN_PASSWORD || '1111';
const pendingEbayStates = new Map();
const REMOTE_SOURCE_HOSTS = new Set([
  'raw.githubusercontent.com',
  'api.github.com',
  'github.com',
  'gist.githubusercontent.com',
  'api.ebay.com',
  'api.sandbox.ebay.com',
]);

const types = {
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};

function json(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload, null, 2));
}

function readBody(req, limit = 1_000_000) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > limit) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

function parseFormBody(raw) {
  return Object.fromEntries(new URLSearchParams(raw || '').entries());
}

function parseCookies(req) {
  const raw = req.headers.cookie || '';
  return Object.fromEntries(
    raw
      .split(';')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const idx = part.indexOf('=');
        return [part.slice(0, idx), decodeURIComponent(part.slice(idx + 1))];
      })
  );
}

function hashAdminPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  return { salt, hash: crypto.scryptSync(String(password), salt, 64).toString('hex') };
}

async function getAdminAccount() {
  let account = await readState('admin-account', 'primary');
  // When PATZCOM_ADMIN_PASSWORD is set it is the source of truth for the admin password.
  if (account && process.env.PATZCOM_ADMIN_PASSWORD) {
    const current = hashAdminPassword(process.env.PATZCOM_ADMIN_PASSWORD, account.salt).hash;
    if (current !== account.hash) {
      const { salt, hash } = hashAdminPassword(process.env.PATZCOM_ADMIN_PASSWORD);
      account = { ...account, email: adminEmail.toLowerCase(), salt, hash, updatedAt: new Date().toISOString() };
      await writeState('admin-account', 'primary', account);
    }
  }
  if (!account) {
    const { salt, hash } = hashAdminPassword(adminPassword);
    account = { email: adminEmail.toLowerCase(), salt, hash, createdAt: new Date().toISOString() };
    await writeState('admin-account', 'primary', account);
  }
  return account;
}

async function verifyAdminLogin(email, password) {
  const account = await getAdminAccount();
  if (email !== String(account.email).toLowerCase()) return null;
  const { hash } = hashAdminPassword(password, account.salt);
  const ok = crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(account.hash, 'hex'));
  return ok ? account : null;
}

async function notifyOrder(order, kind) {
  if (!order?.id || !orderMailConfigured()) return;
  if (kind === 'paid' && order.status !== 'paid') return;
  if (kind === 'shipped' && (order.fulfillment_status !== 'shipped' || !order.tracking_number)) return;
  const claimed = await claimOrderEmail(order.id, kind).catch(() => null);
  if (!claimed) return;
  try {
    if (kind === 'paid') {
      await sendSellerNewOrder(claimed).catch((e) => console.error('seller order mail failed', e.message));
      if (claimed.buyer_email) await sendOrderConfirmation(claimed);
    } else if (claimed.buyer_email) {
      await sendShippedNotice(claimed);
    }
  } catch (error) {
    console.error(`order ${kind} mail failed`, error.message);
    await releaseOrderEmail(order.id, kind, error.message).catch(() => {});
  }
}

async function getAdminSession(req) {
  const cookies = parseCookies(req);
  const token = cookies.patzcom_admin_session;
  if (!token) return null;
  const session = await readState('admin-session', crypto.createHash('sha256').update(token).digest('hex'));
  if (!session) return null;
  if (session.expiresAt < Date.now()) {
    return null;
  }
  return { token, ...session };
}

function setSessionCookie(res, token) {
  res.setHeader(
    'Set-Cookie',
    `patzcom_admin_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=43200`
  );
}

function clearSessionCookie(res) {
  res.setHeader(
    'Set-Cookie',
    'patzcom_admin_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0'
  );
}

function redirect(res, location) {
  res.statusCode = 302;
  res.setHeader('Location', location);
  res.end();
}

function routePath(reqUrl) {
  return new URL(reqUrl || '/', 'http://127.0.0.1').pathname;
}

function safePath(urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0]);
  const requested = decoded === '/' ? '/index.html' : decoded;
  const resolved = path.normalize(path.join(siteRoot, requested));
  return resolved.startsWith(siteRoot) ? resolved : path.join(siteRoot, 'index.html');
}

function isAllowedRemoteSource(url) {
  return url?.protocol === 'https:' && REMOTE_SOURCE_HOSTS.has(url.hostname);
}

async function readJsonResponse(response, label) {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`Unable to parse ${label} JSON payload: ${error.message}`);
  }
}


// ---- Performance: smaller eBay images, cached HTML/JSON transforms ----
const optimizedCache = new Map();
function optimizeImages(text) {
  const sized = (url, size) => url.replace(/s-l\d+(\.[a-z]+)/i, 's-l' + size + '$1');
  let out = text.replace(/<img id="mainimg" src="([^"]+)"/g, (m, src) => '<img id="mainimg" fetchpriority="high" decoding="async" src="' + sized(src, 800) + '"');
  out = out.replace(/<img class="thumb( on)?" src="([^"]+)"/g, (m, on, src) => '<img class="thumb' + (on || '') + '" loading="lazy" decoding="async" width="64" height="64" data-full="' + sized(src, 800) + '" src="' + sized(src, 140) + '"');
  out = out.replace(/(https:\/\/i\.ebayimg\.com\/[^"'\s)]*?)s-l1600(\.[a-z]+)/gi, '$1s-l400$2');
  const main = out.match(/<img id="mainimg"[^>]*src="([^"]+)"/);
  let head = '<link rel="preconnect" href="https://i.ebayimg.com" crossorigin>';
  if (main) head += '<link rel="preload" as="image" href="' + main[1] + '" fetchpriority="high">';
  return out.replace(/<head[^>]*>/i, (tag) => tag + head);
}

const LANGUAGE_SWITCHER_CSS = '<style id="patzcom-language-switcher-critical">.language-switcher{position:fixed!important;top:2px!important;right:12px!important;z-index:2147483000;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;gap:8px;padding:2px 9px!important;border:1px solid #cbd5e1;border-radius:999px;background:#fff;color:#475569;font-size:11px!important;line-height:1;cursor:pointer;white-space:nowrap;box-shadow:0 1px 4px rgba(0,0,0,.12)}.language-switcher .language-option{flex:1 1 0;text-align:center;padding:6px 0}.language-switcher .language-option,.language-switcher .language-option.active{font-weight:600!important}.language-switcher .language-option.active{color:#1d4ed8}.language-switcher{contain:layout paint;transition:none!important}.language-switcher *{transition:none!important}html{scrollbar-gutter:stable}.language-switcher .language-divider{color:#cbd5e1}@media(min-width:721px){.language-switcher{top:4px!important;right:14px!important;width:150px;height:51px;padding:0 12px!important;gap:6px;font-size:15px!important;border-radius:999px}.language-switcher .language-option{padding:14px 0}.hdr-r{margin-right:170px!important}.top-links.right{margin-right:170px!important}}</style>';
const LANGUAGE_SWITCHER_HTML = '<div class="language-switcher" role="group" aria-label="Choose language"><span class="language-option" data-lang="en" role="button" tabindex="0">English</span><span class="language-divider">|</span><span class="language-option active" data-lang="ko" role="button" tabindex="0">한국어</span></div>';
function addLanguageSwitcher(html) {
  if (html.includes('class="language-switcher"')) return html;
  let out = html.replace('</head>', LANGUAGE_SWITCHER_CSS + '</head>');
  return out.replace(/<body[^>]*>/i, (tag) => tag + LANGUAGE_SWITCHER_HTML);
}
function injectAdminKorean(html) {
  // Admin pages are always Korean, independent of the storefront language.
  return html
    .replace(/<html[^>]*>/i, '<html lang="ko">')
    .replace(/<script[^>]*i18n\.js[^>]*><\/script>/gi, '')
    .replace(/<head[^>]*>/i, (tag) => tag + '<script src="/assets/admin-ko.js?v=20261225"></script>')
    .replace('</head>', '<style>#integration-status,#ebay-api,#quick-links,article.panel:has(#token-state){display:none!important}</style></head>')
    .replace(/assets\/admin-products\.js(\?v=[^"']*)?/g, 'assets/admin-products.js?v=20261225')
    .replace('</body>', '<script src="/assets/admin-fx.js?v=20261224" defer></script></body>');
}
async function cachedTransform(filePath, key, build) {
  const info = await stat(filePath);
  const hit = optimizedCache.get(key);
  if (hit && hit.mtime === info.mtimeMs) return hit;
  const body = Buffer.from(await build(), 'utf8');
  const entry = { mtime: info.mtimeMs, body, etag: '"' + createHash('sha1').update(body).digest('hex').slice(0, 20) + '"' };
  optimizedCache.set(key, entry);
  return entry;
}

function injectSharedLanguageLayer(body) {
  if (!body.toString().includes('</head>')) return body;
  const text = body.toString('utf8').replace(/((?:src|href)=["'](?:\.\.\/|\/)?assets\/site\.(?:js|css))(?:\?[^"']*)?(["'])/g, '$1?v=20261221-qna$2');
  if (/assets\/i18n\.js/.test(text)) return Buffer.from(text.replace(/(assets\/i18n\.js)(?:\?[^"']*)?/g, '$1?v=20261224-fx2'), 'utf8');
  const root = text.includes('href="../assets/') ? '../' : '';
  const script = `<script defer data-patzcom-i18n src="${root}assets/i18n.js?v=20261224-fx2"></script>`;
  const galleryStyle = '<style id="patzcom-horizontal-gallery">.detail-white-page .thumbs{flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden}.detail-white-page .thumb{flex:0 0 64px}.detail-white-page .gallery-controls{flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden}</style>';
  return Buffer.from(text.replace('</head>', `${galleryStyle}${script}</head>`), 'utf8');
}

async function loadRemoteCatalogPayload(sourceUrl) {
  const url = new URL(sourceUrl);
  if (!isAllowedRemoteSource(url)) {
    throw new Error('Only GitHub and eBay source URLs are allowed.');
  }

  const ebayConfig = getEbayConfig();
  if (isBrowseApiUrl(url)) {
    if (ebayConfig.environment === 'sandbox' && url.hostname === 'api.ebay.com') {
      throw new Error('eBay environment is sandbox but the provided URL points to production. Use the sandbox API URL or switch EBAY_ENV.');
    }
    return fetchBrowseApi(url);
  }

  const headers = {
    Accept: 'application/vnd.github.raw+json, application/json',
    'User-Agent': 'PATZCOM-Catalog-Sync/1.0',
  };

  if (url.hostname.includes('ebay.com')) {
    const storedTokens = await readStoredEbayTokens();
    let accessToken = storedTokens?.accessToken || process.env.EBAY_ACCESS_TOKEN || '';
    const expiresAt = storedTokens?.accessTokenExpiresAt ? Date.parse(storedTokens.accessTokenExpiresAt) : 0;
    if ((!accessToken || (expiresAt && Date.now() >= expiresAt)) && (storedTokens?.refreshToken || process.env.EBAY_REFRESH_TOKEN)) {
      const refreshed = await refreshUserAccessToken();
      accessToken = refreshed.accessToken;
    }
    if (!accessToken) {
      throw new Error('No eBay access token available. Complete the OAuth consent flow first.');
    }
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const response = await fetch(url.toString(), { headers });
  if (!response.ok) {
    throw new Error(`Remote source request failed with ${response.status} ${response.statusText}`);
  }

  return readJsonResponse(response, url.hostname);
}

const server = http.createServer(async (req, res) => {
  const pathname = routePath(req.url);
  let adminSession;
  try { adminSession = await getAdminSession(req); }
  catch { return json(res, 503, { error: 'Database unavailable. Please retry.' }); }

  if (/^\/assets\/img\/upload-[a-zA-Z0-9-]+\.(png|jpg|webp)$/.test(pathname)) {
    try {
      const bytes = await readImage(pathname.slice(1));
      if (bytes) { res.setHeader('Content-Type', types[path.extname(pathname)]); return res.end(bytes); }
    } catch { return json(res, 503, { error: 'Image storage unavailable.' }); }
  }

  if (pathname === '/api/customer/cart') {
    try {
      if (!['GET', 'PUT'].includes(req.method)) return json(res, 405, { error: 'Method not allowed.' });
      if (req.method === 'PUT' && (!req.headers.origin || new URL(req.headers.origin).host !== req.headers.host)) return json(res, 403, { error: 'Same-origin request required.' });
      let visitor = parseCookies(req).patzcom_visitor;
      if (!/^[a-f0-9]{48}$/.test(visitor || '')) {
        visitor = crypto.randomBytes(24).toString('hex');
        res.setHeader('Set-Cookie', `patzcom_visitor=${visitor}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`);
      }
      if (req.method === 'GET') return json(res, 200, await readState('cart', visitor) || {});
      const items = JSON.parse(await readBody(req, 20000));
      if (!items || Array.isArray(items) || typeof items !== 'object' || Object.keys(items).length > 50 || Object.entries(items).some(([id,q]) => id.length > 100 || !Number.isInteger(q) || q < 1 || q > 99)) return json(res, 400, { error: 'Invalid cart.' });
      await writeState('cart', visitor, items, Date.now() + 30 * 86400000);
      return json(res, 200, { ok: true });
    } catch { return json(res, 503, { error: 'Cart could not be saved. Please retry.' }); }
  }

  if (pathname === '/api/contact' && req.method === 'POST') {
    try {
      const body = JSON.parse(await readBody(req, 30000) || '{}');
      const name = String(body.name || '').trim().slice(0, 120);
      const email = String(body.email || '').trim().toLowerCase().slice(0, 254);
      const vehicle = String(body.vehicle || '').trim().slice(0, 240);
      const message = String(body.message || '').trim().slice(0, 10000);
      if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message) return json(res, 400, { ok: false, message: 'Name, valid email, and message are required.' });
      const saved = await createContactMessage({ name, email, vehicle, message });
      try {
        await sendContactMessage(saved);
        await markContactMessage(saved.id, { status: 'sent', sentAt: new Date() });
        return json(res, 201, { ok: true, message: 'Your message was sent successfully.' });
      } catch (error) {
        await markContactMessage(saved.id, { status: 'email_failed', error: error.message });
        return json(res, 202, { ok: true, queued: true, message: 'Your message was saved. Email delivery is pending.' });
      }
    } catch (error) {
      return json(res, 503, { ok: false, message: error.message || 'Unable to save your message.' });
    }
  }

  if (pathname === '/api/visitor-locale' && req.method === 'GET') {
    res.setHeader('Cache-Control', 'private, no-store');
    const country = String(req.headers['cf-ipcountry'] || req.headers['x-vercel-ip-country'] || '').toUpperCase();
    return json(res, 200, { country_code: /^[A-Z]{2}$/.test(country) && country !== 'XX' ? country : null });
  }

  if (pathname === '/api/fx-rate' && req.method === 'GET') {
    res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
    const stored = await readState('settings', 'krw-rate').catch(() => null);
    const rate = Number(stored?.rate);
    return json(res, 200, { rate: rate >= 100 && rate <= 10000 ? rate : 1500, updatedAt: stored?.updatedAt || null });
  }

  if (pathname === '/api/admin/fx-rate' && req.method === 'POST') {
    if (!adminSession) return json(res, 401, { error: 'Admin login required' });
    if (req.headers['sec-fetch-site'] === 'cross-site' || (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)) return json(res, 403, { error: 'Cross-site request rejected' });
    try {
      const body = JSON.parse(await readBody(req, 2000) || '{}');
      const rate = Math.round(Number(body.rate) * 100) / 100;
      if (!Number.isFinite(rate) || rate < 100 || rate > 10000) return json(res, 400, { ok: false, message: 'Rate must be between 100 and 10000 KRW per USD.' });
      const record = { rate, updatedAt: new Date().toISOString(), by: adminSession.email || adminEmail };
      await writeState('settings', 'krw-rate', record);
      return json(res, 200, { ok: true, ...record });
    } catch (error) {
      return json(res, 400, { ok: false, message: 'Unable to save the exchange rate.' });
    }
  }

  if (pathname === '/api/health') {
    return json(res, 200, {
      ok: true,
      service: 'patzcom-storefront',
      date: new Date().toISOString(),
    });
  }

  if (pathname === '/api/payments/config' && req.method === 'GET') {
    return json(res, 200, { ...getPaymentConfig(), nicepay: getNicePayConfig(), payverse: getPayverseConfig() });
  }

  if (pathname === '/api/payverse/request' && req.method === 'POST') {
    try {
      const body = JSON.parse(await readBody(req, 30000) || '{}');
      return json(res, 201, await createPayverseRequest(body.items));
    } catch (error) {
      return json(res, 400, { ok: false, message: error.message });
    }
  }

  if (pathname === '/api/payverse/return' && (req.method === 'POST' || req.method === 'GET')) {
    try {
      const raw = req.method === 'POST' ? await readBody(req, 30000) : new URL(req.url, `http://${req.headers.host}`).search;
      const result = await recordPayverseResult(req.method === 'POST' ? parseFormBody(raw) : Object.fromEntries(new URLSearchParams(raw)));
      return redirect(res, `/payment-success.html?provider=payverse&order_id=${encodeURIComponent(result.orderId)}`);
    } catch (error) {
      return redirect(res, `/cart.html?payment=failed&message=${encodeURIComponent(error.message)}`);
    }
  }

  if (pathname === '/api/payverse/webhook' && req.method === 'POST') {
    try {
      const raw = await readBody(req, 30000);
      const contentType = String(req.headers['content-type'] || '');
      const payload = contentType.includes('application/x-www-form-urlencoded') ? parseFormBody(raw) : JSON.parse(raw || '{}');
      await recordPayverseResult(payload);
      return json(res, 200, { ok: true });
    } catch (error) {
      return json(res, 400, { ok: false, message: error.message });
    }
  }

  if (pathname === '/api/nicepay/request' && req.method === 'POST') {
    try {
      const body = JSON.parse(await readBody(req, 30000) || '{}');
      return json(res, 201, await createNicePayRequest(body.items));
    } catch (error) {
      return json(res, 400, { ok: false, message: error.message });
    }
  }

  if (pathname === '/api/nicepay/return' && req.method === 'POST') {
    try {
      const result = await approveNicePay(parseFormBody(await readBody(req, 30000)));
      return redirect(res, `/payment-success.html?provider=nicepay&order_id=${encodeURIComponent(result.orderId)}`);
    } catch (error) {
      return redirect(res, `/cart.html?payment=failed&message=${encodeURIComponent(error.message)}`);
    }
  }

  if (pathname === '/assets/paypal-loader.js' && req.method === 'GET') {
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    return createReadStream(path.join(process.cwd(), 'node_modules', '@paypal', 'paypal-js', 'dist', 'iife', 'paypal-js.min.js')).pipe(res);
  }

  if (pathname === '/api/paypal/orders' && req.method === 'POST') {
    try {
      const body = JSON.parse(await readBody(req) || '{}');
      const order = await createPayPalOrder(body.items);
      await recordOrder({ reference: order.reference, provider: 'paypal', providerOrderId: order.id, status: 'created', cart: order });
      return json(res, 201, order);
    } catch (error) {
      return json(res, 400, { ok: false, message: error.message });
    }
  }

  const paypalCaptureMatch = pathname.match(/^\/api\/paypal\/orders\/([^/]+)\/capture$/);
  if (paypalCaptureMatch && req.method === 'POST') {
    try {
      const order = await capturePayPalOrder(paypalCaptureMatch[1]);
      let row = await updateOrderStatus({ providerOrderId: paypalCaptureMatch[1], status: order.status === 'COMPLETED' ? 'paid' : 'capture_pending' });
      if (row) row = (await setOrderBuyer(row.id, order.buyer)) || row;
      if (row?.status === 'paid') row = (await setOrderSettlement(row.id, await fetchSettlement(row).catch(() => ({})))) || row;
      notifyOrder(row, 'paid');
      delete order.buyer;
      return json(res, 200, order);
    } catch (error) {
      return json(res, 400, { ok: false, message: error.message });
    }
  }

  if (pathname === '/api/stripe/checkout-session' && req.method === 'POST') {
    try {
      const body = JSON.parse(await readBody(req) || '{}');
      const session = await createStripeCheckoutSession(body.items);
      await recordOrder({ reference: session.reference, provider: 'stripe', providerOrderId: session.id, status: 'checkout_created', cart: session });
      return json(res, 201, session);
    } catch (error) {
      return json(res, 400, { ok: false, message: error.message });
    }
  }

  const stripeSessionMatch = pathname.match(/^\/api\/stripe\/checkout-session\/([^/]+)$/);
  if (stripeSessionMatch && req.method === 'GET') {
    try {
      const session = await retrieveStripeCheckoutSession(stripeSessionMatch[1]);
      let row = await updateOrderStatus({ reference: session.reference, providerOrderId: session.id, status: session.status === 'paid' ? 'paid' : session.status });
      if (row) row = (await setOrderBuyer(row.id, session.buyer)) || row;
      if (row?.status === 'paid' && !row.capture_id) row = (await setOrderSettlement(row.id, await fetchSettlement(row).catch(() => ({})))) || row;
      notifyOrder(row, 'paid');
      delete session.buyer;
      return json(res, 200, session);
    } catch (error) {
      return json(res, 400, { ok: false, message: error.message });
    }
  }

  if (['/admin.html', '/admin-classic.html', '/admin-products.html'].includes(pathname) && !adminSession) {
    return redirect(res, '/admin-login.html');
  }

  if (pathname === '/api/products') {
    try {
      const items = await getProductsSummary(24);
      return json(res, 200, { items });
    } catch (error) {
      return json(res, 500, { error: 'Unable to load products', detail: error.message });
    }
  }

  if (pathname === '/api/integrations/status') {
    return json(res, 200, await getIntegrationStatus());
  }

  if (pathname === '/api/ebay/config') {
    const config = getEbayConfig();
    const storedTokens = await readStoredEbayTokens();
    return json(res, 200, {
      environment: config.environment,
      redirectUri: config.redirectUri,
      scopes: config.scopes,
      consentReady: Boolean(config.clientId && config.clientSecret && config.redirectUri && config.scopes.length),
      browseApiReady: hasEbayBrowseCredentials(),
      tokenStorePresent: Boolean(storedTokens),
      storedTokenUpdatedAt: storedTokens?.updatedAt || null,
    });
  }

  if (pathname === '/api/ebay/connect') {
    try {
      const state = crypto.randomBytes(18).toString('hex');
      pendingEbayStates.set(state, {
        createdAt: Date.now(),
        returnTo: '/admin.html?ebay=consent-started',
      });
      return redirect(res, buildEbayConsentUrl(state));
    } catch (error) {
      return json(res, 400, { ok: false, message: error.message });
    }
  }

  if (pathname === '/api/ebay/callback') {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    const error = url.searchParams.get('error');
    const errorDescription = url.searchParams.get('error_description');

    if (error) {
      return redirect(res, `/admin.html?ebay=${encodeURIComponent(error)}&message=${encodeURIComponent(errorDescription || 'User did not approve eBay consent.')}`);
    }

    const pending = state ? pendingEbayStates.get(state) : null;
    if (!state || !pending) {
      return redirect(res, '/admin.html?ebay=invalid-state');
    }

    pendingEbayStates.delete(state);

    if (!code) {
      return redirect(res, '/admin.html?ebay=missing-code');
    }

    try {
      await exchangeAuthorizationCode(code);
      const destination = pending?.returnTo || '/admin.html?ebay=connected';
      return redirect(res, destination);
    } catch (exchangeError) {
      return redirect(res, `/admin.html?ebay=token-exchange-failed&message=${encodeURIComponent(exchangeError.message)}`);
    }
  }

  if (pathname === '/api/admin/session') {
    return json(res, 200, {
      authenticated: Boolean(adminSession),
      user: adminSession ? { email: adminSession.email } : null,
    });
  }

  if (pathname === '/api/admin/login' && req.method === 'POST') {
    try {
      const raw = await readBody(req);
      const body = JSON.parse(raw || '{}');
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');

      const account = await verifyAdminLogin(email, password);
      if (!account) {
        return json(res, 401, { ok: false, message: 'Invalid admin email or password.' });
      }

      const token = crypto.randomBytes(24).toString('hex');
      await writeState('admin-session', crypto.createHash('sha256').update(token).digest('hex'), {
        email: adminEmail,
        expiresAt: Date.now() + 12 * 60 * 60 * 1000,
      }, Date.now() + 12 * 60 * 60 * 1000);
      setSessionCookie(res, token);
      return json(res, 200, { ok: true, email: account.email });
    } catch (error) {
      return json(res, 400, { ok: false, message: 'Unable to process login request.', detail: error.message });
    }
  }

  if (pathname === '/api/admin/logout' && req.method === 'POST') {
    if (adminSession?.token) await deleteState('admin-session', crypto.createHash('sha256').update(adminSession.token).digest('hex'));
    clearSessionCookie(res);
    return json(res, 200, { ok: true });
  }

  if (['/api/admin/products', '/api/admin/product-image'].includes(pathname)) {
    if (!adminSession) return json(res, 401, { error: 'Admin login required' });
    res.setHeader('Cache-Control', 'no-store');
    try {
      if (req.method === 'GET' && pathname === '/api/admin/products') return json(res, 200, await readEditorCatalog());
      if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' });
      if (!adminPassword) {
        return json(res, 503, { error: 'Set PATZCOM_ADMIN_PASSWORD to a unique password of at least 12 characters before enabling product editing.' });
      }
      if (req.headers['sec-fetch-site'] === 'cross-site' || (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)) return json(res, 403, { error: 'Cross-site request rejected' });
      if (!String(req.headers['content-type']).startsWith('application/json')) return json(res, 415, { error: 'JSON required' });
      if (pathname === '/api/admin/product-image') {
        const url = await uploadProductImage(JSON.parse(await readBody(req, 7_100_000)));
        return json(res, 201, { ok: true, url });
      }
      const result = await saveEditorProduct(JSON.parse(await readBody(req)));
      clearProductCache();
      return json(res, 200, { ok: true, ...result });
    } catch (error) {
      return json(res, 400, { error: error.message });
    }
  }

  if (pathname === '/api/admin/dashboard') {
    if (!adminSession) {
      return json(res, 401, { error: 'Admin login required' });
    }
    try {
      const snapshot = await getAdminSnapshot();
      return json(res, 200, snapshot);
    } catch (error) {
      return json(res, 500, { error: 'Unable to build admin snapshot', detail: error.message });
    }
  }

  if (pathname === '/api/admin/sandbox-payments') {
    if (!adminSession) return json(res, 401, { error: 'Admin login required' });
    res.setHeader('Cache-Control', 'no-store');
    try {
      if (req.method === 'GET') return json(res, 200, { report: await readState(sandboxReportNamespace, sandboxReportKey) });
      if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
      let origin;
      try { origin = new URL(req.headers.origin); } catch { return json(res, 403, { error: 'Same-origin request required.' }); }
      if (origin.host !== req.headers.host || req.headers['sec-fetch-site'] === 'cross-site') return json(res, 403, { error: 'Cross-site request rejected.' });
      if (!String(req.headers['content-type'] || '').startsWith('application/json')) return json(res, 415, { error: 'JSON required.' });
      const report = normalizeSandboxPaymentReport(JSON.parse(await readBody(req, 100000) || '{}'), adminSession.email);
      await writeState(sandboxReportNamespace, sandboxReportKey, report);
      return json(res, 200, { ok: true, report });
    } catch (error) { return json(res, 400, { error: error.message }); }
  }

  if (pathname === '/api/admin/orders' && req.method === 'GET') {
    if (!adminSession) return json(res, 401, { error: 'Admin login required' });
    try {
      return json(res, 200, { databaseConfigured: databaseConfigured(), orders: await listOrders(200) });
    } catch (error) {
      return json(res, 500, { error: 'Unable to load orders', detail: error.message });
    }
  }

  if (pathname === '/api/admin/messages' && req.method === 'GET') {
    if (!adminSession) return json(res, 401, { error: 'Admin login required' });
    try {
      return json(res, 200, { databaseConfigured: databaseConfigured(), messages: await listContactMessages(200) });
    } catch (error) {
      return json(res, 500, { error: 'Unable to load messages', detail: error.message });
    }
  }

  const adminMessageMatch = pathname.match(/^\/api\/admin\/messages\/([^/]+)$/);
  if (adminMessageMatch && req.method === 'PATCH') {
    if (!adminSession) return json(res, 401, { error: 'Admin login required' });
    if (req.headers['sec-fetch-site'] === 'cross-site' || (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)) return json(res, 403, { error: 'Cross-site request rejected' });
    try {
      const body = JSON.parse(await readBody(req) || '{}');
      const message = await updateContactMessageStatus(adminMessageMatch[1], String(body.status || ''));
      if (!message) return json(res, 404, { error: 'Message not found' });
      return json(res, 200, { ok: true, message });
    } catch (error) {
      return json(res, 400, { error: error.message });
    }
  }

  const adminOrderMatch = pathname.match(/^\/api\/admin\/orders\/([^/]+)$/);
  const adminOrderBuyerMatch = pathname.match(/^\/api\/admin\/orders\/([^/]+)\/buyer$/);
  if (adminOrderBuyerMatch && req.method === 'POST') {
    if (!adminSession) return json(res, 401, { error: 'Admin login required' });
    if (req.headers['sec-fetch-site'] === 'cross-site' || (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)) return json(res, 403, { error: 'Cross-site request rejected' });
    try {
      const order = await getOrderById(adminOrderBuyerMatch[1]);
      if (!order) return json(res, 404, { error: 'Order not found.' });
      const buyer = await retrieveBuyerDetails(order);
      const updated = await setOrderBuyer(order.id, buyer);
      return json(res, 200, { ok: true, order: updated });
    } catch (error) {
      return json(res, 400, { error: error.message });
    }
  }

  const adminOrderMoneyMatch = pathname.match(/^\/api\/admin\/orders\/([^/]+)\/(settlement|refund|refund-status)$/);
  if (adminOrderMoneyMatch && req.method === 'POST') {
    if (!adminSession) return json(res, 401, { error: 'Admin login required' });
    let requestOrigin;
    try { requestOrigin = req.headers.origin ? new URL(req.headers.origin) : null; }
    catch { return json(res, 403, { error: 'Invalid request origin.' }); }
    if (req.headers['sec-fetch-site'] === 'cross-site' || (requestOrigin && requestOrigin.host !== req.headers.host)) return json(res, 403, { error: 'Cross-site request rejected' });
    try {
      if (adminOrderMoneyMatch[2] !== 'settlement') {
        if (!requestOrigin || requestOrigin.host !== req.headers.host) return json(res, 403, { error: 'Same-origin request required.' });
        if (!String(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) return json(res, 415, { error: 'JSON required.' });
      }
      let order = await getOrderById(adminOrderMoneyMatch[1]);
      if (!order) return json(res, 404, { error: 'Order not found.' });
      if (order.provider === 'paypal' && adminOrderMoneyMatch[2] !== 'settlement') {
        const body = JSON.parse(await readBody(req, 4000) || '{}');
        return json(res, 200, { ok: true, ...await processPayPalRefund(order.id, body, adminSession.email, adminOrderMoneyMatch[2] === 'refund-status') });
      }
      if (!['paid', 'partially_refunded', 'refunded'].includes(order.status)) return json(res, 400, { error: 'Order is not paid.' });
      if (adminOrderMoneyMatch[2] === 'settlement') {
        order = await setOrderSettlement(order.id, await fetchSettlement(order));
        return json(res, 200, { ok: true, order });
      }
      const body = JSON.parse(await readBody(req) || '{}');
      if (!order.capture_id) order = (await setOrderSettlement(order.id, await fetchSettlement(order))) || order;
      const refund = await refundPayment(order, body.amount, body.reason);
      order = await addOrderRefund(order.id, { ...refund, reason: String(body.reason || '').slice(0, 500), at: new Date().toISOString(), by: adminSession.email });
      return json(res, 200, { ok: true, order, refund });
    } catch (error) {
      return json(res, 400, { error: error.message });
    }
  }

  const adminOrderEmailMatch = pathname.match(/^\/api\/admin\/orders\/([^/]+)\/email$/);
  if ((adminOrderEmailMatch || pathname === '/api/admin/mail-test') && req.method === 'POST') {
    if (!adminSession) return json(res, 401, { error: 'Admin login required' });
    if (req.headers['sec-fetch-site'] === 'cross-site' || (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)) return json(res, 403, { error: 'Cross-site request rejected' });
    if (!orderMailConfigured()) return json(res, 503, { error: 'SMTP_PASS is not set in Railway. Add a Gmail app password first.' });
    try {
      const body = JSON.parse(await readBody(req) || '{}');
      if (!adminOrderEmailMatch) {
        await sendSellerNewOrder({ reference: 'TEST-MAIL', provider: 'test', total: 0, items: [], buyer_email: '', buyer_name: 'SMTP test' });
        return json(res, 200, { ok: true, message: 'Test email sent to the seller inbox.' });
      }
      const kind = body.kind === 'shipped' ? 'shipped' : 'paid';
      const order = await getOrderById(adminOrderEmailMatch[1]);
      if (!order) return json(res, 404, { error: 'Order not found.' });
      if (!order.buyer_email) return json(res, 400, { error: 'This order has no buyer email.' });
      if (kind === 'paid' && order.status !== 'paid') return json(res, 400, { error: 'Order is not paid yet.' });
      if (kind === 'shipped' && order.fulfillment_status !== 'shipped') return json(res, 400, { error: 'Mark the order as shipped with tracking first.' });
      if (kind === 'paid') await sendOrderConfirmation(order); else await sendShippedNotice(order);
      await claimOrderEmail(order.id, kind).catch(() => {});
      return json(res, 200, { ok: true, order: await getOrderById(order.id) });
    } catch (error) {
      return json(res, 400, { error: error.message });
    }
  }

  if (adminOrderMatch && req.method === 'PATCH') {
    if (!adminSession) return json(res, 401, { error: 'Admin login required' });
    if (req.headers['sec-fetch-site'] === 'cross-site' || (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)) return json(res, 403, { error: 'Cross-site request rejected' });
    try {
      const body = JSON.parse(await readBody(req) || '{}');
      const order = await updateOrderFulfillment(adminOrderMatch[1], body.fulfillmentStatus, body.trackingNumber);
      if (order.fulfillment_status === 'shipped') await notifyOrder(order, 'shipped');
      return json(res, 200, { ok: true, order });
    } catch (error) {
      return json(res, 400, { error: error.message });
    }
  }

  const adminRefundMatch = pathname.match(/^\/api\/admin\/orders\/([^/]+)\/refund$/);
  if (adminRefundMatch && req.method === 'POST') {
    if (!adminSession) return json(res, 401, { error: 'Admin login required' });
    let origin;
    try { origin = new URL(req.headers.origin); } catch { return json(res, 403, { error: 'Same-origin request required' }); }
    if (origin.host !== req.headers.host || req.headers['sec-fetch-site'] === 'cross-site') return json(res, 403, { error: 'Cross-site request rejected' });
    if (!String(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) return json(res, 415, { error: 'JSON required' });
    try {
      const body = JSON.parse(await readBody(req, 1000) || '{}');
      if (body.confirm !== 'FULL_REFUND') return json(res, 400, { error: 'Full refund confirmation required.' });
      return json(res, 200, { ok: true, order: await refundPayPalOrder(adminRefundMatch[1]) });
    } catch (error) { return json(res, 400, { error: error.message }); }
  }

  if (pathname === '/api/admin/ebay/refresh' && req.method === 'POST') {
    if (!adminSession) {
      return json(res, 401, { error: 'Admin login required' });
    }
    try {
      const tokens = await refreshUserAccessToken();
      return json(res, 200, { ok: true, updatedAt: tokens.updatedAt, accessTokenExpiresAt: tokens.accessTokenExpiresAt });
    } catch (error) {
      return json(res, 400, { ok: false, message: error.message });
    }
  }

  if (pathname === '/api/admin/catalog/import' && req.method === 'POST') {
    if (!adminSession) {
      return json(res, 401, { error: 'Admin login required' });
    }
    try {
      const raw = await readBody(req);
      const payload = JSON.parse(raw || '{}');
      const items = normalizeCatalogPayload(payload);
      if (!items.length) {
        return json(res, 400, { ok: false, message: 'No catalog items found in the import payload.' });
      }
      await saveCatalogSnapshot(items);
      await saveCatalogSnapshotToDatabase(items);
      clearProductCache();
      return json(res, 200, { ok: true, count: items.length });
    } catch (error) {
      return json(res, 400, { ok: false, message: error.message });
    }
  }

  if (pathname === '/api/admin/catalog/import-source' && req.method === 'POST') {
    if (!adminSession) {
      return json(res, 401, { error: 'Admin login required' });
    }
    try {
      const raw = await readBody(req);
      const body = JSON.parse(raw || '{}');
      const sourceUrl = String(body.sourceUrl || '').trim();
      if (!sourceUrl) {
        return json(res, 400, { ok: false, message: 'Please provide a GitHub raw URL or eBay API URL.' });
      }
      const payload = await loadRemoteCatalogPayload(sourceUrl);
      const items = normalizeCatalogPayload(payload);
      if (!items.length) {
        return json(res, 400, { ok: false, message: 'No catalog items found in the remote payload.' });
      }
      await saveCatalogSnapshot(items);
      await saveCatalogSnapshotToDatabase(items);
      clearProductCache();
      return json(res, 200, {
        ok: true,
        count: items.length,
        sourceUrl,
        sourceHost: new URL(sourceUrl).hostname,
      });
    } catch (error) {
      return json(res, 400, { ok: false, message: error.message });
    }
  }

  if (pathname === '/api/admin/catalog/enrich-images' && req.method === 'POST') {
    if (!adminSession) {
      return json(res, 401, { error: 'Admin login required' });
    }
    try {
      const body = JSON.parse(await readBody(req).catch(() => '{}') || '{}');
      if (!hasEbayBrowseCredentials()) {
        return json(res, 400, {
          ok: false,
          message: 'Set the Production App ID and Cert ID as EBAY_CLIENT_ID and EBAY_CLIENT_SECRET before syncing eBay images.',
        });
      }

      const productsPath = path.join(siteRoot, 'assets', 'products.json');
      const raw = await readFile(productsPath, 'utf8');
      const products = JSON.parse(raw || '[]');
      if (!Array.isArray(products) || !products.length) {
        return json(res, 400, { ok: false, message: 'No products found in assets/products.json.' });
      }

      const limit = Number(body.limit || process.env.EBAY_IMAGE_ENRICH_LIMIT || 0);
      const enrichment = await enrichProductsWithBrowseImages(products, {
        maxItems: Number.isFinite(limit) && limit > 0 ? limit : Infinity,
        force: body.force !== false,
      });
      if (!enrichment.updated) {
        return json(res, 200, {
          ok: true,
          updated: 0,
          processed: enrichment.processed,
          directMatches: enrichment.directMatches,
          searchMatches: enrichment.searchMatches,
          preserved: enrichment.preserved,
          message: 'No new eBay images were found. Existing PATZCOM media was preserved where listings were unavailable.',
        });
      }
      await saveCatalogSnapshot(products);
      await saveCatalogSnapshotToDatabase(products);
      clearProductCache();
      return json(res, 200, {
        ok: true,
        updated: enrichment.updated,
        processed: enrichment.processed,
        directMatches: enrichment.directMatches,
        searchMatches: enrichment.searchMatches,
        preserved: enrichment.preserved,
      });
    } catch (error) {
      return json(res, 400, { ok: false, message: error.message });
    }
  }

  if (pathname === '/api/orders/lookup') {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const query = url.searchParams.get('query') || '';
    return json(res, 200, await lookupOrder(query));
  }

  let filePath = safePath(req.url || '/');
  const requestedPath = decodeURIComponent((req.url || '/').split('?')[0]);
  try {
    const info = await stat(filePath);
    if (info.isDirectory()) filePath = path.join(filePath, 'index.html');
  } catch {
    if (path.extname(requestedPath).toLowerCase() === '.html') {
      res.statusCode = 404;
      return res.end('Not found');
    }
    filePath = path.join(siteRoot, 'index.html');
  }

  res.setHeader('Content-Type', types[path.extname(filePath).toLowerCase()] || 'application/octet-stream');
  if (requestedPath.startsWith('/assets/img/')) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  } else if (requestedPath === '/assets/products.json') {
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  } else if (requestedPath === '/assets/i18n.js') {
    res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=300');
  } else if (requestedPath.startsWith('/assets/')) {
    res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
  } else {
    res.setHeader('Cache-Control', 'no-cache');
  }
  const ext = path.extname(filePath).toLowerCase();
  const isAdminPage = /\/admin[^/]*\.html$/i.test(filePath.replace(/\\/g, '/'));
  if (ext === '.html') {
    const entry = await cachedTransform(filePath, 'html:' + filePath, async () => isAdminPage ? injectAdminKorean((await readFile(filePath)).toString('utf8')) : addLanguageSwitcher(optimizeImages(injectSharedLanguageLayer(await readFile(filePath)).toString('utf8'))));
    if (!isAdminPage) {
      res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=600');
      res.setHeader('ETag', entry.etag);
      if (req.headers['if-none-match'] === entry.etag) { res.statusCode = 304; return res.end(); }
    }
    return res.end(entry.body);
  }
  if (requestedPath === '/assets/products.json') {
    const entry = await cachedTransform(filePath, 'json:' + filePath, async () => (await readFile(filePath, 'utf8')).replace(/s-l1600/g, 's-l400'));
    res.setHeader('ETag', entry.etag);
    if (req.headers['if-none-match'] === entry.etag) { res.statusCode = 304; return res.end(); }
    return res.end(entry.body);
  }
  createReadStream(filePath)
    .on('error', () => {
      res.statusCode = 404;
      res.end('Not found');
    })
    .pipe(res);
});

server.listen(port, '0.0.0.0', () => {
  console.log(`PATZCOM storefront running on port ${port}`);
  initializeDatabase()
    .then(async (connected) => {
      console.log(connected ? 'PostgreSQL schema ready' : 'PostgreSQL not configured; continuing without persistence');
      if (connected) {
        const catalog = await initializeEditorCatalog();
        console.log(`PostgreSQL catalog ${catalog.restored ? 'restored' : 'seeded'} (${catalog.count} products)`);
      }
    })
    .catch((error) => console.error(`PostgreSQL initialization failed: ${error.message}`));
});

