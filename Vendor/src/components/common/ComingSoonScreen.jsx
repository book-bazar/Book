const featureDetails = {
  earnings: {
    title: 'Earnings',
    description: 'We’re building a clearer way to follow your revenue and payouts.',
  },
  streaming: {
    title: 'Live Stream',
    description: 'A new way to meet your customers live is on its way.',
  },
  support: {
    title: 'Chat & Support',
    description: 'We’re getting a better way to connect with our support team ready for you.',
  },
}

function FeatureArtwork({ feature }) {
  if (feature === 'earnings') {
    return (
      <div className="feature-coming-art feature-coming-art--earnings" aria-hidden="true">
        <span className="feature-coming-orbit" />
        <span className="feature-coming-coin">₹</span>
        <div className="feature-coming-bars">
          {[38, 58, 46, 78, 64, 92].map((height, index) => (
            <span key={index} style={{ '--bar-height': `${height}%`, '--bar-delay': `${index * 100}ms` }} />
          ))}
        </div>
        <span className="feature-coming-spark feature-coming-spark--one" />
        <span className="feature-coming-spark feature-coming-spark--two" />
      </div>
    )
  }

  if (feature === 'streaming') {
    return (
      <div className="feature-coming-art feature-coming-art--streaming" aria-hidden="true">
        <span className="feature-coming-ring feature-coming-ring--one" />
        <span className="feature-coming-ring feature-coming-ring--two" />
        <span className="feature-coming-ring feature-coming-ring--three" />
        <div className="feature-coming-icon">
          <svg viewBox="0 0 32 32" fill="none">
            <rect x="4" y="7" width="24" height="18" rx="5" stroke="currentColor" strokeWidth="2" />
            <path d="m14 12 7 4-7 4v-8Z" fill="currentColor" />
          </svg>
        </div>
        <span className="feature-coming-spark feature-coming-spark--one" />
        <span className="feature-coming-spark feature-coming-spark--two" />
      </div>
    )
  }

  return (
    <div className="feature-coming-art feature-coming-art--support" aria-hidden="true">
      <div className="feature-coming-chat-bubble feature-coming-chat-bubble--back">
        <span /><span /><span />
      </div>
      <div className="feature-coming-chat-bubble feature-coming-chat-bubble--front">
        <span /><span /><span />
      </div>
      <span className="feature-coming-spark feature-coming-spark--one" />
      <span className="feature-coming-spark feature-coming-spark--two" />
    </div>
  )
}

export default function ComingSoonScreen({ feature }) {
  const details = featureDetails[feature] || featureDetails.support

  return (
    <div className="vd-page feature-coming-page">
      <div className="vd-page-header">
        <div><h1>{details.title}</h1><p>Something new is on its way</p></div>
      </div>
      <section className="feature-coming-card" aria-labelledby="feature-coming-title">
        <FeatureArtwork feature={feature} />
        <span className="feature-coming-eyebrow"><span /> IN THE WORKS</span>
        <h2 id="feature-coming-title">Coming Soon</h2>
        <p>{details.description}</p>
        <div className="feature-coming-dots" aria-hidden="true">
          <span /><span /><span />
        </div>
      </section>
    </div>
  )
}
