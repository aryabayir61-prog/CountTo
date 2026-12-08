import React from 'react';
import { motion } from 'motion/react';
import { RealWeatherNotification } from '../utils/weatherService';

interface AnimatedWeatherIconProps {
  type?: RealWeatherNotification['iconType'];
  variant?: 'toast' | 'dark';
  size?: number;
  className?: string;
}

/**
 * Custom animated vector SVG weather icon library built with Framer Motion.
 * Every weather state features purpose-built continuous micro-motion (falling rain,
 * flashing lightning, rotating sunbeams, drifting fog/clouds, twinkling stars).
 */
export const AnimatedWeatherIcon: React.FC<AnimatedWeatherIconProps> = ({
  type = 'sun',
  variant = 'toast',
  size = 34,
  className = '',
}) => {
  const isToast = variant === 'toast';

  const palette = {
    cloud: isToast ? '#171717' : '#e5e7eb',
    cloudFill: isToast ? 'rgba(23, 23, 23, 0.08)' : 'rgba(255, 255, 255, 0.12)',
    sun: isToast ? '#d97706' : '#fbbf24',
    sunCore: isToast ? '#f59e0b' : '#fde047',
    moon: isToast ? '#3730a3' : '#a5b4fc',
    rain: isToast ? '#0284c7' : '#38bdf8',
    heavyRain: isToast ? '#0369a1' : '#22d3ee',
    thunder: isToast ? '#d97706' : '#facc15',
    snow: isToast ? '#0284c7' : '#bae6fd',
    wind: isToast ? '#0f766e' : '#5eead4',
    fog: isToast ? '#525252' : '#d4d4d8',
    heat: isToast ? '#dc2626' : '#fb7185',
    cold: isToast ? '#0284c7' : '#38bdf8',
  };

  const renderWeatherSvg = () => {
    switch (type) {
      case 'sun':
      case 'heat': {
        const isHeat = type === 'heat';
        const rayColor = isHeat ? palette.heat : palette.sun;
        const coreColor = isHeat ? palette.heat : palette.sunCore;
        return (
          <g>
            {/* Slowly rotating sunbeams */}
            <motion.g
              animate={{ rotate: 360 }}
              transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
              style={{ originX: '18px', originY: '18px' }}
            >
              {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
                <line
                  key={angle}
                  x1="18"
                  y1="4.5"
                  x2="18"
                  y2="7.5"
                  stroke={rayColor}
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  transform={`rotate(${angle} 18 18)`}
                />
              ))}
            </motion.g>

            {/* Gently breathing solar core */}
            <motion.circle
              cx="18"
              cy="18"
              r="6.2"
              fill={coreColor}
              fillOpacity={0.22}
              stroke={rayColor}
              strokeWidth="2.2"
              animate={{ scale: [0.94, 1.07, 0.94] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
              style={{ originX: '18px', originY: '18px' }}
            />

            {isHeat && (
              <motion.path
                d="M11 30.5 Q14.5 28.5 18 30.5 T25 30.5"
                fill="none"
                stroke={palette.heat}
                strokeWidth="1.8"
                strokeLinecap="round"
                animate={{ y: [0, -2, 0], opacity: [0.45, 1, 0.45] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              />
            )}
          </g>
        );
      }

      case 'moon': {
        return (
          <g>
            <motion.path
              d="M23.8 21.8A8.2 8.2 0 0 1 14.2 12.2a7.5 7.5 0 1 0 9.6 9.6Z"
              fill={palette.moon}
              fillOpacity={0.18}
              stroke={palette.moon}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              animate={{ rotate: [-5, 5, -5] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              style={{ originX: '18px', originY: '18px' }}
            />
            {[
              { cx: 25, cy: 10, delay: 0 },
              { cx: 28, cy: 16, delay: 0.7 },
              { cx: 12, cy: 8.5, delay: 1.3 },
            ].map((star, idx) => (
              <motion.circle
                key={idx}
                cx={star.cx}
                cy={star.cy}
                r="1.35"
                fill={palette.moon}
                animate={{ opacity: [0.2, 1, 0.2], scale: [0.7, 1.25, 0.7] }}
                transition={{
                  duration: 2.2,
                  repeat: Infinity,
                  delay: star.delay,
                  ease: 'easeInOut',
                }}
                style={{ originX: `${star.cx}px`, originY: `${star.cy}px` }}
              />
            ))}
          </g>
        );
      }

      case 'rainClearing': {
        return (
          <g>
            {/* Sun peeking from behind parting cloud */}
            <motion.g
              animate={{ rotate: 360 }}
              transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
              style={{ originX: '24px', originY: '13px' }}
            >
              {[0, 60, 120, 180, 240, 300].map((deg) => (
                <line
                  key={deg}
                  x1="24"
                  y1="6.5"
                  x2="24"
                  y2="8.4"
                  stroke={palette.sun}
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  transform={`rotate(${deg} 24 13)`}
                />
              ))}
            </motion.g>
            <motion.circle
              cx="24"
              cy="13"
              r="3.8"
              fill={palette.sunCore}
              fillOpacity={0.3}
              stroke={palette.sun}
              strokeWidth="1.9"
              animate={{ scale: [0.95, 1.08, 0.95] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
              style={{ originX: '24px', originY: '13px' }}
            />
            <motion.path
              d="M11 25h12.5a4.2 4.2 0 0 0 .5-8.35 5.6 5.6 0 0 0-10.75-1.35A4.6 4.6 0 0 0 11 25Z"
              fill={isToast ? '#ffffff' : '#18181b'}
              stroke={palette.cloud}
              strokeWidth="2.1"
              strokeLinejoin="round"
              animate={{ x: [-1.2, 1.2, -1.2] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            />
          </g>
        );
      }

      case 'rain':
      case 'heavyRain': {
        const isHeavy = type === 'heavyRain';
        const dropColor = isHeavy ? palette.heavyRain : palette.rain;
        const drops = isHeavy
          ? [
              { x: 11, delay: 0 },
              { x: 15, delay: 0.28 },
              { x: 19, delay: 0.14 },
              { x: 23, delay: 0.42 },
              { x: 26.5, delay: 0.22 },
            ]
          : [
              { x: 13, delay: 0 },
              { x: 18.5, delay: 0.35 },
              { x: 24, delay: 0.18 },
            ];

        return (
          <g>
            <motion.path
              d="M10.5 20.5h14.2a4.4 4.4 0 0 0 .55-8.76 5.9 5.9 0 0 0-11.34-1.4A4.8 4.8 0 0 0 10.5 20.5Z"
              fill={palette.cloudFill}
              stroke={palette.cloud}
              strokeWidth="2.2"
              strokeLinejoin="round"
              animate={{ x: [-1, 1, -1] }}
              transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
            />
            {drops.map((d, idx) => (
              <motion.line
                key={idx}
                x1={d.x}
                y1="23"
                x2={d.x - (isHeavy ? 2 : 1)}
                y2={isHeavy ? '27.5' : '26.5'}
                stroke={dropColor}
                strokeWidth={isHeavy ? '2.1' : '2'}
                strokeLinecap="round"
                animate={{
                  y: [0, 6.5],
                  x: [0, isHeavy ? -1.5 : -0.5],
                  opacity: [0, 1, 0],
                }}
                transition={{
                  duration: isHeavy ? 0.62 : 0.9,
                  repeat: Infinity,
                  delay: d.delay,
                  ease: 'easeIn',
                }}
              />
            ))}
          </g>
        );
      }

      case 'thunder': {
        return (
          <g>
            <motion.path
              d="M10.5 20h14.2a4.3 4.3 0 0 0 .55-8.56 5.8 5.8 0 0 0-11.25-1.4A4.7 4.7 0 0 0 10.5 20Z"
              fill={palette.cloudFill}
              stroke={palette.cloud}
              strokeWidth="2.2"
              strokeLinejoin="round"
              animate={{ x: [-0.8, 0.8, -0.8] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.path
              d="M19.5 18.5 15.8 24h4l-2.3 6.2 5.7-7.4h-3.8l2-4.3Z"
              fill={palette.thunder}
              stroke={palette.thunder}
              strokeWidth="1.2"
              strokeLinejoin="round"
              animate={{
                opacity: [0.35, 1, 0.2, 1, 0.35],
                scale: [0.95, 1.09, 0.96, 1.07, 0.95],
              }}
              transition={{ duration: 1.7, repeat: Infinity, ease: 'easeInOut' }}
              style={{ originX: '19px', originY: '24px' }}
            />
          </g>
        );
      }

      case 'snow':
      case 'freeze': {
        const flakes = [
          { cx: 12.5, delay: 0 },
          { cx: 18.5, delay: 0.45 },
          { cx: 24.5, delay: 0.22 },
        ];
        return (
          <g>
            <motion.path
              d="M10.5 20h14.2a4.4 4.4 0 0 0 .55-8.76 5.9 5.9 0 0 0-11.34-1.4A4.8 4.8 0 0 0 10.5 20Z"
              fill={palette.cloudFill}
              stroke={palette.cloud}
              strokeWidth="2.2"
              strokeLinejoin="round"
              animate={{ x: [-1, 1, -1] }}
              transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
            />
            {flakes.map((f, idx) => (
              <motion.g
                key={idx}
                animate={{
                  y: [0, 7.5],
                  x: [0, idx % 2 === 0 ? 1.5 : -1.5, 0],
                  opacity: [0, 1, 0],
                  rotate: [0, 180],
                }}
                transition={{
                  duration: 1.65,
                  repeat: Infinity,
                  delay: f.delay,
                  ease: 'easeInOut',
                }}
                style={{ originX: `${f.cx}px`, originY: '24.5px' }}
              >
                <line
                  x1={f.cx - 1.8}
                  y1="24.5"
                  x2={f.cx + 1.8}
                  y2="24.5"
                  stroke={palette.snow}
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
                <line
                  x1={f.cx}
                  y1="22.7"
                  x2={f.cx}
                  y2="26.3"
                  stroke={palette.snow}
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
              </motion.g>
            ))}
          </g>
        );
      }

      case 'hail': {
        const pellets = [
          { cx: 13, delay: 0 },
          { cx: 18.5, delay: 0.25 },
          { cx: 24, delay: 0.45 },
        ];
        return (
          <g>
            <motion.path
              d="M10.5 20h14.2a4.3 4.3 0 0 0 .55-8.56 5.8 5.8 0 0 0-11.25-1.4A4.7 4.7 0 0 0 10.5 20Z"
              fill={palette.cloudFill}
              stroke={palette.cloud}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {pellets.map((p, idx) => (
              <motion.circle
                key={idx}
                cx={p.cx}
                cy="24"
                r="1.75"
                fill={palette.snow}
                animate={{
                  y: [0, 6.5],
                  x: [0, -1.5],
                  opacity: [0, 1, 0],
                }}
                transition={{
                  duration: 0.72,
                  repeat: Infinity,
                  delay: p.delay,
                  ease: 'easeIn',
                }}
              />
            ))}
          </g>
        );
      }

      case 'fog': {
        return (
          <g>
            <motion.path
              d="M10.5 18.5h14.2a4.1 4.1 0 0 0 .45-8.16 5.6 5.6 0 0 0-10.9-1.28A4.5 4.5 0 0 0 10.5 18.5Z"
              fill={palette.cloudFill}
              stroke={palette.cloud}
              strokeWidth="2.1"
              strokeLinejoin="round"
              animate={{ opacity: [0.75, 1, 0.75] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            />
            {[
              { y: 22.5, x1: 8, x2: 26, dir: 2.2, delay: 0 },
              { y: 26, x1: 11, x2: 28, dir: -2.2, delay: 0.4 },
              { y: 29.5, x1: 9.5, x2: 24, dir: 1.8, delay: 0.8 },
            ].map((line, idx) => (
              <motion.line
                key={idx}
                x1={line.x1}
                y1={line.y}
                x2={line.x2}
                y2={line.y}
                stroke={palette.fog}
                strokeWidth="2"
                strokeLinecap="round"
                animate={{ x: [0, line.dir, 0], opacity: [0.45, 0.95, 0.45] }}
                transition={{
                  duration: 2.8,
                  repeat: Infinity,
                  delay: line.delay,
                  ease: 'easeInOut',
                }}
              />
            ))}
          </g>
        );
      }

      case 'wind': {
        return (
          <g>
            <motion.path
              d="M6 14h16.5a3 3 0 1 0-2.8-4"
              fill="none"
              stroke={palette.wind}
              strokeWidth="2.2"
              strokeLinecap="round"
              animate={{ x: [-2, 2.5, -2], opacity: [0.55, 1, 0.55] }}
              transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.path
              d="M5 19.5h22a3.2 3.2 0 1 1-3 4.3"
              fill="none"
              stroke={palette.cloud}
              strokeWidth="2.2"
              strokeLinecap="round"
              animate={{ x: [-2.5, 2, -2.5] }}
              transition={{ duration: 1.85, repeat: Infinity, delay: 0.25, ease: 'easeInOut' }}
            />
            <motion.path
              d="M8.5 25h11a2.5 2.5 0 1 1-2.3 3.4"
              fill="none"
              stroke={palette.wind}
              strokeWidth="2"
              strokeLinecap="round"
              animate={{ x: [-1.5, 2.5, -1.5], opacity: [0.5, 0.95, 0.5] }}
              transition={{ duration: 2.3, repeat: Infinity, delay: 0.5, ease: 'easeInOut' }}
            />
          </g>
        );
      }

      case 'tempDrop': {
        return (
          <g>
            <motion.path
              d="M10 21h12.5a4 4 0 0 0 .45-7.96 5.4 5.4 0 0 0-10.55-1.2A4.4 4.4 0 0 0 10 21Z"
              fill={palette.cloudFill}
              stroke={palette.cloud}
              strokeWidth="2.1"
              strokeLinejoin="round"
              animate={{ x: [-0.8, 0.8, -0.8] }}
              transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.g
              animate={{ y: [-1, 2.5, -1], opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            >
              <line
                x1="25.5"
                y1="19"
                x2="25.5"
                y2="28"
                stroke={palette.cold}
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <polyline
                points="22.5,25.5 25.5,28.8 28.5,25.5"
                fill="none"
                stroke={palette.cold}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </motion.g>
          </g>
        );
      }

      case 'cloud':
      default: {
        return (
          <g>
            <motion.path
              d="M10 23.5h15.2a4.6 4.6 0 0 0 .55-9.16 6.2 6.2 0 0 0-11.9-1.45A5 5 0 0 0 10 23.5Z"
              fill={palette.cloudFill}
              stroke={palette.cloud}
              strokeWidth="2.2"
              strokeLinejoin="round"
              animate={{ x: [-1.8, 1.8, -1.8], y: [0, -0.8, 0] }}
              transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
            />
          </g>
        );
      }
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 overflow-visible ${className}`}
    >
      {renderWeatherSvg()}
    </svg>
  );
};
