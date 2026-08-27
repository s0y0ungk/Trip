const paths = {
  close: (
    <>
      <line x1="6" y1="6" x2="18" y2="18" />
      <line x1="18" y1="6" x2="6" y2="18" />
    </>
  ),
  back: (
    <>
      <polyline points="15 18 9 12 15 6" />
    </>
  ),
  home: (
    <>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5.5 9.5V20a1 1 0 0 0 1 1H9a1 1 0 0 0 1-1v-4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v4a1 1 0 0 0 1 1h2.5a1 1 0 0 0 1-1V9.5" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="4.5" width="18" height="16" rx="2.5" />
      <line x1="16" y1="2.5" x2="16" y2="6.5" />
      <line x1="8" y1="2.5" x2="8" y2="6.5" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </>
  ),
  wallet: (
    <>
      <rect x="2" y="6" width="20" height="13" rx="2.5" />
      <path d="M2 10h20" />
      <circle cx="17" cy="14" r="1" />
    </>
  ),
  checklist: (
    <>
      <path d="M9 11.5 11 13.5 15.5 8" />
      <path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9.5" />
    </>
  ),
  plane: (
    <>
      <path d="M3 12.5 21 4l-8.5 18-2-8-8-1.5z" />
    </>
  ),
  cloud: (
    <>
      <path d="M18 10.5h-1.3a7 7 0 1 0-8.2 8.5H17a4.5 4.5 0 0 0 1-8.9Z" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <line x1="21" y1="21" x2="16" y2="16" />
    </>
  ),
  plus: (
    <>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </>
  ),
  check: (
    <>
      <polyline points="20 6 9 17 4 12" />
    </>
  ),
  chevronRight: (
    <>
      <polyline points="9 18 15 12 9 6" />
    </>
  ),
  more: (
    <>
      <circle cx="5" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="19" cy="12" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  bed: (
    <>
      <path d="M3 18.5v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6" />
      <path d="M3 18.5v2" />
      <path d="M21 18.5v2" />
      <path d="M3 12.5V8a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2.5" />
    </>
  ),
  car: (
    <>
      <path d="M3 13.5 4.4 9a2 2 0 0 1 1.9-1.4h11.4A2 2 0 0 1 19.6 9L21 13.5" />
      <rect x="2" y="13.5" width="20" height="5" rx="1.5" />
      <circle cx="7" cy="18.5" r="1.4" />
      <circle cx="17" cy="18.5" r="1.4" />
    </>
  ),
  ticket: (
    <>
      <path d="M3 9a2 2 0 0 1 0-4h18a2 2 0 0 1 0 4 2 2 0 0 0 0 6 2 2 0 0 1 0 4H3a2 2 0 0 1 0-4 2 2 0 0 0 0-6Z" />
      <line x1="12" y1="5.5" x2="12" y2="18.5" strokeDasharray="1.6 2.4" />
    </>
  ),
  food: (
    <>
      <path d="M3.5 12h17" />
      <path d="M4.5 12a7.5 7.5 0 0 0 15 0" />
      <path d="M12 12V4.5" />
      <path d="M8.5 6.5 12 4.5l3.5 2" />
    </>
  ),
  etc: (
    <>
      <circle cx="6" cy="12" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="18" cy="12" r="1.3" fill="currentColor" stroke="none" />
    </>
  ),
  mapPin: (
    <>
      <path d="M20 10c0 6.5-8 12-8 12s-8-5.5-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="2.6" />
    </>
  ),
  link: (
    <>
      <path d="M10 14 20 4" />
      <path d="M14 4h6v6" />
      <path d="M17 13v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </>
  ),
  image: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <circle cx="8.5" cy="9.5" r="1.6" />
      <path d="M4 17.5 9 12.5l3.5 3.5L16 12.5 20 16.5" />
    </>
  ),
  alert: (
    <>
      <circle cx="12" cy="12" r="9" />
      <line x1="12" y1="8" x2="12" y2="13" />
      <circle cx="12" cy="16" r="0.6" fill="currentColor" stroke="none" />
    </>
  ),
  edit: (
    <>
      <path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z" />
      <path d="M13.5 7.5 16.5 10.5" />
    </>
  ),
};

function Icon({ name, size = 20, strokeWidth = 1.7, className }) {
  const content = paths[name];
  if (!content) return null;

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {content}
    </svg>
  );
}

export default Icon;
