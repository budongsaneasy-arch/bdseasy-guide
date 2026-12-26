import { defineConfig, type HeadConfig } from 'vitepress'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { GA4_ID, NAVER_ANALYTICS_ID, NAVER_SITE_VERIFICATION } from './analytics.js'

// 첫 화면에 쓸 "가이드 전체의 마지막 수정일"입니다.
// 글(.md)이 마지막으로 바뀐 커밋 날짜를 빌드할 때 한 번 읽습니다.
// 대표님이 날짜를 직접 적으실 일은 없습니다.
//
// ※ .md 만 봅니다. 디자인(CSS)이나 설정만 손봐도 날짜가 올라가면
//    읽는 분이 "내용이 바뀌었나" 하고 헛걸음하시기 때문입니다.
//
// ※ 이력을 다 받아와야 날짜가 나옵니다. 배포 워크플로의 fetch-depth: 0 이 그 역할입니다.
const lastDocChange = (() => {
  try {
    // 이 파일이 있는 docs/.vitepress/ 의 한 단계 위 = docs/
    // 어디서 빌드를 돌려도 같은 폴더를 보도록 경로를 직접 잡습니다.
    const docsDir = fileURLToPath(new URL('..', import.meta.url))
    // 셸을 거치지 않습니다 — 윈도우 cmd 에서는 따옴표가 그대로 넘어가 '*.md' 가 깨집니다.
    const out = execFileSync(
      'git',
      ['log', '-1', '--format=%cI', '--', '*.md'],
      { cwd: docsDir, encoding: 'utf8' }
    ).trim()
    return out || null
  } catch {
    return null
  }
})()

