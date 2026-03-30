<?php
session_start();
if (!isset($_SESSION['user_id'])) {
    header('Location: login.php');
    exit;
}
$userName = $_SESSION['user_name'];
$parts    = explode(' ', trim($userName));
$initials = strtoupper(substr($parts[0], 0, 1));
if (count($parts) > 1) $initials .= strtoupper(substr(end($parts), 0, 1));
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CSS Student Assignment Manager — Dev101</title>
  <link rel="stylesheet" href="css/style.css" />
</head>
<body>

  <!-- NAVBAR -->
  <nav class="navbar">
    <a class="navbar-brand" href="#" onclick="showPage('dashboard')">
      <div class="brand-badge">CSS</div>
      <div class="brand-text">StudentPlanner</div>
    </a>

    <div class="nav-tabs">
      <button class="nav-tab active" id="tab-dashboard"  onclick="showPage('dashboard')">Dashboard</button>
      <button class="nav-tab"        id="tab-courses"    onclick="showPage('courses')">Courses</button>
      <button class="nav-tab"        id="tab-form"       onclick="showPage('form')">Assignment Form</button>
      <button class="nav-tab"        id="tab-checklist"  onclick="showPage('checklist')">Checklist &amp; Progress</button>
    </div>

    <div class="nav-right">
      <div class="user-chip">
        <div class="user-avatar"><?= htmlspecialchars($initials) ?></div>
        <span class="user-name"><?= htmlspecialchars($userName) ?></span>
      </div>
      <a href="logout.php" class="btn btn-ghost btn-sm">Sign Out</a>
    </div>
  </nav>


  <!-- =========================================================
       PAGE: DASHBOARD
  ========================================================= -->
  <div class="page active" id="page-dashboard">
    <div class="container">
      <div class="page-header">
        <h1>Welcome back, <span class="greeting-name"><?= htmlspecialchars($userName) ?></span> 👋</h1>
        <p>Here's an overview of your upcoming work.</p>
      </div>

      <!-- Summary Cards -->
      <div class="summary-row">
        <div class="summary-card">
          <div class="summary-icon icon-blue">📅</div>
          <div class="summary-info">
            <div class="label">Due Soon</div>
            <div class="value" id="stat-due-soon">0</div>
          </div>
        </div>
        <div class="summary-card">
          <div class="summary-icon icon-warn">⚠️</div>
          <div class="summary-info">
            <div class="label">Overdue</div>
            <div class="value" id="stat-overdue">0</div>
          </div>
        </div>
        <div class="summary-card">
          <div class="summary-icon icon-green">✅</div>
          <div class="summary-info">
            <div class="label">Completed</div>
            <div class="value" id="stat-completed">0</div>
          </div>
        </div>
      </div>

      <!-- Filters -->
      <div class="filters-bar">
        <span class="filter-label">Filters:</span>
        <select class="filter-select" id="filter-course" onchange="renderDashboard()">
          <option value="">All Courses</option>
        </select>
        <select class="filter-select" id="filter-status" onchange="renderDashboard()">
          <option value="">All Status</option>
          <option value="To Do">To Do</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
          <option value="Overdue">Overdue</option>
        </select>
        <select class="filter-select" id="filter-sort" onchange="renderDashboard()">
          <option value="due">Sort: Due Date</option>
          <option value="title">Sort: Title</option>
          <option value="progress">Sort: Progress</option>
        </select>
        <input class="filter-input" type="text" placeholder="🔍  Search assignments…" id="filter-search" oninput="renderDashboard()" />
        <button class="btn btn-primary ml-auto" onclick="showPage('form')">＋ New Assignment</button>
      </div>

      <div class="section-title">All Assignments</div>
      <div class="assignments-grid" id="assignments-grid"></div>
    </div>
  </div>


  <!-- =========================================================
       PAGE: COURSES
  ========================================================= -->
  <div class="page" id="page-courses">
    <div class="container">
      <div class="page-header">
        <h1>My Courses</h1>
        <p>Manage the courses you're enrolled in this semester.</p>
      </div>

      <div class="filters-bar">
        <button class="btn btn-primary ml-auto" onclick="openAddCourseModal()">＋ Add Course</button>
      </div>

      <div class="courses-grid" id="courses-grid"></div>
    </div>
  </div>


  <!-- =========================================================
       PAGE: ASSIGNMENT FORM
  ========================================================= -->
  <div class="page" id="page-form">
    <div class="container">
      <div class="page-header">
        <h1 id="form-page-title">Add Assignment</h1>
        <p>Fill in the details for your assignment.</p>
      </div>

      <div class="form-card">
        <h2><span>📝</span> <span id="form-card-heading">New Assignment</span></h2>

        <div class="form-group">
          <label for="f-title">Title</label>
          <input type="text" id="f-title" placeholder="e.g. Lab Report 3" />
        </div>

        <div class="form-row">
          <div class="form-group">
            <label for="f-course">Course</label>
            <select id="f-course">
              <option value="">Select course…</option>
            </select>
          </div>
          <div class="form-group">
            <label for="f-status">Status</label>
            <select id="f-status">
              <option value="To Do">To Do</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Overdue">Overdue</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label for="f-due-date">Due Date</label>
          <input type="date" id="f-due-date" />
        </div>

        <div class="form-group">
          <label for="f-description">Description</label>
          <textarea id="f-description" placeholder="Optional notes, links, or instructions…"></textarea>
        </div>

        <div class="form-actions">
          <button class="btn btn-primary" onclick="saveAssignment()">💾 Save Assignment</button>
          <button class="btn btn-ghost" onclick="clearForm()">Clear</button>
          <button class="btn btn-ghost ml-auto" onclick="showPage('dashboard')">← Back</button>
        </div>
      </div>
    </div>
  </div>


  <!-- =========================================================
       PAGE: CHECKLIST & PROGRESS
  ========================================================= -->
  <div class="page" id="page-checklist">
    <div class="container">
      <div class="page-header">
        <h1>Checklist &amp; Progress</h1>
        <p>Break down your assignment into steps and track your progress.</p>
      </div>

      <div class="filters-bar" style="margin-bottom:24px;">
        <span class="filter-label">Assignment:</span>
        <select class="filter-select" id="checklist-select" onchange="loadChecklist()" style="min-width:240px;">
          <option value="">Select an assignment…</option>
        </select>
      </div>

      <div class="checklist-layout" id="checklist-content" style="display:none;">

        <div class="checklist-card">
          <div class="checklist-header">
            <h2 id="cl-title">Assignment Title</h2>
            <div class="checklist-meta">
              <span id="cl-course"></span>
              <span>·</span>
              <span id="cl-due"></span>
              <span>·</span>
              <span id="cl-progress-text"></span>
            </div>
          </div>

          <div class="big-progress">
            <div class="big-progress-top">
              <span class="big-progress-label">Overall Progress</span>
              <span class="big-progress-pct" id="cl-pct">0%</span>
            </div>
            <div class="big-bar">
              <div class="big-bar-fill" id="cl-bar" style="width:0%"></div>
            </div>
          </div>

          <div class="section-title">Checklist Items</div>

          <div class="checklist-items" id="checklist-items"></div>

          <div class="add-item-row">
            <input type="text" id="new-item-input" placeholder="Add checklist item…" onkeydown="if(event.key==='Enter') addChecklistItem()" />
            <button class="btn btn-primary" onclick="addChecklistItem()">Add</button>
          </div>
        </div>

        <!-- Status Panel -->
        <div class="status-panel">
          <h3>Assignment Status</h3>

          <div class="status-select-wrap">
            <label>Current Status</label>
            <select id="cl-status-select" onchange="updateAssignmentStatus()">
              <option value="To Do">To Do</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Overdue">Overdue</option>
            </select>
          </div>

          <div id="cl-status-badge" class="status-badge status-todo">⭕ To Do</div>

          <div class="form-group">
            <label>Progress Override (%)</label>
            <input type="number" id="cl-pct-input" min="0" max="100" value="0" oninput="overrideProgress()" />
          </div>

          <button class="btn btn-primary" style="width:100%;justify-content:center;" onclick="saveProgressUpdate()">
            💾 Update Progress
          </button>

          <div style="margin-top:16px; padding-top:16px; border-top:1px solid var(--border); font-size:12px; color:var(--txt2);">
            <div style="margin-bottom:6px;">📌 Checklist auto-updates progress based on completed items.</div>
          </div>
        </div>

      </div>

      <div id="checklist-empty" class="empty-state">
        <div class="emoji">📋</div>
        <p>Select an assignment above to manage its checklist and track progress.</p>
      </div>
    </div>
  </div>


  <!-- MODAL: Add/Edit Course -->
  <div class="modal-overlay" id="course-modal">
    <div class="modal">
      <h3 id="course-modal-title">➕ Add Course</h3>
      <div class="form-group">
        <label for="m-code">Course Code</label>
        <input type="text" id="m-code" placeholder="e.g. COMPSCI 1XD3" />
      </div>
      <div class="form-group">
        <label for="m-name">Course Name</label>
        <input type="text" id="m-name" placeholder="e.g. Intro to Web Design and Development" />
      </div>
      <div class="form-group">
        <label for="m-term">Term</label>
        <input type="text" id="m-term" placeholder="e.g. Winter 2025" />
      </div>
      <div class="form-group">
        <label for="m-color">Colour Tag</label>
        <select id="m-color">
          <option value="tag-blue">Blue</option>
          <option value="tag-purple">Purple</option>
          <option value="tag-green">Green</option>
          <option value="tag-orange">Orange</option>
          <option value="tag-red">Red</option>
          <option value="tag-teal">Teal</option>
        </select>
      </div>
      <div class="modal-actions">
        <button class="btn btn-primary" onclick="saveCourse()">Save Course</button>
        <button class="btn btn-ghost" onclick="closeModal('course-modal')">Cancel</button>
      </div>
    </div>
  </div>


  <!-- FOOTER -->
  <footer class="footer">
    <div>© 2025 <strong>Dev101</strong> — McMaster Computer Science Society</div>
    <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap;">
      <a href="about.html" style="color:var(--txt2);font-size:11px;text-decoration:none;">About</a>
      <a href="project.html" style="color:var(--txt2);font-size:11px;text-decoration:none;">Project</a>
      <a href="showcase.html" style="color:var(--txt2);font-size:11px;text-decoration:none;">Showcase</a>
      <a href="developmentPlan.html" style="color:var(--txt2);font-size:11px;text-decoration:none;">Development Plan</a>
    </div>
  </footer>

  <script src="js/app.js"></script>
</body>
</html>