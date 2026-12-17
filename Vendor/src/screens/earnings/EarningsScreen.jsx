import { useState } from 'react'
import ComingSoonScreen from '../../components/common/ComingSoonScreen'
import LegalPoliciesModal from '../../components/common/LegalPoliciesModal'

export default function EarningsScreen() {
  const [legalPolicy, setLegalPolicy] = useState(null)
  return (
    <>
      <ComingSoonScreen feature="earnings" />
      <div className="bb-legal-footer-links" style={{ padding: '12px 24px 24px', borderTop: 'none' }}>
        <span>Vendor payout &amp; settlement terms:</span>
        <button type="button" className="bb-legal-inline-btn" onClick={() => setLegalPolicy('payment')}>Payment Terms</button>
        <span>·</span>
        <button type="button" className="bb-legal-inline-btn" onClick={() => setLegalPolicy('security')}>Data Security Policy</button>
        <span>·</span>
        <button type="button" className="bb-legal-inline-btn" onClick={() => setLegalPolicy('terms')}>Terms &amp; Conditions</button>
      </div>
      <LegalPoliciesModal open={Boolean(legalPolicy)} initialPolicy={legalPolicy || 'payment'} onClose={() => setLegalPolicy(null)} />
    </>
  )
}
