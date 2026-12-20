(() => {
  const STORAGE_KEY = 'patzcom-language';
  const COUNTRY_LANGUAGE_KEY = 'patzcom-country-language-initialized';
  // USD -> KRW display rate, adjustable from the admin page (/api/fx-rate). 1500 until loaded.
  let krwRate = Number(localStorage.getItem('patzcom-krw-rate')) || 1500;
  if (!location.pathname.includes('admin')) {
    fetch('/api/fx-rate').then((r) => r.json()).then((d) => {
      const next = Number(d && d.rate);
      if (next >= 100 && next <= 10000 && next !== krwRate) {
        krwRate = next;
        translationCache.clear();
        localStorage.setItem('patzcom-krw-rate', String(next));
        if (typeof applyTranslations === 'function') applyTranslations();
      } else if (next >= 100 && next <= 10000) {
        localStorage.setItem('patzcom-krw-rate', String(next));
      }
    }).catch(() => {});
  }
  const currencySources = new WeakMap();
  function displayCurrency(korean) {
    if (location.pathname.includes('admin')) return;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.parentElement?.closest('script,style,textarea,input,select,[data-no-currency]')) continue;
      const current = node.nodeValue || '';
      const saved = currencySources.get(node);
      const source = saved?.display === current ? saved.source : current;
      if (!/\$\s*\d/.test(source)) continue;
      const display = korean ? source.replace(/\$\s*(\d[\d,]*(?:\.\d{1,2})?)/g, (_, value) => '₩' + Math.round(Number(value.replace(/,/g, '')) * krwRate).toLocaleString('ko-KR')) : source;
      currencySources.set(node, {source, display});
      if (current !== display) node.nodeValue = display;
    }
    updateFxNotes(korean);
  }
  function updateFxNotes(korean) {
    document.querySelectorAll('.price.big').forEach((price) => {
      let note = price.nextElementSibling;
      const has = Boolean(note && note.classList.contains('fx-basis-note'));
      if (!korean) { if (has) note.remove(); return; }
      const text = '※ 달러(USD) 기준 가격 · 1달러 = ₩' + krwRate.toLocaleString('ko-KR') + ' 환율 적용';
      if (!has) {
        note = document.createElement('div');
        note.className = 'fx-basis-note';
        note.setAttribute('data-no-currency', '');
        note.setAttribute('data-no-translate', '');
        note.style.cssText = 'font-size:12px;color:#64748b;margin:2px 0 6px';
        price.after(note);
      }
      if (note.textContent !== text) note.textContent = text;
    });
  }
  const translations = {
    'Checkout is disabled until merchant account credentials are configured.': '가맹점 결제 정보 등록 전까지 결제가 비활성화되어 있습니다.',
    'Please review and accept the terms before continuing to payment.': '결제를 계속하려면 약관을 확인하고 동의해 주세요.',
    'I agree to the': '다음 내용을 확인하고 동의합니다:',
    'Returns and refunds': '반품 및 환불 규정',
    'Cart could not be saved. Please try again.': '장바구니를 저장하지 못했습니다. 다시 시도해 주세요.',
    'I agree to the': '다음 내용을 확인하고 동의합니다:',
    'Returns and refunds': '반품 및 환불 규정',
    'Mon–Fri 09:00–18:00 (ET)': 'Monday–Friday, 9:00 AM–6:00 PM Eastern Time',
    'Mon-Fri 09:00-18:00 (ET)': 'Monday–Friday, 9:00 AM–6:00 PM Eastern Time',
    'Support hours: Monday-Friday, 09:00-18:00 Eastern Time': 'Support hours: Monday–Friday, 9:00 AM–6:00 PM Eastern Time',
    'Monday-Friday, 09:00-18:00 Eastern Time': 'Monday–Friday, 9:00 AM–6:00 PM Eastern Time',
    'Business name: PARTSCOMBINED (파츠컴바인드)': 'Business name: PARTSCOMBINED',
    'Representative: JC LEE (이재철)': 'Representative: JC LEE',
    'Customer support: sales@patzcom.com': 'Customer support: sales@patzcom.com',
    'Representative:': 'Representative:',
    'Telephone:': 'Telephone:',
    'Business name:': 'Business name:',
    'Registered address:': 'Registered address:',
    'About Us': 'About Us',
    'ABOUT US': 'ABOUT US',
    '문의하기': 'Contact Us',
    '홈': 'Home',
    '카테고리': 'Categories',
    '장바구니': 'Cart',
    '한국어 페이지 결제': 'Korean checkout',
    'Browse all vehicles': '전체 차량 보기',
    'View all products': '전체 상품 보기',
    "Korea": "대한민국",
    "ships worldwide": "전 세계 배송",
    "Browse all vehicles →": "전체 차량 보기 →",
    "View all products →": "전체 상품 보기 →",
    "Price": "가격",
    "Under": "미만",
    "Over": "초과",
    "to": "~",
    "Apply price": "가격 적용",
    "Buying Format": "구매 방식",
    "All listings": "전체 상품",
    "Shipping Options": "배송 옵션",
    "International shipping": "국제 배송",
    "Show only": "선택 항목만 표시",
    "Shipping to:": "배송지:",
    "Price: lowest first": "가격: 낮은 순",
    "Price: highest first": "가격: 높은 순",
    "Title: A to Z": "상품명: 가나다순",
    "All": "전체",
    "Business name:": "상호:",
    "Business registration number:": "사업자등록번호:",
    "Representative:": "대표자:",
    "Telephone:": "전화번호:",
    "Registered address:": "사업장 주소:",
    "SUBARU": "스바루",

    "Business name: PARTSCOMBINED (파츠컴바인드)": "상호: 파츠컴바인드 (PARTSCOMBINED)",
    "Business registration number: 824-32-00106": "사업자등록번호: 824-32-00106",
    "Telephone: +82-10-4431-5325": "대표번호: +82-10-4431-5325",
    "Customer support: sales@patzcom.com": "고객 문의: sales@patzcom.com",
    "Registered address: 528, 5F, 43 Dongtancheomdansaneop 2-ro, Hwaseong-si, Gyeonggi-do 18467, Republic of Korea": "사업장 주소: 경기도 화성시 동탄첨단산업2로 43, 5층 28호 (18467)",
    "Refund Policy": "환불 규정",
    "Seller information": "판매자 정보",
    "My Seller Hub": "내 판매자 관리",
    "Store navigation": "스토어 메뉴",
    "Store information": "스토어 정보",
    "Checkout: Payverse (U.S.) · NICEPAY + Payverse (Korea)": "결제 안내: 미국 Payverse · 한국 NICEPAY 및 Payverse",

    "Automotive performance parts": "자동차 퍼포먼스 부품",
    "Location": "소재지",
    "South Korea": "대한민국",
    "Storefront": "온라인 쇼핑몰",
    "International shipping available": "전 세계 배송 가능",
    "Support": "고객 지원",
    "Contact PATZCOM": "PATZCOM에 문의하기",
    "What we offer": "취급 품목",
    "Explore direct-fit parts and upgrades for popular passenger cars and SUVs.": "승용차와 SUV에 맞는 전용 부품과 업그레이드 제품을 살펴보세요.",
    "Suspension & lift kits": "서스펜션 및 리프트 키트",
    "Brake systems": "브레이크 시스템",
    "Exhaust systems": "배기 시스템",
    "Chassis reinforcement": "차체 보강 부품",
    "Vehicle fitment guidance": "차량 호환성 안내",
    "Browse all products": "전체 상품 보기",
    "Your destination for automotive performance parts and upgrades.": "자동차 퍼포먼스 부품과 업그레이드를 위한 PATZCOM입니다.",
    "Product prices are displayed in USD.": "상품 가격은 원화로 환산해 표시됩니다. 적용 환율은 1달러당 1,500원이며 실제 결제는 USD로 진행됩니다.",
    "Policies": "이용 정책",
    "Terms of service": "서비스 이용약관",
    "Privacy policy": "개인정보처리방침",
    "Returns and refunds": "반품 및 환불",
    "Seller information": "판매자 정보",
    "Business no. 824-32-00106": "사업자등록번호: 824-32-00106",
    "Representative: JC LEE (이재철)": "대표자: 이재철",
    "528, 5F, 43 Dongtancheomdansaneop 2-ro, Hwaseong-si, Gyeonggi-do 18467, Republic of Korea": "경기도 화성시 동탄첨단산업2로 43, 5층 28호 (우편번호 18467)",
    "KOREAN AUTOMOTIVE PERFORMANCE": "한국 자동차 퍼포먼스 부품",
    "PATZCOM PERFORMANCE": "PATZCOM 퍼포먼스",
    "Parts selected for the way you drive.": "고객의 주행 방식에 맞춰 엄선한 부품을 제공합니다.",
    "store location": "판매자 소재지",
    "U.S. catalog items": "개 등록 상품",
    "positive eBay feedback": "eBay 긍정 평가",
    "Saved store": "저장한 스토어",
    "Shop products": "상품 둘러보기",

    'Seller Hub': '판매자 관리', 'View storefront': '쇼핑몰 보기', 'More tools': '추가 도구', 'Sell an item': '상품 등록', 'Sign out': '로그아웃',
    'Overview': '개요', 'Marketing': '마케팅', 'Performance': '성과', 'Research': '상품 분석', 'Shortcuts': '바로가기',
    'All orders': '전체 주문', 'Awaiting shipment': '배송 대기', 'Packing': '포장 중', 'Paid and shipped': '결제·배송 완료', 'Delivered': '배송 완료', 'On hold': '보류', 'Awaiting payment': '결제 대기',
    'Active listings': '판매 중인 상품', 'Active': '판매 중', 'Out of stock': '품절', 'Ended / Unsold': '판매 종료', 'Ended': '종료', 'Drafts': '임시 저장',
    'Promotions': '프로모션', 'Coupons': '쿠폰', 'Summary': '요약', 'Sales': '매출', 'Inventory health': '재고 현황',
    'All transactions': '전체 거래', 'Monthly statement': '월별 정산', 'Refunds': '환불', 'Sandbox test results': '샌드박스 테스트 결과',
    'Catalog insights': '상품 분석', 'Pricing': '가격 분석', 'Downloads': '다운로드', 'Inbox': '받은 메시지', 'Unread': '읽지 않음',
    'Tasks': '할 일', 'Ship orders': '주문 배송', 'Buyer messages': '구매자 메시지', 'Restock out-of-stock listings': '품절 상품 재고 보충',
    'Recent orders': '최근 주문', 'See all': '전체 보기', 'Today': '오늘', 'days': '일', 'Download': '다운로드', 'Refresh': '새로고침',
    'Photos': '사진', 'Title': '상품명', 'Brand': '브랜드', 'Custom label (SKU)': '사용자 지정 상품코드(SKU)',
    'Condition': '상태', 'Price (USD)': '가격(USD)', 'Quantity': '수량', 'Description': '상품 설명', 'Upload': '업로드', 'Add URL': 'URL 추가',
    'New': '새 상품', 'Used': '중고', 'Cancel': '취소', 'List it': '상품 등록', 'No photos yet': '등록된 사진이 없습니다',
    'Listing is active on storefront': '쇼핑몰에서 판매 중', 'Edit listing': '상품 수정', 'Edit price': '가격 수정', 'Edit quantity': '수량 수정',
    'Relist': '재등록', 'End listings': '판매 종료', 'Clear': '선택 해제', 'per page': '페이지당', 'selected': '개 선택',
    'Order': '주문', 'Date': '날짜', 'Item': '상품', 'Total': '합계', 'Payment': '결제', 'Ship to': '배송지', 'Tracking': '운송장', 'Actions': '작업',
    'Add tracking': '운송장 등록', 'Manage': '관리', 'No orders yet.': '주문이 없습니다.', 'No listings match.': '일치하는 상품이 없습니다.',
    'Address not captured': '배송지 정보 없음', 'Sync buyer details': '구매자 정보 동기화', 'Resend confirmation': '주문 확인 메일 재발송',
    'Resend shipping notice': '배송 안내 메일 재발송', 'Gross': '총액', 'Payment fee': '결제 수수료', 'Refunded to buyer': '구매자 환불액',
    'Net payout': '실수령액', 'Sync fees': '수수료 동기화', 'Refund': '환불', 'Reason': '사유', 'Shipping status': '배송 상태',
    'Tracking number': '운송장 번호', 'Close': '닫기', 'Save': '저장', 'Search order, item, PayPal ID': '주문·상품·PayPal ID 검색',
    'Search by title, SKU, brand or item number': '상품명·SKU·브랜드·상품번호 검색',
    'Search listings, orders, buyers or item numbers': '상품·주문·구매자·상품번호 검색',
    'Search all products': '모든 상품 검색', 'No messages.': '메시지가 없습니다.', 'Mark closed': '처리 완료', 'Reply by email': '이메일 답장',
    'Download reports': '보고서 다운로드', 'Email notifications': '이메일 알림', 'Send test email': '테스트 메일 보내기',
    'Product details': '상품 상세정보',
    'This product was imported from an eBay active listings report and remapped into the PATZCOM storefront format.': '이 상품은 eBay 판매 중인 상품 보고서를 바탕으로 PATZCOM에 등록되었습니다.',
    'Images were not included in the Seller Hub active listings CSV export, so this product uses the PATZCOM image fallback until richer image data is provided.': '판매 보고서에 이미지가 포함되지 않아 추가 이미지 정보가 제공될 때까지 기본 이미지가 표시됩니다.',
    'imported from eBay Seller Hub active listings report.': '은 eBay 판매 중인 상품 보고서에서 가져왔습니다.',
    'Item number:': '상품번호:', 'Available quantity:': '구매 가능 수량:',
    'Vendor:': '판매사:', 'Type:': '분류:', 'Weight:': '무게:',
    'Part type:': '부품 종류:', 'Drive type:': '구동방식:', 'Drivetrain:': '구동방식:',
    'Body type:': '차체형식:', 'Placement on vehicle:': '차량 장착 위치:',
    'Material:': '재질:', 'Finish:': '마감:', 'Manufacturer:': '제조사:',
    'Manufacturer part number:': '제조사 품번:', 'Country/Region of Manufacture:': '제조 국가/지역:',
    'Transmission:': '변속기:', 'Fuel type:': '연료 종류:', 'Engine type:': '엔진 형식:',
    'Fitment type:': '장착 방식:', 'Features:': '주요 특징:', 'Color:': '색상:',
    'SKU:': '상품코드:', 'Shipping': '배송', 'Returns': '반품',
    'Installation: 1:1 replacement': '설치: 1:1 교체',
    'Free FedEx International Priority shipping, clear return guidance, and support for fitment questions before you place an order.': '무료 FedEx 국제 우선 배송, 명확한 반품 안내와 주문 전 차량 호환성 상담을 제공합니다.',
    'Marketplace view': '마켓플레이스 보기', 'Vehicle fitment': '차량 호환 정보',
    'Checkout stack': '결제 구성', 'Built for': '적용 부품:',
    'Use the compatibility box to confirm year, make, model, trim and engine before checkout.': '결제 전에 차량 호환성 입력란에서 연식·제조사·모델·트림·엔진을 확인하세요.',
    'White product detail layout with a left media column, right buy box, and support panels below.': '왼쪽 상품 이미지, 오른쪽 구매 영역과 하단 안내 패널로 구성된 상품 상세 화면입니다.',
    'PayPal first, Stripe ready': 'PayPal 우선 결제',
    'Keep the public checkout flow simple while seller tools and API sync evolve behind the scenes.': '고객 결제 과정은 간단하게 유지하며 판매자 도구와 API 동기화를 지원합니다.',
    'Explore all products': '모든 상품 둘러보기',
    'Explore all products →': '모든 상품 둘러보기 →',
    'Loading categories…': '카테고리 불러오는 중…',
    'Loading products…': '상품 불러오는 중…',
    'Category': '카테고리',
    'A sales-focused storefront for automotive parts and performance upgrades.': '자동차 부품과 성능 업그레이드 제품을 판매하는 전문 쇼핑몰입니다.',
    'Checkout: PayPal first · Stripe cards planned': '결제: PayPal 우선 · 카드 결제 준비 중',
    'Info': '안내',
    'Mon–Fri 09:00–18:00 (ET)': '월~금 09:00~18:00 (미국 동부 시간)',
    'All rights reserved.': '모든 권리 보유.',
    'Body Moldings & Trims': '차체 몰딩 및 장식',
    'Brake Calipers & Brackets': '브레이크 캘리퍼 및 브래킷',
    'Brake Disc Rotors': '브레이크 디스크 로터',
    'Brake Hoses, Lines & Fittings': '브레이크 호스·라인·피팅',
    'Brake Pads': '브레이크 패드',
    'Door Handles': '도어 핸들',
    'ECUs & Computer Modules': 'ECU 및 컴퓨터 모듈',
    'Exhaust Pipes & Tips': '배기 파이프 및 팁',
    'Exhaust System Kits': '배기 시스템 키트',
    'Fuel Doors & Components': '연료 주입구 커버 및 부품',
    'Leaf & Coil Springs': '판스프링 및 코일스프링',
    'Lift Coilover Suspension Kit': '리프트 코일오버 서스펜션 키트',
    'Lowering Springs': '다운 스프링',
    'Manifolds & Headers': '매니폴드 및 헤더',
    'Other Brake Parts': '기타 브레이크 부품',
    'Other Exterior Parts & Accessories': '기타 외장 부품 및 액세서리',
    'Shift Knobs': '변속 손잡이',
    'Shock & Strut Mounts': '쇼크 및 스트럿 마운트',
    'Shocks, Struts & Assemblies': '쇼크·스트럿 및 어셈블리',
    'Sway Bars, Links & Bushings': '스웨이바·링크·부싱',
    'Switches & Controls': '스위치 및 제어 장치',
    'Big Brake Kits': '대형 브레이크 키트',
    'Heavy-Duty Durability': '고강도 내구성 부품',
    'Rear Sway Bar': '뒤 스웨이바',
    'Rear Sway Bars': '뒤 스웨이바',
    'Front Sway Bar': '앞 스웨이바',
    'Stabilizer Link Assembly': '스태빌라이저 링크 어셈블리',
    'STABILIZER LINK ASSEMBLY': '스태빌라이저 링크 어셈블리',
    'LEFT & RIGHT': '좌우',
    'FRONT LEFT & RIGHT': '앞쪽 좌우',
    'REAR LEFT & RIGHT': '뒤쪽 좌우',
    'Strut Tower Bars': '스트럿 타워 바',
    'Other': '기타',
    'Welcome to PATZCOM': 'PATZCOM에 오신 것을 환영합니다',
    'Featured parts': '추천 부품',
    'Help & Contact': '도움말 및 문의',
    'Daily Deals': '오늘의 특가',
    'Shop by category ▾': '카테고리별 쇼핑 ▾',
    'Search for anything': '상품을 검색하세요',
    'All categories': '전체 카테고리',
    'Search': '검색',
    'Contact seller': '판매자 문의',
    '♡ Save store': '♡ 스토어 저장',
    'Categories': '카테고리',
    'Shop by vehicle': '차량별 쇼핑',
    'Browse all vehicles →': '모든 차량 보기 →',
    'FIND YOUR NEXT UPGRADE': '다음 업그레이드를 찾아보세요',
    'Featured categories': '추천 카테고리',
    'All categories →': '전체 카테고리 →',
    'PICKS FROM OUR CATALOG': '카탈로그 추천 상품',
    'Featured items': '추천 상품',
    'View all products →': '모든 상품 보기 →',
    'Explore all products →': '모든 상품 둘러보기 →',
    'parts in the catalog': '개 카탈로그 상품',
    'items': '개 상품',
    'available - ready to ship': '개 재고 있음 - 바로 배송 가능',
    'Shipping shown separately': '배송비 별도',
    'Imported from eBay': 'eBay에서 가져온 상품',
    'All products': '모든 상품',
    'results': '개 결과',
    'Search all products': '모든 상품 검색',
    'Sort products': '상품 정렬',
    'Sort: Best match': '정렬: 관련도순',
    'Sort: highest price': '정렬: 높은 가격순',
    'Sort: lowest price': '정렬: 낮은 가격순',
    'Include description': '상품 설명 포함',
    'Buy it now': '지금 구매',
    'In stock': '재고 있음',
    'On sale': '할인 상품',
    'No products match these filters.': '조건에 맞는 상품이 없습니다.',
    'Clear filters': '필터 지우기',
    'Home': '홈',
    'About Us': '회사 소개',
    'Contact Us': '문의하기',
    'About': '회사 소개',
    'Contact': '문의',
    'Shop': '쇼핑',
    'Sale': '세일',
    'Feedback': '피드백',
    'Cart': '장바구니',
    'Your cart is empty.': '장바구니가 비어 있습니다.',
    'Continue shopping →': '쇼핑 계속하기 →',
    'Payment options': '결제 옵션',
    'Primary checkout': '기본 결제',
    'Card checkout ready': '카드 결제 가능',
    'Buyer protection': '구매자 보호',
    'Secure checkout': '안전한 결제',
    'PayPal first': 'PayPal 우선',
    'Stripe cards ready': 'Stripe 카드 결제 가능',
    'FedEx shipping': 'FedEx 배송',
    '30-day returns': '30일 반품',
    'Taxes may apply. Final total is shown at checkout.': '세금이 부과될 수 있습니다. 최종 결제 금액은 결제 단계에서 표시됩니다.',
    'Shipping shown separately · Domestic delivery prioritized · Buyer location may affect options': '배송비는 별도입니다 · 국내 배송 우선 · 구매자 위치에 따라 옵션이 달라질 수 있습니다',
    'Check compatibility before checkout': '결제 전 차량 호환성을 확인하세요',
    'Year': '연식',
    'Make': '제조사',
    'Model': '모델',
    'Trim': '트림',
    'Engine': '엔진',
    'Add vehicle': '차량 추가',
    'Qty': '수량',
    'Add to cart': '장바구니에 담기',
    'Buy it now': '지금 구매',
    'Shipping, returns and buyer notes': '배송·반품 및 구매 안내',
    'Shipping Information': '배송 안내',
    'Item condition': '상품 상태',
    'PRODUCT INFORMATION': '상품 정보',
    'COMPONENTS:': '구성품:',
    'WARRANTY:': '보증:',
    'Brand New, straight from the factory': '공장에서 출고된 새 상품',
    'Send message': '메시지 보내기',
    'Sending...': '보내는 중...',
    'Privacy Policy': '개인정보처리방침',
    'Shipping & Returns': '배송 및 반품',
    'Contact Us': '문의하기',
    'Contact': '문의하기',
    'Customer support': '고객 지원',
    "Questions about fitment, shipping or an existing order? Send us a message and we'll reply within one business day.": '차량 호환성, 배송 또는 기존 주문에 대해 궁금하신가요? 문의를 남겨 주시면 영업일 기준 하루 이내에 답변드리겠습니다.',
    'PATZCOM supports U.S. customers from Korea with English product guidance, fitment checks, order updates, and tracked international shipping assistance.': 'PATZCOM은 한국에서 미국 고객에게 상품 안내, 차량 호환성 확인, 주문 진행 안내 및 배송 추적이 가능한 국제 배송 지원을 제공합니다.',
    'Email:': '이메일:',
    'Support hours: Monday-Friday, 09:00-18:00 Eastern Time': '상담 시간: 월요일~금요일 09:00~18:00 (미국 동부 시간)',
    'Typical response time: within one business day': '평균 답변 시간: 영업일 기준 하루 이내',
    'Store website:': '쇼핑몰 주소:',
    'Name': '이름',
    'Email': '이메일',
    'Vehicle (year / model)': '차량 (연식 / 모델)',
    'Message': '문의 내용',
    'Thanks — we\'ll get back to you shortly.': '문의가 접수되었습니다. 빠른 시일 내에 답변드리겠습니다.',
    'Or email ': '또는 이메일 ',
    'Your trusted source for premium automotive parts and performance upgrades.': '자동차 부품과 성능 향상 제품을 믿고 구매할 수 있는 쇼핑몰입니다.',
    'Product prices are displayed in USD. Available payment methods appear at checkout.': '상품 가격은 USD로 표시되며, 결제 가능한 수단은 결제 단계에서 안내됩니다.',
    'Categories': '카테고리',
    'About Us': '회사 소개',
    'Info': '안내',
    'Monday-Friday, 09:00-18:00 Eastern Time': '월요일~금요일 09:00~18:00 (미국 동부 시간)',
    'HOME': '홈',
    'CATEGORIES': '카테고리',
    'ABOUT US': '회사 소개',
    'CONTACT US': '문의하기',
    'Search parts...': '부품 검색...',
    'About PATZCOM': 'PATZCOM 소개',
    'Login': '로그인',
    'Logout': '로그아웃',
    'Admin': '관리자',
    'Listings': '리스팅',
    'Inventory': '재고',
    'Orders': '주문',
    'Messages': '메시지',
    'Payments': '결제',
    'Reports': '보고서',
    'Create listing': '상품 등록',
    'Edit': '수정',
    'Save changes': '변경사항 저장',
  };

  const vehicleTerms = {
    'MERCEDES-BENZ': '메르세데스-벤츠', 'VOLKSWAGEN': '폭스바겐',
    'CHEVROLET': '쉐보레', 'HYUNDAI': '현대', 'GENESIS': '제네시스',
    'SSANGYONG': '쌍용', 'RENAULT': '르노', 'TOYOTA': '토요타',
    'KIA': '기아', 'HONDA': '혼다', 'JAGUAR': '재규어',
    'TESLA': '테슬라', 'BMW': 'BMW', 'AUDI': '아우디',
    'FORD': '포드', 'JEEP': '지프', 'NISSAN': '닛산',
    'INFINITI': '인피니티', 'PORSCHE': '포르쉐', 'LEXUS': '렉서스',
    'MINI': '미니', 'VOLVO': '볼보', 'CHEVY': '쉐보레',
    'LINCOLN': '링컨', 'MASERATI': '마세라티', 'ROLLS-ROYCE': '롤스로이스',
  };
  const productTerms = {
    'REAR-SECTION': '후방 배기구간', 'AXLE-BACK': '액슬백', 'CAT-BACK': '캣백',
    'EXHAUST': '배기 시스템', 'MUFFLER': '머플러', 'DUAL': '듀얼',
    'FRONT': '앞', 'REAR': '뒤', 'LEFT': '왼쪽', 'RIGHT': '오른쪽',
    'BRAKE': '브레이크', 'CALIPER': '캘리퍼', 'ROTOR': '로터',
    'SPRING': '스프링', 'LIFTING': '리프트', 'LOWERING': '다운',
    'COILOVER': '코일오버', 'SUSPENSION': '서스펜션',
    'STRUT': '스트럿', 'TOWER': '타워', 'BAR': '바', 'BRACE': '보강바',
    'CARBON FIBER': '카본 파이버', 'CARBON': '카본',
    'COVER': '커버', 'HANDLE': '핸들', 'KIT': '키트',
    'PERFORMANCE': '퍼포먼스', 'RACING': '레이싱',
    'REPLACEMENT': '교체용', 'GENUINE': '정품', 'NEW': '신품',
    'FOR': '용', 'WITH': '포함', 'PAIR': '한 쌍',
    'SHIP TODAY': '오늘 발송', 'MADE IN KOREA': '한국산',
    'STAINLESS STEEL': '스테인리스강', 'TITANIUM': '티타늄',
    'STABILIZER': '스태빌라이저', 'DOWNPIPE': '다운파이프',
    'MIDPIPE': '중간 배기관', 'MANIFOLD': '매니폴드', 'HEADER': '헤더',
    'EMBLEM': '엠블럼', 'MIRROR': '사이드미러', 'WINDOW': '창문',
    'FUEL DOOR': '연료 주입구 커버', 'GAS CAP': '연료캡',
    'CONTROL': '제어', 'REMOTE': '리모컨', 'PANEL': '패널',
    'ASSEMBLY': '어셈블리', 'PADS': '패드', 'CALIPERS': '캘리퍼',
    'ROTORS': '로터', 'BLACK': '검정', 'GLOSSY': '유광',
    'SET': '세트', 'ONLY': '단품', 'INCLUDED': '포함',
    'ADJUSTABLE': '조절식', 'AUTHENTIC': '정품', 'AWD': '사륜구동',
    'FWD': '전륜구동', 'RWD': '후륜구동', 'COUPE': '쿠페', 'SEDAN': '세단',
    '4WD': '사륜구동', '2WD': '이륜구동', 'ALL-WHEEL DRIVE': '사륜구동',
    'FRONT-WHEEL DRIVE': '전륜구동', 'REAR-WHEEL DRIVE': '후륜구동',
    'AUTOMATIC': '자동변속기', 'MANUAL': '수동변속기', 'DCT': '듀얼클러치 변속기',
    'GASOLINE': '가솔린', 'PETROL': '가솔린', 'DIESEL': '디젤',
    'HYBRID': '하이브리드', 'ELECTRIC': '전기', 'TURBO': '터보',
    'FACELIFT': '페이스리프트', 'ELECTRIFIED': '전동화', 'ELECTRONIC': '전자식',
    'CHASSIS': '차체', 'REINFORCEMENT': '보강', 'SWAY BAR': '스웨이바',
    'SWAYBAR': '스웨이바', 'UNDERBAR': '언더바', 'UNDERBARS': '언더바',
    'ANTI-ROLL': '안티롤', 'LINKS': '링크', 'SUPPORT': '서포트',
    'FENDER': '펜더', 'GARNISH': '가니시', 'LETTERING': '레터링',
    'SHIFT KNOB': '기어 노브', 'VALVETRONIC': '가변 배기', 'VARIABLE': '가변식',
    'PIPE': '파이프', 'DISCS': '디스크', 'PISTON': '피스톤',
    'SLOTTED': '슬롯형', 'DRILLED': '타공형', 'FLOATING': '플로팅',
    'SOLID': '솔리드', 'LIGHTWEIGHT': '경량', 'RIGIDITY': '강성',
    'TUNING': '튜닝', 'UPGRADE': '업그레이드', 'OEM TYPE': '순정형',
    'NON-TURBO': '자연흡기', 'T-GDI': '터보 GDI', 'GDI': 'GDI',
    'ECU': 'ECU', 'ECUS': 'ECU', 'COMPUTER': '컴퓨터',
    'VENDOR': '판매사', 'TYPE': '분류', 'WEIGHT': '무게', 'CATEGORY': '카테고리',
    'ITEM NUMBER': '상품번호', 'AVAILABLE QUANTITY': '구매 가능 수량',
    'PART TYPE': '부품 종류', 'DRIVE TYPE': '구동방식', 'DRIVETRAIN': '구동방식',
    'BODY TYPE': '차체형식', 'PLACEMENT': '장착 위치', 'MATERIAL': '재질',
    'FINISH': '마감', 'TRANSMISSION': '변속기', 'FUEL TYPE': '연료 종류',
    'OPTIMA': '옵티마', 'ELANTRA GT': '아반떼 스포츠', 'ELANTRA SPORT': '아반떼 스포츠', 'ELANTRA N': '아반떼 N', 'ELANTRA': '아반떼', 'TUCSON': '투싼',
    'STINGER': '스팅어', 'SORENTO': '쏘렌토', 'SPORTAGE': '스포티지',
    'CARNIVAL': '카니발', 'PALISADE': '팰리세이드', 'SANTA FE': '싼타페',
    'SONATA': '쏘나타', 'VELOSTER': '벨로스터', 'ODYSSEY': '오딧세이',
    'AZERA': '아제라', 'GRANDEUR': '그랜저', 'CADENZA': '카덴자',
    'FORTE': '포르테', 'KOUP': '쿱', 'SEDONA': '세도나', 'TELLURIDE': '텔루라이드',
    'IONIQ': '아이오닉', 'TIBURON': '티뷰론', 'TUSCANI': '투스카니',
    'AVANTE': '아반떼', 'ACCENT': '엑센트', 'KONA': '코나',
    'STARIA': '스타리아', 'STAREX': '스타렉스', 'VERACRUZ': '베라크루즈',
    'EQUUS': '에쿠스', 'NEXO': '넥쏘', 'TERRACAN': '테라칸',
    'CRETA': '크레타', 'SANTAFE': '싼타페', 'IONIQ5': '아이오닉 5',
    'IONIQ6': '아이오닉 6', 'I30N': 'i30 N', 'CALLIGRAPHY': '캘리그래피',
    'I30': 'i30', 'I40': 'i40', 'PORTER': '포터', 'MIGHTY': '마이티',
    'COUNTY': '카운티', 'AERO': '에어로', 'SOLATI': '쏠라티',
    'CASPER': '캐스퍼', 'EXCEL': '엑셀', 'SCOUPE': '스쿠프',
    'PONY': '포니', 'DYNASTY': '다이너스티', 'CENTENNIAL': '에쿠스',
    'GENERATION': '세대', 'GRAND': '그랜드', 'SPORT': '스포츠',
    'PRESTIGE': '프레스티지', 'N-LINE': 'N 라인',
    'MUSTANG': '머스탱', 'EXPLORER': '익스플로러', 'AVIATOR': '에비에이터',
    'WRANGLER': '랭글러', 'CHEROKEE': '체로키', 'TRAVERSE': '트래버스',
    'COLORADO': '콜로라도', 'TAHOE': '타호', 'LEVANTE': '르반떼',
    'CAYENNE': '카이엔', 'ACCORD': '어코드',
  };

  const languageNames = { ko: '한국어', en: 'English' };
  const bilingualKoreanCorrections = {
    'Brake Disc Rotors': '브레이크 디스크 로터',
    'Brake Hoses, Lines & Fittings': '브레이크 호스·라인·피팅',
    'Shift Knobs': '변속 손잡이',
    'Switches & Controls': '스위치 및 제어 장치',
  };
  // A deliberate language choice is persisted. On a first visit, the country
  // returned by the server/CDN is the source of truth: Korea gets Korean and
  // every other country gets English. The browser language is only a temporary
  // fallback while the country lookup is in flight.
  function getLanguage() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'ko' || saved === 'en') return saved;
    const detected = sessionStorage.getItem('patzcom-detected-language');
    if (detected) return detected;
    // First visit: use the browser language only as a provisional choice, then
    // immediately replace it with the country result. A failed lookup is not
    // saved, so a later page can retry.
    const provisional = (navigator.language || '').toLowerCase().startsWith('ko') ? 'ko' : 'en';
    if (!sessionStorage.getItem(COUNTRY_LANGUAGE_KEY)) {
      sessionStorage.setItem(COUNTRY_LANGUAGE_KEY, 'pending');
      fetch('/api/visitor-locale', { cache: 'no-store' })
        .then(response => response.ok ? response.json() : {})
        .then(result => result.country_code ? result : fetch('https://ipapi.co/json/', { cache: 'no-store' }).then(response => response.json()))
        .then(result => ({ ok: true, json: () => Promise.resolve(result) }))
        .then(response => response.ok ? response.json() : Promise.reject(new Error('lookup failed')))
        .then(location => {
          if (!location?.country_code) throw new Error('no country');
          if (localStorage.getItem(STORAGE_KEY)) return;
          const countryCode = String(location.country_code || '').trim().toUpperCase();
          sessionStorage.setItem('patzcom-detected-language', countryCode === 'KR' ? 'ko' : 'en');
          sessionStorage.setItem(COUNTRY_LANGUAGE_KEY, '1');
          applyTranslations();
        })
        .catch(() => { sessionStorage.removeItem(COUNTRY_LANGUAGE_KEY); });
    }
    return provisional;
  }

  const translationCache = new Map();
  function translateString(value) {
    if (translationCache.has(value)) return translationCache.get(value);
    const translated = translateUncached(value).replace(/1달러당 1,500원/g, '1달러당 ' + krwRate.toLocaleString('ko-KR') + '원');
    if (translationCache.size > 5000) translationCache.clear();
    translationCache.set(value, translated);
    return translated;
  }
  function translateUncached(value) {
    if (!value.trim()) return value;
    const exact = translations[value.trim()] || Object.entries(translations).find(([key]) => key.toLowerCase() === value.trim().toLowerCase())?.[1];
    if (exact) return value.replace(value.trim(), exact);
    let result = Object.entries(translations).filter(([english]) => english.length > 7).sort((a,b) => b[0].length-a[0].length).reduce((text, [english, korean]) => text.split(english).join(korean), value);
    result = Object.entries({...vehicleTerms,...productTerms, Springs:'스프링', Front:'앞', Rear:'뒤'}).sort((a,b)=>b[0].length-a[0].length).reduce((text, [english, korean]) =>
      text.replace(new RegExp(`\\b${english}\\b`, 'gi'), korean), result);
    return result.replace(/(\d+) items\b/gi, '$1개 상품').replace(/\bUnder (?=[$₩])/g,'미만: ').replace(/\bOver (?=[$₩])/g,'초과: ').replace(/\bto(?=\s*[$₩])/g,'~');
  }

  // Exact Korean strings can come from API responses and controls built after
  // the initial DOM pass; translate them in English mode as well.
  const englishUi = {
    '상품 문의':'Product Q&A','카테고리':'Categories','전체 카테고리':'All categories','상품':'Product','전체 상품':'All products','모든 상품':'All products','상품 정렬':'Sort products','정렬: 관련도순':'Sort: Best match','가격: 낮은 순':'Price: lowest first','가격: 높은 순':'Price: highest first','상품명: 가나다순':'Title: A to Z','상품 설명 포함':'Include description','구매 방식':'Buying format','전체':'All','지금 구매':'Buy it now','재고 있음':'In stock','할인 상품':'On sale','국제 배송':'International shipping','배송지:':'Shipping to:','가격 적용':'Apply price','메시지 보내기':'Send message','문의 내용':'Message','질문 등록':'Post question','전체 상품 보기':'View all products','전체 차량 보기':'Browse all vehicles','브레이크 패드':'Brake Pads','대형 브레이크 키트':'Big Brake Kits','배기 시스템 키트':'Exhaust System Kits','사업자 정보':'Seller information','사업자등록번호':'Business registration number','대표번호':'Telephone','고객 문의':'Customer support','배송 안내':'Shipping','서비스 이용약관':'Terms of service','개인정보처리방침':'Privacy policy','반품 및 환불':'Returns and refunds','환불 규정':'Refund Policy','월요일~금요일':'Monday–Friday','미국 동부 시간':'Eastern Time','영업일 기준 하루 이내':'within one business day','한국에서':'from South Korea','배송 가능':'shipping available','품절':'Out of stock','신상품':'New','배송비':'Shipping','결제 수단':'Payment options','판매자 정보':'Seller information','판매자 문의':'Contact seller','회사 소개':'About Us','문의하기':'Contact Us','홈':'Home','장바구니':'Cart','검색':'Search','상품 정보':'Product information','차량 호환성':'Vehicle fitment','배송, 반품 및 구매 안내':'Shipping, returns and buyer notes','상품 가격은 원화로 환산해 표시됩니다. 적용 환율은 1달러당 1,500원이며 실제 결제는 USD로 진행됩니다.':'Prices are shown in USD on the English storefront.','PARTSCOMBINED (파츠컴바인드)':'PARTSCOMBINED','이재철':'JC LEE'
  };
  const englishExtra = {
    '차체 몰딩 및 장식':'Body Moldings & Trims','브레이크 캘리퍼 및 브래킷':'Brake Calipers & Brackets','브레이크 디스크 로터':'Brake Disc Rotors','브레이크 호스 및 라인':'Brake Hoses, Lines & Fittings','브레이크 패드':'Brake Pads','도어 핸들':'Door Handles','ECU 및 컴퓨터 모듈':'ECUs & Computer Modules','배기 파이프 및 팁':'Exhaust Pipes & Tips','배기 시스템 키트':'Exhaust System Kits','연료 도어 및 부품':'Fuel Doors & Components','판스프링 및 코일스프링':'Leaf & Coil Springs','리프트 코일오버 서스펜션 킷':'Lift Coilover Suspension Kit','로워링 스프링':'Lowering Springs','매니폴드 및 헤더':'Manifolds & Headers','기타':'Other','기타 브레이크 부품':'Other Brake Parts','기타 외장 부품 및 액세서리':'Other Exterior Parts & Accessories','기어 노브':'Shift Knobs','쇼크·스트럿 마운트':'Shock & Strut Mounts','쇼크·스트럿 및 어셈블리':'Shocks, Struts & Assemblies','스웨이바·링크·부싱':'Sway Bars, Links & Bushings','스위치 및 컨트롤':'Switches & Controls','트림':'Trim',
    '카테고리별 쇼핑':'Shop by category','추천 카테고리':'Featured categories','등록 상품':'listed products','내 판매자 관리':'My Seller Hub','차량별 쇼핑':'Shop by vehicle',
  };
  const reverseKo = (() => {
    const map = {};
    [translations, vehicleTerms, productTerms].forEach((source) => Object.entries(source).forEach(([en, ko]) => { if (typeof ko === 'string' && ko && !map[ko]) map[ko] = en; }));
    return map;
  })();
  const koEnPairs = [...Object.entries(englishExtra), ...Object.entries(englishUi)].sort((a,b)=>b[0].length-a[0].length);
  const reversePairs = Object.entries(reverseKo).filter(([ko]) => ko.length >= 2).sort((a,b)=>b[0].length-a[0].length);
  const englishCache = new Map();
  function translateEnglish(value) {
    if (!/[가-힣]/.test(value)) return value;
    if (englishCache.has(value)) return englishCache.get(value);
    const trimmed = value.trim();
    const exact = englishExtra[trimmed] || englishUi[trimmed] || reverseKo[trimmed];
    let result;
    if (exact) result = value.replace(trimmed, exact);
    else {
      result = value.replace(/(\d[\d,]*)\s*개\s*등록\s*상품/g, '$1 listed products').replace(/(\d[\d,]*)\s*개\s*상품/g, '$1 products');
      result = koEnPairs.reduce((text,[ko,en]) => text.split(ko).join(en), result);
      if (/[가-힣]/.test(result)) result = reversePairs.reduce((text,[ko,en]) => text.split(ko).join(en), result);
    }
    if (englishCache.size > 5000) englishCache.clear();
    englishCache.set(value, result);
    return result;
  }
  const koText = new WeakMap();

  const originals = new WeakMap();
  // Returns the text to show for `current` in the chosen language. The English
  // source is kept per node; if the page changed the node itself, it becomes the new source.
  function localize(owner, key, current, korean) {
    let store = originals.get(owner);
    if (!store) { store = new Map(); originals.set(owner, store); }
    let entry = store.get(key);
    if (!entry || entry.applied !== current) entry = { original: current };
    const next = korean ? translateString(entry.original) : entry.original;
    store.set(key, { original: entry.original, applied: next });
    return next;
  }

  let pageObserver;
  function applyTranslations() {
    pageObserver?.disconnect();
    try { applyPageTranslations(); }
    finally { pageObserver?.observe(document.body || document.documentElement, { childList: true, subtree: true }); }
  }
  function applyPageTranslations() {
    const korean = getLanguage() === 'ko';
    document.documentElement.lang = korean ? 'ko' : 'en';
    document.querySelectorAll('[data-en][data-ko]').forEach(node=>{const next=node.getAttribute(korean?'data-ko':'data-en');if(next!==null&&node.textContent.trim()!==next)node.textContent=next;});
    // Product detail pages display only the checkout provider for the selected
    // storefront language; remove generic buyer-protection claims everywhere.
    document.querySelectorAll('.pay-panel').forEach((panel) => {
      const markup = korean
        ? '<div class="pay-title">결제 수단</div><div class="pay-row"><span>NICEPAY (국내)</span><strong>한국어 페이지 결제</strong></div>'
        : '<div class="pay-title">Payment options</div><div class="pay-row"><span>PayVerse</span><strong>Primary checkout</strong></div>';
      if (panel.innerHTML !== markup) panel.innerHTML = markup;
    });
    document.querySelectorAll('.trust-row').forEach((row) => {
      const markup = korean
        ? '<span>PayVerse</span><span>NICEPAY (국내)</span><span>FedEx 배송</span><span>30일 반품</span>'
        : '<span>PayVerse</span><span>FedEx shipping</span><span>30-day returns</span>';
      if (row.innerHTML !== markup) row.innerHTML = markup;
    });
    document.querySelectorAll('.thumbs .thumb').forEach((thumb, index) => {
      thumb.setAttribute('aria-label', korean ? `이미지 ${index + 1} 보기` : `View image ${index + 1}`);
    });
    if (document.documentElement.dataset.announcedLang !== (korean ? 'ko' : 'en')) {
      document.documentElement.dataset.announcedLang = korean ? 'ko' : 'en';
      window.dispatchEvent(new CustomEvent('patzcom-language-change', { detail: { lang: korean ? 'ko' : 'en' } }));
    }
    if (document.body?.dataset.bilingual) {
      applyBilingualAttributes(korean);
      updateSwitcher(korean);
      displayCurrency(korean);
    }
    document.querySelectorAll('[data-i18n]').forEach((node) => {
      const key = node.getAttribute('data-i18n');
      if (key) node.textContent = korean ? (translations[key] || key) : key;
    });
    if (!korean) {
      document.querySelectorAll('[data-i18n-placeholder]').forEach((node) => node.setAttribute('placeholder', node.getAttribute('data-i18n-placeholder')));
    } else {
      document.querySelectorAll('[data-i18n-placeholder]').forEach((node) => node.setAttribute('placeholder', translations[node.getAttribute('data-i18n-placeholder')] || node.getAttribute('data-i18n-placeholder')));
    }
    // Text and attributes are localized in both directions: the English source is
    // remembered, so switching back from Korean restores the English page.
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      if (node.parentElement?.closest('script,style,textarea,.bi-en,.bi-ko,[data-no-translate]')) return;
      const current = node.nodeValue || '';
      let next;
      if (korean) {
        const kept = koText.get(node);
        next = kept && kept.en === current ? kept.ko : localize(node, 'text', current, true);
      } else if (node.parentElement?.closest('[data-en][data-ko]')) {
        next = current;
      } else if (originals.get(node)?.get('text')?.applied === current) {
        next = originals.get(node).get('text').original;
        originals.get(node).delete('text');
      } else {
        next = translateEnglish(current);
        if (next !== current) koText.set(node, { ko: current, en: next });
      }
      if (next !== current) node.nodeValue = next;
    });
    document.querySelectorAll('img[alt], input[placeholder], textarea[placeholder], [aria-label], meta[name="description"]').forEach((node) => {
      const attributes = node.matches('meta') ? ['content'] : ['alt','placeholder','aria-label'];
      attributes.forEach((attribute) => {
        const current = node.getAttribute(attribute);
        if (!current) return;
        const next = korean ? localize(node, attribute, current, true) : translateEnglish(current);
        if (next !== current) node.setAttribute(attribute, next);
      });
    });
    const currentTitle = document.title;
    const nextTitle = localize(document, 'title', currentTitle, korean);
    if (!document.body?.dataset.bilingual && nextTitle !== currentTitle) document.title = nextTitle;
    updateSwitcher(korean);
    displayCurrency(korean);
  }

  window.addEventListener('patzcom-language-change', () => {
    if (getLanguage() !== 'en') return;
    document.querySelectorAll('[data-merchant-details]').forEach(node => {
      node.querySelectorAll('li').forEach(item => { item.innerHTML=translateEnglish(item.innerHTML); });
    });
    document.querySelectorAll('.ftr-grid li,.ftr-grid p,.ftr-grid h4').forEach(node=>{if(!node.closest('[data-merchant-details]'))node.innerHTML=translateEnglish(node.innerHTML);});
  });

  function updateSwitcher(korean) {
    const button = document.querySelector('.language-switcher');
    if (button) {
      const markup = `<span class="language-option ${!korean ? 'active' : ''}" data-lang="en" role="button" tabindex="0">English</span><span class="language-divider">|</span><span class="language-option ${korean ? 'active' : ''}" data-lang="ko" role="button" tabindex="0">한국어</span>`;
      if (button.innerHTML !== markup) button.innerHTML = markup;
      button.setAttribute('aria-label', korean ? '언어 선택' : 'Choose language');
    }
  }

  // Generated storefront pages carry both languages in the markup (see the
  // data-ko-* attributes), so only attributes and the document title change here.
  const originalAttributes = new WeakMap();
  let originalDocumentTitle = null;
  function applyBilingualAttributes(korean) {
    if (originalDocumentTitle === null) originalDocumentTitle = document.title;
    const koTitle = document.documentElement.getAttribute('data-title-ko');
    document.title = korean && koTitle ? koTitle : originalDocumentTitle;
    document.querySelectorAll('[data-ko-alt],[data-ko-placeholder],[data-ko-aria-label]').forEach((node) => {
      ['alt', 'placeholder', 'aria-label'].forEach((attribute) => {
        const ko = node.getAttribute(`data-ko-${attribute}`);
        if (ko === null) return;
        if (!originalAttributes.has(node)) originalAttributes.set(node, {});
        const store = originalAttributes.get(node);
        if (store[attribute] === undefined) store[attribute] = node.getAttribute(attribute) || '';
        node.setAttribute(attribute, korean ? ko : store[attribute]);
      });
    });
    document.querySelectorAll('.bi-ko').forEach((node) => {
      const correction = bilingualKoreanCorrections[node.textContent.trim()];
      if (correction) node.textContent = correction;
    });
  }

  function mountSwitcher() {
    const existing = document.querySelector('.language-switcher');
    const button = existing || document.createElement('div');
    button.setAttribute('role', 'group');
    button.className = 'language-switcher';
    const switchLanguage = (target) => {
      const lang = target?.dataset?.lang;
      if (!['ko', 'en'].includes(lang)) return;
      localStorage.setItem(STORAGE_KEY, lang);
      sessionStorage.setItem('patzcom-detected-language', lang);
      sessionStorage.setItem(COUNTRY_LANGUAGE_KEY, '1');
      // Flip the bilingual CSS immediately; this makes the visible page change
      // in the same event before the more expensive text/attribute pass runs.
      document.documentElement.lang = lang;
      updateSwitcher(lang === 'ko');
      // Apply the remaining product text, attributes, currency and dynamic UI
      // in the next frame without reloading the page.
      requestAnimationFrame(() => applyTranslations());
      window.dispatchEvent(new CustomEvent('patzcom-language-change', { detail: { lang } }));
    };
    button.addEventListener('click', (event) => {
      const target = event.target.closest('[data-lang]');
      if (!target) return;
      switchLanguage(target);
    });
    button.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const target = event.target.closest('[data-lang]');
      if (!target) return;
      event.preventDefault();
      switchLanguage(target);
    });
    const anchor = document.querySelector('.top-links.right, .hdr-top, header, body');
    if (!existing) anchor?.append(button);
    applyTranslations();
  }

  window.PATZCOM_I18N = { apply: applyTranslations, setLanguage: (lang) => { if (!['ko','en'].includes(lang)) return; localStorage.setItem(STORAGE_KEY, lang); applyTranslations(); }, getLanguage };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountSwitcher);
  else mountSwitcher();
  let scheduled = false;
  pageObserver = new MutationObserver((records) => {
    // Ignore our own text and attribute translations. React/catalog insertions
    // still get translated, without rescanning the entire page on every edit.
    if (!records.some(record => record.type === 'childList' && record.addedNodes.length)) return;
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => { scheduled = false; applyTranslations(); });
  });
  pageObserver.observe(document.body || document.documentElement, { childList: true, subtree: true });
})();