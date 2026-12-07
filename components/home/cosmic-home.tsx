import Link from "next/link";
import { PRODUCTS } from "@/lib/products";

const methods = [
  { name: "자미두수", englishName: "Zi Wei Dou Shu", percent: 50, tone: "purple" },
  { name: "사주명리학", englishName: "Four Pillars", percent: 30, tone: "pink" },
  { name: "서양 점성술", englishName: "Western Astrology", percent: 20, tone: "blue" },
];

function StarMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" fill="none" className="brand-mark">
      <path d="M16 2.5 19.6 12.4 29.5 16l-9.9 3.6L16 29.5l-3.6-9.9L2.5 16l9.9-3.6L16 2.5Z" fill="currentColor" />
      <circle cx="16" cy="16" r="3.2" fill="var(--deep-space)" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="arrow-icon">
      <path d="M4.2 10h11.6M10.2 4.4 15.8 10l-5.6 5.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function OrbitArtwork() {
  return (
    <div className="orbit-art" aria-label="서로 다른 세 가지 운세 해석 방식이 하나의 우주에서 만나는 모습을 표현한 그래픽">
      <div className="orbit-glow" />
      <div className="orbit orbit-one" />
      <div className="orbit orbit-two" />
      <div className="orbit orbit-three" />
      <div className="orbit-core">
        <span className="core-spark">✦</span>
        <span className="core-label">YOUR<br />UNIVERSE</span>
      </div>
      <span className="orbit-point point-one" />
      <span className="orbit-point point-two" />
      <span className="orbit-point point-three" />
      <span className="orbit-star star-one">✦</span>
      <span className="orbit-star star-two">✧</span>
      <span className="orbit-star star-three">·</span>
      <div className="orbit-note note-top"><span>紫微斗數</span><b>자미두수</b></div>
      <div className="orbit-note note-right"><span>FOUR PILLARS</span><b>사주명리학</b></div>
      <div className="orbit-note note-bottom"><span>ASTROLOGY</span><b>서양 점성술</b></div>
    </div>
  );
}

export function CosmicHome() {
  return (
    <div className="site-shell">
      <header className="site-header" id="top">
        <a className="brand" href="#top" aria-label="COSMIC FORTUNE 홈">
          <span className="brand-icon"><StarMark /></span>
          <span className="brand-wordmark">COSMIC <span>FORTUNE</span></span>
        </a>
        <nav className="desktop-nav" aria-label="주요 메뉴">
          <a href="#readings">운세 서비스</a>
          <a href="#method">분석 방식</a>
        </nav>
        <a className="header-link" href="#readings">나의 우주 둘러보기 <ArrowIcon /></a>
      </header>

      <main>
        <section className="hero-section section-wrap">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot" /> THREE WAYS TO READ YOUR STARS</div>
            <h1>별의 흐름으로<br />읽는 <span>새로운 나</span></h1>
            <p className="hero-description">
              동양의 지혜와 서양의 별자리가 만난<br />
              완벽한 나만의 우주
            </p>
            <div className="hero-actions">
              <a className="button button-primary" href="#readings">운세 서비스 둘러보기 <ArrowIcon /></a>
              <a className="text-link" href="#method">COSMIC FORTUNE은? <span>↓</span></a>
            </div>
            <div className="hero-footnote"><span className="footnote-line" />세 가지 해석, 하나의 나를 위한 리딩</div>
          </div>
          <div className="hero-visual"><OrbitArtwork /></div>
          <div className="hero-bottom-rule"><span>01 — YOUR STORY, WRITTEN IN THE STARS</span><span>SCROLL TO EXPLORE ↓</span></div>
        </section>

        <section className="readings-section section-wrap" id="readings">
          <div className="section-heading">
            <div>
              <div className="eyebrow section-eyebrow">A GUIDE FOR EVERY MOMENT</div>
              <h2>지금 궁금한 이야기를<br className="mobile-break" /> 골라보세요<span className="heading-period">.</span></h2>
            </div>
            <p>삶의 여러 순간에 필요한<br />별의 이야기를 준비하고 있어요.</p>
          </div>
          <div className="reading-grid">
            {PRODUCTS.map((reading) => (
              <Link className={`reading-card tone-${reading.tone}`} href={`/intake/${reading.id}`} key={reading.id}>
                <div className="card-topline"><span>{reading.number} / 03</span><span className="coming-soon">정보 입력</span></div>
                <div className="card-symbol" aria-hidden="true">{reading.symbol}</div>
                <div className="card-copy">
                  <p className="card-english">{reading.englishName}</p>
                  <h3>{reading.name}</h3>
                  <p className="card-description">{reading.description}</p>
                </div>
                <div className="card-bottom"><span>정보 입력하기</span><span className="card-arrow"><ArrowIcon /></span></div>
              </Link>
            ))}
          </div>
        </section>

        <section className="method-section" id="method">
          <div className="method-inner section-wrap">
            <div className="method-copy">
              <div className="eyebrow section-eyebrow">THE COSMIC METHOD</div>
              <h2>오래된 지혜를 모아,<br /><span>더욱 완벽한 시선으로.</span></h2>
              <p>서로 다른 세 가지 해석 체계를 하나의 관점으로 엮어<br />깊이 있는 리딩을 제공합니다.</p>
              <div className="method-caption"><span>OUR BLEND</span><span>THREE PERSPECTIVES · ONE YOU</span></div>
            </div>
            <div className="method-chart" aria-label="분석 비중: 자미두수 50퍼센트, 사주명리학 30퍼센트, 서양 점성술 20퍼센트">
              {methods.map((method) => (
                <div className={`method-row tone-${method.tone}`} key={method.name}>
                  <div className="method-row-heading"><span>{method.name}<small>{method.englishName}</small></span><strong>{method.percent}<i>%</i></strong></div>
                  <div className="method-track"><span style={{ width: `${method.percent}%` }} /></div>
                </div>
              ))}
              <p className="method-disclaimer">* 각 해석 방식의 비중을 반영한 서비스 방향입니다.</p>
            </div>
          </div>
        </section>

        <section className="closing-section section-wrap">
          <span className="closing-spark" aria-hidden="true">✦</span>
          <p>YOUR NEXT CHAPTER IS WRITTEN IN THE STARS</p>
          <h2>당신의 우주를<br className="mobile-break" /> 만날 준비 중이에요.</h2>
          <a className="button button-secondary" href="#top">처음으로 돌아가기 <span>↑</span></a>
        </section>
      </main>

      <footer className="site-footer section-wrap">
        <a className="brand footer-brand" href="#top"><span className="brand-icon"><StarMark /></span><span className="brand-wordmark">COSMIC <span>FORTUNE</span></span></a>
        <p>© 2026 COSMIC FORTUNE. 별을 읽고, 나를 알아가는 시간.</p>
      </footer>
    </div>
  );
}