// 가이드 버전 — 사이트에 올린(배포한) 날짜입니다. 예: 2026.12.24
// 배포할 때 붙이는 태그(deploy-20261224-1)에서 날짜만 읽습니다.
// 대표님이 직접 적으실 일은 없습니다. 배포하면 따라 바뀝니다.
//
// ※ 위의 "마지막 수정일"과는 다른 날짜입니다. 그쪽은 글을 고친 날, 이쪽은 사이트에 올린 날.
// ※ 같은 날 여러 번 배포해도 표시는 날짜까지만 합니다.
const guideVersion = (() => {
  const fromTag = (tag: string | undefined) => {
    const m = /^deploy-(\d{4})(\d{2})(\d{2})-\d+$/.exec((tag || '').trim())
    return m ? `${m[1]}.${m[2]}.${m[3]}` : null
  }
  // 배포 중에는 지금 올리는 태그 이름이 그대로 넘어옵니다
  const deploying = fromTag(process.env.GITHUB_REF_NAME)
  if (deploying) return deploying
  // 내 컴퓨터에서 볼 때는 마지막으로 배포한 태그를 씁니다
  try {
    return fromTag(execFileSync(
      'git',
      ['describe', '--tags', '--abbrev=0', '--match', 'deploy-*'],
      { cwd: fileURLToPath(new URL('.', import.meta.url)), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
    ))
  } catch {
    return null
  }
})()

// ─────────────────────────────────────────────────────────────
//  ★ 대표님이 손대실 곳은 딱 두 군데입니다 ★
//
//  1) base
//     - ★ 2026.09 guide.bdseasy.com 도메인을 연결해서 '/' 로 바꿨습니다. 그대로 두세요.
//     - 도메인을 떼고 GitHub Pages 기본 주소로 돌아가실 때만  →  '/bdseasy-guide/'
//     - 도메인 이름은 docs/public/CNAME 에 있습니다. 이 파일이 있어야 배포할 때
//       도메인이 풀리지 않습니다 (빌드 결과에 같이 들어갑니다)
//
//  2) sidebar
//     - 문서를 새로 추가하면 아래 sidebar 목록에 한 줄 넣으면 끝입니다
//     - 헷갈리면 Claude에게 "이 문서 사이드바에 추가해줘" 하고 말씀하세요
// ─────────────────────────────────────────────────────────────

const base = '/'

// 사이트 이름과 한 줄 설명. 제목·설명문·공유 미리보기가 모두 이 둘을 씁니다.
const SITE_NAME = '부동산이지 사용 가이드'
const SITE_DESCRIPTION = '공인중개사를 위한 부동산이지 사용법. 계약서·확인설명서·공적장부·네이버 광고.'

// ─────────────────────────────────────────────────────────────
//  방문자 분석 — 누가 어느 문서를 보는지 셉니다
//
//  ★ 측정 ID 는 이 파일이 아니라 docs/.vitepress/analytics.js 에서 고칩니다.
//    여기는 그 ID 로 무엇을 불러올지만 정해 둔 곳입니다.
//
//  ★ ID 가 비어 있으면 그 줄을 아예 건너뜁니다.
//    스크립트가 안 들어가므로 쿠키도 생기지 않습니다.
//
//  ※ 화면을 넘길 때 조회를 한 번씩 보내는 일은 여기서 하지 않습니다.
//    docs/.vitepress/theme/index.js 가 맡고 있습니다. 두 번 세지 않으려고
//    아래에서는 '처음 한 번 자동으로 보내기'를 꺼 두었습니다.
// ─────────────────────────────────────────────────────────────
const analyticsHead: HeadConfig[] = []

// 네이버 서치어드바이저 소유권 확인. 구글 서치콘솔 태그와 같은 역할입니다.
//  값 받는 곳 : searchadvisor.naver.com → 웹마스터도구 → 사이트 등록
if (NAVER_SITE_VERIFICATION) {
  analyticsHead.push(['meta', { name: 'naver-site-verification', content: NAVER_SITE_VERIFICATION }])
}

// 구글 애널리틱스 4
//  send_page_view: false — 들어온 첫 화면을 구글이 알아서 세지 않게 막습니다.
//  대신 테마가 화면마다 한 번씩 직접 보냅니다. 안 막으면 첫 화면만 두 번 세집니다.
if (GA4_ID) {
  analyticsHead.push(
    ['script', { async: '', src: `https://www.googletagmanager.com/gtag/js?id=${GA4_ID}` }],
    ['script', {}, [
      'window.dataLayer = window.dataLayer || [];',
      'function gtag(){dataLayer.push(arguments);}',
      "gtag('js', new Date());",
      `gtag('config', '${GA4_ID}', { send_page_view: false });`
    ].join('\n')]
  )
}

// 네이버 애널리틱스
//  네이버가 주는 설치 스니펫 그대로입니다. 주소와 호출 방식을 임의로 바꾸지 마세요.
//  (검색광고 전환추적 쪽 안내문에는 inflow() 가 같이 나오는데, 애널리틱스는 쓰지 않습니다)
//
//  wcslog.js 에는 async 를 붙이지 않습니다. 화면이 그려지기 전에 먼저 올라와 있어야
//  테마가 조회를 보낼 수 있습니다.
if (NAVER_ANALYTICS_ID) {
  analyticsHead.push(
    ['script', { src: 'https://wcs.pstatic.net/wcslog.js' }],
    ['script', {}, [
      'window.wcs_add = window.wcs_add || {};',
      `window.wcs_add['wa'] = '${NAVER_ANALYTICS_ID}';`
    ].join('\n')]
  )
}

export default defineConfig({
  base,
  lang: 'ko-KR',
  title: SITE_NAME,
  description: SITE_DESCRIPTION,

  // 각 문서 아래에 "최종 수정일"이 자동으로 붙습니다.
  // 대표님이 날짜를 직접 적을 필요가 없습니다 — 저장한 날짜가 그대로 들어갑니다.
  lastUpdated: true,

  cleanUrls: true,
  ignoreDeadLinks: true,

  // DM 발송 문서는 개발팀 수정이 끝날 때까지 사이트에 올리지 않습니다 (2026-12-07 대표님 결정).
  // 올릴 때: 이 줄을 지우고, 아래 sidebar 의 DM 줄과 reference/plan.md 의 DM tip 주석을 풉니다.
  // 그림은 hold/dm-send-images/ 에 옮겨 두었습니다. 올릴 때 docs/public/images/ 로 되돌립니다 (최종 화면으로 다시 찍을 예정).
  srcExclude: ['howto/dm-send.md'],

  // 구글 검색에 사이트맵을 알려줍니다. /sitemap.xml 로 만들어집니다.
  sitemap: { hostname: 'https://guide.bdseasy.com' },

  // ── 링크를 공유할 때 보이는 제목·설명문 ─────────────────────
  //  카톡·네이버 카페·블로그에 주소를 붙여 넣으면 이 값이 미리보기로 뜹니다.
  //
  //  ★ 문서마다 달라야 합니다. 예전에는 설정에 한 줄로 박아 두어서
  //    어느 문서를 공유해도 「부동산이지 사용 가이드」 하나로만 보였습니다.
  //    이제 빌드할 때 문서 제목(맨 위 `# 제목`)으로 채웁니다.
  //
  //  ※ 설명문은 문서 맨 위 frontmatter 의 `description:` 을 씁니다.
  //    적지 않으면 사이트 설명으로 대신합니다. 문서마다 한 줄씩 적어 두면
  //    검색 결과와 공유 미리보기가 그만큼 또렷해집니다.
  // ────────────────────────────────────────────────────────────
  transformPageData(pageData) {
    const isHome = pageData.frontmatter.layout === 'home'
    const title = isHome || !pageData.title
      ? SITE_NAME
      : `${pageData.title} | ${SITE_NAME}`
    const description =
      pageData.frontmatter.description || pageData.description || SITE_DESCRIPTION

    pageData.frontmatter.head ??= []
    pageData.frontmatter.head.push(
      ['meta', { property: 'og:title', content: title }],
      ['meta', { property: 'og:description', content: description }]
    )
  },

  head: [
    ['meta', { name: 'theme-color', content: '#14459E' }],

    // 구글 서치콘솔 소유권 확인. 지우면 확인이 풀립니다.
    ['meta', { name: 'google-site-verification', content: '_9G_gvgfhAjWAhTw7ITftGe5qS63Wowe5c2mlfx6D9I' }],
    // og:title 과 og:description 은 여기 두지 않습니다.
    // 문서마다 달라야 해서 아래 transformPageData 가 빌드할 때 채웁니다.
    ['meta', { property: 'og:locale', content: 'ko_KR' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:site_name', content: SITE_NAME }],

    // ── 글꼴 ──────────────────────────────────────────────
    //  본문은 Pretendard(한글 화면용), 제목·경로는 IBM Plex.
    //  아래 세 줄을 지우면 글꼴이 시스템 기본으로 돌아갑니다.
    ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
    ['link', {
      rel: 'stylesheet',
      href: 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css'
    }],
    ['link', {
      rel: 'stylesheet',
      href: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap'
    }],

    // ── 방문 통계 (Cloudflare Web Analytics) ────────────────
    //  몇 명이 어느 문서를 보는지만 셉니다.
    //  쿠키를 쓰지 않고 개별 방문자를 추적하지 않아 동의 배너가 필요 없습니다.
    //  아래 토큰은 비밀값이 아닙니다 — 방문자 모두에게 보이는 값입니다.
    //  통계 보기: Cloudflare 대시보드 → Analytics → Web Analytics
    ['script', {
      defer: '',
      src: 'https://static.cloudflareinsights.com/beacon.min.js',
      'data-cf-beacon': '{"token": "f23fae77869240ce98ec874e61659c54", "spa": true}'
    }],

    // ── 방문자 분석 (구글 애널리틱스 · 네이버 애널리틱스) ──────
    //  바로 위 Cloudflare 와 겹치는 것이 아니라 보는 것이 다릅니다.
    //  Cloudflare = 쿠키 없이 방문 수만. 아래 = 어떤 검색어로 들어와
    //  어느 문서까지 읽었는지. 자세히 보려면 쿠키를 씁니다.
    //
    //  측정 ID 는 docs/.vitepress/analytics.js 에서 고칩니다.
    //  비어 있으면 아래 줄은 아무것도 들어가지 않습니다.
    ...analyticsHead
  ],

  themeConfig: {
    siteTitle: '부동산이지 사용 가이드',

    // 첫 화면 맨 아래에 찍힙니다 (문서 페이지의 "최종 수정일"과 같은 출처)
    ezLastDocChange: lastDocChange,

    // 상단 제목 옆과 첫 화면 맨 아래에 찍힙니다 (배포 태그의 날짜)
    ezVersion: guideVersion,

    nav: [
      { text: '시작하기', link: '/start/first-contract' },
      { text: '업무별 방법', link: '/howto/public-records' },
      { text: '화면 설명', link: '/reference/' },
      { text: '배경 개념', link: '/concept/why-records-first' },
      { text: '부동산이지 열기 ↗', link: 'https://bdseasy.com/' }
    ],

    // ── 문서를 네 종류로만 나눕니다 (Diátaxis) ──
    //  1. 시작하기   : 처음 온 사람이 순서대로 따라가는 것. 1~2개만.
    //  2. 업무별 방법 : 하나의 일을 끝내는 법. 대부분이 여기.
    //  3. 화면 설명   : 각 버튼이 뭘 하는지. 찾아보는 용도.
    //  4. 배경 개념   : 왜 이런 게 있는지. 대표님 전문성이 들어가는 곳.
    sidebar: [
      {
        text: '시작하기',
        collapsed: false,
        items: [
          { text: '가입부터 첫 계약서까지', link: '/start/first-contract' }
        ]
      },
      {
        text: '업무별 방법',
        collapsed: false,
        items: [
          { text: '공적장부 한 번에 발급하기', link: '/howto/public-records' },
          { text: '등기 변동 알림 받기', link: '/howto/registry-alarm' },
          { text: '매물 접수하기', link: '/howto/property-register' },
          { text: '매물 사진 한 곳에서 관리하기', link: '/howto/photo-gallery' },
          { text: '신축 단지 원장 신청하기 (임시원장)', link: '/howto/temp-ledger' },
          { text: '네이버 매물 보고 바로 접수하기', link: '/howto/n-monitoring' },
          { text: '네이버에 매물 광고하기', link: '/howto/naver-ad' },
          { text: '이지허브에 매물 올리고 의뢰 받기', link: '/howto/ez-hub' },
          { text: '매물 브리핑 인쇄하기', link: '/howto/property-briefing' },
          { text: '가계약 문자 보내기', link: '/howto/pre-contract-sms' },
          { text: '아파트 매매계약서 쓰기', link: '/howto/contract-apartment' },
          { text: '확인설명서 작성하기 (주거용)', link: '/howto/confirmation-form' },
          { text: '계약에 필요한 서류 챙기기', link: '/howto/contract-forms' },
          { text: '전세·월세 계약서 쓰기', link: '/howto/contract-lease' },
          { text: '분양권 매매계약서 쓰기', link: '/howto/contract-presale' },
          { text: '입주권 매매계약서 쓰기', link: '/howto/contract-redevelopment' },
          { text: '권리금 계약서 쓰기', link: '/howto/contract-premium' },
          { text: '계약 단계별 안내문자 보내기', link: '/howto/contract-sms' },
          { text: '계약서 공유해서 공동중개하기', link: '/howto/contract-share' },
          { text: '임대차 만기일 관리하기', link: '/howto/lease-expiry' },
          { text: '다가구·상가 호실별로 관리하기', link: '/howto/partial-lease' },
          { text: '고객 의뢰 접수하고 관리하기', link: '/howto/request' },
          { text: '고객 등록하고 관리하기', link: '/howto/customer' },
          { text: '고객 한 번에 불러오기', link: '/howto/customer-import' },
          { text: '일정 관리하기', link: '/howto/calendar' },
          { text: '부동산이지 앱 설치하고 쓰기', link: '/howto/app' },
          { text: '통화 녹음을 AI로 요약하기', link: '/howto/call-summary' },
          // { text: '단지 소유자에게 DM 보내기', link: '/howto/dm-send' },  // 배포 보류 중 — 위 srcExclude 참고
          { text: '직원 등록하고 배분비율 정하기', link: '/howto/staff' },
          { text: '매출 관리하기', link: '/howto/sales' },
          { text: '등기 열람 포인트 충전하기', link: '/howto/points' }
        ]
      },
      {
        text: '화면 설명',
        collapsed: false,
        items: [
          { text: '요금제 — 베이직·플러스·프로', link: '/reference/plan' },
          { text: '공적장부 — 서류와 수수료', link: '/reference/public-records-fee' },
          { text: '네이버 광고 — 가격과 노출순위', link: '/reference/naver-ad-price' },
          { text: '알림 — 만료·한도 문자와 팝업', link: '/reference/alerts' },
          { text: '화면 설명 보는 법', link: '/reference/' }
        ]
      },
      {
        text: '배경 개념',
        collapsed: false,
        items: [
          { text: '왜 대장이 먼저인가', link: '/concept/why-records-first' },
          { text: '고객을 왜 한 곳에 모으나', link: '/concept/why-one-customer' },
          { text: '네이버 부동산 CP 연동이란', link: '/concept/naver-cp' }
        ]
      }
    ],

    // 사이트 안에서 검색이 됩니다. 별도 설정이나 비용이 없습니다.
    search: {
      provider: 'local',
      options: {
        miniSearch: {
          searchOptions: {
            fuzzy: 0.2,
            prefix: true,
            boost: { title: 4, text: 2, titles: 1 }
          }
        },
        translations: {
          button: { buttonText: '검색', buttonAriaLabel: '검색' },
          modal: {
            displayDetails: '자세히 보기',
            resetButtonTitle: '검색어 지우기',
            backButtonTitle: '닫기',
            noResultsText: '검색 결과가 없습니다',
            footer: {
              selectText: '선택',
              navigateText: '이동',
              closeText: '닫기'
            }
          }
        }
      }
    },

    outline: { level: [2, 3], label: '이 문서의 목차' },

    docFooter: { prev: '이전 문서', next: '다음 문서' },
    lastUpdatedText: '최종 수정일',
    darkModeSwitchLabel: '화면 모드',
    lightModeSwitchTitle: '밝게',
    darkModeSwitchTitle: '어둡게',
    returnToTopLabel: '위로',
    sidebarMenuLabel: '목차',

    // 각 문서 하단에 "이 문서 고쳐주세요" 링크가 붙습니다.
    // 문서 하단의 "틀린 점 알려주기" 링크입니다.
    // 읽는 분은 개업공인중개사이지 개발자가 아니라, GitHub 편집 화면이 아니라
    // 부동산이지 고객센터의 문의하기로 보냅니다.
    editLink: {
      pattern: 'https://bdseasy.com/board',
      text: '이 문서에서 틀린 점 알려주기'
    },

    footer: {
      message: '문의 help@neobsoft.co.kr · 010-4847-5350',
      copyright: '네오비소프트 · 부동산이지'
    }
  }
})
