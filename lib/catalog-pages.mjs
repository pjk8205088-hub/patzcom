import { mkdir, readdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

const siteRoot = path.join(process.cwd(), 'work', 'abc11-site_1', 'site');
const productsDir = path.join(siteRoot, 'products');
const productsJsonPath = path.join(siteRoot, 'assets', 'products.json');

const CATEGORY_ALIASES = [
  { label: 'All Products', slug: 'all', aliases: ['ALL PRODUCTS', 'ALL', 'EVERYTHING'] },
  { label: 'Brake Pads', slug: 'brake-pads', aliases: ['BRAKE PADS', 'BRAKE PAD', 'BRAKING PADS'] },
  { label: 'Big Brake Kits', slug: 'big-brake-kit', aliases: ['BIG BRAKE KIT', 'BIG BRAKE KITS', 'BIG BRAKE'] },
  { label: 'Heavy-Duty Durability', slug: 'heavy-duty-durability', aliases: ['HEAVY-DUTY DURABILITY', 'HEAVY DUTY DURABILITY', 'HEAVY DUTY'] },
  { label: 'Lift Coilover Suspension Kit', slug: 'lift-coilover-suspension-kit', aliases: ['LIFT COILOVER SUSPENSION KIT', 'COILOVER', 'COILOVER KITS', 'LIFT COILOVER'] },
  { label: 'Lowering Springs', slug: 'lowering-spring', aliases: ['LOWERING SPRINGS', 'LOWERING SPRING', 'LOWERING'] },
  { label: 'Rear Sway Bar', slug: 'rear-anti-roll-bar', aliases: ['REAR SWAY BAR', 'REAR ANTI-ROLL BAR', 'REAR ANTI ROLL BAR', 'ANTI-ROLL BAR', 'ANTI ROLL BAR'] },
  { label: 'Strut Tower Bars', slug: 'strut-tower-bar-under-bars', aliases: ['STRUT TOWER BARS', 'STRUT TOWER BAR', 'STRUT TOWER BAR UNDER BARS', 'UNDER BARS'] },
];

const CATEGORY_LOOKUP = new Map();
for (const category of CATEGORY_ALIASES) {
  for (const alias of [category.label, ...category.aliases]) {
    CATEGORY_LOOKUP.set(String(alias).trim().replace(/\s+/g, ' ').toUpperCase(), category);
  }
}

const PRODUCT_PAGE_ALIASES = new Map([
  [
    'chevrolet-tahoe-5g-gmc-1yc-2020-2026-performance-big-brake-kit-front-8-pot-405mm',
    '126367368319',
  ],
]);

const PLACEHOLDER_IMAGE =
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
      <rect width="800" height="600" fill="#f4f6fb"/>
      <rect x="24" y="24" width="752" height="552" rx="24" fill="#ffffff" stroke="#d8e0ea"/>
      <g fill="#9aa6b8" font-family="Arial, Helvetica, sans-serif" text-anchor="middle">
        <text x="400" y="288" font-size="28" font-weight="700">Image unavailable</text>
        <text x="400" y="334" font-size="18">This product image could not be loaded.</text>
      </g>
    </svg>
  `);

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (s) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[s]));
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/`/g, '&#96;');
}

