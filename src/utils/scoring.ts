import { ComputedSpotMetrics, OutletStatus, SpotStatus, StudySpot } from '../types';

const HALF_LIFE_MINUTES = 65;

/**
 * Computes live spot metrics using exponential time-decay weighting
 * so fresher student check-ins dominate while stale reports smoothly fade.
 */
export function computeSpotMetrics(spot: StudySpot, now = Date.now()): ComputedSpotMetrics {
  if (spot.checkIns.length === 0) {
    return {
      status: 'moderate',
      quietScore: 60,
      occupancyPercent: 45,
      noiseDb: 45,
      noiseLabel: 'Moderate',
      crowdLabel: 'Moderate',
      outlets: 'limited',
      wifiMbps: 35,
      lastUpdatedMinutes: 120,
      confidencePercent: 30,
    };
  }

  const sorted = [...spot.checkIns].sort((a, b) => b.createdAt - a.createdAt);
  const latest = sorted[0];
  const lastUpdatedMinutes = Math.max(1, Math.round((now - latest.createdAt) / 60000));

  let weightSum = 0;
  let crowdWeighted = 0;
  let noiseWeighted = 0;
  let wifiWeighted = 0;

  for (const ci of sorted) {
    const ageMin = Math.max(0, (now - ci.createdAt) / 60000);
    const weight = Math.exp((-Math.LN2 * ageMin) / HALF_LIFE_MINUTES);
    weightSum += weight;
    crowdWeighted += ci.crowd * weight;
    noiseWeighted += ci.noise * weight;
    wifiWeighted += ci.wifiMbps * weight;
  }

  const avgCrowd = crowdWeighted / weightSum; // 1..3
  const avgNoise = noiseWeighted / weightSum; // 1..3
  const avgWifi = Math.round(wifiWeighted / weightSum);

  // Map 1..3 to realistic percentages and decibels
  const occupancyPercent = Math.min(98, Math.max(8, Math.round(((avgCrowd - 1) / 2) * 78 + 14)));
  const noiseDb = Math.min(82, Math.max(28, Math.round(((avgNoise - 1) / 2) * 42 + 30)));

  // Quiet score (0-100): penalize high crowd and high noise
  const crowdPenalty = ((avgCrowd - 1) / 2) * 48;
  const noisePenalty = ((avgNoise - 1) / 2) * 42;
  const quietScore = Math.max(5, Math.min(99, Math.round(98 - crowdPenalty - noisePenalty)));

  let status: SpotStatus = 'moderate';
  if (quietScore >= 68) status = 'quiet';
  else if (quietScore < 42) status = 'busy';

  const crowdLabel =
    avgCrowd < 1.55 ? 'Plenty of Seats' : avgCrowd < 2.35 ? 'Half Full' : 'Nearly Packed';
  const noiseLabel =
    avgNoise < 1.55 ? 'Whisper Quiet' : avgNoise < 2.35 ? 'Lo-Fi Buzz' : 'Loud / Chatty';

  // Exponential confidence from freshest check-in
  const confidencePercent = Math.max(
    18,
    Math.min(99, Math.round(100 * Math.exp((-Math.LN2 * lastUpdatedMinutes) / 90)))
  );

  const outlets: OutletStatus = latest.outlets;

  return {
    status,
    quietScore,
    occupancyPercent,
    noiseDb,
    noiseLabel,
    crowdLabel,
    outlets,
    wifiMbps: avgWifi,
    lastUpdatedMinutes,
    confidencePercent,
  };
}

export function formatTimeAgo(minutes: number): string {
  if (minutes < 2) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hrs = Math.floor(minutes / 60);
  return `${hrs}h ago`;
}

export function getStatusColors(status: SpotStatus) {
  switch (status) {
    case 'quiet':
      return {
        hex: '#10b981',
        text: 'text-emerald-400',
        bg: 'bg-emerald-500/15',
        border: 'border-emerald-500/35',
        dot: 'bg-emerald-400',
        label: 'Quiet & Open',
      };
    case 'moderate':
      return {
        hex: '#f59e0b',
        text: 'text-amber-400',
        bg: 'bg-amber-500/15',
        border: 'border-amber-500/35',
        dot: 'bg-amber-400',
        label: 'Moderate Buzz',
      };
    case 'busy':
      return {
        hex: '#f43f5e',
        text: 'text-rose-400',
        bg: 'bg-rose-500/15',
        border: 'border-rose-500/35',
        dot: 'bg-rose-400',
        label: 'Packed / Loud',
      };
  }
}
