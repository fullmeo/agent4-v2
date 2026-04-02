/**
 * AGENT 4 v2.0 — STRUCTURED LOGGING
 *
 * Centralized logging with levels and context
 * Used throughout the policy engine for audit trail
 */
class Logger {
    constructor() {
        this.logs = [];
        this.minLevel = 'info';
    }
    setMinLevel(level) {
        this.minLevel = level;
    }
    debug(message, context) {
        this.log('debug', message, context);
    }
    info(message, context) {
        this.log('info', message, context);
    }
    warn(message, context) {
        this.log('warn', message, context);
    }
    error(message, context) {
        this.log('error', message, context);
    }
    log(level, message, context) {
        const levelPriority = {
            debug: 0,
            info: 1,
            warn: 2,
            error: 3,
        };
        if (levelPriority[level] < levelPriority[this.minLevel]) {
            return;
        }
        const entry = {
            timestamp: new Date().toISOString(),
            level,
            message,
            context,
        };
        this.logs.push(entry);
        // Also output to console
        const icon = this.getIcon(level);
        if (context && Object.keys(context).length > 0) {
            console.log(`${icon} [${entry.timestamp}] ${message}`, context);
        }
        else {
            console.log(`${icon} [${entry.timestamp}] ${message}`);
        }
    }
    getIcon(level) {
        switch (level) {
            case 'debug':
                return '🔍';
            case 'info':
                return 'ℹ️';
            case 'warn':
                return '⚠️';
            case 'error':
                return '❌';
            default:
                return '•';
        }
    }
    getLogs() {
        return this.logs;
    }
    clearLogs() {
        this.logs = [];
    }
}
export const logger = new Logger();
export default logger;
//# sourceMappingURL=logging.js.map