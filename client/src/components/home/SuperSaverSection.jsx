import { versionAssetUrl } from '../../data/products.js';

export default function SuperSaverSection({ onClaimDeal }) {
  return (
    <section id="deal" className="deal-banner-section">
      <div className="deal-container">
        <div className="deal-image-wrapper">
          <div className="deal-pack5-frame">
            <img
              src={versionAssetUrl('/assets/quick%20view/31.png')}
              alt="VELOR Pack of 5 Signature Triangular Perfume Collection"
              className="deal-pack5-img"
            />
            <div className="deal-pack5-veil" aria-hidden="true" />
          </div>
        </div>

        <div className="deal-info-content">
          <h2>
            Get Any 5 Fragrances <br />
            <span className="deal-gold-highlight">@ ₹3,999 Only</span>
          </h2>

          <div className="deal-price-display">
            <span className="deal-price-big">₹3,999</span>
            <span className="deal-original-strike">₹5,499</span>
            <span className="deal-savings-tag">You Save ₹1,500</span>
          </div>

          <ul className="deal-perks-list">
            <li className="deal-perk-item">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
              Mix &amp; match any 5 scents across Her, Him &amp; Unisex
            </li>
            <li className="deal-perk-item">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
              Signature ivory &amp; gold velvet gift box included
            </li>
            <li className="deal-perk-item">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
              Free express insured delivery across India
            </li>
          </ul>

          <button
            className="btn-gold-luxury"
            onClick={onClaimDeal}
          >
            Build Your 5-Pack Box
          </button>
        </div>
      </div>
    </section>
  );
}
