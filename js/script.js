/* Simple To-Do app with localStorage, stats, filter, sort, and validation.
   Comments explain each function's purpose. */

const todoForm = document.getElementById('todoForm');
const todoText = document.getElementById('todoText');
const todoDate = document.getElementById('todoDate');
const todoListEl = document.getElementById('todoList');
const emptyMsg = document.getElementById('emptyMsg');

const totalTasksEl = document.getElementById('totalTasks');
const completedTasksEl = document.getElementById('completedTasks');
const pendingTasksEl = document.getElementById('pendingTasks');
const progressPercentEl = document.getElementById('progressPercent');

const searchInput = document.getElementById('searchInput');
const sortSelect = document.getElementById('sortSelect');
const deleteAllBtn = document.getElementById('deleteAllBtn');

let todos = []; // Array of task objects {id, text, due, done, created}
let currentFilter = 'all'; // Current filter: 'all', 'pending', 'completed', 'overdue'

/* ===== Persistence functions ===== */
/* Load todos from localStorage into `todos` array. */
function loadTodos() {
  const raw = localStorage.getItem('todos_v1');
  if (raw) {
    try {
      todos = JSON.parse(raw);
    } catch (e) {
      console.error('Failed to parse todos', e);
      todos = [];
    }
  } else {
    todos = [];
  }
}

/* Save current `todos` array to localStorage. */
function saveTodos() {
  localStorage.setItem('todos_v1', JSON.stringify(todos));
}

/* ===== Helper utilities ===== */
/* Create unique ID for tasks */
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2,8);
}

/* Format date to readable string (e.g., 2025-10-16 -> Oct 16, 2025) */
function formatDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr + 'T00:00:00'); // ensure local parsing
  if (isNaN(d)) return '-';
  return d.toLocaleDateString(undefined, { month:'short', day:'numeric', year:'numeric' });
}

/* ===== Render and UI update ===== */
/* Update statistics on top */
function updateStats() {
  const total = todos.length;
  const completed = todos.filter(t => t.done).length;
  const pending = total - completed;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  totalTasksEl.textContent = total;
  completedTasksEl.textContent = completed;
  pendingTasksEl.textContent = pending;
  progressPercentEl.textContent = percent + '%';
}

