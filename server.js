const express = require('express');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const app = express();
const PORT = 3000;
const TASKS_FILE = path.join(__dirname, 'tasks.json');
const LOG_FILE = path.join(__dirname, 'tasks.log');

app.use(express.json());
app.use(express.static(__dirname));

// ── Helpers ──────────────────────────────────────────────────────────────────

function loadTasks() {
  if (!fs.existsSync(TASKS_FILE)) return [];
  try { return JSON.parse(fs.readFileSync(TASKS_FILE, 'utf8')); }
  catch { return []; }
}

function saveTasks(tasks) {
  fs.writeFileSync(TASKS_FILE, JSON.stringify(tasks, null, 2));
}

function log(msg) {
  const ts = new Date().toISOString();
  const line = `[${ts}] ${msg}\n`;
  fs.appendFileSync(LOG_FILE, line);
  console.log(line.trim());
}

function priorityRank(p) {
  return { critical: 4, high: 3, medium: 2, low: 1 }[p] ?? 0;
}

// ── Cron Worker ───────────────────────────────────────────────────────────────

async function runWorker() {
  log('⚙️  Cron worker triggered');
  const tasks = loadTasks();
  const pending = tasks.filter(t => t.status === 'pending' || t.status === 'in-progress');

  if (pending.length === 0) {
    log('✅  No pending tasks — nothing to do');
    return;
  }

  pending.sort((a, b) => priorityRank(b.priority) - priorityRank(a.priority));
  const task = pending[0];

  log(`🔍  Processing task [${task.id}] "${task.title}" (priority: ${task.priority})`);

  // Update status to in-progress
  task.status = 'in-progress';
  task.startedAt = new Date().toISOString();
  saveTasks(tasks);

  // Simulate autonomous work (AI-driven reasoning about the task)
  const workNotes = generateWorkNotes(task);

  // Small delay to simulate work
  await new Promise(r => setTimeout(r, 1500));

  // Mark complete
  task.status = 'completed';
  task.completedAt = new Date().toISOString();
  task.workLog = workNotes;
  saveTasks(tasks);

  log(`✅  Completed task [${task.id}] "${task.title}" — ${workNotes}`);
}

function generateWorkNotes(task) {
  const actions = {
    critical: [
      'Escalated and resolved with immediate attention.',
      'Applied emergency protocol; issue neutralized.',
      'Critical path cleared; dependencies unblocked.',
    ],
    high: [
      'Analyzed requirements and executed primary action items.',
      'Processed all high-priority steps; deliverable ready.',
      'Reviewed, actioned, and verified completion.',
    ],
    medium: [
      'Worked through standard workflow; completed as specified.',
      'Processed task using best-practice approach.',
      'Executed with standard operating procedure.',
    ],
    low: [
      'Handled during low-utilization window.',
      'Queued and processed; no blockers found.',
      'Completed background processing successfully.',
    ],
  };
  const pool = actions[task.priority] || actions.medium;
  return pool[Math.floor(Math.random() * pool.length)];
}

// ── REST API ──────────────────────────────────────────────────────────────────

app.get('/api/tasks', (req, res) => {
  res.json(loadTasks());
});

app.post('/api/tasks', (req, res) => {
  const tasks = loadTasks();
  const task = {
    id: Date.now().toString(),
    title: req.body.title,
    description: req.body.description || '',
    priority: req.body.priority || 'medium',
    status: 'pending',
    createdAt: new Date().toISOString(),
    completedAt: null,
    workLog: null,
  };
  tasks.push(task);
  saveTasks(tasks);
  log(`➕  Task added [${task.id}] "${task.title}" (${task.priority})`);
  res.json(task);
});

app.put('/api/tasks/:id', (req, res) => {
  const tasks = loadTasks();
  const idx = tasks.findIndex(t => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  Object.assign(tasks[idx], req.body);
  saveTasks(tasks);
  log(`✏️   Task updated [${tasks[idx].id}] "${tasks[idx].title}"`);
  res.json(tasks[idx]);
});

app.delete('/api/tasks/:id', (req, res) => {
  let tasks = loadTasks();
  const task = tasks.find(t => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: 'Not found' });
  tasks = tasks.filter(t => t.id !== req.params.id);
  saveTasks(tasks);
  log(`🗑️   Task deleted [${task.id}] "${task.title}"`);
  res.json({ ok: true });
});

app.post('/api/worker/run', async (req, res) => {
  await runWorker();
  res.json({ ok: true, tasks: loadTasks() });
});

app.get('/api/logs', (req, res) => {
  if (!fs.existsSync(LOG_FILE)) return res.json({ lines: [] });
  const raw = fs.readFileSync(LOG_FILE, 'utf8').trim().split('\n').filter(Boolean);
  res.json({ lines: raw.slice(-100).reverse() });
});

// ── Start ─────────────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  log(`🚀  Server running at http://localhost:${PORT}`);
  scheduleHourlyCron();
});

// ── Cron Scheduler ────────────────────────────────────────────────────────────

function scheduleHourlyCron() {
  const now = new Date();
  const msUntilNextHour = (60 - now.getMinutes()) * 60 * 1000 - now.getSeconds() * 1000;
  log(`🕐  Next cron run in ${Math.round(msUntilNextHour / 60000)} minutes`);
  setTimeout(() => {
    runWorker();
    setInterval(runWorker, 60 * 60 * 1000); // every hour
  }, msUntilNextHour);
}
