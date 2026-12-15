import { useEffect, useState } from 'react';

const clockFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Colombo',
  month: '2-digit', day: '2-digit', year: 'numeric',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
});

function formatClock(date) {
  const parts = Object.fromEntries(clockFormatter.formatToParts(date).map(({ type, value }) => [type, value]));
  return [parts.month, parts.day, parts.year].join('-') + ' ' +
    [parts.hour, parts.minute, parts.second].join(':') + ' ' + parts.dayPeriod;
}

export default function DashboardClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <time dateTime={now.toISOString()} title="Sri Lanka time"
      className="inline-flex items-center justify-center rounded-lg border border-blue-600 bg-blue-600 px-2 py-1 text-center text-xs font-medium tabular-nums text-white max-sm:w-24 sm:h-9 sm:whitespace-nowrap sm:px-3 sm:py-2 sm:text-[13px]">
      {formatClock(now)}
    </time>
  );
}
