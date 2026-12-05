import { HERO_SLIDES } from '../../data/products.js';

export default function HeroSlideshow({ user }) {
  const hero = HERO_SLIDES[0];
  const displayName = String(user?.name || '').trim();

  return (
    <section id="hero" className="hero-section">
      <div className="hero-stage">
        <div className="hero-media-backdrop">
          <img
            src={hero.image}
            alt={hero.alt}
            className="hero-img-backdrop"
          />
          <div className="hero-rtl-fade" aria-hidden="true" />
        </div>

        <div className="hero-written-overlay">
          <div className="hero-content-box">
            {displayName && (
              <p className="hero-user-greeting">
                Hello, <span>{displayName}</span>
              </p>
            )}
            <h1 className="hero-title">
              More Than a Fragrance
              <br />
              It&apos;s a <em className="hero-title-accent">Feeling</em>
            </h1>
          </div>
        </div>
      </div>
    </section>
  );
}
