const BENEFITS = [
  {
    id: 'quality',
    title: 'Premium Quality',
    description: 'Crafted with the finest rare oils & natural botanicals.',
    icon: (
      <svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 6h18l5 8-14 14L2 14l5-8z" />
        <path d="M2 14h28M11 6l-2 8 7 14 7-14-2-8" />
      </svg>
    ),
  },
  {
    id: 'longevity',
    title: 'Long-Lasting Fragrance',
    description: 'Rich extrait concentrations designed to stay fresh all day.',
    icon: (
      <svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M25 6C15 6 7 13 7 23c0 1.2.2 2.2.5 3.1C16.5 25.5 25 18 25 6z" />
        <path d="M7 26c4-5 9.5-10.5 16-14" />
      </svg>
    ),
  },
  {
    id: 'packaging',
    title: 'Elegant Packaging',
    description: 'Crystal-faceted caps, brushed gold collars & collector cases.',
    icon: (
      <svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="12" width="24" height="4" rx="1" />
        <path d="M6 16v11h20V16" />
        <path d="M16 12v15" />
        <path d="M16 12c-2.5 0-5.5-1.5-5.5-4s3-3 5.5 4zm0 0c2.5 0 5.5-1.5 5.5-4s-3-3-5.5 4z" />
      </svg>
    ),
  },
  {
    id: 'gifting',
    title: 'Perfect for Gifting',
    description: 'An unforgettable expression of timeless luxury for loved ones.',
    icon: (
      <svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 27s-9.5-5.8-11.5-12C3 10.2 6.6 6 11 6c2.4 0 4.2 1.3 5 3 .8-1.7 2.6-3 5-3 4.4 0 8 4.2 6.5 9-2 6.2-11.5 12-11.5 12z" />
        <path d="M12.5 13.5L15 16l4.5-4.5" />
      </svg>
    ),
  },
];

export default function WhyChooseSection() {
  return (
    <section id="why-velor" className="why-velor-section" aria-label="Why Choose VELOR">
      <div className="why-velor-inner">
        <div className="why-velor-grid">
          {BENEFITS.map((item) => (
            <div key={item.id} className="why-velor-item">
              <div className="why-velor-icon" aria-hidden="true">
                {item.icon}
              </div>
              <h3 className="why-velor-title">{item.title}</h3>
              <p className="why-velor-desc">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
