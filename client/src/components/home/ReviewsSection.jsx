import { GENERAL_REVIEWS, formatStars } from '../../data/reviews.js';

export default function ReviewsSection() {
  const rowOne = GENERAL_REVIEWS.slice(0, 4);
  const rowTwo = GENERAL_REVIEWS.slice(4);
  const doubledOne = [...rowOne, ...rowOne, ...rowOne];
  const doubledTwo = [...rowTwo, ...rowTwo, ...rowTwo];

  const renderCard = (item, idx) => (
    <article key={`${item.id}-${idx}`} className="rv-card">
      <div className="rv-card-top">
        <span className="rv-stars" aria-label={`${item.rating} out of 5 stars`}>
          {formatStars(item.rating)} <small>({item.rating})</small>
        </span>
        <span className="rv-perfume-tag">{item.perfume}</span>
      </div>
      <p className="rv-quote">&ldquo;{item.text}&rdquo;</p>
      <div className="rv-author-row">
        <span className="rv-avatar">{item.author[0]}</span>
        <div>
          <div className="rv-author-name">{item.author}</div>
          <div className="rv-author-city">{item.city}</div>
        </div>
      </div>
    </article>
  );

  return (
    <section id="reviews" className="rv-section" aria-label="Customer Reviews">
      <div className="rv-header">
        <h2 className="rv-heading">What Our Customers Are Saying</h2>
      </div>

      <div className="rv-rows-stack">
        <div className="rv-marquee-viewport">
          <div className="rv-marquee-track rv-track-left">
            {doubledOne.map(renderCard)}
          </div>
        </div>

        <div className="rv-marquee-viewport">
          <div className="rv-marquee-track rv-track-right">
            {doubledTwo.map(renderCard)}
          </div>
        </div>
      </div>
    </section>
  );
}
