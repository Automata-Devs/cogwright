import { pino } from 'pino';
import { env } from '#env.ts';

// pino-pretty is a dev dependency: use it when installed, otherwise log JSON.
const hasPretty = (() => {
  try {
    import.meta.resolve('pino-pretty');
    return true;
  } catch {
    return false;
  }
})();

export const logger = pino({
  level: env.logLevel,
  transport: !env.isProduction && hasPretty ? { target: 'pino-pretty' } : undefined,
});
