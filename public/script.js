
const form = document.getElementById("taskForm");
const taskList = document.getElementById("taskList");
const emptyMessage = document.getElementById("emptyMessage");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");

let allTasks = [];

// Load tasks from database
async function loadTasks() {
  try {
    const response = await fetch("/api/tasks");

    if (!response.ok) {
      throw new Error("Could not load tasks");
    }

    allTasks = await response.json();

    // Dashboard counts
    const total = allTasks.length;

    const completed = allTasks.filter(
      task => task.completed === 1
    ).length;

    const pending = total - completed;

    document.getElementById("totalTasks").textContent = total;
    document.getElementById("completedTasks").textContent = completed;
    document.getElementById("pendingTasks").textContent = pending;

    displayTasks();

  } catch (error) {
    console.error(error);
    emptyMessage.textContent = "Could not load tasks.";
    emptyMessage.hidden = false;
  }
}

// Search and status filter
function displayTasks() {
  const searchText = searchInput.value.toLowerCase().trim();
  const selectedStatus = statusFilter.value;

  let filteredTasks = allTasks.filter(task =>
    task.subject.toLowerCase().includes(searchText) ||
    task.task.toLowerCase().includes(searchText)
  );

  if (selectedStatus === "pending") {
    filteredTasks = filteredTasks.filter(
      task => task.completed === 0
    );
  }

  if (selectedStatus === "completed") {
    filteredTasks = filteredTasks.filter(
      task => task.completed === 1
    );
  }

  taskList.replaceChildren();

  emptyMessage.hidden = filteredTasks.length > 0;

  if (filteredTasks.length === 0) {
    emptyMessage.textContent = "No matching tasks found.";
  }

  filteredTasks.forEach(addTaskToPage);
}

// Search box event
searchInput.addEventListener("input", displayTasks);

// Status filter event
statusFilter.addEventListener("change", displayTasks);

// Display each task
function addTaskToPage(task) {
  const li = document.createElement("li");
  li.className = "task-item";

  const details = document.createElement("span");

  details.textContent =
    `${task.subject} - ${task.task} (Due: ${task.dueDate})`;

  if (task.completed === 1) {
    details.classList.add("completed");
  }

  // Complete / Undo button
  const completeButton = document.createElement("button");

  completeButton.textContent =
    task.completed === 1 ? "Undo" : "Complete";

  completeButton.type = "button";

  completeButton.addEventListener("click", async () => {
    try {
      const response = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH"
      });

      if (!response.ok) {
        throw new Error("Could not update task");
      }

      await loadTasks();

    } catch (error) {
      alert(error.message);
    }
  });

  // Delete button
  const deleteButton = document.createElement("button");

  deleteButton.textContent = "Delete";
  deleteButton.type = "button";
  deleteButton.className = "delete-button";

  deleteButton.addEventListener("click", async () => {
    if (!confirm("Are you sure you want to delete this task?")) {
      return;
    }

    try {
      const response = await fetch(`/api/tasks/${task.id}`, {
        method: "DELETE"
      });

      if (!response.ok) {
        throw new Error("Could not delete task");
      }

      await loadTasks();

    } catch (error) {
      alert(error.message);
    }
  });

  li.appendChild(details);
  li.appendChild(completeButton);
  li.appendChild(deleteButton);

  taskList.appendChild(li);
}

// Add new task
form.addEventListener("submit", async function (event) {
  event.preventDefault();

  const subject = document.getElementById("subject").value.trim();
  const task = document.getElementById("task").value.trim();
  const dueDate = document.getElementById("dueDate").value;

  try {
    const response = await fetch("/api/tasks", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ subject, task, dueDate })
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Could not save task");
    }

    await loadTasks();
    form.reset();

  } catch (error) {
    alert(error.message);
  }
});

// Load tasks when page opens
loadTasks();
