/* KO-only region/state display names. Loaded only on /ko/ map pages.
   Mutates GEO / USA_RULES / PPC_LABEL_PLAN (including wrap lines) before the map paints.
   EN/ES/IT/FR/DE/JA pages never load this file. Philippines regions added 2026-12-24. */
(function(){
  var M = {
  "Bangsamoro": "방사모로",
  "Bicol Region": "비콜 지방",
  "Cagayan Valley": "카가얀밸리",
  "Calabarzon": "칼라바르손",
  "Caraga": "카라가",
  "Central Luzon": "중부 루손",
  "Central Visayas": "중부 비사야",
  "Cordillera": "코르디예라",
  "Davao Region": "다바오 지방",
  "Eastern Visayas": "동부 비사야",
  "Ilocos Region": "일로코스 지방",
  "Metro Manila": "메트로 마닐라",
  "Mimaropa": "미마로파",
  "Negros Island": "네그로스섬",
  "Northern Mindanao": "북부 민다나오",
  "Soccsksargen": "속사르헨",
  "Western Visayas": "서부 비사야",
  "Zamboanga Peninsula": "잠보앙가반도",
  "Luzon": "루손",
  "Visayas": "비사야",
  "Mindanao": "민다나오",
  "Abruzzo": "아브루초",
  "Aguascalientes": "아과스칼리엔테스",
  "Aichi": "아이치",
  "Akita": "아키타",
  "Alabama": "앨라배마",
  "Alaska": "알래스카",
  "Alberta": "앨버타",
  "Andalusia": "안달루시아",
  "Aomori": "아오모리",
  "Aosta Valley": "발레다오스타",
  "Apulia": "풀리아",
  "Aragon": "아라곤",
  "Arizona": "애리조나",
  "Arkansas": "아칸소",
  "Asturias": "아스투리아스",
  "Australian Capital Territory": "오스트레일리아 수도 준주",
  "Auvergne-Rhône-Alpes": "오베르뉴론알프",
  "Baden-Württemberg": "바덴뷔르템베르크",
  "Baja California": "바하칼리포르니아",
  "Baja California Sur": "바하칼리포르니아수르",
  "Balearic Islands": "발레아레스 제도",
  "Basilicata": "바실리카타",
  "Basque Country": "바스크",
  "Bavaria": "바이에른",
  "Berlin": "베를린",
  "Bourgogne-Franche-Comté": "부르고뉴프랑슈콩테",
  "Brandenburg": "브란덴부르크",
  "Bremen": "브레멘",
  "Bretagne": "브르타뉴",
  "British Columbia": "브리티시컬럼비아",
  "Busan": "부산",
  "Calabria": "칼라브리아",
  "California": "캘리포니아",
  "Campania": "캄파니아",
  "Campeche": "캄페체",
  "Canary Islands": "카나리아 제도",
  "Cantabria": "칸타브리아",
  "Castile and León": "카스티야 레온",
  "Castilla-La Mancha": "카스티야라만차",
  "Catalonia": "카탈루냐",
  "Centre-Val de Loire": "상트르발드루아르",
  "Ceuta": "세우타",
  "Chiapas": "치아파스",
  "Chiba": "지바",
  "Chihuahua": "치와와",
  "Ciudad de México": "멕시코시티",
  "Coahuila": "코아우일라",
  "Colima": "콜리마",
  "Colorado": "콜로라도",
  "Community of Madrid": "마드리드 자치주",
  "Connecticut": "코네티컷",
  "Corse": "코르스",
  "Daegu": "대구",
  "Daejeon": "대전",
  "Delaware": "델라웨어",
  "District of Columbia": "컬럼비아 특별구",
  "Durango": "두랑고",
  "East Midlands": "이스트미들랜즈",
  "East of England": "이스트오브잉글랜드",
  "Ehime": "에히메",
  "Emilia-Romagna": "에밀리아로마냐",
  "Extremadura": "에스트레마두라",
  "Florida": "플로리다",
  "Friuli-Venezia Giulia": "프리울리베네치아줄리아",
  "Fukui": "후쿠이",
  "Fukuoka": "후쿠오카",
  "Fukushima": "후쿠시마",
  "Galicia": "갈리시아",
  "Gangwon": "강원",
  "Georgia": "조지아",
  "Gifu": "기후",
  "Grand Est": "그랑테스트",
  "Greater London": "그레이터런던",
  "Guanajuato": "과나후아토",
  "Guerrero": "게레로",
  "Gunma": "군마",
  "Gwangju": "광주",
  "Gyeonggi": "경기",
  "Hamburg": "함부르크",
  "Hauts-de-France": "오드프랑스",
  "Hawaii": "하와이",
  "Hesse": "헤센",
  "Hidalgo": "이달고",
  "Hiroshima": "히로시마",
  "Hokkaido": "홋카이도",
  "Hyogo": "효고",
  "Ibaraki": "이바라키",
  "Idaho": "아이다호",
  "Illinois": "일리노이",
  "Incheon": "인천",
  "Indiana": "인디애나",
  "Iowa": "아이오와",
  "Ishikawa": "이시카와",
  "Iwate": "이와테",
  "Jalisco": "할리스코",
  "Jeju": "제주",
  "Kagawa": "가가와",
  "Kagoshima": "가고시마",
  "Kanagawa": "가나가와",
  "Kansas": "캔자스",
  "Kentucky": "켄터키",
  "Kochi": "고치",
  "Kumamoto": "구마모토",
  "Kyoto": "교토",
  "La Rioja": "라리오하",
  "Lazio": "라치오",
  "Liguria": "리구리아",
  "Lombardy": "롬바르디아",
  "Louisiana": "루이지애나",
  "Lower Saxony": "니더작센",
  "Maine": "메인",
  "Manitoba": "매니토바",
  "Marche": "마르케",
  "Maryland": "메릴랜드",
  "Massachusetts": "매사추세츠",
  "Mecklenburg-Western Pomerania": "메클렌부르크포어포메른",
  "Melilla": "멜리야",
  "Michigan": "미시간",
  "Michoacán": "미초아칸",
  "Mie": "미에",
  "Minnesota": "미네소타",
  "Mississippi": "미시시피",
  "Missouri": "미주리",
  "Miyagi": "미야기",
  "Miyazaki": "미야자키",
  "Molise": "몰리세",
  "Montana": "몬태나",
  "Morelos": "모렐로스",
  "México": "멕시코주",
  "Nagano": "나가노",
  "Nagasaki": "나가사키",
  "Nara": "나라",
  "Navarre": "나바라",
  "Nayarit": "나야리트",
  "Nebraska": "네브래스카",
  "Nevada": "네바다",
  "New Brunswick": "뉴브런즈윅",
  "New Hampshire": "뉴햄프셔",
  "New Jersey": "뉴저지",
  "New Mexico": "뉴멕시코",
  "New South Wales": "뉴사우스웨일스",
  "New York": "뉴욕",
  "Newfoundland and Labrador": "뉴펀들랜드 래브라도",
  "Niigata": "니가타",
  "Normandie": "노르망디",
  "North Carolina": "노스캐롤라이나",
  "North Chungcheong": "충북",
  "North Dakota": "노스다코타",
  "North East": "노스이스트",
  "North Gyeongsang": "경북",
  "North Jeolla": "전북",
  "North Rhine-Westphalia": "노르트라인베스트팔렌",
  "North West": "노스웨스트",
  "Northern Ireland": "북아일랜드",
  "Northern Territory": "노던 준주",
  "Northwest Territories": "노스웨스트 준주",
  "Nouvelle-Aquitaine": "누벨아키텐",
  "Nova Scotia": "노바스코샤",
  "Nuevo León": "누에보레온",
  "Nunavut": "누나부트",
  "Oaxaca": "오악사카",
  "Occitanie": "옥시타니",
  "Ohio": "오하이오",
  "Oita": "오이타",
  "Okayama": "오카야마",
  "Okinawa": "오키나와",
  "Oklahoma": "오클라호마",
  "Ontario": "온타리오",
  "Oregon": "오리건",
  "Osaka": "오사카",
  "Pays de la Loire": "페이드라루아르",
  "Pennsylvania": "펜실베이니아",
  "Piedmont": "피에몬테",
  "Prince Edward Island": "프린스에드워드아일랜드",
  "Provence-Alpes-Côte d'Azur": "프로방스알프코트다쥐르",
  "Puebla": "푸에블라",
  "Quebec": "퀘벡",
  "Queensland": "퀸즐랜드",
  "Querétaro": "케레타로",
  "Quintana Roo": "킨타나로오",
  "Region of Murcia": "무르시아",
  "Rhineland-Palatinate": "라인란트팔츠",
  "Rhode Island": "로드아일랜드",
  "Saarland": "자를란트",
  "Saga": "사가",
  "Saitama": "사이타마",
  "San Luis Potosí": "산루이스포토시",
  "Sardinia": "사르데냐",
  "Saskatchewan": "서스캐처원",
  "Saxony": "작센",
  "Saxony-Anhalt": "작센안할트",
  "Schleswig-Holstein": "슐레스비히홀슈타인",
  "Scotland": "스코틀랜드",
  "Sejong": "세종",
  "Seoul": "서울",
  "Shiga": "시가",
  "Shimane": "시마네",
  "Shizuoka": "시즈오카",
  "Sicily": "시칠리아",
  "Sinaloa": "시날로아",
  "Sonora": "소노라",
  "South Australia": "사우스오스트레일리아",
  "South Carolina": "사우스캐롤라이나",
  "South Chungcheong": "충남",
  "South Dakota": "사우스다코타",
  "South East": "사우스이스트",
  "South Gyeongsang": "경남",
  "South Jeolla": "전남",
  "South West": "사우스웨스트",
  "Tabasco": "타바스코",
  "Tamaulipas": "타마울리파스",
  "Tasmania": "태즈메이니아",
  "Tennessee": "테네시",
  "Texas": "텍사스",
  "Thuringia": "튀링겐",
  "Tlaxcala": "틀락스칼라",
  "Tochigi": "도치기",
  "Tokushima": "도쿠시마",
  "Tokyo": "도쿄",
  "Tottori": "돗토리",
  "Toyama": "도야마",
  "Trentino-South Tyrol": "트렌티노알토아디제",
  "Tuscany": "토스카나",
  "Ulsan": "울산",
  "Umbria": "움브리아",
  "Utah": "유타",
  "Valencian Community": "발렌시아",
  "Veneto": "베네토",
  "Veracruz": "베라크루스",
  "Vermont": "버몬트",
  "Victoria": "빅토리아",
  "Virginia": "버지니아",
  "Wakayama": "와카야마",
  "Wales": "웨일스",
  "Washington": "워싱턴",
  "West Midlands": "웨스트미들랜즈",
  "West Virginia": "웨스트버지니아",
  "Western Australia": "웨스턴오스트레일리아",
  "Wisconsin": "위스콘신",
  "Wyoming": "와이오밍",
  "Yamagata": "야마가타",
  "Yamaguchi": "야마구치",
  "Yamanashi": "야마나시",
  "Yorkshire and the Humber": "요크셔험버",
  "Yucatán": "유카탄",
  "Yukon": "유콘",
  "Zacatecas": "사카테카스",
  "Île-de-France": "일드프랑스"
};
  var WRAPS = {
  "아과스칼리엔테스": [
    {
      "text": "아과스칼",
      "dy": "0"
    },
    {
      "text": "리엔테스",
      "dy": "1.05em"
    }
  ],
  "오스트레일리아 수도 준주": [
    {
      "text": "오스트레일리아 ",
      "dy": "0"
    },
    {
      "text": "수도 준주",
      "dy": "1.05em"
    }
  ],
  "바덴뷔르템베르크": [
    {
      "text": "바덴뷔르",
      "dy": "0"
    },
    {
      "text": "템베르크",
      "dy": "1.05em"
    }
  ],
  "바하칼리포르니아": [
    {
      "text": "바하칼리",
      "dy": "0"
    },
    {
      "text": "포르니아",
      "dy": "1.05em"
    }
  ],
  "바하칼리포르니아수르": [
    {
      "text": "바하칼리포",
      "dy": "0"
    },
    {
      "text": "르니아수르",
      "dy": "1.05em"
    }
  ],
  "발레아레스 제도": [
    {
      "text": "발레아레스 ",
      "dy": "0"
    },
    {
      "text": "제도",
      "dy": "1.05em"
    }
  ],
  "부르고뉴프랑슈콩테": [
    {
      "text": "부르고뉴",
      "dy": "0"
    },
    {
      "text": "프랑슈콩테",
      "dy": "1.05em"
    }
  ],
  "브리티시컬럼비아": [
    {
      "text": "브리티시",
      "dy": "0"
    },
    {
      "text": "컬럼비아",
      "dy": "1.05em"
    }
  ],
  "상트르발드루아르": [
    {
      "text": "상트르발",
      "dy": "0"
    },
    {
      "text": "드루아르",
      "dy": "1.05em"
    }
  ],
  "마드리드 자치주": [
    {
      "text": "마드리드 ",
      "dy": "0"
    },
    {
      "text": "자치주",
      "dy": "1.05em"
    }
  ],
  "컬럼비아 특별구": [
    {
      "text": "컬럼비아 ",
      "dy": "0"
    },
    {
      "text": "특별구",
      "dy": "1.05em"
    }
  ],
  "이스트오브잉글랜드": [
    {
      "text": "이스트오",
      "dy": "0"
    },
    {
      "text": "브잉글랜드",
      "dy": "1.05em"
    }
  ],
  "프리울리베네치아줄리아": [
    {
      "text": "프리울리베",
      "dy": "0"
    },
    {
      "text": "네치아줄리아",
      "dy": "1.05em"
    }
  ],
  "메클렌부르크포어포메른": [
    {
      "text": "메클렌부르",
      "dy": "0"
    },
    {
      "text": "크포어포메른",
      "dy": "1.05em"
    }
  ],
  "뉴펀들랜드 래브라도": [
    {
      "text": "뉴펀들랜드 ",
      "dy": "0"
    },
    {
      "text": "래브라도",
      "dy": "1.05em"
    }
  ],
  "노르트라인베스트팔렌": [
    {
      "text": "노르트라인",
      "dy": "0"
    },
    {
      "text": "베스트팔렌",
      "dy": "1.05em"
    }
  ],
  "노스웨스트 준주": [
    {
      "text": "노스웨스트 ",
      "dy": "0"
    },
    {
      "text": "준주",
      "dy": "1.05em"
    }
  ],
  "프린스에드워드아일랜드": [
    {
      "text": "프린스에드",
      "dy": "0"
    },
    {
      "text": "워드아일랜드",
      "dy": "1.05em"
    }
  ],
  "프로방스알프코트다쥐르": [
    {
      "text": "프로방스알",
      "dy": "0"
    },
    {
      "text": "프코트다쥐르",
      "dy": "1.05em"
    }
  ],
  "슐레스비히홀슈타인": [
    {
      "text": "슐레스비",
      "dy": "0"
    },
    {
      "text": "히홀슈타인",
      "dy": "1.05em"
    }
  ],
  "사우스오스트레일리아": [
    {
      "text": "사우스오스",
      "dy": "0"
    },
    {
      "text": "트레일리아",
      "dy": "1.05em"
    }
  ],
  "사우스캐롤라이나": [
    {
      "text": "사우스캐",
      "dy": "0"
    },
    {
      "text": "롤라이나",
      "dy": "1.05em"
    }
  ],
  "트렌티노알토아디제": [
    {
      "text": "트렌티노",
      "dy": "0"
    },
    {
      "text": "알토아디제",
      "dy": "1.05em"
    }
  ],
  "웨스턴오스트레일리아": [
    {
      "text": "웨스턴오스",
      "dy": "0"
    },
    {
      "text": "트레일리아",
      "dy": "1.05em"
    }
  ]
};  function fix(o){
    if (!o || typeof o !== 'object') return;
    if (typeof o.name === 'string' && M[o.name]) o.name = M[o.name];
  }
  function walkGeo(geo){
    if (!geo) return;
    Object.keys(geo).forEach(function(k){ fix(geo[k]); });
  }
  walkGeo(window.GEO);
  walkGeo(window.AU_GEO);
  walkGeo(window.FR_GEO);
  walkGeo(window.DE_GEO);
  walkGeo(window.UK_GEO);
  walkGeo(window.IT_GEO);
  walkGeo(window.ES_GEO);
  walkGeo(window.CA_GEO);
  walkGeo(window.MX_GEO);
  walkGeo(window.JP_GEO);
  walkGeo(window.KR_GEO);
  walkGeo(window.PH_GEO);
  if (window.PPC_MAP && window.PPC_MAP.geo) walkGeo(window.PPC_MAP.geo);
  if (window.USA_RULES) walkGeo(window.USA_RULES);
  [window.PH_MAP_DATA, window.JP_MAP_DATA].forEach(function(D){
    if (D && Array.isArray(D.regionGroups)) D.regionGroups.forEach(fix);
  });
  var plan = window.PPC_LABEL_PLAN;
  if (plan && Array.isArray(plan.tiers)){
    plan.tiers.forEach(function(tier){
      (tier.labels || []).forEach(function(lab){
        if (!lab || lab.typ !== 'region') return;
        if (M[lab.name]) lab.name = M[lab.name];
        if (WRAPS[lab.name]) lab.wrap = WRAPS[lab.name];
        else if (lab.wrap) lab.wrap = null;
      });
    });
  }
})();
