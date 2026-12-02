export default function BrandMark({ compact = false }) {
  return (
    <div className={`brand ${compact ? 'brand--compact' : ''}`} aria-label="Virtual-Sathi">
      <span className="brand__symbol" aria-hidden="true">
        <svg viewBox="0 0 44 44" fill="none">
          <path d="M22 7.5c3.4 4.1 5.1 7.2 5.1 9.5 0 2.1-1.5 3.8-3.7 4.2 2.5 1 4.1 3.1 4.1 5.6 0 3.3-2.4 5.7-5.5 5.7s-5.5-2.4-5.5-5.7c0-2.5 1.6-4.6 4.1-5.6-2.2-.4-3.7-2.1-3.7-4.2 0-2.3 1.7-5.4 5.1-9.5Z" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M9.3 17.1c5.2-.5 8.5.4 10 2.8 1.2 2 .7 4.2-.9 5.4-2.2 1.7-5.2 1.1-7.5-1.6-1.3-1.5-1.8-3.7-1.6-6.6Z" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
          <path d="M34.7 17.1c-5.2-.5-8.5.4-10 2.8-1.2 2-.7 4.2.9 5.4 2.2 1.7 5.2 1.1 7.5-1.6 1.3-1.5 1.8-3.7 1.6-6.6Z" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
          <path d="M13 34.5c2.6-2.3 5.6-3.4 9-3.4s6.4 1.1 9 3.4" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
        </svg>
      </span>
      {!compact && (
        <span className="brand__wordmark">
          <strong>virtual-sathi</strong>
          <small>a little space for you</small>
        </span>
      )}
    </div>
  );
}
