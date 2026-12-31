import { buildUsageReport, type UsageReportOptions } from '../core/analytics/usage-report.js';
import type { PlayerOptions, SourceOptions } from '../core/options/types.js';
import { VERSION } from '../core/version.js';

const REPORT_URL = 'https://analytics-api-s.cloudinary.com/video_player_source';

export interface UsageReportRequest {
  /** The options of the source: the player's, with the source's own over them. */
  readonly options: SourceOptions & Pick<PlayerOptions, 'playlistWidget'>;
  /** The player defaults in this page (`normalizeOptions([], environment)`): an option at its default is no feature. */
  readonly defaults: UsageReportOptions;
  readonly cloudName: string | undefined;
  /** A playlist plays the source. */
  readonly playlist: boolean;
}

/**
 * Sends the usage report of a source (FR-028), as v4 did for each source: the player version, the cloud name and the
 * features in use (`buildUsageReport`). Nothing with `allowUsageReport: false`, and a failed request changes nothing.
 */
export function sendUsageReport({ options, defaults, cloudName, playlist }: UsageReportRequest): void {
  if (!options.allowUsageReport || !cloudName) return;
  // v4 marked a playlist in `playlistWidget`
  const reported: UsageReportOptions = playlist ? { ...options, playlistWidget: { ...options.playlistWidget, playlist: true } } : options;
  try {
    const report = buildUsageReport({ version: VERSION, cloudName, options: reported, defaults });
    fetch(`${REPORT_URL}?${new URLSearchParams(report)}`).catch(() => {});
  } catch {
    // v4: the report never stops the source (`JSON.stringify` throws on a cyclic option)
  }
}
