import React from 'react';

interface ClockDialProps {
  hours: number;
  minutes: number;
  tableRotationDeg: number;
  clockTime: string;
  timeLabel: string;
  isDark: boolean;
}

export const ClockDial: React.FC<ClockDialProps> = ({
  hours,
  minutes,
  tableRotationDeg,
  clockTime,
  timeLabel,
  isDark,
}) => {
  // Combine dish clock angle with subtle table rotation momentum
  const hourAngle = ((hours % 12) + minutes / 60) * 30 + tableRotationDeg * 0.08;
  const minuteAngle = minutes * 6 + tableRotationDeg * 0.5;
  const ink = isDark ? '#F5F0E6' : '#191714';
  const mutedInk = isDark ? 'rgba(245,240,230,0.68)' : 'rgba(25,23,20,0.68)';

  return (
    <div className="flex items-center gap-3.5 select-none">
      <div
        className="relative h-11 w-11 rounded-full border transition-colors duration-500 flex items-center justify-center"
        style={{
          borderColor: isDark ? 'rgba(245,240,230,0.3)' : 'rgba(25,23,20,0.28)',
        }}
      >
        <svg viewBox="0 0 44 44" className="h-full w-full">
          {/* Cardinal ticks */}
          <line x1="22" y1="3" x2="22" y2="6.5" stroke={ink} strokeWidth="1.2" opacity="0.6" />
          <line x1="22" y1="37.5" x2="22" y2="41" stroke={ink} strokeWidth="1.2" opacity="0.6" />
          <line x1="3" y1="22" x2="6.5" y2="22" stroke={ink} strokeWidth="1.2" opacity="0.6" />
          <line x1="37.5" y1="22" x2="41" y2="22" stroke={ink} strokeWidth="1.2" opacity="0.6" />

          {/* Hour hand */}
          <line
            x1="22"
            y1="22"
            x2="22"
            y2="12"
            stroke={ink}
            strokeWidth="1.8"
            strokeLinecap="round"
            style={{
              transformOrigin: '22px 22px',
              transform: `rotate(${hourAngle}deg)`,
              transition: 'transform 600ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />
          {/* Minute hand */}
          <line
            x1="22"
            y1="22"
            x2="22"
            y2="7.5"
            stroke={ink}
            strokeWidth="1.2"
            strokeLinecap="round"
            style={{
              transformOrigin: '22px 22px',
              transform: `rotate(${minuteAngle}deg)`,
              transition: 'transform 600ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />
          <circle cx="22" cy="22" r="1.8" fill={ink} />
        </svg>
      </div>

      <div className="flex flex-col leading-tight">
        <span
          className="font-mono-tabular text-xs tracking-wider transition-colors duration-500"
          style={{ color: ink }}
        >
          NOW {clockTime}
        </span>
        <span
          className="text-xs font-medium tracking-wide transition-colors duration-500"
          style={{ color: mutedInk }}
        >
          {timeLabel}
        </span>
      </div>
    </div>
  );
};
