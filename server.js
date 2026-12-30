
const express = require("express");
const path = require("path");
const Database = require("better-sqlite3");

const app = express();
const PORT = process.env.PORT || 3000;

// Read JSON data sent by the frontend
app.use(express.json());

// Serve our frontend files
app.use(express.static(path.join(__dirname, "public")));

// Create or open the database
const db = new Database("study-planner.db");

db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject TEXT NOT NULL,
    task TEXT NOT NULL,
    dueDate TEXT NOT NULL,
    completed INTEGER DEFAULT 0
  )
`);

app.get("/api/tasks", (req, res) => {
  const tasks = db.prepare("SELECT * FROM tasks ORDER BY id DESC").all();
  res.json(tasks);
});

app.post("/api/tasks", (req, res) => {
  const { subject, task, dueDate } = req.body;

  if (
    typeof subject !== "string" || !subject.trim() ||
    typeof task !== "string" || !task.trim() ||
    typeof dueDate !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)
  ) {
    return res.status(400).json({ error: "Please enter valid task details." });
  }

  const result = db.prepare(
    "INSERT INTO tasks (subject, task, dueDate) VALUES (?, ?, ?)"
  ).run(subject.trim(), task.trim(), dueDate);

  const savedTask = db.prepare(
    "SELECT * FROM tasks WHERE id = ?"
  ).get(result.lastInsertRowid);

  res.status(201).json(savedTask);
});

// Mark a task as completed or pending
app.patch("/api/tasks/:id", (req, res) => {
  const id = Number(req.params.id);

  const existingTask = db.prepare(
    "SELECT * FROM tasks WHERE id = ?"
  ).get(id);

  if (!existingTask) {
    return res.status(404).json({ error: "Task not found" });
  }

  const newStatus = existingTask.completed === 1 ? 0 : 1;

  db.prepare(
    "UPDATE tasks SET completed = ? WHERE id = ?"
  ).run(newStatus, id);

  const updatedTask = db.prepare(
    "SELECT * FROM tasks WHERE id = ?"
  ).get(id);

  res.json(updatedTask);
});

// Delete a task
app.delete("/api/tasks/:id", (req, res) => {
  const id = Number(req.params.id);

  const result = db.prepare(
    "DELETE FROM tasks WHERE id = ?"
  ).run(id);

  if (result.changes === 0) {
    return res.status(404).json({ error: "Task not found" });
  }

  res.json({ message: "Task deleted successfully" });
});

app.listen(PORT, () => {
  console.log(`Study Planner running at http://localhost:${PORT}`);
});