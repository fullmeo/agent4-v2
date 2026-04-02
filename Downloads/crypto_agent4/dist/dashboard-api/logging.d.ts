/**
 * AGENT 4 v2.0 — STRUCTURED LOGGING
 *
 * Centralized logging with levels and context
 * Used throughout the policy engine for audit trail
 */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';
interface LogEntry {
    timestamp: string;
    level: LogLevel;
    message: string;
    context?: Record<string, any>;
}
declare class Logger {
    private logs;
    private minLevel;
    setMinLevel(level: LogLevel): void;
    debug(message: string, context?: Record<string, any>): void;
    info(message: string, context?: Record<string, any>): void;
    warn(message: string, context?: Record<string, any>): void;
    error(message: string, context?: Record<string, any>): void;
    private log;
    private getIcon;
    getLogs(): LogEntry[];
    clearLogs(): void;
}
export declare const logger: Logger;
export default logger;
//# sourceMappingURL=logging.d.ts.map