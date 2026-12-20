/* PATZCOM admin: always Korean, regardless of the storefront language. */
(function () {
  'use strict';
  var DICT = {"PATZCOM Seller Hub":"PATZCOM 판매자 관리","Hi,":"안녕하세요,","seller":"판매자님","Create / edit products":"상품 등록 / 수정","Help & contact":"도움말 및 문의","Selling":"판매","My eBay":"내 eBay","Seller Hub":"판매자 관리","Category":"카테고리","Search":"검색","Storefront":"온라인 쇼핑몰","Connect account":"계정 연결","Refresh token":"리프레시 토큰","Log out":"로그아웃","Overview":"개요","Orders":"주문","Listings":"상품 목록","Marketing":"마케팅","Advertising":"광고","Store":"스토어","More":"더보기","100% positive feedback style storefront":"긍정 평가 100% 스타일 스토어","Direct checkout":"직접 결제","PayPal first":"PayPal 우선","Inventory":"재고","Active":"판매 중","Inactive":"판매 중지","Drafts":"임시 저장","Create listing":"상품 등록","Messages":"메시지","Returns":"반품","Payments":"결제","Reports":"보고서","Seller tools":"판매자 도구","API tools":"API 도구","Selling preferences":"판매 설정","Categories":"카테고리","All Products":"전체 상품","Brake Pads":"브레이크 패드","Big Brake Kits":"빅 브레이크 킷","Heavy-Duty Durability":"고내구성","Lift Coilover Suspension Kit":"리프트 코일오버 서스펜션 킷","Lowering Springs":"로워링 스프링","Rear Sway Bar":"리어 스웨이바","Strut Tower Bars":"스트럿 타워바","Quick status":"빠른 상태","Checking session...":"세션 확인 중...","Admin authentication":"관리자 인증","Marketplace readiness":"마켓플레이스 준비 상태","Seller operations":"판매자 운영","seller operations preview":"판매자 운영 미리보기","SELLER OPERATIONS PREVIEW":"판매자 운영 미리보기","PATZCOM Admin Hub":"PATZCOM 관리자 허브","A protected marketplace control room for product curation, buyer support, shipping updates, payout reporting, and eBay API-connected workflows.":"상품 관리, 구매자 지원, 배송 업데이트, 정산 보고, eBay API 연동 업무를 위한 보호된 마켓플레이스 관제실입니다.","US listings only":"미국 판매 상품만","Catalog management":"카탈로그 관리","Order and shipping desk":"주문 및 배송 데스크","PayPal-first checkout":"PayPal 우선 결제","Loading marketplace snapshot...":"마켓플레이스 현황을 불러오는 중...","Catalog products":"카탈로그 상품","In stock":"재고 있음","Brands":"브랜드","Manage active listings (":"판매 중 상품 관리 (","Seller Hub style workspace for inventory, offers, and listing performance on PATZCOM.":"PATZCOM의 재고, 제안, 상품 성과를 관리하는 판매자 관리 작업 공간입니다.","Messages (0)":"메시지 (0)","Adjust ad rates to scale your reach":"광고 단가를 조정해 노출을 늘리세요","Help your listings get more impressions by increasing campaign visibility.":"캠페인 노출을 높여 상품이 더 많이 노출되도록 도와드립니다.","Adjust now":"지금 조정","Drive more sales with a campaign built for you":"맞춤 캠페인으로 매출을 늘리세요","Promote listings with priority merchandising and buyer-ready discovery placement.":"우선 진열과 구매자 탐색 영역 배치로 상품을 홍보하세요.","Try it now":"지금 시작","All filters (1)":"모든 필터 (1)","Clear all":"모두 지우기","Results:":"결과:","Total catalog value:":"카탈로그 총 가치:","Listings:":"상품 수:","Customize table":"표 설정","Download":"다운로드","Upload":"업로드","Edit":"수정","Sell similar":"비슷한 상품 등록","Actions":"작업","Sell it faster":"더 빨리 판매하기","Listing":"상품","Status":"상태","Price":"가격","Performance":"성과","Loading active listings...":"판매 중 상품을 불러오는 중...","Marketplace API workflow map":"마켓플레이스 API 업무 흐름도","Official Sell API structure, mapped to PATZCOM operations.":"공식 Sell API 구조를 PATZCOM 운영에 맞게 정리했습니다.","Official workflow":"공식 업무 흐름","API":"API","Purpose":"용도","Loading API map...":"API 흐름도를 불러오는 중...","Live inventory snapshot":"실시간 재고 현황","Products loaded from the PATZCOM catalog feed and filtered in-browser.":"PATZCOM 카탈로그에서 불러온 상품을 브라우저에서 필터링합니다.","Loading products...":"상품을 불러오는 중...","Product":"상품","Vendor":"판매사","Orders and shipping":"주문 및 배송","Paid orders from PATZCOM checkout, with fulfillment status and carrier tracking.":"PATZCOM 결제로 접수된 주문의 처리 상태와 택배 추적 정보입니다.","Refresh orders":"주문 새로고침","Order status":"주문 상태","All orders":"전체 주문","Paid":"결제 완료","Awaiting fulfillment":"발송 대기","Shipped":"발송 완료","Delivered":"배송 완료","On hold":"보류","Packing":"포장 중","Loading orders from PostgreSQL...":"PostgreSQL에서 주문을 불러오는 중...","Order":"주문","Date":"날짜","Items":"상품","Payment":"결제","Total":"합계","Fulfillment":"처리 상태","Tracking":"송장","Update":"업데이트","Loading orders...":"주문을 불러오는 중...","Tracking number":"송장 번호","Save":"저장","Full refund":"전액 환불","Catalog import":"카탈로그 가져오기","Paste an eBay export, a normalized JSON payload, or a GitHub raw JSON URL.":"eBay 내보내기 파일, 정리된 JSON, 또는 GitHub raw JSON 주소를 붙여넣으세요.","Dedupes before rebuild":"재생성 전 중복 제거","Source URL":"원본 주소","Import from URL":"주소에서 가져오기","Import pasted JSON":"붙여넣은 JSON 가져오기","Sync all eBay images":"eBay 이미지 전체 동기화","Ready for JSON import or remote source URL. Duplicate items are collapsed automatically.":"JSON 가져오기 또는 원격 주소 가져오기를 할 수 있습니다. 중복 상품은 자동으로 합쳐집니다.","Image sync order:":"이미지 동기화 순서:","exact eBay item number first, title search only when no trusted media is available. Existing PATZCOM images are preserved when an old listing is unavailable.":"정확한 eBay 상품 번호를 우선 사용하고, 신뢰할 수 있는 이미지가 없을 때만 제목으로 검색합니다. 기존 상품이 없어도 PATZCOM 이미지는 보존됩니다.","Catalog performance":"카탈로그 현황","Current operational status derived from the marketplace snapshot.":"마켓플레이스 현황 기준의 현재 운영 상태입니다.","Metric":"지표","Value":"값","Meaning":"의미","Loading dashboard...":"대시보드를 불러오는 중...","Customer questions from the PATZCOM contact form.":"PATZCOM 문의 양식으로 접수된 고객 문의입니다.","Refresh":"새로고침","Loading messages from PostgreSQL...":"PostgreSQL에서 메시지를 불러오는 중...","From":"보낸 사람","Message":"메시지","Loading messages...":"메시지를 불러오는 중...","Integration status":"연동 상태","Current readiness across eBay, PayPal, and storefront flows.":"eBay, PayPal, 쇼핑몰 결제 흐름의 현재 준비 상태입니다.","Marketplace API":"마켓플레이스 API","Checking readiness...":"준비 상태 확인 중...","eBay API setup":"eBay API 설정","Finish OAuth and API access with the official eBay Developer Program.":"공식 eBay 개발자 프로그램에서 OAuth와 API 접근 설정을 완료하세요.","Developer keys readiness":"개발자 키 준비 상태","Checking App ID / Cert ID...":"App ID / Cert ID 확인 중...","Loading eBay configuration status...":"eBay 설정 상태를 불러오는 중...","Application Keys":"애플리케이션 키","API Reference":"API 레퍼런스","Sandbox / API Explorer":"샌드박스 / API 탐색기","Required values":"필수 값","EBAY_CLIENT_ID = Production App ID":"EBAY_CLIENT_ID = 운영 App ID","EBAY_CLIENT_SECRET = Cert ID / Client Secret":"EBAY_CLIENT_SECRET = Cert ID / Client Secret","EBAY_REDIRECT_URI = OAuth callback URL":"EBAY_REDIRECT_URI = OAuth 콜백 주소","EBAY_SCOPES = consent scopes for seller tools":"EBAY_SCOPES = 판매자 도구 동의 범위","Refresh token stored after consent":"동의 후 리프레시 토큰이 저장됩니다","Browse API app token powers exact item image sync":"Browse API 앱 토큰으로 정확한 상품 이미지를 동기화합니다","When these variables are set, use":"이 변수들을 설정했다면","to complete authorization and store the refresh token.":"을(를) 눌러 인증을 완료하고 리프레시 토큰을 저장하세요.","OAuth control":"OAuth 관리","Connect the account and refresh the token when needed.":"계정을 연결하고 필요할 때 토큰을 새로고침하세요.","Token state loading...":"토큰 상태를 불러오는 중...","Quick links":"바로가기","Fast access to raw feed, JSON, and login preview.":"원본 피드, JSON, 로그인 화면으로 바로 이동합니다.","Product feed":"상품 피드","Admin JSON":"관리자 JSON","Login screen":"로그인 화면","PATZCOM storefront":"PATZCOM 쇼핑몰","Search products, orders, buyers...":"상품, 주문, 구매자 검색...","Search admin data":"관리자 데이터 검색","Dashboard summary":"대시보드 요약","Search by title, SKU, or item number":"제목, SKU, 상품 번호로 검색","Search by title, SKU, or 상품번호":"제목, SKU, 상품 번호로 검색","Item":"상품","Customer":"고객","USD":"USD","Uncategorized":"미분류","Out of stock":"품절","Draft":"임시 저장","Pending image or publish review":"이미지 또는 게시 검토 대기","Marketplace notice":"마켓플레이스 알림","eBay images ready":"eBay 이미지 준비됨","eBay setup needed":"eBay 설정 필요","PayPal ready":"PayPal 준비 완료","PayPal setup pending":"PayPal 설정 대기","Stripe ready":"Stripe 준비 완료","Stripe setup pending":"Stripe 설정 대기","Production App ID":"운영 App ID","Redirect URI approved":"리디렉션 주소 승인","OAuth consent + refresh token":"OAuth 동의 + 리프레시 토큰","Browse API image sync":"Browse API 이미지 동기화","Order data could not be loaded.":"주문 데이터를 불러오지 못했습니다.","Message data could not be loaded.":"메시지 데이터를 불러오지 못했습니다.","No matching products found.":"일치하는 상품이 없습니다.","No active listings found.":"판매 중인 상품이 없습니다.","Loading":"불러오는 중","Checking":"확인 중","Signing in...":"로그인 중...","Login failed.":"로그인에 실패했습니다.","Invalid admin email or password.":"관리자 이메일 또는 비밀번호가 올바르지 않습니다.","Login successful. Redirecting to admin preview...":"로그인되었습니다. 관리자 화면으로 이동합니다...","Unable to process login request.":"로그인 요청을 처리할 수 없습니다.","Unauthorized":"권한이 없습니다","Not found":"찾을 수 없습니다","Paused":"일시 중지","New listing":"신규 등록","New listing saved. Use Activate or Pause to control it.":"신규 상품이 등록되었습니다. 판매 시작 또는 일시 중지를 사용할 수 있습니다.","Live":"판매 중","Selected":"선택됨","Admin Login | patzcom":"관리자 로그인 | patzcom","Home":"홈","About Us":"회사 소개","Contact Us":"문의하기","seller hub style admin access":"판매자 관리 스타일 관리자 접속","Run PATZCOM like an independent marketplace operation.":"PATZCOM을 독립 마켓플레이스처럼 운영하세요.","This admin entry point protects catalog controls, order workflows, shipping updates, payout reporting, and future eBay API-connected operations.":"이 관리자 입구는 카탈로그 관리, 주문 처리, 배송 업데이트, 정산 보고, 향후 eBay API 연동 업무를 보호합니다.","Prepare product, price, and inventory controls for PATZCOM-first selling.":"PATZCOM 우선 판매를 위한 상품, 가격, 재고 관리를 준비합니다.","Centralize buyer updates, fulfillment progress, and support workflows.":"구매자 안내, 발송 진행 상황, 고객 지원 업무를 한곳에서 관리합니다.","PayPal-first operations":"PayPal 우선 운영","Keep direct checkout on patzcom.com while expanding API-connected back-office tools.":"patzcom.com에서 직접 결제를 유지하면서 API 연동 관리 도구를 확장합니다.","Admin Login":"관리자 로그인","Sign in with the assigned administrator account to open the protected PATZCOM operations preview.":"지정된 관리자 계정으로 로그인해 보호된 PATZCOM 운영 화면을 여세요.","Admin email":"관리자 이메일","Password":"비밀번호","Sign in to admin":"관리자 로그인","This login protects the admin preview and admin API routes.":"이 로그인은 관리자 화면과 관리자 API 경로를 보호합니다.","Manage listings | PATZCOM Seller Hub":"상품 관리 | PATZCOM 판매자 관리","Visit store":"쇼핑몰 보기","PATZCOM INVENTORY":"PATZCOM 재고","Manage listings":"상품 관리","Changes apply only to PATZCOM; eBay listings are never modified. With PostgreSQL connected, product records survive redeployments. Uploaded files still require persistent file storage.":"변경 사항은 PATZCOM에만 적용되며 eBay 상품은 수정되지 않습니다. PostgreSQL이 연결되어 있으면 상품 정보가 재배포 후에도 유지됩니다. 업로드한 파일은 별도의 영구 저장소가 필요합니다.","Search listings":"상품 검색","All listings":"전체 상품","Available":"판매 가능","Unavailable":"판매 불가","Reload":"다시 불러오기","Download catalog backup":"카탈로그 백업 다운로드","Select visible":"보이는 항목 선택","0 selected":"0개 선택됨","Activate":"판매 시작","Pause":"일시 중지","Orders & shipping":"주문 및 배송","Loading listings...":"상품을 불러오는 중...","Select":"선택","SKU / Item number":"SKU / 상품 번호","Price (USD)":"가격 (USD)","Quantity":"수량","Edit listing":"상품 수정","Close":"닫기","Title":"제목","SKU":"SKU","Brand":"브랜드","Condition":"상태","New":"새 상품","Used":"중고","Available quantity":"판매 가능 수량","Available for purchase":"구매 가능","Image URLs, one per line":"이미지 주소 (한 줄에 하나)","Upload photos":"사진 업로드","Up to 30 HTTPS image URLs. First image is the cover. Existing local image paths are preserved.":"HTTPS 이미지 주소는 최대 30개까지 가능합니다. 첫 번째 이미지가 대표 이미지입니다. 기존 로컬 이미지 경로는 유지됩니다.","Description":"설명","Editing this text replaces the existing rich description. Leave it unchanged to preserve videos and formatting.":"이 내용을 수정하면 기존 상세 설명이 교체됩니다. 동영상과 서식을 유지하려면 그대로 두세요.","Save to PATZCOM":"PATZCOM에 저장","Title, SKU or item number":"제목, SKU 또는 상품 번호","all":"전체","active":"판매 중","inactive":"판매 중지","new":"새 상품","used":"중고","No SKU":"SKU 없음","Product image preview":"상품 이미지 미리보기","Image unavailable":"이미지를 불러올 수 없습니다","Create similar listing":"비슷한 상품 등록","Unable to load listings.":"상품을 불러오지 못했습니다.","Unable to update listing.":"상품을 수정하지 못했습니다.","Bulk update failed.":"일괄 변경에 실패했습니다.","Use up to 30 photos per listing.":"상품당 사진은 최대 30장까지 사용할 수 있습니다.","Unable to read photo.":"사진을 읽을 수 없습니다.","Upload failed.":"업로드에 실패했습니다.","Photos uploaded. Save the listing to publish them.":"사진이 업로드되었습니다. 상품을 저장하면 게시됩니다.","Saving and rebuilding pages...":"저장하고 페이지를 다시 만드는 중...","Save failed.":"저장에 실패했습니다.","Saved to PATZCOM. eBay was not changed.":"PATZCOM에 저장되었습니다. eBay는 변경되지 않았습니다.","Body Moldings & Trims":"차체 몰딩 및 장식","Brake Calipers & Brackets":"브레이크 캘리퍼 및 브래킷","Brake Disc Rotors":"브레이크 디스크 로터","Brake Hoses, Lines & Fittings":"브레이크 호스 및 라인","Door Handles":"도어 핸들","ECUs & Computer Modules":"ECU 및 컴퓨터 모듈","Exhaust Pipes & Tips":"배기 파이프 및 팁","Exhaust System Kits":"배기 시스템 키트","Fuel Doors & Components":"연료 도어 및 부품","Leaf & Coil Springs":"판스프링 및 코일스프링","Manifolds & Headers":"매니폴드 및 헤더","Other":"기타","Other Brake Parts":"기타 브레이크 부품","Other Exterior Parts & Accessories":"기타 외장 부품 및 액세서리","Shift Knobs":"기어 노브","Shock & Strut Mounts":"쇼크·스트럿 마운트","Shocks, Struts & Assemblies":"쇼크·스트럿 및 어셈블리","Sway Bars, Links & Bushings":"스웨이바·링크·부싱","Switches & Controls":"스위치 및 컨트롤","Trim":"트림"};
  var PATTERNS = [
  [/^(.*) Some earlier selections may already have been updated\.$/, function (m) { return m[1] + ' 일부 항목은 이미 변경되었을 수 있습니다.'; }],
  [/^Order (.+) updated\.$/, (m)=>`주문 ${m[1]}이(가) 업데이트되었습니다.`],
  [/^Order (.+) refunded\.$/, (m)=>`주문 ${m[1]}이(가) 환불되었습니다.`],
  [/^Refund for (.+) is pending\.$/, (m)=>`${m[1]} 환불이 처리 대기 중입니다.`],
  [/^Issue a full PayPal refund for (.+) \((.+)\)\?$/, (m)=>`${m[1]} (${m[2]}) 주문을 PayPal로 전액 환불할까요?`],
  [/^(\d+) orders loaded from PostgreSQL\.$/, (m)=>`PostgreSQL에서 주문 ${m[1]}건을 불러왔습니다.`],
  [/^(\d+) messages loaded from PostgreSQL\.$/, (m)=>`PostgreSQL에서 메시지 ${m[1]}건을 불러왔습니다.`],
  [/^([\d,]+) of ([\d,]+) products shown$/, (m)=>`전체 ${m[2]}개 중 ${m[1]}개 상품 표시`],
  [/^1-([\d,]+) of ([\d,]+)$/, (m)=>`전체 ${m[2]}개 중 1-${m[1]}`],
  [/^Messages \((\d+)\)$/, (m)=>`메시지 (${m[1]})`],
  [/^All filters \((\d+)\)$/, (m)=>`모든 필터 (${m[1]})`],
  [/^Manage active listings \((.*)\)$/, (m)=>`판매 중 상품 관리 (${m[1]})`],
  [/^Listing (\d+)$/, (m)=>`상품 ${m[1]}`],
  [/^Signed in as (.+)$/, (m)=>`${m[1]} 계정으로 로그인됨`],
  [/^Request timed out: (.+)$/, (m)=>`요청 시간이 초과되었습니다: ${m[1]}`],
  [/^Invalid JSON: (.+)$/, (m)=>`올바르지 않은 JSON입니다: ${m[1]}`],
  [/^Imported (\d+) products and rebuilt detail pages\.$/, (m)=>`상품 ${m[1]}개를 가져오고 상세 페이지를 다시 만들었습니다.`],
  [/^Imported (\d+) products from (.+)\.$/, (m)=>`${m[2]}에서 상품 ${m[1]}개를 가져왔습니다.`],
  [/^Synced (\d+) galleries: (\d+) exact item matches, (\d+) title fallbacks\. (\d+) existing galleries preserved\.$/, (m)=>`갤러리 ${m[1]}개를 동기화했습니다: 정확한 상품 번호 일치 ${m[2]}건, 제목 검색 ${m[3]}건. 기존 갤러리 ${m[4]}개는 유지했습니다.`],
  [/^Stored token updated (.+)$/, (m)=>`저장된 토큰 업데이트: ${m[1]}`],
  [/^Refresh token stored\. Last updated (.+)\.$/, (m)=>`리프레시 토큰이 저장되었습니다. 마지막 업데이트: ${m[1]}.`],
  [/^Ready for OAuth consent on (.+)\. Redirect URI: (.+)$/, (m)=>`${m[1]} 환경에서 OAuth 동의를 진행할 수 있습니다. 리디렉션 주소: ${m[2]}`],
  [/^(\d+) selected$/, (m)=>`${m[1]}개 선택됨`],
  [/^(\d+) listings shown$/, (m)=>`상품 ${m[1]}개 표시`],
  [/^Select (.+)$/, (m)=>`${m[1]} 선택`],
  [/^Updating (\d+) listings\.\.\.$/, (m)=>`상품 ${m[1]}개를 변경하는 중...`],
  [/^(\d+) listings (activated|paused) on PATZCOM\.$/, (m)=>`PATZCOM에서 상품 ${m[1]}개를 ${m[2]==='activated'?'판매 시작':'일시 중지'}했습니다.`],
  [/^Listing (activated|paused) on PATZCOM\. eBay was not changed\.$/, (m)=>`PATZCOM에서 상품을 ${m[1]==='activated'?'판매 시작':'일시 중지'}했습니다. eBay는 변경되지 않았습니다.`],
  [/^(.+): maximum photo size is 5 MB\.$/, (m)=>`${m[1]}: 사진은 최대 5MB까지 가능합니다.`],
  [/^Uploading (.+)\.\.\.$/, (m)=>`${m[1]} 업로드 중...`],
  [/^(.+) \(Copy\)$/, (m)=>`${m[1]} (복사본)`],
  [/^(.+) · ready$/, (m)=>`${m[1]} · 준비 완료`],
  [/^(.+) · needs setup$/, (m)=>`${m[1]} · 설정 필요`],
  [/^(.+) × (\d+)$/, (m)=>`${m[1]} × ${m[2]}`]
  ];
  var titleMap = {};
  var lowerDict = {};
  Object.keys(DICT).forEach(function (k) { lowerDict[k.toLowerCase()] = DICT[k]; });
  function translate(raw) {
    if (!raw || !/[A-Za-z]/.test(raw)) return raw;
    var lead = raw.match(/^\s*/)[0], trail = raw.match(/\s*$/)[0];
    var core = raw.replace(/\s+/g, ' ').trim();
    if (!core) return raw;
    var hit = DICT[core] !== undefined ? DICT[core] : lowerDict[core.toLowerCase()];
    if (hit === undefined) {
      for (var i = 0; i < PATTERNS.length; i++) {
        var m = core.match(PATTERNS[i][0]);
        if (m) { hit = PATTERNS[i][1](m); break; }
      }
    }
    if (hit === undefined && titleMap[core]) hit = titleMap[core];
    return hit === undefined ? raw : lead + hit + trail;
  }
  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  function fixNode(node) {
    if (node.nodeType === 3) {
      var p = node.parentElement;
      if (p && /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName)) return;
      var next = translate(node.nodeValue);
      if (next !== node.nodeValue) node.nodeValue = next;
      return;
    }
    if (node.nodeType !== 1) return;
    if (/^(SCRIPT|STYLE)$/.test(node.tagName)) return;
    ATTRS.forEach(function (a) {
      if (node.hasAttribute && node.hasAttribute(a)) {
        var v = node.getAttribute(a), t = translate(v);
        if (t !== v) node.setAttribute(a, t);
      }
    });
    if (node.tagName === 'INPUT' && /^(button|submit)$/i.test(node.type)) {
      var vv = translate(node.value); if (vv !== node.value) node.value = vv;
    }
    for (var c = node.firstChild; c; c = c.nextSibling) fixNode(c);
  }
  function run(root) { try { fixNode(root); } catch (e) {} }
  document.documentElement.lang = 'ko';
  var css = document.createElement('style');
  css.textContent = '.language-switcher{display:none!important}';
  document.documentElement.appendChild(css);
  var busy = false;
  var observer = new MutationObserver(function (records) {
    if (busy) return;
    busy = true;
    observer.disconnect();
    try {
      records.forEach(function (r) {
        if (r.type === 'characterData') fixNode(r.target);
        else if (r.type === 'attributes') fixNode(r.target);
        else r.addedNodes.forEach(fixNode);
      });
      var t = translate(document.title); if (t !== document.title) document.title = t;
    } finally {
      observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS.concat(['value']) });
      busy = false;
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS.concat(['value']) });
  document.addEventListener('DOMContentLoaded', function () { run(document.body); document.title = translate(document.title); });
  // Product titles are catalog data; show their Korean title (titleKo) when the catalog has one.
  try {
    fetch('/assets/products.json').then(function (r) { return r.json(); }).then(function (items) {
      items.forEach(function (p) { if (p && p.title && p.titleKo) titleMap[String(p.title).replace(/\s+/g, ' ').trim()] = p.titleKo; });
      var again = function () { if (document.body) run(document.body); };
      again(); setTimeout(again, 1500); setTimeout(again, 4000);
    }).catch(function () {});
  } catch (e) {}
  window.PATZCOM_ADMIN_KO = { translate: translate };
})();
