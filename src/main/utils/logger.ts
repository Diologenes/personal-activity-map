import path from 'node:path';
import { createLogger, format, transports } from 'winston';
import { getLocalDataDirectory } from './paths';

const MAX_LOG_FILES = 5;
const MAX_LOG_SIZE_BYTES = 1024 * 1024;
const logDirectory = path.join(getLocalDataDirectory(), 'log');

const logLineFormat = (singleLine: boolean) =>
  format.printf(({ timestamp, level, message }) => {
    const text = String(message);
    const logMessage = singleLine ? text.replace(/\r\n|\n|\r/g, '\\n') : text;
    return `[${timestamp}] [${level.toUpperCase()}] ${logMessage}`;
  });

export const logger = createLogger({
  format: format.combine(format.splat(), format.timestamp()),
  transports: [new transports.Console({ format: logLineFormat(false), stderrLevels: ['warn', 'error'] })],
});

logger.on('error', (error) => console.error('Could not write the app log.', error));

try {
  logger.add(
    new transports.File({
      filename: path.join(logDirectory, 'main.log'),
      format: logLineFormat(true),
      maxsize: MAX_LOG_SIZE_BYTES,
      maxFiles: MAX_LOG_FILES,
      tailable: true,
      options: { flags: 'a', mode: 0o600 },
    }),
  );
} catch (error) {
  console.error('Could not open the app log.', error);
}
