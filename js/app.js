// ============================================================
//  STATE — starts completely empty
// ============================================================
const state = {
  courses:          [],   // { code, name, term, color }
  assignments:      [],   // { id, title, course, dueDate, dueTime, status, progress, description, checklist[] }
  nextId:           1,
  editingId:        null,
  activeChecklistId: null,
};

let editingCourseIdx = null;

// ============================================================
//  PAGE NAVIGATION
// ============================================================
function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
  document.getElementById('page-' + name).classList.add('active');
  document.getElementById('tab-' + name).classList.add('active');

  if (name === 'dashboard')  renderDashboard();
  if (name === 'courses')    renderCourses();
  if (name === 'form')       populateFormCourses();
  if (name === 'checklist')  populateChecklistSelect();
}

// ============================================================
//  DASHBOARD
// ============================================================
function renderDashboard() {
  // Repopulate the course filter dropdown
  const cfEl = document.getElementById('filter-course');
  const prev = cfEl.value;
  cfEl.innerHTML = '<option value="">All Courses</option>';
  state.courses.forEach(c => {
    const o = document.createElement('option');
    o.value = c.code;
    o.textContent = c.code;
    if (o.value === prev) o.selected = true;
    cfEl.appendChild(o);
  });

  // Summary stats
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const threeDays = new Date(today);
  threeDays.setDate(today.getDate() + 3);

  let dueSoon = 0, overdue = 0, completed = 0;
  state.assignments.forEach(a => {
    const d = new Date(a.dueDate + 'T00:00:00');
    if (a.status === 'Completed') {
      completed++;
    } else if (a.status === 'Overdue' || d < today) {
      overdue++;
    } else if (d <= threeDays) {
      dueSoon++;
    }
  });
  document.getElementById('stat-due-soon').textContent  = dueSoon;
  document.getElementById('stat-overdue').textContent   = overdue;
  document.getElementById('stat-completed').textContent = completed;

  // Filters
  const courseFilter  = document.getElementById('filter-course').value;
  const statusFilter  = document.getElementById('filter-status').value;
  const sortFilter    = document.getElementById('filter-sort').value;
  const search        = document.getElementById('filter-search').value.toLowerCase();

  let list = [...state.assignments];
  if (courseFilter) list = list.filter(a => a.course === courseFilter);
  if (statusFilter) list = list.filter(a => a.status === statusFilter);
  if (search)       list = list.filter(a =>
    a.title.toLowerCase().includes(search) ||
    a.course.toLowerCase().includes(search)
  );

  // Sort
  if (sortFilter === 'due')      list.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  if (sortFilter === 'title')    list.sort((a, b) => a.title.localeCompare(b.title));
  if (sortFilter === 'progress') list.sort((a, b) => b.progress - a.progress);

  const grid = document.getElementById('assignments-grid');

  if (!list.length) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="emoji">${state.assignments.length === 0 ? '📚' : '🔍'}</div>
        <p>${state.assignments.length === 0
          ? 'No assignments yet. Click <strong>＋ New Assignment</strong> to get started.'
          : 'No assignments match your filters.'
        }</p>
      </div>`;
    return;
  }

  grid.innerHTML = list.map((a, i) => assignmentCardHTML(a, i * 0.05)).join('');
}

function assignmentCardHTML(a, delay) {
  const done = a.progress >= 100;

  const statusMap = {
    'To Do':       ['status-todo',     '⭕'],
    'In Progress': ['status-progress', '🔄'],
    'Completed':   ['status-done',     '✅'],
    'Overdue':     ['status-overdue',  '⚠️'],
  };
  const [sCls, sIcon] = statusMap[a.status] || ['status-todo', '⭕'];

  return `
    <div class="assignment-card" style="animation-delay:${delay}s" onclick="openChecklist(${a.id})">
      <div class="card-top">
        <span class="card-course-badge">${a.course}</span>
        <span class="status-badge ${sCls}">${sIcon} ${a.status}</span>
      </div>
      <div class="card-title">${a.title}</div>
      <div class="card-meta">
        ${a.dueDate ? `<span class="card-meta-item">📅 ${formatDate(a.dueDate)}</span>` : ''}
        ${a.description ? `<span class="card-meta-item" style="max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">📄 ${a.description}</span>` : ''}
      </div>
      <div class="progress-wrap">
        <div class="progress-top">
          <span>Progress</span>
          <span>${a.progress}%</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill ${done ? 'done' : ''}" style="width:${a.progress}%"></div>
        </div>
      </div>
      <div class="card-actions" onclick="event.stopPropagation()">
        <button class="btn btn-ghost btn-sm" onclick="editAssignment(${a.id})">✏️ Edit</button>
        <button class="btn btn-ghost btn-sm" onclick="openChecklist(${a.id})">📋 Checklist</button>
        <button class="btn btn-danger btn-sm ml-auto" onclick="deleteAssignment(${a.id})">🗑</button>
      </div>
    </div>`;
}

function formatDate(d) {
  if (!d) return '—';
  const dt = new Date(d + 'T00:00:00');
  return dt.toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric' });
}

// ============================================================
//  COURSES
// ============================================================
function renderCourses() {
  const grid = document.getElementById('courses-grid');

  const cards = state.courses.map((c, i) => `
    <div class="course-card ${c.color}" style="animation-delay:${i * 0.06}s">
      <div class="course-code">${c.code}</div>
      <div class="course-name">${c.name}</div>
      <div class="course-term">📆 ${c.term}</div>
      <div class="course-actions">
        <button class="btn btn-ghost btn-sm" onclick="editCourse(${i})">✏️ Edit</button>
        <button class="btn btn-danger btn-sm" onclick="deleteCourse(${i})">🗑 Delete</button>
      </div>
    </div>`).join('');

  const addCard = `
    <div class="add-course-card" onclick="openAddCourseModal()">
      <span class="plus">＋</span>
      <span>Add New Course</span>
    </div>`;

  grid.innerHTML = cards + addCard;
}

function openAddCourseModal() {
  editingCourseIdx = null;
  document.getElementById('course-modal-title').textContent = '➕ Add Course';
  document.getElementById('m-code').value  = '';
  document.getElementById('m-name').value  = '';
  document.getElementById('m-term').value  = '';
  document.getElementById('m-color').value = 'tag-blue';
  document.getElementById('course-modal').classList.add('open');
}

function editCourse(i) {
  editingCourseIdx = i;
  const c = state.courses[i];
  document.getElementById('course-modal-title').textContent = '✏️ Edit Course';
  document.getElementById('m-code').value  = c.code;
  document.getElementById('m-name').value  = c.name;
  document.getElementById('m-term').value  = c.term;
  document.getElementById('m-color').value = c.color;
  document.getElementById('course-modal').classList.add('open');
}

function saveCourse() {
  const code  = document.getElementById('m-code').value.trim();
  const name  = document.getElementById('m-name').value.trim();
  const term  = document.getElementById('m-term').value.trim();
  const color = document.getElementById('m-color').value;

  if (!code || !name) {
    alert('Please enter a course code and name.');
    return;
  }

  if (editingCourseIdx !== null) {
    state.courses[editingCourseIdx] = { code, name, term, color };
  } else {
    state.courses.push({ code, name, term, color });
  }

  closeModal('course-modal');
  renderCourses();
}

function deleteCourse(i) {
  if (!confirm('Delete this course? Any assignments linked to it will remain.')) return;
  state.courses.splice(i, 1);
  renderCourses();
}

function closeModal(id) {
  document.getElementById(id).classList.remove('open');
}

// ============================================================
//  ASSIGNMENT FORM
// ============================================================
function populateFormCourses() {
  const sel = document.getElementById('f-course');
  const cur = sel.value;
  sel.innerHTML = '<option value="">Select course…</option>';
  state.courses.forEach(c => {
    const o = document.createElement('option');
    o.value = c.code;
    o.textContent = c.code + ' — ' + c.name;
    if (o.value === cur) o.selected = true;
    sel.appendChild(o);
  });
}

function editAssignment(id) {
  const a = state.assignments.find(x => x.id === id);
  if (!a) return;
  state.editingId = id;
  document.getElementById('form-page-title').textContent   = 'Edit Assignment';
  document.getElementById('form-card-heading').textContent = 'Edit Assignment';
  showPage('form');
  setTimeout(() => {
    document.getElementById('f-title').value       = a.title;
    document.getElementById('f-course').value      = a.course;
    document.getElementById('f-due-date').value    = a.dueDate;
    document.getElementById('f-status').value      = a.status;
    document.getElementById('f-description').value = a.description || '';
  }, 50);
}

function saveAssignment() {
  const title    = document.getElementById('f-title').value.trim();
  const course   = document.getElementById('f-course').value;
  const dueDate  = document.getElementById('f-due-date').value;
  const status   = document.getElementById('f-status').value;
  const desc     = document.getElementById('f-description').value.trim();

  if (!title || !course) {
    alert('Please enter a title and select a course.');
    return;
  }

  if (state.editingId) {
    const idx = state.assignments.findIndex(x => x.id === state.editingId);
    state.assignments[idx] = {
      ...state.assignments[idx],
      title, course, dueDate, status, description: desc,
    };
    state.editingId = null;
  } else {
    state.assignments.push({
      id: state.nextId++,
      title, course, dueDate, status,
      description: desc,
      checklist: [],
    });
  }

  document.getElementById('form-page-title').textContent   = 'Add Assignment';
  document.getElementById('form-card-heading').textContent = 'New Assignment';
  clearForm();
  showPage('dashboard');
}

function clearForm() {
  document.getElementById('f-title').value       = '';
  document.getElementById('f-due-date').value    = '';
  document.getElementById('f-description').value = '';
  document.getElementById('f-status').value      = 'To Do';
}

function deleteAssignment(id) {
  if (!confirm('Delete this assignment?')) return;
  const idx = state.assignments.findIndex(x => x.id === id);
  state.assignments.splice(idx, 1);
  renderDashboard();
}

// ============================================================
//  CHECKLIST & PROGRESS
// ============================================================
function populateChecklistSelect() {
  const sel = document.getElementById('checklist-select');
  sel.innerHTML = '<option value="">Select an assignment…</option>';
  state.assignments.forEach(a => {
    const o = document.createElement('option');
    o.value = a.id;
    o.textContent = a.title + ' (' + a.course + ')';
    sel.appendChild(o);
  });
  if (state.activeChecklistId) {
    sel.value = state.activeChecklistId;
    loadChecklist();
  }
}

function openChecklist(id) {
  state.activeChecklistId = id;
  showPage('checklist');
}

function loadChecklist() {
  const id      = parseInt(document.getElementById('checklist-select').value);
  const a       = state.assignments.find(x => x.id === id);
  const content = document.getElementById('checklist-content');
  const empty   = document.getElementById('checklist-empty');

  if (!a) {
    content.style.display = 'none';
    empty.style.display   = 'block';
    return;
  }

  content.style.display = 'grid';
  empty.style.display   = 'none';
  state.activeChecklistId = id;

  document.getElementById('cl-title').textContent  = a.title;
  document.getElementById('cl-course').textContent = a.course;
  document.getElementById('cl-due').textContent    = a.dueDate ? 'Due ' + formatDate(a.dueDate) : '';
  document.getElementById('cl-status-select').value = a.status;
  document.getElementById('cl-pct-input').value     = a.progress;

  updateChecklistUI(a);
}

function updateChecklistUI(a) {
  const cl   = a.checklist || [];
  const done = cl.filter(x => x.done).length;
  const pct  = cl.length ? Math.round((done / cl.length) * 100) : a.progress;

  document.getElementById('cl-pct').textContent           = pct + '%';
  document.getElementById('cl-bar').style.width           = pct + '%';
  document.getElementById('cl-progress-text').textContent = pct + '% complete';

  const statusMap = {
    'To Do':       ['status-todo',     '⭕ To Do'],
    'In Progress': ['status-progress', '🔄 In Progress'],
    'Completed':   ['status-done',     '✅ Completed'],
    'Overdue':     ['status-overdue',  '⚠️ Overdue'],
  };
  const [cls, label] = statusMap[a.status] || statusMap['To Do'];
  const badge = document.getElementById('cl-status-badge');
  badge.className   = 'status-badge ' + cls;
  badge.textContent = label;

  const itemsEl = document.getElementById('checklist-items');
  if (!cl.length) {
    itemsEl.innerHTML = `<div style="color:var(--text-muted);font-size:13px;padding:12px 0;">No items yet — add your first step below.</div>`;
    return;
  }

  itemsEl.innerHTML = cl.map((item, i) => `
    <div class="checklist-item ${item.done ? 'done' : ''}">
      <div class="check-box" onclick="toggleItem(${a.id}, ${i})">
        <span class="check-tick">✓</span>
      </div>
      <span class="item-text">${item.text}</span>
      <button class="btn btn-danger btn-sm" onclick="deleteItem(${a.id}, ${i})" style="padding:3px 8px;">✕</button>
    </div>`).join('');
}

function toggleItem(aId, idx) {
  const a = state.assignments.find(x => x.id === aId);
  a.checklist[idx].done = !a.checklist[idx].done;
  const done = a.checklist.filter(x => x.done).length;
  a.progress = a.checklist.length ? Math.round((done / a.checklist.length) * 100) : a.progress;
  if (a.progress === 100) a.status = 'Completed';
  else if (a.progress > 0 && a.status === 'To Do') a.status = 'In Progress';
  document.getElementById('cl-status-select').value = a.status;
  document.getElementById('cl-pct-input').value     = a.progress;
  updateChecklistUI(a);
}

function addChecklistItem() {
  const input = document.getElementById('new-item-input');
  const text  = input.value.trim();
  if (!text) return;
  const id = parseInt(document.getElementById('checklist-select').value);
  const a  = state.assignments.find(x => x.id === id);
  if (!a) return;
  if (!a.checklist) a.checklist = [];
  a.checklist.push({ text, done: false });
  input.value = '';
  updateChecklistUI(a);
}

function deleteItem(aId, idx) {
  const a = state.assignments.find(x => x.id === aId);
  a.checklist.splice(idx, 1);
  const done = a.checklist.filter(x => x.done).length;
  a.progress = a.checklist.length ? Math.round((done / a.checklist.length) * 100) : a.progress;
  updateChecklistUI(a);
}

function updateAssignmentStatus() {
  const id = parseInt(document.getElementById('checklist-select').value);
  const a  = state.assignments.find(x => x.id === id);
  if (!a) return;
  a.status = document.getElementById('cl-status-select').value;
  updateChecklistUI(a);
}

function overrideProgress() {
  const id  = parseInt(document.getElementById('checklist-select').value);
  const a   = state.assignments.find(x => x.id === id);
  if (!a) return;
  const pct = Math.max(0, Math.min(100, parseInt(document.getElementById('cl-pct-input').value) || 0));
  a.progress = pct;
  document.getElementById('cl-pct').textContent           = pct + '%';
  document.getElementById('cl-bar').style.width           = pct + '%';
  document.getElementById('cl-progress-text').textContent = pct + '% complete';
}

function saveProgressUpdate() {
  const id = parseInt(document.getElementById('checklist-select').value);
  const a  = state.assignments.find(x => x.id === id);
  if (!a) return;
  a.status   = document.getElementById('cl-status-select').value;
  a.progress = Math.max(0, Math.min(100, parseInt(document.getElementById('cl-pct-input').value) || 0));
  updateChecklistUI(a);
  alert('✅ Progress saved!');
}

// ============================================================
//  INIT — render the starting empty dashboard
// ============================================================
renderDashboard();