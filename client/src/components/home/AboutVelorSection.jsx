import { versionAssetUrl } from '../../data/products.js';

export default function AboutVelorSection() {
  return (
    <section id="about" className="about-section">
      <div className="about-silk-accent" aria-hidden="true" />

      <div className="about-container">
        <div className="about-visual-col">
          <div className="about-circle-stage">
            <div className="about-circle-ring" aria-hidden="true" />
            <div className="about-photo-frame">
              <img
                src={versionAssetUrl('/assets/images/about_velor.jpg')}
                alt="VELOR Signature Triangular Flacon in Sunlit Botanical Setting"
                className="about-photo-img"
              />
            </div>
            <div className="about-photo-caption">
              <strong>Crystal &amp; Brushed Gold Flacon</strong>
            </div>
          </div>
        </div>

        <div className="about-content-col">
          <h2 className="about-heading">
            A Fragrance Brand <br />
            Born from Elegance
          </h2>

          <p className="about-story">
            <strong>Brand Story —</strong> Born from the artistry of classic French perfumery,
            VELOR crafts modern scent architecture for discerning collectors. What began as a
            private bespoke atelier now defines confidence, warmth, and timeless poise in every
            spray.
          </p>

          <p className="about-philosophy">
            <strong>Fragrance Philosophy —</strong> We believe perfume should linger effortlessly
            from morning light to midnight. Every VELOR bottle is blended with slow-macerated
            extraits, ethically sourced botanicals, and balanced mineral woods, sealed inside our
            signature faceted glass silhouette.
          </p>

          <div className="about-pillars">
            <div className="about-pillar">
              <h4>Micro-Batch Maceration</h4>
              <p>Each extrait rests in cool dark vats for 8 weeks so top, heart, and base notes harmonize seamlessly.</p>
            </div>
            <div className="about-pillar">
              <h4>28% Extrait Concentration</h4>
              <p>Higher oil concentration ensures soft yet persistent 12–18 hour longevity without harshness.</p>
            </div>
            <div className="about-pillar">
              <h4>Signature Crystal Flaconry</h4>
              <p>Hand-finished brushed gold collars and weighty optical glass protect the fragrance from UV light.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
