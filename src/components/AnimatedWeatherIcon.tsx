import React, { useEffect } from 'react';
import clearDaySvg from '@bybas/weather-icons/production/fill/all/clear-day.svg';
import starryNightSvg from '@bybas/weather-icons/production/fill/all/starry-night.svg';
import cloudySvg from '@bybas/weather-icons/production/fill/all/cloudy.svg';
import rainSvg from '@bybas/weather-icons/production/fill/all/rain.svg';
import thunderstormsRainSvg from '@bybas/weather-icons/production/fill/all/thunderstorms-rain.svg';
import thunderstormsSvg from '@bybas/weather-icons/production/fill/all/thunderstorms.svg';
import snowSvg from '@bybas/weather-icons/production/fill/all/snow.svg';
import snowflakeSvg from '@bybas/weather-icons/production/fill/all/snowflake.svg';
import hailSvg from '@bybas/weather-icons/production/fill/all/hail.svg';
import fogSvg from '@bybas/weather-icons/production/fill/all/fog.svg';
import windSvg from '@bybas/weather-icons/production/fill/all/wind.svg';
import partlyCloudyDaySvg from '@bybas/weather-icons/production/fill/all/partly-cloudy-day.svg';
import thermometerColderSvg from '@bybas/weather-icons/production/fill/all/thermometer-colder.svg';
import thermometerWarmerSvg from '@bybas/weather-icons/production/fill/all/thermometer-warmer.svg';
import { RealWeatherNotification } from '../utils/weatherService';

const WEATHER_ICON_MAP: Record<RealWeatherNotification['iconType'], string> = {
  sun: clearDaySvg,
  heat: thermometerWarmerSvg,
  moon: starryNightSvg,
  cloud: cloudySvg,
  rain: rainSvg,
  heavyRain: thunderstormsRainSvg,
  thunder: thunderstormsSvg,
  snow: snowSvg,
  freeze: snowflakeSvg,
  tempDrop: thermometerColderSvg,
  hail: hailSvg,
  fog: fogSvg,
  wind: windSvg,
  rainClearing: partlyCloudyDaySvg,
};

let hasPreloadedMeteocons = false;

interface AnimatedWeatherIconProps {
  type?: RealWeatherNotification['iconType'];
  variant?: 'toast' | 'dark';
  size?: number;
  className?: string;
}

/**
 * Animated full-color SVG weather icons powered by @bybas/weather-icons (Meteocons).
 * Each SVG runs native SMIL animations at 60fps inside <img> with zero ID collisions.
 */
export const AnimatedWeatherIcon: React.FC<AnimatedWeatherIconProps> = ({
  type = 'sun',
  variant = 'toast',
  size = 40,
  className = '',
}) => {
  useEffect(() => {
    if (hasPreloadedMeteocons || typeof Image === 'undefined') return;
    hasPreloadedMeteocons = true;
    Object.values(WEATHER_ICON_MAP).forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  const iconSrc = WEATHER_ICON_MAP[type] || clearDaySvg;

  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center shrink-0 select-none ${
        variant === 'toast'
          ? 'rounded-xl bg-slate-900/[0.06] border border-slate-900/[0.08] p-1'
          : ''
      } ${className}`}
    >
      <img
        src={iconSrc}
        alt=""
        width={size}
        height={size}
        draggable={false}
        className={`block object-contain pointer-events-none ${
          variant === 'toast'
            ? 'drop-shadow-[0_2px_4px_rgba(15,23,42,0.22)]'
            : 'drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]'
        }`}
        style={{ width: size, height: size }}
      />
    </span>
  );
};
