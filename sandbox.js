/**
 * -------------------------------------------------------------
 * sandbox.js - Sandbox Viewport Controller
 * Manages the Kanban Todo board state and hot-reload injection
 * -------------------------------------------------------------
 */

const Sandbox = (function () {

  // Initial Kanban State
  const defaultTasks = {
    todo: [
      { id: 'task-1', title: 'Buy almond milk', priority: 'medium' },
      { id: 'task-2', title: 'Finish Pitch presentation deck', priority: 'high' }
    ],
    done: [
      { id: 'task-3', title: 'Call Mom', priority: 'low' }
    ],
    in_progress: []
  };

  let activeTasks = JSON.parse(JSON.stringify(defaultTasks));
  let currentViewMode = 'original'; // 'original' or 'mock'
  let activeMockScenario = null; // 'layout', 'tags', 'timer', or 'custom'
  let pomodoroInterval = null;
  let pomodoroTime = 25 * 60; // 25 minutes
  let pomodoroRunning = false;

  // Initialize Sandbox
  function init() {
    renderBoard();
    setupGlobalControls();
  }

  // Render current state of the board
  function renderBoard() {
    const root = document.getElementById('todo-app-root');
    if (!root) return;

    // Build the Header
    let headerHTML = `
      <div class="sb-header">
        <div class="sb-title-group">
          <h2>My Simple Tasks</h2>
          <p id="sb-subtitle">${currentViewMode === 'original' ? 'A basic task board for everyday chores' : 'FeatureReport AI Mock Sandbox'}</p>
        </div>
        <div id="sb-header-widgets"></div>
      </div>
    `;

    // Build Columns based on Scenario/Mode
    let columns = ['todo', 'done'];
    if (currentViewMode === 'mock' && (activeMockScenario === 'layout' || activeMockScenario === 'custom')) {
      columns = ['todo', 'in_progress', 'done'];
    }

    let boardHTML = `<div class="sb-board" style="grid-template-columns: repeat(${columns.length}, 1fr)">`;

    columns.forEach(colId => {
      const colTasks = activeTasks[colId] || [];
      const colTitle = colId === 'todo' ? 'To Do' : (colId === 'in_progress' ? 'In Progress' : 'Done');

      boardHTML += `
        <div class="sb-column" data-col="${colId}" ondragover="Sandbox.handleDragOver(event)" ondragleave="Sandbox.handleDragLeave(event)" ondrop="Sandbox.handleDrop(event)">
          <div class="sb-column-header">
            <h3>${colTitle}</h3>
            <span class="sb-card-count" id="count-${colId}">${colTasks.length}</span>
          </div>
          <div class="sb-cards-list" id="list-${colId}">
      `;

      colTasks.forEach(task => {
        boardHTML += renderTaskCard(task);
      });

      boardHTML += `
          </div>
          <button class="sb-add-task-btn" onclick="Sandbox.showAddTaskForm('${colId}')">+ Add Task</button>
          <div id="form-container-${colId}"></div>
        </div>
      `;
    });

    boardHTML += `</div>`;

    root.innerHTML = headerHTML + boardHTML;

    // If POMODORO Scenario is active, inject Pomodoro Timer in the header
    if (currentViewMode === 'mock' && (activeMockScenario === 'timer' || activeMockScenario === 'custom')) {
      injectPomodoroTimer();
    }
  }

  // Render a Single Task Card
  function renderTaskCard(task) {
    let priorityTagHTML = '';
    let dropdownHTML = '';

    // If Priority Tags Scenario is active, render priority tag and selector dropdown
    if (currentViewMode === 'mock' && (activeMockScenario === 'tags' || activeMockScenario === 'custom')) {
      const priorityClass = task.priority || 'medium';
      priorityTagHTML = `<span class="sb-priority-tag ${priorityClass}">${priorityClass}</span>`;

      dropdownHTML = `
        <div class="sb-priority-dropdown-container">
          <select class="sb-priority-select" onchange="Sandbox.changeTaskPriority('${task.id}', this.value)">
            <option value="high" ${task.priority === 'high' ? 'selected' : ''}>High</option>
            <option value="medium" ${task.priority === 'medium' ? 'selected' : ''}>Medium</option>
            <option value="low" ${task.priority === 'low' ? 'selected' : ''}>Low</option>
          </select>
        </div>
      `;
    }

    return `
      <div class="sb-task-card" id="${task.id}" draggable="true" ondragstart="Sandbox.handleDragStart(event)" ondragend="Sandbox.handleDragEnd(event)">
        ${priorityTagHTML}
        ${dropdownHTML}
        <div class="sb-task-title">${task.title}</div>
      </div>
    `;
  }

  // Task Actions
  function showAddTaskForm(colId) {
    const container = document.getElementById(`form-container-${colId}`);
    if (!container) return;

    container.innerHTML = `
      <div class="sb-add-task-form">
        <input type="text" id="input-${colId}" placeholder="Enter task title..." class="sb-input-field" autofocus>
        <div class="sb-form-actions">
          <button class="sb-form-btn cancel" onclick="Sandbox.hideAddTaskForm('${colId}')">Cancel</button>
          <button class="sb-form-btn submit" onclick="Sandbox.submitAddTask('${colId}')">Add</button>
        </div>
      </div>
    `;
  }

  function hideAddTaskForm(colId) {
    const container = document.getElementById(`form-container-${colId}`);
    if (container) container.innerHTML = '';
  }

  function submitAddTask(colId) {
    const input = document.getElementById(`input-${colId}`);
    if (!input || !input.value.trim()) return;

    const newTask = {
      id: 'task-' + Date.now(),
      title: input.value.trim(),
      priority: 'medium'
    };

    activeTasks[colId].push(newTask);
    renderBoard();
    App.log('info', `[SANDBOX] Added task "${newTask.title}" to ${colId.toUpperCase()}`);
  }

  function changeTaskPriority(taskId, newPriority) {
    // Find task in all lists and update priority
    for (const key in activeTasks) {
      const taskIndex = activeTasks[key].findIndex(t => t.id === taskId);
      if (taskIndex !== -1) {
        activeTasks[key][taskIndex].priority = newPriority;
        renderBoard();
        App.log('info', `[SANDBOX] Updated priority of Task ${taskId} to ${newPriority.toUpperCase()}`);
        return;
      }
    }
  }

  // HTML5 Drag and Drop Functions
  let draggedElementId = null;

  function handleDragStart(e) {
    draggedElementId = e.currentTarget.id;
    e.currentTarget.classList.add('dragging');
    e.dataTransfer.setData('text/plain', draggedElementId);
    e.dataTransfer.effectAllowed = 'move';
  }

  function handleDragEnd(e) {
    e.currentTarget.classList.remove('dragging');
    draggedElementId = null;
  }

  function handleDragOver(e) {
    e.preventDefault();
    const column = e.currentTarget;
    column.classList.add('drag-over');
  }

  function handleDragLeave(e) {
    const column = e.currentTarget;
    column.classList.remove('drag-over');
  }

  function handleDrop(e) {
    e.preventDefault();
    const column = e.currentTarget;
    column.classList.remove('drag-over');

    const targetColId = column.getAttribute('data-col');
    const taskId = e.dataTransfer.getData('text/plain');

    if (!taskId) return;

    // Find and remove task from its original column
    let movedTask = null;
    for (const sourceColId in activeTasks) {
      const idx = activeTasks[sourceColId].findIndex(t => t.id === taskId);
      if (idx !== -1) {
        movedTask = activeTasks[sourceColId].splice(idx, 1)[0];
        App.log('info', `[SANDBOX] Dragged "${movedTask.title}" from ${sourceColId.toUpperCase()} to ${targetColId.toUpperCase()}`);
        break;
      }
    }

    // Add task to destination column
    if (movedTask) {
      if (!activeTasks[targetColId]) {
        activeTasks[targetColId] = [];
      }
      activeTasks[targetColId].push(movedTask);
      renderBoard();
    }
  }

  // Pomodoro Timer Logic
  function injectPomodoroTimer() {
    const widgetArea = document.getElementById('sb-header-widgets');
    if (!widgetArea) return;

    widgetArea.innerHTML = `
      <div class="sb-pomodoro-widget">
        <span class="sb-pomodoro-timer" id="sb-pomo-display">${formatTime(pomodoroTime)}</span>
        <div class="sb-pomodoro-controls">
          <button class="sb-pomo-btn" id="sb-pomo-play-btn" onclick="Sandbox.togglePomodoro()">▶</button>
          <button class="sb-pomo-btn" onclick="Sandbox.resetPomodoro()">↺</button>
        </div>
      </div>
    `;
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  function togglePomodoro() {
    const playBtn = document.getElementById('sb-pomo-play-btn');
    if (!playBtn) return;

    if (pomodoroRunning) {
      clearInterval(pomodoroInterval);
      pomodoroRunning = false;
      playBtn.textContent = '▶';
      App.log('info', '[POMODORO] Timer paused.');
    } else {
      pomodoroRunning = true;
      playBtn.textContent = '❚❚';
      App.log('info', '[POMODORO] Timer started (25:00). Focus session active.');
      pomodoroInterval = setInterval(() => {
        if (pomodoroTime > 0) {
          pomodoroTime--;
          const display = document.getElementById('sb-pomo-display');
          if (display) display.textContent = formatTime(pomodoroTime);
        } else {
          clearInterval(pomodoroInterval);
          pomodoroRunning = false;
          playBtn.textContent = '▶';
          alert('Pomodoro session completed! Take a short break.');
          App.log('success', '[POMODORO] Focus session finished successfully!');
          pomodoroTime = 25 * 60;
        }
      }, 1000);
    }
  }

  function resetPomodoro() {
    clearInterval(pomodoroInterval);
    pomodoroRunning = false;
    pomodoroTime = 25 * 60;
    const playBtn = document.getElementById('sb-pomo-play-btn');
    if (playBtn) playBtn.textContent = '▶';
    const display = document.getElementById('sb-pomo-display');
    if (display) display.textContent = formatTime(pomodoroTime);
    App.log('info', '[POMODORO] Timer reset.');
  }

  // Load A Predefined Mock Scenario
  function loadScenario(scenarioName) {
    currentViewMode = 'mock';
    activeMockScenario = scenarioName;

    // Reset/Setup board states matching scenarios
    if (scenarioName === 'layout') {
      activeTasks = JSON.parse(JSON.stringify(defaultTasks));
      activeTasks.in_progress = [
        { id: 'task-4', title: 'Prepare design assets', priority: 'medium' }
      ];
    } else {
      activeTasks = JSON.parse(JSON.stringify(defaultTasks));
    }

    renderBoard();

    // Enable Mock View buttons
    const mockBadge = document.getElementById('sandbox-version-badge');
    const mockBtn = document.getElementById('view-mock-btn');
    const originalBtn = document.getElementById('view-original-btn');
    const downloadBtn = document.getElementById('download-zip-btn');

    if (mockBadge) {
      mockBadge.textContent = 'Generative Mock';
      mockBadge.className = 'version-badge mock';
    }
    if (mockBtn) {
      mockBtn.disabled = false;
      mockBtn.classList.add('active');
    }
    if (originalBtn) originalBtn.classList.remove('active');
    if (downloadBtn) downloadBtn.disabled = false;
  }

  // Global Sandbox Mode Controls
  function setupGlobalControls() {
    const originalBtn = document.getElementById('view-original-btn');
    const mockBtn = document.getElementById('view-mock-btn');
    const downloadBtn = document.getElementById('download-zip-btn');

    if (originalBtn) {
      originalBtn.addEventListener('click', () => {
        currentViewMode = 'original';
        originalBtn.classList.add('active');
        mockBtn.classList.remove('active');

        const mockBadge = document.getElementById('sandbox-version-badge');
        if (mockBadge) {
          mockBadge.textContent = 'Original App';
          mockBadge.className = 'version-badge original';
        }
        renderBoard();
        App.log('info', '[SYSTEM] Viewing Original App Sandbox.');
      });
    }

    if (mockBtn) {
      mockBtn.addEventListener('click', () => {
        currentViewMode = 'mock';
        mockBtn.classList.add('active');
        originalBtn.classList.remove('active');

        const mockBadge = document.getElementById('sandbox-version-badge');
        if (mockBadge) {
          mockBadge.textContent = 'Generative Mock';
          mockBadge.className = 'version-badge mock';
        }
        renderBoard();
        App.log('info', `[SYSTEM] Viewing Hot-Reloaded Generative Mock (${activeMockScenario.toUpperCase()}).`);
      });
    }

    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => {
        exportMockWebapp();
      });
    }
  }

  // Export to standalone ZIP using client-side JSZip
  function exportMockWebapp() {
    App.log('info', '[EXPORT] Building standalone mock package zip...');

    // Create ZIP using JSZip
    const zip = new JSZip();

    // Prepare HTML content
    const htmlBundle = getStandaloneHTML();

    // Write files to ZIP
    zip.file("index.html", htmlBundle);
    zip.file("README.md", `# Interactive Kanban Mock Board

This code was automatically generated by **FeatureReport** in response to your user feedback loop!

## How to Run:
1. Extract this folder.
2. Double click \`index.html\` to open it instantly in any web browser.
3. Try dragging tasks, adding new ones, changing task parameters, or using the customized feature additions!
`);

    // Generate ZIP and trigger client-side download
    zip.generateAsync({ type: "blob" })
      .then(function (content) {
        // Trigger browser download
        const url = window.URL.createObjectURL(content);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = `feature-report-mock-${activeMockScenario}.zip`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);

        App.log('success', `[EXPORT] Successfully generated zip archive: feature-report-mock-${activeMockScenario}.zip`);
      })
      .catch(function (err) {
        App.log('error', `[EXPORT] Failed to package zip: ${err.message}`);
      });
  }

  // Get self-contained single-file HTML/CSS/JS representation
  function getStandaloneHTML() {
    // Collect active elements from sandbox
    let isLayout = activeMockScenario === 'layout' || activeMockScenario === 'custom';
    let isTags = activeMockScenario === 'tags' || activeMockScenario === 'custom';
    let isTimer = activeMockScenario === 'timer' || activeMockScenario === 'custom';

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Interactive Generative Mock - Task Manager</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Fira+Code:wght@400;500&family=Outfit:wght@300;400;500;600;700&display=swap" rel="stylesheet">
  <style>
    /* Styling System */
    :root {
      --bg: #0d1220;
      --card-bg: #151c30;
      --card-hover: #1c253d;
      --border: rgba(255, 255, 255, 0.05);
      --text: #e5e7eb;
      --text-muted: #6b7280;
      --primary: hsl(260, 85%, 66%);
      --primary-hover: hsl(260, 85%, 72%);
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      font-family: 'Outfit', sans-serif;
    }

    body {
      background-color: var(--bg);
      color: var(--text);
      min-height: 100vh;
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 40px;
    }

    .container {
      width: 100%;
      max-width: 900px;
      background: #080c16;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 16px;
      padding: 30px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.4);
    }

    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 30px;
      padding-bottom: 20px;
      border-bottom: 1px solid var(--border);
    }

    .title-group h2 {
      font-size: 24px;
      font-weight: 700;
      color: #fff;
    }

    .title-group p {
      font-size: 13px;
      color: var(--text-muted);
      margin-top: 2px;
    }

    /* Kanban layout */
    .board {
      display: grid;
      grid-template-columns: repeat(${isLayout ? 3 : 2}, 1fr);
      gap: 20px;
    }

    .column {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 16px;
      display: flex;
      flex-direction: column;
      min-height: 400px;
    }

    .column.drag-over {
      border-color: var(--primary);
      background: rgba(138, 92, 246, 0.05);
    }

    .column-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
    }

    .column-header h3 {
      font-size: 14px;
      font-weight: 600;
      color: #fff;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .card-count {
      font-size: 11px;
      background: rgba(255, 255, 255, 0.05);
      padding: 2px 8px;
      border-radius: 20px;
      color: var(--text-muted);
    }

    .cards-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-height: 300px;
    }

    .task-card {
      background: var(--card-hover);
      border: 1px solid rgba(255, 255, 255, 0.04);
      border-radius: 8px;
      padding: 14px;
      cursor: grab;
      position: relative;
      transition: all 0.2s ease;
    }

    .task-card:hover {
      transform: translateY(-2px);
      border-color: rgba(255, 255, 255, 0.1);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
    }

    .task-card.dragging {
      opacity: 0.4;
      border-style: dashed;
    }

    .task-title {
      font-size: 13.5px;
      font-weight: 500;
      color: var(--text);
      line-height: 1.4;
    }

    .add-task-btn {
      width: 100%;
      background: rgba(255, 255, 255, 0.03);
      border: 1px dashed rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      color: var(--text-muted);
      padding: 10px;
      font-size: 12.5px;
      cursor: pointer;
      margin-top: auto;
      transition: all 0.2s ease;
    }

    .add-task-btn:hover {
      background: rgba(255, 255, 255, 0.06);
      color: var(--text);
    }

    /* Form Styles */
    .add-task-form {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 10px;
    }

    .input-field {
      width: 100%;
      background: #111827;
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 6px;
      color: #fff;
      padding: 8px 12px;
      font-size: 12.5px;
      outline: none;
    }

    .form-actions {
      display: flex;
      gap: 6px;
      justify-content: flex-end;
    }

    .form-btn {
      padding: 6px 12px;
      border-radius: 4px;
      font-size: 11px;
      border: none;
      cursor: pointer;
    }

    .form-btn.submit {
      background: var(--primary);
      color: #fff;
    }

    .form-btn.cancel {
      background: transparent;
      color: var(--text-muted);
    }

    /* Priority styles if enabled */
    .priority-tag {
      display: inline-flex;
      align-items: center;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
      margin-bottom: 8px;
    }

    .priority-tag.high {
      background: rgba(239, 68, 68, 0.15);
      color: #f87171;
      border: 1px solid rgba(239, 68, 68, 0.3);
    }

    .priority-tag.medium {
      background: rgba(245, 158, 11, 0.15);
      color: #fbbf24;
      border: 1px solid rgba(245, 158, 11, 0.3);
    }

    .priority-tag.low {
      background: rgba(16, 185, 129, 0.15);
      color: #34d399;
      border: 1px solid rgba(16, 185, 129, 0.3);
    }

    .priority-dropdown-container {
      position: absolute;
      top: 10px;
      right: 10px;
      opacity: 0;
      transition: opacity 0.2s ease;
    }

    .task-card:hover .priority-dropdown-container {
      opacity: 1;
    }

    .priority-select {
      background: #111827;
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: var(--text-muted);
      font-size: 10px;
      border-radius: 4px;
      padding: 2px 4px;
      outline: none;
      cursor: pointer;
    }

    /* Pomodoro Timer if enabled */
    .pomodoro-widget {
      background: #151c30;
      border: 1px solid var(--border);
      border-radius: 30px;
      padding: 6px 16px;
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .pomodoro-timer {
      font-family: 'Fira Code', monospace;
      font-size: 15px;
      font-weight: 600;
      color: #10b981;
    }

    .pomodoro-controls {
      display: flex;
      gap: 6px;
    }

    .pomo-btn {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: #fff;
      border-radius: 50%;
      width: 24px;
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      cursor: pointer;
    }
  </style>
</head>
<body>

  <div class="container">
    <div class="header">
      <div class="title-group">
        <h2>My Simple Tasks</h2>
        <p>Interactive prototype generated by FeatureReport</p>
      </div>
      <div id="header-widgets">
        ${isTimer ? `
        <div class="pomodoro-widget">
          <span class="pomodoro-timer" id="pomo-display">25:00</span>
          <div class="pomodoro-controls">
            <button class="pomo-btn" id="pomo-play-btn" onclick="togglePomodoro()">▶</button>
            <button class="pomo-btn" onclick="resetPomodoro()">↺</button>
          </div>
        </div>
        ` : ''}
      </div>
    </div>

    <div class="board">
      <!-- To Do -->
      <div class="column" data-col="todo" ondragover="handleDragOver(event)" ondragleave="handleDragLeave(event)" ondrop="handleDrop(event)">
        <div class="column-header">
          <h3>To Do</h3>
          <span class="card-count" id="count-todo">2</span>
        </div>
        <div class="cards-list" id="list-todo">
          <div class="task-card" id="task-1" draggable="true" ondragstart="handleDragStart(event)" ondragend="handleDragEnd(event)">
            ${isTags ? `<span class="priority-tag medium">medium</span>
            <div class="priority-dropdown-container">
              <select class="priority-select" onchange="changeTaskPriority('task-1', this.value)">
                <option value="high">High</option>
                <option value="medium" selected>Medium</option>
                <option value="low">Low</option>
              </select>
            </div>` : ''}
            <div class="task-title">Buy almond milk</div>
          </div>
          <div class="task-card" id="task-2" draggable="true" ondragstart="handleDragStart(event)" ondragend="handleDragEnd(event)">
            ${isTags ? `<span class="priority-tag high">high</span>
            <div class="priority-dropdown-container">
              <select class="priority-select" onchange="changeTaskPriority('task-2', this.value)">
                <option value="high" selected>High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>` : ''}
            <div class="task-title">Finish Pitch presentation deck</div>
          </div>
        </div>
        <button class="add-task-btn" onclick="showAddTaskForm('todo')">+ Add Task</button>
        <div id="form-container-todo"></div>
      </div>

      <!-- In Progress if enabled -->
      ${isLayout ? `
      <div class="column" data-col="in_progress" ondragover="handleDragOver(event)" ondragleave="handleDragLeave(event)" ondrop="handleDrop(event)">
        <div class="column-header">
          <h3>In Progress</h3>
          <span class="card-count" id="count-in_progress">1</span>
        </div>
        <div class="cards-list" id="list-in_progress">
          <div class="task-card" id="task-4" draggable="true" ondragstart="handleDragStart(event)" ondragend="handleDragEnd(event)">
            ${isTags ? `<span class="priority-tag medium">medium</span>
            <div class="priority-dropdown-container">
              <select class="priority-select" onchange="changeTaskPriority('task-4', this.value)">
                <option value="high">High</option>
                <option value="medium" selected>Medium</option>
                <option value="low">Low</option>
              </select>
            </div>` : ''}
            <div class="task-title">Prepare design assets</div>
          </div>
        </div>
        <button class="add-task-btn" onclick="showAddTaskForm('in_progress')">+ Add Task</button>
        <div id="form-container-in_progress"></div>
      </div>
      ` : ''}

      <!-- Done -->
      <div class="column" data-col="done" ondragover="handleDragOver(event)" ondragleave="handleDragLeave(event)" ondrop="handleDrop(event)">
        <div class="column-header">
          <h3>Done</h3>
          <span class="card-count" id="count-done">1</span>
        </div>
        <div class="cards-list" id="list-done">
          <div class="task-card" id="task-3" draggable="true" ondragstart="handleDragStart(event)" ondragend="handleDragEnd(event)">
            ${isTags ? `<span class="priority-tag low">low</span>
            <div class="priority-dropdown-container">
              <select class="priority-select" onchange="changeTaskPriority('task-3', this.value)">
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low" selected>Low</option>
              </select>
            </div>` : ''}
            <div class="task-title">Call Mom</div>
          </div>
        </div>
        <button class="add-task-btn" onclick="showAddTaskForm('done')">+ Add Task</button>
        <div id="form-container-done"></div>
      </div>
    </div>
  </div>

  <script>
    // State storage
    const tasks = {
      todo: [
        { id: 'task-1', title: 'Buy almond milk', priority: 'medium' },
        { id: 'task-2', title: 'Finish Pitch presentation deck', priority: 'high' }
      ],
      done: [
        { id: 'task-3', title: 'Call Mom', priority: 'low' }
      ]
      ${isLayout ? `, in_progress: [{ id: 'task-4', title: 'Prepare design assets', priority: 'medium' }]` : ''}
    };

    // Drag Drop Core
    let draggedElementId = null;

    function handleDragStart(e) {
      draggedElementId = e.currentTarget.id;
      e.currentTarget.classList.add('dragging');
      e.dataTransfer.setData('text/plain', draggedElementId);
      e.dataTransfer.effectAllowed = 'move';
    }

    function handleDragEnd(e) {
      e.currentTarget.classList.remove('dragging');
      draggedElementId = null;
    }

    function handleDragOver(e) {
      e.preventDefault();
      e.currentTarget.classList.add('drag-over');
    }

    function handleDragLeave(e) {
      e.currentTarget.classList.remove('drag-over');
    }

    function handleDrop(e) {
      e.preventDefault();
      const column = e.currentTarget;
      column.classList.remove('drag-over');

      const targetColId = column.getAttribute('data-col');
      const taskId = e.dataTransfer.getData('text/plain');

      if (!taskId) return;

      // Move task logic
      let movedTask = null;
      for (const colId in tasks) {
        const idx = tasks[colId].findIndex(t => t.id === taskId);
        if (idx !== -1) {
          movedTask = tasks[colId].splice(idx, 1)[0];
          break;
        }
      }

      if (movedTask) {
        if (!tasks[targetColId]) tasks[targetColId] = [];
        tasks[targetColId].push(movedTask);
        
        // Move element physically
        const card = document.getElementById(taskId);
        const destList = document.getElementById('list-' + targetColId);
        if (card && destList) {
          destList.appendChild(card);
        }
        
        updateCounts();
      }
    }

    function updateCounts() {
      for (const colId in tasks) {
        const badge = document.getElementById('count-' + colId);
        if (badge) badge.textContent = tasks[colId].length;
      }
    }

    // Add Task Inline Forms
    function showAddTaskForm(colId) {
      const container = document.getElementById('form-container-' + colId);
      if (!container) return;
      container.innerHTML = \`
        <div class="add-task-form">
          <input type="text" id="input-\${colId}" placeholder="Enter task title..." class="input-field" autofocus>
          <div class="form-actions">
            <button class="form-btn cancel" onclick="hideAddTaskForm('\${colId}')">Cancel</button>
            <button class="form-btn submit" onclick="submitAddTask('\${colId}')">Add</button>
          </div>
        </div>
      \`;
    }

    function hideAddTaskForm(colId) {
      const container = document.getElementById('form-container-' + colId);
      if (container) container.innerHTML = '';
    }

    function submitAddTask(colId) {
      const input = document.getElementById('input-' + colId);
      if (!input || !input.value.trim()) return;

      const title = input.value.trim();
      const newId = 'task-' + Date.now();
      
      const task = { id: newId, title: title, priority: 'medium' };
      tasks[colId].push(task);

      // Create new DOM card
      const card = document.createElement('div');
      card.className = 'task-card';
      card.id = newId;
      card.draggable = true;
      card.ondragstart = handleDragStart;
      card.ondragend = handleDragEnd;
      
      card.innerHTML = \`
        \${${isTags} ? \`<span class="priority-tag medium">medium</span>
        <div class="priority-dropdown-container">
          <select class="priority-select" onchange="changeTaskPriority('\${newId}', this.value)">
            <option value="high">High</option>
            <option value="medium" selected>Medium</option>
            <option value="low">Low</option>
          </select>
        </div>\` : ''}
        <div class="task-title">\${title}</div>
      \`;

      const list = document.getElementById('list-' + colId);
      if (list) list.appendChild(card);

      hideAddTaskForm(colId);
      updateCounts();
    }

    function changeTaskPriority(taskId, newPriority) {
      for (const colId in tasks) {
        const t = tasks[colId].find(task => task.id === taskId);
        if (t) {
          t.priority = newPriority;
          const card = document.getElementById(taskId);
          if (card) {
            const tag = card.querySelector('.priority-tag');
            if (tag) {
              tag.className = 'priority-tag ' + newPriority;
              tag.textContent = newPriority;
            }
          }
          break;
        }
      }
    }

    // Pomodoro logic if enabled
    ${isTimer ? `
    let pomoInterval = null;
    let pomoTime = 25 * 60;
    let pomoRunning = false;

    function formatTime(seconds) {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return mins.toString().padStart(2, '0') + ':' + secs.toString().padStart(2, '0');
    }

    function togglePomodoro() {
      const playBtn = document.getElementById('pomo-play-btn');
      if (!playBtn) return;

      if (pomoRunning) {
        clearInterval(pomoInterval);
        pomoRunning = false;
        playBtn.textContent = '▶';
      } else {
        pomoRunning = true;
        playBtn.textContent = '❚❚';
        pomoInterval = setInterval(() => {
          if (pomoTime > 0) {
            pomoTime--;
            document.getElementById('pomo-display').textContent = formatTime(pomoTime);
          } else {
            clearInterval(pomoInterval);
            pomoRunning = false;
            playBtn.textContent = '▶';
            alert('Focus session complete!');
            pomoTime = 25 * 60;
            document.getElementById('pomo-display').textContent = formatTime(pomoTime);
          }
        }, 1000);
      }
    }

    function resetPomodoro() {
      clearInterval(pomoInterval);
      pomoRunning = false;
      pomoTime = 25 * 60;
      const playBtn = document.getElementById('pomo-play-btn');
      if (playBtn) playBtn.textContent = '▶';
      document.getElementById('pomo-display').textContent = formatTime(pomoTime);
    }
    ` : ''}
  </script>
</body>
</html>`;
  }

  // Exports
  return {
    init: init,
    handleDragStart: handleDragStart,
    handleDragEnd: handleDragEnd,
    handleDragOver: handleDragOver,
    handleDragLeave: handleDragLeave,
    handleDrop: handleDrop,
    showAddTaskForm: showAddTaskForm,
    hideAddTaskForm: hideAddTaskForm,
    submitAddTask: submitAddTask,
    changeTaskPriority: changeTaskPriority,
    togglePomodoro: togglePomodoro,
    resetPomodoro: resetPomodoro,
    loadScenario: loadScenario
  };

})();