/* Render the tasks list according to current filters and sort */
function renderList() {
  // apply search filter
  const q = searchInput.value.trim().toLowerCase();
  let list = todos.filter(t => t.text.toLowerCase().includes(q));

  // apply status filter
  if (currentFilter === 'pending') {
    list = list.filter(t => !t.done && !(t.due && new Date(t.due) < new Date(new Date().toISOString().slice(0,10))));
  } else if (currentFilter === 'completed') {
    list = list.filter(t => t.done);
  } else if (currentFilter === 'overdue') {
    list = list.filter(t => !t.done && t.due && new Date(t.due) < new Date(new Date().toISOString().slice(0,10)));
  }

  // sort by due date
  if (sortSelect.value === 'newest') {
    list.sort((a,b) => {
      const aDue = a.due ? new Date(a.due) : new Date('9999-12-31');
      const bDue = b.due ? new Date(b.due) : new Date('9999-12-31');
      return bDue - aDue; // newest first (later dates first)
    });
  } else if (sortSelect.value === 'oldest') {
    list.sort((a,b) => {
      const aDue = a.due ? new Date(a.due) : new Date('9999-12-31');
      const bDue = b.due ? new Date(b.due) : new Date('9999-12-31');
      return aDue - bDue; // oldest first (earlier dates first)
    });
  }

  // clear UI
  todoListEl.innerHTML = '';

  if (list.length === 0) {
    emptyMsg.style.display = 'block';
  } else {
    emptyMsg.style.display = 'none';
    list.forEach(task => {
      const li = document.createElement('li');
      li.className = 'todo-item';

      // Task text
      const textDiv = document.createElement('div');
      const txt = document.createElement('div');
      txt.className = 'task-text';
      txt.textContent = task.text;
      const meta = document.createElement('div');
      meta.style.fontSize = '12px';
      meta.style.color = '#6b7280';
      meta.textContent = `Created: ${new Date(task.created).toLocaleString()}`;
      textDiv.appendChild(txt);
      textDiv.appendChild(meta);

      // Due date
      const dateDiv = document.createElement('div');
      dateDiv.className = 'task-date';
      dateDiv.textContent = formatDate(task.due);

      // Status
      const statusDiv = document.createElement('div');
      statusDiv.className = 'task-status';
      const pill = document.createElement('div');
      pill.className = 'status-pill';
      pill.textContent = task.done ? 'Completed' : (task.due && new Date(task.due) < new Date(new Date().toISOString().slice(0,10)) ? 'Overdue' : 'Pending');
      statusDiv.appendChild(pill);

      // Actions
      const actionDiv = document.createElement('div');
      actionDiv.className = 'actions';
      // Complete toggle
      const btnComplete = document.createElement('button');
      btnComplete.className = 'action-btn action-complete';
      btnComplete.title = task.done ? 'Mark as pending' : 'Mark as completed';
      btnComplete.textContent = task.done ? '↺' : '✓';
      btnComplete.addEventListener('click', () => toggleDone(task.id));

      // Delete
      const btnDelete = document.createElement('button');
      btnDelete.className = 'action-btn action-delete';
      btnDelete.title = 'Delete task';
      btnDelete.textContent = '🗑';
      btnDelete.addEventListener('click', () => deleteTask(task.id));

      actionDiv.appendChild(btnComplete);
      actionDiv.appendChild(btnDelete);

      li.appendChild(textDiv);
      li.appendChild(dateDiv);
      li.appendChild(statusDiv);
      li.appendChild(actionDiv);

      todoListEl.appendChild(li);
    });
  }

  updateStats();
}

/* ===== CRUD operations ===== */
/* Add a new task after validation */
function addTask(text, due) {
  if (!text || !text.trim()) {
    alert('Please enter a todo text.');
    return;
  }
  // Optional: validate date string format (YYYY-MM-DD)
  if (due && isNaN(new Date(due + 'T00:00:00')) ) {
    alert('Invalid date format.');
    return;
  }
  const newTask = {
    id: uid(),
    text: text.trim(),
    due: due || '',
    done: false,
    created: new Date().toISOString()
  };
  todos.push(newTask);
  saveTodos();
  renderList();
  // clear inputs
  todoText.value = '';
  todoDate.value = '';
}

/* Toggle done/undone */
function toggleDone(id) {
  const idx = todos.findIndex(t => t.id === id);
  if (idx === -1) return;
  todos[idx].done = !todos[idx].done;
  saveTodos();
  renderList();
}

/* Delete one task by id */
function deleteTask(id) {
  if (!confirm('Delete this task?')) return;
  todos = todos.filter(t => t.id !== id);
  saveTodos();
  renderList();
}

/* Delete all tasks */
function deleteAllTasks() {
  if (!confirm('Delete ALL tasks?')) return;
  todos = [];
  saveTodos();
  renderList();
}



/* Filter tasks by status: all, pending, completed, overdue */
function filterTasks(criteria) {
  currentFilter = criteria;
  renderList();
}


/* ===== Event listeners ===== */
todoForm.addEventListener('submit', function(e) {
  e.preventDefault();
  addTask(todoText.value, todoDate.value);
});

searchInput.addEventListener('input', function() {
  renderList();
});

sortSelect.addEventListener('change', renderList);

deleteAllBtn.addEventListener('click', deleteAllTasks);

/* keyboard shortcut: focus search with Ctrl+F (optional override) */
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.key.toLowerCase() === 'f') {
    e.preventDefault();
    searchInput.focus();
    searchInput.select();
  }
});

/* Initialize app */
function init() {
  loadTodos();
  renderList();
}

init();
