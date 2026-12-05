import { useState } from 'react';
import { GENDER_CARDS } from '../../data/products.js';

function GenderCard({ card, onSelectGender }) {
  const [transform, setTransform] = useState(
    'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)'
  );
  const [glareStyle, setGlareStyle] = useState({ opacity: 0 });

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * -9;
    const rotateY = ((x - centerX) / centerX) * 9;

    setTransform(
      `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.025, 1.025, 1.025)`
    );

    const glareX = (x / rect.width) * 100;
    const glareY = (y / rect.height) * 100;
    setGlareStyle({
      background: `radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255, 255, 255, 0.25) 0%, transparent 65%)`,
      opacity: 1,
    });
  };

  const handleMouseLeave = () => {
    setTransform('perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)');
    setGlareStyle((prev) => ({ ...prev, opacity: 0 }));
  };

  return (
    <div
      className="gender-card"
      data-gender={card.gender}
      style={{ transform }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={() => onSelectGender(card.gender)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelectGender(card.gender);
        }
      }}
      aria-label={`Filter ${card.title}`}
    >
      <div className="card-glare" style={glareStyle} />
      <div className="gender-card-img-wrapper">
        <img src={card.image} alt={card.alt} className="gender-card-img" />
      </div>
      <div className="gender-card-overlay" />
      <div className="gender-card-content">
        <span className="gender-only-title">{card.title}</span>
        <span className="gender-only-underline" aria-hidden="true" />
      </div>
    </div>
  );
}

export default function GenderSection({ onSelectGender }) {
  return (
    <section id="gender" className="gender-section">
      <div className="section-header">
        <h2 className="section-title">Shop by Gender</h2>
      </div>

      <div className="gender-grid">
        {GENDER_CARDS.map((card) => (
          <GenderCard
            key={card.gender}
            card={card}
            onSelectGender={onSelectGender}
          />
        ))}
      </div>
    </section>
  );
}
