const paths = {
  today: <><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 2.8v4M16 2.8v4" /><circle cx="12" cy="15.2" r="1.4" fill="currentColor" /></>,
  scheduled: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.3 2" /></>,
  all: <><path d="M4 13.5 6.5 5h11L20 13.5V19H4zM4 13.5h4.5l1 2h5l1-2H20" /></>,
  completed: <><circle cx="12" cy="12" r="8.5" /><path d="m8.3 12.3 2.5 2.5 5-5.5" /></>,
  bell: <><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5h4" /></>,
  repeat: <><path d="M4 11V9.5A2.5 2.5 0 0 1 6.5 7H19l-3-3M20 13v1.5a2.5 2.5 0 0 1-2.5 2.5H5l3 3" /></>,
  list: <path d="M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" />,
  home: <path d="m3.5 11.5 8.5-7 8.5 7M6 10v9.5h12V10M10 19.5v-5h4v5" />,
  work: <><rect x="3.5" y="7.5" width="17" height="12" rx="2" /><path d="M9 7.5V5h6v2.5M3.5 12.5h17" /></>,
  cart: <><path d="M3 4.5h2.5l2 11h10l2-8H6.2" /><circle cx="9" cy="19" r="1.2" /><circle cx="16.5" cy="19" r="1.2" /></>,
  heart: <path d="M12 19.5 4.8 12.3a4.5 4.5 0 0 1 6.4-6.4l.8.8.8-.8a4.5 4.5 0 0 1 6.4 6.4z" />,
  book: <path d="M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5V20" />,
  star: <path d="m12 4 2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z" />,
  leaf: <path d="M5 19C4 10 9 4.5 19.5 4.5 20 15 14.5 20 7 17.5M4 20.5C6 15 10 11.5 14 10" />,
}

export function Icon({ name, size = 19 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] ?? paths.list}</svg>
}
