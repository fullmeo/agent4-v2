#!/usr/bin/env node

/**
 * Claude Scheduler - Routine d'exécution programmée de Claude
 *
 * Exécute les tâches Claude (analyze, security, review, optimize)
 * selon des plannings cron configurables.
 *
 * Usage:
 *   node claude-scheduler.js            → démarre le daemon
 *   node claude-scheduler.js --run-now  → exécution immédiate
 *   node claude-scheduler.js --status   → affiche les jobs planifiés
 */

'use strict';

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// ─── Configuration ────────────────────────────────────────────────────────────

const CONFIG = {
  logFile: path.join(__dirname, 'logs', 'claude-scheduler.log'),
  maxLogSizeBytes: 5 * 1024 * 1024, // 5 MB — rotate beyond this
  tasks: [
    { name: 'analyze',  command: 'node claude-cli.js analyze' },
    { name: 'security', command: 'node claude-cli.js security' },
    { name: 'review',   command: 'node claude-cli.js review' },
    { name: 'optimize', command: 'node claude-cli.js optimize' },
  ],
  schedules: [
    {
      name:        'daily-analysis',
      description: 'Analyse complète (lun–ven à 9h)',
      cron:        '0 9 * * 1-5',
      tasks:       ['analyze', 'review'],
    },
    {
      name:        'daily-security',
      description: 'Audit sécurité quotidien (3h UTC)',
      cron:        '0 3 * * *',
      tasks:       ['security'],
    },
    {
      name:        'weekly-report',
      description: 'Rapport hebdomadaire (lundi 10h)',
      cron:        '0 10 * * 1',
      tasks:       ['analyze', 'security', 'review', 'optimize'],
    },
  ],
};

// ─── Logger ───────────────────────────────────────────────────────────────────

function ensureLogDir() {
  const dir = path.dirname(CONFIG.logFile);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function rotateLogIfNeeded() {
  if (!fs.existsSync(CONFIG.logFile)) return;
  const { size } = fs.statSync(CONFIG.logFile);
  if (size >= CONFIG.maxLogSizeBytes) {
    const archived = CONFIG.logFile.replace('.log', `.${Date.now()}.log`);
    fs.renameSync(CONFIG.logFile, archived);
  }
}

function log(level, message) {
  ensureLogDir();
  rotateLogIfNeeded();
  const line = `[${new Date().toISOString()}] [${level.padEnd(5)}] ${message}\n`;
  fs.appendFileSync(CONFIG.logFile, line, 'utf8');
  process.stdout.write(line);
}

const logger = {
  info:  (msg) => log('INFO',  msg),
  warn:  (msg) => log('WARN',  msg),
  error: (msg) => log('ERROR', msg),
  done:  (msg) => log('DONE',  msg),
};

// ─── Task runner ──────────────────────────────────────────────────────────────

function runTask(task) {
  logger.info(`Starting task: ${task.name}`);
  const start = Date.now();
  try {
    execSync(task.command, {
      cwd: __dirname,
      stdio: 'pipe',
      timeout: 5 * 60 * 1000, // 5 min max per task
    });
    logger.done(`Task "${task.name}" completed in ${Date.now() - start}ms`);
    return { name: task.name, status: 'success', durationMs: Date.now() - start };
  } catch (err) {
    const msg = err.stderr ? err.stderr.toString().slice(0, 300) : err.message;
    logger.error(`Task "${task.name}" failed: ${msg}`);
    return { name: task.name, status: 'error', error: msg, durationMs: Date.now() - start };
  }
}

function runTaskGroup(taskNames) {
  const tasksToRun = CONFIG.tasks.filter((t) => taskNames.includes(t.name));
  const results = [];
  for (const task of tasksToRun) {
    results.push(runTask(task));
  }
  return results;
}

function runAllTasks() {
  logger.info('=== Running all scheduled tasks immediately ===');
  const allNames = CONFIG.tasks.map((t) => t.name);
  const results = runTaskGroup(allNames);
  const summary = results.map((r) => `${r.name}: ${r.status}`).join(', ');
  logger.info(`=== Finished. Summary: ${summary} ===`);
  return results;
}

// ─── Status display ───────────────────────────────────────────────────────────

function showStatus() {
  console.log('\n Claude Scheduler — Jobs planifiés\n');
  console.log('─'.repeat(72));

  for (const schedule of CONFIG.schedules) {
    console.log(`  Job      : ${schedule.name}`);
    console.log(`  Cron     : ${schedule.cron}`);
    console.log(`  Desc.    : ${schedule.description}`);
    console.log(`  Tâches   : ${schedule.tasks.join(', ')}`);
    console.log('─'.repeat(72));
  }

  const logExists = fs.existsSync(CONFIG.logFile);
  console.log(`  Log file : ${CONFIG.logFile} ${logExists ? '(existe)' : '(pas encore créé)'}`);

  if (logExists) {
    const lines = fs.readFileSync(CONFIG.logFile, 'utf8').trim().split('\n');
    const last = lines.slice(-5).join('\n');
    console.log('\n  Dernières entrées de log:\n');
    console.log(last);
  }
  console.log();
}

// ─── Scheduler daemon ─────────────────────────────────────────────────────────

function startDaemon() {
  let cron;
  try {
    cron = require('node-cron');
  } catch {
    logger.error('"node-cron" est introuvable. Installez-le avec: npm install node-cron');
    process.exit(1);
  }

  logger.info('Claude Scheduler démarré.');
  logger.info(`${CONFIG.schedules.length} job(s) enregistrés.`);

  for (const schedule of CONFIG.schedules) {
    if (!cron.validate(schedule.cron)) {
      logger.warn(`Expression cron invalide pour "${schedule.name}": ${schedule.cron}`);
      continue;
    }

    cron.schedule(schedule.cron, () => {
      logger.info(`Déclenchement du job: ${schedule.name} (${schedule.description})`);
      const results = runTaskGroup(schedule.tasks);
      const ok    = results.filter((r) => r.status === 'success').length;
      const total = results.length;
      logger.info(`Job "${schedule.name}" terminé: ${ok}/${total} tâches réussies.`);
    });

    logger.info(`Job "${schedule.name}" planifié: ${schedule.cron}`);
  }

  logger.info('Daemon en attente. Appuyez sur Ctrl+C pour arrêter.');

  process.on('SIGINT', () => {
    logger.info('Arrêt du daemon Claude Scheduler.');
    process.exit(0);
  });

  process.on('SIGTERM', () => {
    logger.info('Arrêt du daemon Claude Scheduler (SIGTERM).');
    process.exit(0);
  });
}

// ─── Entry point ──────────────────────────────────────────────────────────────

const args = process.argv.slice(2);

if (args.includes('--status')) {
  showStatus();
} else if (args.includes('--run-now')) {
  const results = runAllTasks();
  const failed = results.filter((r) => r.status === 'error');
  process.exit(failed.length > 0 ? 1 : 0);
} else {
  startDaemon();
}