function money(value) {
  const num = Number(value || 0);
  return Number.isInteger(num) ? `$${num.toLocaleString('en-US')}` : `$${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'product';
}

function titleCase(value) {
  return String(value || '')
    .toLowerCase()
    .split(/[-_/]+|\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function normalizeKey(value) {
  return String(value || '').trim().replace(/\s+/g, ' ').toUpperCase();
}

function normalizeDedupeText(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&amp;/g, '&')
    .replace(/[^a-z0-9가-힣]+/g, '');
}

function dedupeKey(product) {
  const sku = normalizeDedupeText(product.sku || product.sellerSku);
  if (sku) return `sku:${sku}`;

  // Seller Hub exports may repeat one listing under different item IDs while
  // leaving SKU blank. The normalized title is the stable product identity.
  return `title:${normalizeDedupeText(product.title)}`;
}

function mergeDuplicateProduct(kept, candidate) {
  const images = [...new Set([
    ...(Array.isArray(kept.images) ? kept.images : []),
    ...(Array.isArray(candidate.images) ? candidate.images : []),
  ].filter(Boolean))];
  const tags = [...new Set([
    ...(Array.isArray(kept.tags) ? kept.tags : []),
    ...(Array.isArray(candidate.tags) ? candidate.tags : []),
  ].filter(Boolean))];
  const richerDescription = String(candidate.desc_html || '').length > String(kept.desc_html || '').length
    ? candidate.desc_html
    : kept.desc_html;
  const richerText = String(candidate.desc_text || '').length > String(kept.desc_text || '').length
    ? candidate.desc_text
    : kept.desc_text;

  return {
    ...kept,
    ebayItemId: kept.ebayItemId || candidate.ebayItemId || '',
    images,
    tags,
    desc_html: richerDescription || kept.desc_html,
    desc_text: richerText || kept.desc_text,
    sku: kept.sku || candidate.sku || '',
    grams: kept.grams || candidate.grams || 0,
    available: Boolean(kept.available || candidate.available),
  };
}

export function dedupeCatalogProducts(products = []) {
  const byKey = new Map();
  const order = [];

  for (const product of products) {
    const key = dedupeKey(product);
    if (!byKey.has(key)) {
      byKey.set(key, product);
      order.push(key);
      continue;
    }
    byKey.set(key, mergeDuplicateProduct(byKey.get(key), product));
  }

  return order.map((key) => byKey.get(key));
}

function categoryMeta(type) {
  const key = normalizeKey(type);
  if (!key || key === 'ALL PRODUCTS' || key === 'ALL') {
    return { label: 'All Products', slug: 'all' };
  }
  return CATEGORY_LOOKUP.get(key) || {
    label: String(type || 'All Products').trim() || 'All Products',
    slug: slugify(type || 'all-products'),
  };
}

function categoryHref(type) {
  const meta = categoryMeta(type);
  return `${meta.slug}.html`;
}

function uniqueCategories(products = []) {
  const map = new Map();
  for (const product of products) {
    const meta = categoryMeta(product.type);
    if (!map.has(meta.slug)) {
      map.set(meta.slug, { ...meta, count: 0 });
    }
    map.get(meta.slug).count += 1;
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

function normalizeAssetPath(url) {
  if (!url) return PLACEHOLDER_IMAGE;
  const text = String(url);
  if (/^(https?:|data:|\/\/)/i.test(text)) return text;
  if (text.startsWith('../') || text.startsWith('./')) return text;
  if (text.startsWith('assets/')) return `../${text}`;
  return text;
}

function rewriteDescHtml(html) {
  return String(html || '')
    .replace(/(src|href)=["']assets\//g, '$1="../assets/')
    .replace(/(src|href)=["']\.\/assets\//g, '$1="../assets/')
    .replace(/(src|href)=["']\.\.\/assets\//g, '$1="../assets/');
}

const LABEL_KO = new Map([
  ['All Products', '전체 상품'],
  ['Brake Pads', '브레이크 패드'],
  ['Big Brake Kits', '빅브레이크 킷'],
  ['Heavy-Duty Durability', '헤비듀티 내구 부품'],
  ['Lift Coilover Suspension Kit', '리프트 코일오버 서스펜션 킷'],
  ['Lowering Springs', '로워링 스프링'],
  ['Rear Sway Bar', '리어 스웨이바'],
  ['Strut Tower Bars', '스트럿 타워 바'],
  ['Brake Calipers & Brackets', '브레이크 캘리퍼 및 브래킷'],
  ['Exhaust System Kits', '배기 시스템 키트'],
  ['Shocks, Struts & Assemblies', '쇼크·스트럿 및 어셈블리'],
  ['Body Moldings & Trims', '차체 몰딩 및 장식'],
  ['Leaf & Coil Springs', '판스프링 및 코일스프링'],
  ['Shock & Strut Mounts', '쇼크·스트럿 마운트'],
  ['Sway Bars, Links & Bushings', '스웨이바·링크·부싱'],
  ['Other', '기타'],
  ['Manifolds & Headers', '매니폴드 및 헤더'],
  ['Exhaust Pipes & Tips', '배기 파이프 및 팁'],
  ['Other Brake Parts', '기타 브레이크 부품'],
  ['Fuel Doors & Components', '연료 도어 및 부품'],
  ['Other Exterior Parts & Accessories', '기타 외장 부품 및 액세서리'],
  ['ECUs & Computer Modules', 'ECU 및 컴퓨터 모듈'],
  ['Door Handles', '도어 핸들'],
  ['Trim', '트림'],
]);

const TAG_KO = new Map([
  ['New', '신상품'],
  ['US', '미국 재고'],
  ['KR', '한국 재고'],
  ['Calipers & Brackets', '캘리퍼 및 브래킷'],
  ['Exhaust System Kits', '배기 시스템 키트'],
  ['Shocks, Struts & Assemblies', '쇼크·스트럿 및 어셈블리'],
  ['Brake Pads', '브레이크 패드'],
  ['Body Moldings & Trims', '차체 몰딩 및 장식'],
  ['Leaf & Coil Springs', '판스프링 및 코일스프링'],
  ['Brake Disc Rotors', '브레이크 디스크 로터'],
  ['Lift Kits & Parts', '리프트 킷 및 부품'],
  ['Shock & Strut Mounts', '쇼크·스트럿 마운트'],
  ['Sway Bars, Links & Bushings', '스웨이바·링크·부싱'],
  ['Other', '기타'],
  ['Manifolds & Headers', '매니폴드 및 헤더'],
  ['Exhaust Pipes & Tips', '배기 파이프 및 팁'],
  ['Other Brake Parts', '기타 브레이크 부품'],
  ['Lower Kits & Parts', '로워 킷 및 부품'],
  ['Fuel Doors & Components', '연료 도어 및 부품'],
  ['Other Exterior Parts & Accessories', '기타 외장 부품 및 액세서리'],
  ['ECUs & Computer Modules', 'ECU 및 컴퓨터 모듈'],
  ['Coilovers', '코일오버'],
  ['Door Handles', '도어 핸들'],
  ['Trim', '트림'],
  ['Switches & Controls', '스위치 및 컨트롤'],
  ['Shift Knobs', '기어 노브'],
  ['Brake Hoses, Lines & Fittings', '브레이크 호스 및 라인'],
]);

function tagHtml(tag) {
  return bi(TAG_KO.get(tag) || tag, tag);
}

function labelKo(label) {
  return LABEL_KO.get(label) || label;
}

// Korean and English text side by side; CSS shows the one for the active language.
function bi(ko, en) {
  return `<span class="bi-en">${escapeHtml(en)}</span><span class="bi-ko">${escapeHtml(ko)}</span>`;
}

// Attribute pair: the English value is the default, the Korean one is swapped in by site.js.
function biAttr(name, ko, en) {
  return `${name}="${escapeAttr(en)}" data-ko-${name}="${escapeAttr(ko)}"`;
}

function productTitleKo(product) {
  // Keep the legacy eBay item page translated even when its PostgreSQL
  // snapshot predates the titleKo catalog field.
  if (String(product.id || product.ebayItemId || product.handle) === '126696852203') {
    return '전륜 8피스톤 캘리퍼용 브레이크 패드 [STOLZ BRAKE]';
  }
  return product.titleKo || product.title;
}

function productTitleHtml(product) {
  return bi(productTitleKo(product), product.title);
}

function categoryLabelHtml(label) {
  return bi(labelKo(label), label);
}

// The eBay vendor field often holds a product description rather than a brand.
// Known brands are shown as-is; anything else is shown as the store name.
const KNOWN_BRANDS = /^(JUN B\.L|JUNBL|JUN\.BL|LUXON|BRILLANTE|STOLZ|STORM|BRENTHON|HSD|HARDRON ZR|MAINTEC|HAGEN|BIGFOOT|KDM|SANGSIN|MANDO|SWITZER)/i;

function displayVendor(product) {
  const vendor = String(product.vendor || '').trim();
  return vendor && KNOWN_BRANDS.test(vendor) && vendor.length <= 24 ? vendor : 'PATZCOM';
}

function buildCategoryLabel(product) {
  const meta = categoryMeta(product.type);
  const href = categoryHref(product.type);
  return `<a href="../collections/${href}">${categoryLabelHtml(meta.label)}</a>`;
}

function buildCategoryMenu(categories = []) {
  const items = [{ label: 'All Products', slug: 'all' }, ...categories.filter((category) => category.slug !== 'all')];
  return items.map((category) => `<a href="../collections/${category.slug}.html">${categoryLabelHtml(category.label)}${category.count ? ` <span class="count">(${category.count})</span>` : ''}</a>`).join('');
}

function buildCategoryFooterItems(categories = []) {
  const items = [{ label: 'All Products', slug: 'all' }, ...categories.filter((category) => category.slug !== 'all')];
  return items.map((category) => `<li><a href="../collections/${category.slug}.html">${categoryLabelHtml(category.label)}</a></li>`).join('');
}

function buildRelatedProducts(product, products) {
  const targetCategory = categoryMeta(product.type).slug;
  const related = products
    .filter((item) => item.handle !== product.handle && categoryMeta(item.type).slug === targetCategory)
    .slice(0, 4);

  if (!related.length) return '';

  return `
    <section class="sec">
      <div class="wrap">
        <div class="sec-h"><h2>${bi('함께 보면 좋은 상품', 'You may also like')}</h2></div>
        <div class="grid">
          ${related.map((item) => `
            <a class="card" href="../products/${encodeURIComponent(item.handle)}.html">
              <div class="card-img"><img loading="lazy" src="${normalizeAssetPath(item.images?.[0])}" ${biAttr('alt', productTitleKo(item), item.title)}></div>
              <div class="card-b">
                <div class="vendor">${escapeHtml(displayVendor(item))}</div>
                <h3>${productTitleHtml(item)}</h3>
                <div class="price">${money(item.price)}${item.compare ? ` <span class="was">${money(item.compare)}</span>` : ''}</div>
              </div>
            </a>
          `).join('')}
        </div>
      </div>
    </section>
  `;
}

function buildTrustBadges() {
  return `
    <div class="trust-row" aria-label="Purchase benefits">
      <span>PayPal first</span>
      <span>Stripe cards ready</span>
      <span>FedEx shipping</span>
      <span>30-day returns</span>
    </div>
  `;
}

function buildFitmentCard(product) {
  const titleKo = productTitleKo(product);
  return `
    <div class="fit-card fit-card--hero">
      <div class="fit-icon">VIN</div>
      <div>
        <div class="fit-title">${bi('결제 전 차량 호환성을 확인하세요', 'Check compatibility before checkout')}</div>
        <div class="fit-sub">${bi(titleKo, product.title)}</div>
      </div>
    </div>
    <div class="fit-grid">
      <input type="text" ${biAttr('placeholder', '연식', 'Year')}>
      <input type="text" ${biAttr('placeholder', '제조사', 'Make')}>
      <input type="text" ${biAttr('placeholder', '모델', 'Model')}>
      <input type="text" ${biAttr('placeholder', '트림', 'Trim')}>
      <input type="text" ${biAttr('placeholder', '엔진', 'Engine')}>
      <button type="button" class="fit-btn">${bi('차량 추가', 'Add vehicle')}</button>
    </div>
  `;
}

function buildPaymentPanel() {
  // U.S. buyers see Payverse only. The NICEPAY row appears only on the Korean storefront.
  return `
    <div class="pay-panel">
      <div class="pay-title">${bi('결제 수단', 'Payment options')}</div>
      <div class="pay-row"><span>Payverse</span><strong>${bi('기본 결제', 'Primary checkout')}</strong></div>
      <div class="pay-row pay-kr"><span>${bi('나이스페이 (국내)', 'NICEPAY (Korea)')}</span><strong>${bi('한국어 페이지 결제', 'Korean checkout')}</strong></div>
      <div class="pay-row"><span>${bi('구매자 보호', 'Buyer protection')}</span><strong>${bi('안전 결제', 'Secure checkout')}</strong></div>
    </div>
  `;
}

function buildPolicyPanel() {
  return `
    <div class="policy-box">
      <div class="policy-title">${bi('배송, 반품 및 구매 안내', 'Shipping, returns and buyer notes')}</div>
      <div class="policy-copy">
        ${bi(
          '무료 FedEx 국제 우선 배송. 명확한 반품 안내와 주문 전 차량 호환 문의를 지원합니다.',
          'Free FedEx International Priority shipping, clear return guidance, and support for fitment questions before you place an order.',
        )}
      </div>
    </div>
  `;
}

function buildProductHero(product) {
  const images = Array.isArray(product.images) ? product.images.filter(Boolean) : [];
  const mainImage = normalizeAssetPath(images[0]);
  const thumbs = (images.length ? images : [PLACEHOLDER_IMAGE]).slice(0, 10);
  const importedQuantity = Number(product.desc_html?.match(/Available quantity:<\/strong>\s*(\d+)/i)?.[1]);
  const quantity = Number.isInteger(product.quantity) ? product.quantity : importedQuantity;
  let stockText;
  if (!product.available) {
    stockText = bi('현재 구매 불가', 'Currently unavailable');
  } else if (Number.isInteger(quantity) && quantity >= 70) {
    stockText = bi('✔ 70개 이상 재고 - 바로 발송 가능', '✔ 70+ available - ready to ship');
  } else if (Number.isInteger(quantity)) {
    stockText = bi(`✔ ${quantity}개 재고 있음 - 바로 배송 가능`, `✔ ${quantity} available - ready to ship`);
  } else {
    stockText = bi('✔ 재고 있음 - 바로 배송 가능', '✔ In stock - ready to ship');
  }
  const meta = categoryMeta(product.type);
  const categoryLabel = meta.label;
  const tags = [...new Set([...(Array.isArray(product.tags) ? product.tags : []), 'KR'])];
  const vendor = escapeHtml(displayVendor(product));

  return `
    <div class="wrap detail-banner">
      <h1>${productTitleHtml(product)}</h1>
      <p>${vendor} · ${categoryLabelHtml(categoryLabel)} · ${bi(`PATZCOM 상품 상세 페이지`, 'PATZCOM marketplace detail page')}</p>
    </div>
    <div class="wrap crumbs">
      <a href="../index.html">${bi('홈', 'Home')}</a> / ${buildCategoryLabel(product)} / ${productTitleHtml(product)}
    </div>
    <section class="pdp wrap">
      <div class="gal">
        <div class="mainimg">
          <img id="mainimg" src="${mainImage}" ${biAttr('alt', productTitleKo(product), product.title)}>
        </div>
        <div class="thumbs">
          ${thumbs.map((src, index) => `<img class="thumb${index === 0 ? ' on' : ''}" src="${normalizeAssetPath(src)}" alt="" onclick="setMain(this)">`).join('')}
        </div>
      </div>
      <div class="buy">
        <div class="vendor">${vendor}</div>
        <h1>${productTitleHtml(product)}</h1>
        <div class="store-line">
          <div class="store-mark">P</div>
          <div>
            <strong>PATZCOM</strong>
            <div class="store-note">${bi(`100% 긍정 평가 · ${vendor} 부품 · 판매자 문의`, `100% positive · ${vendor} parts · message seller`)}</div>
          </div>
        </div>
        <div class="price big">${money(product.price)}${product.compare ? ` <span class="was">${money(product.compare)}</span>` : ''}</div>
        <div class="tax-note">${bi('세금이 부과될 수 있습니다. 최종 결제 금액은 결제 단계에서 표시됩니다.', 'Taxes may apply. Final total is shown at checkout.')}</div>
        <div class="stock">${stockText}</div>
        <div class="shipline">${bi('배송비는 별도입니다 · 국내 배송 우선 · 구매자 위치에 따라 옵션이 달라질 수 있습니다', 'Shipping shown separately · Domestic delivery prioritized · Buyer location may affect options')}</div>
        ${buildFitmentCard(product)}
        <div class="qtyrow"><label>${bi('수량', 'Qty')}</label><input id="qty" type="number" value="1" min="1"${Number.isInteger(quantity) ? ` max="${quantity}"` : ''}></div>
        <button class="btn add" onclick="addToCart('${escapeAttr(product.id)}')">${bi('바로 구매', 'Buy it now')}</button>
        <a class="btn ghost" href="../cart.html" onclick="addToCart('${escapeAttr(product.id)}')">${bi('장바구니 담기', 'Add to cart')}</a>
        ${buildTrustBadges()}
        ${buildPaymentPanel()}
        ${buildPolicyPanel()}
        <ul class="meta">
          <li>${bi('판매사', 'Vendor')}: ${vendor}</li>
          <li>${bi('분류', 'Type')}: ${categoryLabelHtml(categoryLabel)}</li>
          <li>${bi('무게', 'Weight')}: ${escapeHtml(product.grams ? `${Number(product.grams).toLocaleString('en-US')} g` : '—')}</li>
          <li>${bi('상품번호', 'SKU')}: ${escapeHtml(product.sku || product.id || '—')}</li>
        </ul>
        ${tags.length ? `<div class="tags">${tags.map((tag) => `<span class="tag">${tagHtml(tag)}</span>`).join('')}</div>` : ''}
      </div>
    </section>
  `;
}

// Product details come from structured listing fields only. The imported
// descriptions were the same import template, so nothing is lost by generating
// this list in both languages.
function buildDetailSections(product) {
  const quantityMatch = product.desc_html?.match(/Available quantity:<\/strong>\s*(\d+)/i);
  const quantity = Number.isInteger(product.quantity) ? product.quantity : Number(quantityMatch?.[1]);
  const rows = [
    `<li>${bi('판매사', 'Seller')}: ${escapeHtml(displayVendor(product))}</li>`,
    `<li>${bi('카테고리', 'Category')}: ${categoryLabelHtml(categoryMeta(product.type).label)}</li>`,
    product.ebayItemId ? `<li>${bi('상품번호', 'Item number')}: ${escapeHtml(product.ebayItemId)}</li>` : '',
    Number.isInteger(quantity) ? `<li>${bi('구매 가능 수량', 'Available quantity')}: ${quantity}</li>` : '',
  ].filter(Boolean).join('');
  return `
    <section class="sec">
      <div class="wrap desc">
        <h2>${bi('상품 정보', 'Product details')}</h2>
        <ul class="spec-list">${rows}</ul>
      </div>
    </section>
    <section class="sec">
      <div class="wrap">
        ${buildFitmentNote(product)}
      </div>
    </section>
    <div class="wrap qa-mount" data-mode="product" data-product="${escapeAttr(product.handle)}" data-category="${escapeAttr(product.type || '')}"></div>
  `;
}

function buildFitmentNote(product) {
  return `
    <div class="market-summary-grid">
      <article class="market-summary-card">
        <p class="eyebrow">${bi('차량 호환성', 'Vehicle fitment')}</p>
        <h3>${productTitleHtml(product)}</h3>
        <p class="muted">${bi('결제 전에 연식, 제조사, 모델, 트림, 엔진을 입력해 호환성을 확인하세요.', 'Use the compatibility box to confirm year, make, model, trim and engine before checkout.')}</p>
      </article>
    </div>
  `;
}

function buildHeader(categories = []) {
  return `
    <header class="hdr">
      <div class="wrap">
        <a class="logo" href="../index.html"><em>PATZCOM</em></a>
        <nav class="mainnav">
          <a href="../index.html">${bi('홈', 'Home')}</a>
          <div class="drop">
            <a href="../collections/all.html">${bi('카테고리', 'Categories')} ▾</a>
            <div class="dropmenu">
              ${buildCategoryMenu(categories)}
            </div>
          </div>
          <a href="../about.html">${bi('회사 소개', 'About Us')}</a>
          <a href="../contact.html">${bi('문의하기', 'Contact Us')}</a>
        </nav>
        <div class="hdr-r">
          <input id="q" class="search" type="search" ${biAttr('placeholder', '상품을 검색하세요', 'Search parts...')}>
          <a class="cartbtn" href="../cart.html">${bi('장바구니', 'Cart')} <span id="cartcount">0</span></a>
        </div>
      </div>
      <div id="results" class="results"></div>
    </header>
  `;
}

function buildFooter(categories = []) {
  return `
    <footer class="ftr">
      <div class="wrap ftr-grid">
        <div>
          <div class="logo">PATZCOM</div>
          <p>${bi('프리미엄 자동차 부품과 퍼포먼스 업그레이드를 위한 믿을 수 있는 공간입니다.', 'Your trusted source for premium automotive parts and performance upgrades.')}</p>
          <p class="pay">${bi('결제: 나이스페이 · Payverse', 'Checkout: Payverse (U.S.) · NICEPAY + Payverse (Korea)')}</p>
        </div>
        <div>
          <h4>${bi('카테고리', 'Categories')}</h4>
          <ul>
            ${buildCategoryFooterItems(categories)}
          </ul>
        </div>
        <div>
          <h4>${bi('안내', 'Info')}</h4>
          <ul>
            <li><a href="../about.html">${bi('회사 소개', 'About Us')}</a></li>
            <li><a href="../contact.html">${bi('문의하기', 'Contact Us')}</a></li>
            <li><a href="../policies.html">${bi('개인정보처리방침', 'Privacy Policy')}</a></li>
            <li><a href="../policies.html#shipping">${bi('배송 및 반품', 'Shipping &amp; Returns')}</a></li>
          </ul>
        </div>
        <div>
          <h4>${bi('문의', 'Contact Us')}</h4>
          <ul>
            <li>sales@patzcom.com</li>
            <li>${bi('평일 09:00–18:00 (미 동부시간)', 'Mon–Fri 09:00–18:00 (ET)')}</li>
          </ul>
        </div>
      </div>
      <div class="wrap copy">© 2026 patzcom.com. All rights reserved.</div>
    </footer>
  `;
}

export function buildProductPage(product, products = []) {
  const related = buildRelatedProducts(product, products);
  const categories = uniqueCategories(products);
  const titleKo = productTitleKo(product);
  return `<!DOCTYPE html>
<html lang="en" data-title-ko="${escapeAttr(`${titleKo} | patzcom`)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(product.title)} | patzcom</title>
<meta name="description" content="${escapeAttr(String(product.desc_text || product.title).slice(0, 160))}">
<link rel="stylesheet" href="../assets/site.css">
<script defer src="../assets/config.js"></script>
<script defer src="../assets/site.js"></script>
<script>window.ROOT="../";</script>
</head>
<body class="detail-white-page" data-bilingual="1" data-product="${escapeAttr(product.handle)}" data-category="${escapeAttr(product.type || '')}">
${buildHeader(categories)}
${buildProductHero(product)}
${buildDetailSections(product)}
${related}
${buildFooter(categories)}
</body>
</html>
`;
}

export async function rewriteProductPages(products) {
  await mkdir(productsDir, { recursive: true });
  for (const product of products) {
    const filePath = path.join(productsDir, `${product.handle}.html`);
    await writeFile(filePath, buildProductPage(product, products), 'utf8');
  }
}

async function rewriteProductAliasPages(products) {
  const byHandle = new Map(products.map((product) => [product.handle, product]));
  await Promise.all([...PRODUCT_PAGE_ALIASES.entries()].flatMap(([alias, targetHandle]) => {
    const target = byHandle.get(targetHandle);
    if (!target) return [];
    const aliasProduct = { ...target, handle: alias };
    const filePath = path.join(productsDir, `${alias}.html`);
    return [writeFile(filePath, buildProductPage(aliasProduct, products), 'utf8')];
  }));
}

function buildCollectionCard(product) {
  const meta = categoryMeta(product.type);
  return `
    <a class="card" href="../products/${encodeURIComponent(product.handle)}.html">
      <div class="card-img">
        ${product.compare ? `<span class="badge">${bi('세일', 'SALE')}</span>` : ''}
        <img loading="lazy" src="${normalizeAssetPath(product.images?.[0])}" ${biAttr('alt', productTitleKo(product), product.title)}>
      </div>
      <div class="card-b">
        <div class="vendor">${escapeHtml(displayVendor(product))}</div>
        <h3>${productTitleHtml(product)}</h3>
        <div class="price">${money(product.price)}${product.compare ? ` <span class="was">${money(product.compare)}</span>` : ''}</div>
        <div class="collection-meta">${categoryLabelHtml(meta.label)}</div>
      </div>
    </a>
  `;
}

function buildCollectionPage({ label, slug, products, allProducts }) {
  const categories = uniqueCategories(allProducts);
  const bodyClass = 'collection-white-body';
  const totalCount = products.length;
  const heroEn = slug === 'all'
    ? 'Browse the complete PATZCOM catalog with a white marketplace layout, strong product cards, and compatibility-first details.'
    : `Browse all PATZCOM listings in ${label}.`;
  const heroKo = slug === 'all'
    ? 'PATZCOM 전체 상품을 둘러보세요. 제품 카드와 차량 호환성 정보를 한눈에 확인할 수 있습니다.'
    : `PATZCOM의 ${labelKo(label)} 상품을 모두 둘러보세요.`;

  return `<!DOCTYPE html>
<html lang="en" data-title-ko="${escapeAttr(`${labelKo(label)} | patzcom`)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(label)} | patzcom</title>
<meta name="description" content="${escapeAttr(heroEn)}">
<link rel="stylesheet" href="../assets/site.css">
<script defer src="../assets/config.js"></script>
<script defer src="../assets/site.js"></script>
<script>window.ROOT="../";</script>
</head>
<body class="${bodyClass}" data-bilingual="1" data-collection="${escapeAttr(slug)}">
${buildHeader(categories)}
<section class="sec">
  <div class="wrap crumbs">
    <a href="../index.html">${bi('홈', 'Home')}</a> / <a href="../collections/all.html">${bi('전체 상품', 'All Products')}</a> / ${categoryLabelHtml(label)}
  </div>
</section>
<section class="sec">
  <div class="wrap">
    <div class="sec-h">
      <h2>${categoryLabelHtml(label)}</h2>
      <span class="count">${bi(`상품 ${totalCount.toLocaleString('ko-KR')}개`, `${totalCount.toLocaleString('en-US')} products`)}</span>
    </div>
    <div class="collection-hero-box">
      <p class="collection-hero-kicker">${bi('PATZCOM 마켓플레이스 컬렉션', 'PATZCOM marketplace collection')}</p>
      <h1>${categoryLabelHtml(label)}</h1>
      <p>${bi(heroKo, heroEn)}</p>
    </div>
    <div class="grid">
      ${products.map((product) => buildCollectionCard(product)).join('')}
    </div>
  </div>
</section>
<div class="wrap qa-mount" data-mode="category" data-category="${escapeAttr(products[0]?.type || '')}"></div>
${buildFooter(categories)}
</body>
</html>
`;
}

async function rewriteCollectionPages(products) {
  const categories = uniqueCategories(products);
  const pages = [
    {
      label: 'All Products',
      slug: 'all',
      products,
    },
    ...categories.filter((category) => category.slug !== 'all').map((category) => ({
      label: category.label,
      slug: category.slug,
      products: products.filter((product) => categoryMeta(product.type).slug === category.slug),
    })),
  ];

  // Keep the storefront's familiar shortcuts while sourcing every card from
  // the current US catalog. Old localized collection files otherwise leave
  // links to listings that were intentionally removed from PATZCOM.
  const compatibilityPages = [
    {
      label: 'Big Brake Kits',
      slug: 'big-brake-kit',
      products: products.filter((product) => categoryMeta(product.type).slug === 'brake-calipers-brackets'),
    },
    {
      label: 'Heavy-Duty Durability',
      slug: 'heavy-duty-durability',
      products: products.filter((product) => /lift|spring|shock|strut|sway/i.test(`${product.title} ${product.type}`)),
    },
    {
      label: 'Rear Sway Bar',
      slug: 'rear-anti-roll-bar',
      products: products.filter((product) => categoryMeta(product.type).slug === 'sway-bars-links-bushings'),
    },
    {
      label: 'Strut Tower Bars',
      slug: 'strut-tower-bar-under-bars',
      products: products.filter((product) => /strut tower|under bar|chassis brace/i.test(`${product.title} ${product.type}`)),
    },
  ];
  const pagesBySlug = new Map(pages.map((page) => [page.slug, page]));
  for (const page of compatibilityPages) {
    if (page.products.length && !pagesBySlug.has(page.slug)) {
      pages.push(page);
      pagesBySlug.set(page.slug, page);
    }
  }

  await Promise.all(pages.map((page) => {
    const filePath = path.join(siteRoot, 'collections', `${page.slug}.html`);
    return writeFile(filePath, buildCollectionPage({ ...page, allProducts: products }), 'utf8');
  }));

  await removeStaleHtmlFiles(
    path.join(siteRoot, 'collections'),
    new Set(pages.map((page) => `${page.slug}.html`)),
  );
}

function coerceImages(item) {
  const raw = item.images
    ?? item.imageUrls
    ?? item.additionalImageUrls
    ?? item.image
    ?? item.image?.imageUrl
    ?? item.gallery
    ?? item.media?.images
    ?? item.thumbnailImages
    ?? item.pictureURLLarge
    ?? item.pictureURLMedium
    ?? item.pictureURL
    ?? item.galleryUrl
    ?? [];
  if (Array.isArray(raw)) return raw.flatMap((value) => {
    if (!value) return [];
    if (typeof value === 'string') return [value];
    if (typeof value === 'object') return [
      value.url || value.src || value.imageUrl || value.link || value.image || value.thumbnailUrl || ''
    ].filter(Boolean);
    return [];
  });
  if (typeof raw === 'string') return [raw];
  if (raw && typeof raw === 'object') {
    return [raw.url || raw.src || raw.imageUrl || raw.link || raw.image || raw.thumbnailUrl || ''].filter(Boolean);
  }
  return [];
}

function coerceNumber(value) {
  const raw = value && typeof value === 'object'
    ? (value.value ?? value.amount ?? value.currentValue ?? value.listingPrice ?? value.price ?? value.minPrice ?? value.maxPrice ?? value.convertedValue ?? value._value ?? 0)
    : value;
  const num = Number(raw);
  return Number.isFinite(num) ? num : 0;
}

function coerceTags(item) {
  const raw = item.tags ?? item.tag ?? item.keywords ?? [];
  if (Array.isArray(raw)) return raw.map((value) => String(value).trim()).filter(Boolean);
  if (typeof raw === 'string') return raw.split(/[;,|]/).map((value) => value.trim()).filter(Boolean);
  return [];
}

function uniqueHandle(base, used) {
  let handle = base || 'product';
  let counter = 2;
  while (used.has(handle)) {
    handle = `${base || 'product'}-${counter++}`;
  }
  used.add(handle);
  return handle;
}

function normalizeSingleProduct(item, index, usedHandles) {
  if (!item || typeof item !== 'object') return null;
  const title = String(item.title || item.name || item.itemTitle || `Imported Product ${index + 1}`).trim();
  const handle = uniqueHandle(
    String(item.handle || item.slug || item.urlKey || slugify(title)).trim().replace(/\.html?$/i, ''),
    usedHandles,
  );
  const id = String(item.id || item.itemId || item.sku || handle);
  const ebayItemId = String(
    item.ebayItemId
      || item.itemId
      || item.itemID
      || (/^\d{9,14}$/.test(id) ? id : '')
  ).trim();
  const images = coerceImages(item).map(normalizeAssetPath);
  const typeSource = item.type
    || item.category
    || item.primaryCategory?.categoryName
    || item.primaryCategory?.categoryPath
    || item.categoryName
    || item.storeCategory
    || item.productType
    || 'All Products';
  return {
    id,
    ebayItemId,
    title,
    titleKo: String(item.titleKo || item.title_ko || '').trim(),
    handle,
    vendor: String(item.vendor || item.brand || item.seller || item.storeName || 'PATZCOM').trim(),
    type: String(typeSource).trim(),
    tags: coerceTags(item),
    price: coerceNumber(item.price ?? item.currentPrice ?? item.salePrice ?? item.priceValue ?? item.pricing?.currentPrice),
    compare: coerceNumber(item.compare ?? item.compareAt ?? item.listPrice ?? item.pricing?.listPrice ?? 0) || null,
    available: Boolean(item.available ?? item.inStock ?? item.inventoryAvailable ?? true),
    grams: coerceNumber(item.grams ?? item.weight ?? item.shippingWeight ?? 0),
    sku: String(item.sku || item.sellerSku || '').trim(),
    currency: String(item.currency || item.priceCurrency || '').trim(),
    listingSite: String(item.listingSite || item.site || '').trim(),
    ebaySource: String(item.ebaySource || item.source || '').trim(),
    desc_text: String(item.desc_text || item.shortDescription || item.subtitle || title).trim(),
    desc_html: String(item.desc_html || item.descriptionHtml || item.description || '').trim(),
    images,
  };
}

export function normalizeCatalogPayload(payload) {
  const rawItems = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.items)
      ? payload.items
      : Array.isArray(payload?.itemSummaries)
        ? payload.itemSummaries
      : Array.isArray(payload?.products)
        ? payload.products
      : Array.isArray(payload?.listings)
        ? payload.listings
          : Array.isArray(payload?.ItemArray?.Item)
            ? payload.ItemArray.Item
            : Array.isArray(payload?.searchResult?.item)
              ? payload.searchResult.item
              : Array.isArray(payload?.searchResult?.items)
                ? payload.searchResult.items
                : Array.isArray(payload?.items?.item)
                  ? payload.items.item
          : [];
  const usedHandles = new Set();
  const dedupe = new Set();
  const products = rawItems
    .map((item, index) => normalizeSingleProduct(item, index, usedHandles))
    .filter(Boolean)
    .filter((item) => {
      const fingerprint = normalizeKey(item.id || item.handle || `${item.title}|${item.vendor}|${item.type}`);
      if (dedupe.has(fingerprint)) return false;
      dedupe.add(fingerprint);
      return true;
    });
  return dedupeCatalogProducts(products);
}

async function removeStaleHtmlFiles(directory, keepNames) {
  const names = await readdir(directory, { withFileTypes: true });
  await Promise.all(names
    .filter((entry) => entry.isFile() && entry.name.endsWith('.html') && !keepNames.has(entry.name))
    .map((entry) => unlink(path.join(directory, entry.name))));
}

export async function saveCatalogSnapshot(products, { deduplicate = true } = {}) {
  const dedupedProducts = deduplicate ? dedupeCatalogProducts(products) : products;
  await mkdir(path.dirname(productsJsonPath), { recursive: true });
  await writeFile(productsJsonPath, JSON.stringify(dedupedProducts, null, 2), 'utf8');
  await rewriteProductPages(dedupedProducts);
  await rewriteProductAliasPages(dedupedProducts);
  await removeStaleHtmlFiles(
    productsDir,
    new Set([
      ...dedupedProducts.map((product) => `${product.handle}.html`),
      ...[...PRODUCT_PAGE_ALIASES.keys()].map((alias) => `${alias}.html`),
    ]),
  );
  await rewriteCollectionPages(dedupedProducts);
  return dedupedProducts;
}
