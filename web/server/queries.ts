import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const sqlDir = path.resolve(currentDir, 'sql');

function loadSql(filename: string): string {
  const filePath = path.resolve(sqlDir, filename);
  return fs.readFileSync(filePath, 'utf8').trim();
}

export const SQL_FILES = [
  'server/sql/health.sql',
  'server/sql/spots.sql',
  'server/sql/spot_exists.sql',
  'server/sql/nearby.sql',
  'server/sql/compare.sql',
  'server/sql/custom_radius_summary.sql',
  'server/sql/custom_radius_candidates.sql',
  'server/sql/recommend_anchors.sql',
] as const;

export const SQL_QUERIES = {
  health: loadSql('health.sql'),
  spots: loadSql('spots.sql'),
  spotExists: loadSql('spot_exists.sql'),
  nearby: loadSql('nearby.sql'),
  compare: loadSql('compare.sql'),
  customRadiusSummary: loadSql('custom_radius_summary.sql'),
  customRadiusCandidates: loadSql('custom_radius_candidates.sql'),
  recommendAnchors: loadSql('recommend_anchors.sql'),
} as const;
