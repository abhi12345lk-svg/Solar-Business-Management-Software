/**
 * Optional isolated QA database.
 * Production URI in .env is left unchanged.
 * QA mode runs only when QA_DATABASE_NAME is set on a non-Vercel process.
 */

const BLOCKED_DATABASE_NAMES = new Set(['ins_solar', 'ins_solar_prod', 'admin', 'local', 'config']);

export function databaseNameFromUri(uri: string): string {
  const match = uri.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]*)/i);
  const name = match?.[1]?.trim() || '';
  return name;
}

export function replaceDatabaseName(uri: string, databaseName: string): string {
  const match = uri.match(/^(mongodb(?:\+srv)?:\/\/[^/]+)(?:\/[^?]*)?(\?.*)?$/i);
  if (!match?.[1]) {
    throw new Error('MONGODB_URI could not be parsed for QA database selection.');
  }
  return `${match[1]}/${databaseName}${match[2] || ''}`;
}

export function applyQaDatabaseName(): void {
  const requested = process.env.QA_DATABASE_NAME?.trim();
  if (!requested) return;

  if (process.env.VERCEL || process.env.VERCEL_ENV) {
    throw new Error('QA_DATABASE_NAME is refused on Vercel so production keeps its configured database.');
  }
  if (!/^[A-Za-z][A-Za-z0-9_]{2,40}$/.test(requested) || BLOCKED_DATABASE_NAMES.has(requested)) {
    throw new Error(`Refusing QA database name "${requested}".`);
  }

  const baseUri = process.env.MONGODB_URI?.trim();
  if (!baseUri) {
    throw new Error('MONGODB_URI is required before QA_DATABASE_NAME can select a database.');
  }

  const rewritten = replaceDatabaseName(baseUri, requested);
  const resolved = databaseNameFromUri(rewritten);
  if (resolved !== requested || BLOCKED_DATABASE_NAMES.has(resolved)) {
    throw new Error('QA mode refused to select the production database.');
  }

  process.env.MONGODB_URI = rewritten;
  process.env.QA_DATABASE_ACTIVE = 'true';
  console.info(`[qa] Isolated database selected: ${resolved}. The production database name was not used.`);
}

export function assertQaSeedTarget(databaseName: string | undefined): void {
  if (!databaseName || BLOCKED_DATABASE_NAMES.has(databaseName)) {
    throw new Error(
      `Refusing to seed database "${databaseName || '(none)'}". Start with QA_DATABASE_NAME=ins_solar_qa_manual.`
    );
  }
  if (process.env.QA_DATABASE_ACTIVE !== 'true' || process.env.QA_DATABASE_NAME?.trim() !== databaseName) {
    throw new Error(`Refusing to seed "${databaseName}" because QA mode is not active for that database.`);
  }
}
