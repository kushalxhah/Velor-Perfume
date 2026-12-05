import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export default function LegalModal({ activeDoc, onSelectDoc, onClose }) {
  const [displayDoc, setDisplayDoc] = useState(activeDoc);
  const [isFlipping, setIsFlipping] = useState(false);

  useEffect(() => {
    if (activeDoc && !isFlipping) {
      setDisplayDoc(activeDoc);
    }
  }, [activeDoc, isFlipping]);

  const handleTabSwitch = (nextDoc) => {
    if (nextDoc === activeDoc || isFlipping) return;
    setIsFlipping(true);
    onSelectDoc(nextDoc);
    setTimeout(() => {
      setDisplayDoc(nextDoc);
    }, 280);
    setTimeout(() => {
      setIsFlipping(false);
    }, 560);
  };

  useEffect(() => {
    if (!activeDoc) return undefined;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const onEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', onEsc);
    };
  }, [activeDoc, onClose]);

  if (!activeDoc) return null;

  const isPrivacy = activeDoc === 'privacy';
  const showPrivacy = displayDoc === 'privacy';

  return createPortal(
    <div
      className="modal-backdrop open legal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={isPrivacy ? 'Privacy Policy' : 'Terms and Conditions'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="legal-modal-card">
        <div className="legal-modal-header">
          <div>
            <h2 className="legal-title">
              {showPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}
            </h2>
          </div>
          <button
            type="button"
            className="legal-close-btn"
            onClick={onClose}
            aria-label="Close legal dialog"
          >
            ×
          </button>
        </div>

        <div className="legal-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={isPrivacy}
            className={`legal-tab${isPrivacy ? ' active' : ''}`}
            onClick={() => handleTabSwitch('privacy')}
          >
            Privacy Policy
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isPrivacy}
            className={`legal-tab${!isPrivacy ? ' active' : ''}`}
            onClick={() => handleTabSwitch('terms')}
          >
            Terms &amp; Conditions
          </button>
        </div>

        <div className="legal-flip-scene">
          <div className={`legal-body auth-flip-card${isFlipping ? ' is-flipping' : ''}`}>
            {showPrivacy ? (
            <>
              <h3>1. Information We Collect</h3>
              <p>
                When you create an account, sign in with Google, subscribe to our newsletter, or
                place an order at VELOR Perfumes, we collect your name, email address, delivery
                address, and order history so we can fulfill your purchases and personalize your
                experience.
              </p>

              <h3>2. How We Use Your Data</h3>
              <p>
                Your details are used strictly to process orders, provide delivery updates, manage
                your saved addresses and fragrance preferences, and respond to customer care
                inquiries at <strong>info@velorperfumes.com</strong>.
              </p>

              <h3>3. Account Security &amp; Authentication</h3>
              <p>
                Passwords are stored using cryptographic hashing, and session tokens are protected.
                If you choose Continue with Google, we only receive your basic profile name, email,
                and avatar verified by Google OAuth.
              </p>

              <h3>4. Cookies &amp; Local Storage</h3>
              <p>
                We use essential browser storage to preserve your shopping bag, signed-in session,
                and fragrance quiz preferences across visits. We never sell or rent your personal
                information to third parties.
              </p>

              <h3>5. Your Rights</h3>
              <p>
                You may update your saved delivery addresses in your Profile page at any time or
                contact <strong>info@velorperfumes.com</strong> to request deletion of your account
                and associated data.
              </p>
            </>
          ) : (
            <>
              <p className="legal-updated">Last Updated: December 2026</p>

              <h3>1. Boutique Orders &amp; Pricing</h3>
              <p>
                All prices on VELOR Perfumes are listed in Indian Rupees (₹) and are inclusive of
                applicable taxes. Custom 5-Pack Box bundles are priced at ₹3,999 when all 5
                fragrance slots are selected.
              </p>

              <h3>2. Payments &amp; Verification</h3>
              <p>
                We accept Card, UPI, and Cash on Delivery. Orders are confirmed once checkout is
                completed and an order reference code (for example, <code>VLR-...</code>) is
                issued.
              </p>

              <h3>3. Shipping &amp; Delivery</h3>
              <p>
                Orders above ₹3,000 qualify for complimentary insured delivery across India.
                Standard delivery charges of ₹199 apply to orders of ₹3,000 or below.
              </p>

              <h3>4. Returns &amp; Damaged Items</h3>
              <p>
                For hygiene and artisanal formulation reasons, opened perfume flacons cannot be
                returned. If your order arrives damaged or incorrect, contact{' '}
                <strong>info@velorperfumes.com</strong> within 48 hours of delivery for a prompt
                replacement.
              </p>

              <h3>5. Intellectual Property</h3>
              <p>
                All VELOR Perfumes trademarks, triangular flacon designs, photography, and fragrance
                descriptions belong exclusively to VELOR Perfumes and may not be reproduced without
                permission.
              </p>
            </>
          )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
