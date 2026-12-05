export default function Footer({ onNavigateHome, onOpenAllProducts, onOpenLegal }) {
  return (
    <footer className="footer-luxury">
      <div className="home-curve-arch-bottom footer-top-curve" aria-hidden="true">
        <svg viewBox="0 0 1440 90" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M0,0 Q360,90 720,70 Q1080,50 1440,90 L1440,0 Z" fill="rgba(250, 247, 242, 0.72)" />
          <path d="M0,0 Q360,90 720,70 Q1080,50 1440,90" fill="none" stroke="rgba(196,155,82,0.28)" strokeWidth="1.3" />
        </svg>
      </div>
      <div className="footer-top">
        <div className="footer-brand">
          <div className="footer-brand-lockup">
            <svg viewBox="0 0 36 30" width="28" height="24" fill="none" aria-hidden="true">
              <path
                d="M4 5L18 26L32 5M9.5 5L18 18.5L26.5 5"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div>
              <h3>VELOR</h3>
              <span className="footer-brand-sub">PERFUMES</span>
            </div>
          </div>
          <p className="footer-tagline">Scent of Elegance</p>
          <p>
            Haute parfumerie crafted in small batches with rare botanical absolutes, triangular
            crystal glass flacons, and enduring extrait longevity.
          </p>
        </div>

        <div className="footer-col">
          <h4>Quick Links</h4>
          <ul>
            <li>
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateHome?.('hero');
                }}
              >
                Home
              </a>
            </li>
            <li>
              <a
                href="/#gender"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateHome?.('gender');
                }}
              >
                Shop by Gender
              </a>
            </li>
            <li>
              <a
                href="/all-products"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenAllProducts?.('all');
                }}
              >
                All Products
              </a>
            </li>
            <li>
              <a
                href="/#about"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateHome?.('about');
                }}
              >
                About VELOR
              </a>
            </li>
          </ul>
        </div>

        <div className="footer-col">
          <h4>Collections</h4>
          <ul>
            <li>
              <a
                href="/all-products?category=her"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenAllProducts?.('her');
                }}
              >
                For Her
              </a>
            </li>
            <li>
              <a
                href="/all-products?category=him"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenAllProducts?.('him');
                }}
              >
                For Him
              </a>
            </li>
            <li>
              <a
                href="/all-products?category=unisex"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenAllProducts?.('unisex');
                }}
              >
                Unisex
              </a>
            </li>
          </ul>
        </div>

        <div className="footer-col">
          <h4>Connect</h4>
          <p className="footer-cities">
            Surendranagar • Ahmedabad • Mumbai • Surat
          </p>
          <p className="footer-contact-info">
            Contact: kushalkshah1606@gmail.com
          </p>
        </div>
      </div>

      <div className="footer-bottom">
        <div>© 2026 VELOR Perfumes. All rights reserved.</div>
        <div className="footer-bottom-links">
          <a
            href="/privacy"
            onClick={(e) => {
              e.preventDefault();
              onOpenLegal?.('privacy');
            }}
          >
            Privacy Policy
          </a>
          <a
            href="/terms"
            onClick={(e) => {
              e.preventDefault();
              onOpenLegal?.('terms');
            }}
          >
            Terms &amp; Conditions
          </a>
        </div>
      </div>
    </footer>
  );
}
