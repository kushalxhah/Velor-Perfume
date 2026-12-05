const PRIVACY_SECTIONS = [
  {
    title: '1. Information We Collect',
    body: 'When you create an account, sign in with Google, subscribe to our VIP circle, or place an order at VELOR Perfumes, we collect your name, email address, delivery address, and order history so we can fulfill your purchases and personalize your boutique experience.',
  },
  {
    title: '2. How We Use Your Data',
    body: 'Your details are used strictly to process orders, provide delivery updates, manage your saved addresses and fragrance preferences, and respond to customer care inquiries sent to kushalkshah1606@gmail.com.',
  },
  {
    title: '3. Account Security & Authentication',
    body: 'Account passwords are stored using salted cryptographic hashing, and session cookies are protected with HttpOnly security attributes. When you choose Continue with Google, we only receive your verified name, email address, and profile avatar.',
  },
  {
    title: '4. Essential Storage & Privacy Commitment',
    body: 'We use essential cookies and browser storage solely to preserve your shopping bag, signed-in session, and 5-Pack selections. We never sell, rent, or trade your personal information to third parties.',
  },
  {
    title: '5. Account Access & Deletion',
    body: 'You may review your orders and update saved delivery addresses in your Profile page at any time, or email kushalkshah1606@gmail.com to request modification or removal of your account data.',
  },
];

const TERMS_SECTIONS = [
  {
    title: '1. Boutique Orders & Pricing',
    body: 'All prices on VELOR Perfumes are listed in Indian Rupees (₹) and are inclusive of applicable taxes. The Custom 5-Perfume Box bundle is priced at ₹3,999 when 5 fragrance selections are completed.',
  },
  {
    title: '2. Payments & Order Confirmation',
    body: 'We accept Card, UPI, and Cash on Delivery. Once checkout is completed, your order is recorded with a unique VELOR order reference and reviewed for dispatch confirmation.',
  },
  {
    title: '3. Shipping & Insured Delivery',
    body: 'Orders above ₹3,000 qualify for complimentary insured express delivery across India. A standard insured delivery fee of ₹199 applies to orders of ₹3,000 or below.',
  },
  {
    title: '4. Returns & Damaged Flacons',
    body: 'For hygiene and small-batch artisanal formulation standards, opened perfume flacons cannot be returned. If an item arrives damaged or incorrect, write to kushalkshah1606@gmail.com within 48 hours of delivery for a prompt replacement.',
  },
  {
    title: '5. Intellectual Property',
    body: 'All VELOR Perfumes trademarks, triangular crystal flacon designs, editorial imagery, and fragrance compositions belong exclusively to VELOR Perfumes and may not be reproduced without written permission.',
  },
];

export default function LegalPage({ doc = 'privacy', onSwitchDoc, onBack }) {
  const isPrivacy = doc !== 'terms';
  const sections = isPrivacy ? PRIVACY_SECTIONS : TERMS_SECTIONS;

  return (
    <section
      className="legal-doc-page"
      aria-label={isPrivacy ? 'Privacy Policy' : 'Terms and Conditions'}
    >
      <div className="legal-doc-container">
        <div className="legal-doc-topbar">
          <button type="button" className="auth-back-btn" onClick={onBack}>
            ← Back to Home
          </button>

          <div className="legal-doc-switch" role="tablist" aria-label="Legal documents">
            <button
              type="button"
              role="tab"
              aria-selected={isPrivacy}
              className={`legal-switch-pill${isPrivacy ? ' active' : ''}`}
              onClick={() => onSwitchDoc?.('privacy')}
            >
              Privacy Policy
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isPrivacy}
              className={`legal-switch-pill${!isPrivacy ? ' active' : ''}`}
              onClick={() => onSwitchDoc?.('terms')}
            >
              Terms &amp; Conditions
            </button>
          </div>
        </div>

        <h1 className="legal-doc-title">
          {isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}
        </h1>

        <div className="legal-doc-sections">
          {sections.map((section) => (
            <article key={section.title} className="legal-doc-block">
              <h2>{section.title}</h2>
              <p>{section.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
