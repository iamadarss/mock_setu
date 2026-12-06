/**
 * Mock Setu — Application Logic
 * Handles SPA routing, localStorage persistence, progressive exam selection,
 * CBT test engine, result analysis, and Admin Panel CRUD + JSON bulk upload.
 */

(() => {
  const STORAGE_KEY = 'mock_setu_question_bank_v1';
  const OPTION_LABELS = ['A', 'B', 'C', 'D'];
  const { EXAM_CATALOG, createInitialQuestionBank } = window.MockSetuData;

  // ==================== STATE ====================
  let questionBank = loadQuestionBank();

  const selectionState = {
    categoryId: null,
    examId: null,
    selectedSubjectIds: new Set()
  };

  let cbtState = null;
  let lastResultState = null;
  let toastTimer = null;

  // ==================== STORAGE HELPERS ====================
  function loadQuestionBank() {
    const seeded = createInitialQuestionBank();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          let updated = false;
          for (const [examId, subjects] of Object.entries(seeded)) {
            if (!parsed[examId]) {
              parsed[examId] = subjects;
              updated = true;
            } else {
              for (const [subId, qs] of Object.entries(subjects)) {
                if (!parsed[examId][subId]) {
                  parsed[examId][subId] = qs;
                  updated = true;
                }
              }
            }
          }
          if (updated) saveQuestionBank(parsed);
          return parsed;
        }
      }
    } catch (err) {
      console.warn('Failed to parse question bank from localStorage, re-seeding:', err);
    }
    saveQuestionBank(seeded);
    return seeded;
  }

  function saveQuestionBank(bank = questionBank) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bank));
  }

  function getExamById(examId) {
    for (const cat of EXAM_CATALOG) {
      const found = cat.exams.find((e) => e.id === examId);
      if (found) return found;
    }
    return null;
  }

  function getSubjectQuestions(examId, subjectId) {
    return (questionBank[examId] && questionBank[examId][subjectId]) || [];
  }

  // ==================== UI HELPERS ====================
  function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast is-${type}`;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 3200);
  }

  function switchView(viewName) {
    const views = ['home', 'select', 'cbt', 'result', 'admin'];
    for (const name of views) {
      const el = document.getElementById(`view-${name}`);
      if (el) el.hidden = name !== viewName;
    }

    document.body.classList.toggle('is-cbt-mode', viewName === 'cbt');

    document.querySelectorAll('.nav-link').forEach((link) => {
      link.classList.toggle('active', link.dataset.nav === viewName);
    });

    window.scrollTo(0, 0);
  }

  // ==================== VIEW 1 & NAVIGATION ====================
  function initNavigation() {
    document.querySelectorAll('[data-nav]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        const target = el.dataset.nav;
        if (target === 'select') {
          renderCategoryStep();
        } else if (target === 'admin') {
          renderAdminSelectors();
        }
        switchView(target);
      });
    });

    document.getElementById('btn-home-start').addEventListener('click', () => {
      renderCategoryStep();
      switchView('select');
    });
  }

  // ==================== VIEW 2: PROGRESSIVE SELECTION ====================
  function renderCategoryStep() {
    const container = document.getElementById('category-list');
    container.innerHTML = '';

    for (const cat of EXAM_CATALOG) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pill-btn${selectionState.categoryId === cat.id ? ' active' : ''}`;
      btn.innerHTML = `<strong>${cat.name}</strong><span>${cat.fullName}</span>`;
      btn.addEventListener('click', () => {
        selectionState.categoryId = cat.id;
        selectionState.examId = null;
        selectionState.selectedSubjectIds.clear();
        renderCategoryStep();
        renderExamStep(cat);
        document.getElementById('step-subjects').hidden = true;
      });
      container.appendChild(btn);
    }
  }

  function renderExamStep(category, filteredExams = null) {
    const stepExam = document.getElementById('step-exam');
    const list = document.getElementById('exam-list');
    const exams = filteredExams || (category ? category.exams : []);
    stepExam.hidden = false;
    list.innerHTML = '';

    if (exams.length === 0) {
      list.innerHTML = '<p class="text-secondary">No matching exams found.</p>';
      return;
    }

    for (const exam of exams) {
      const totalMin = exam.subjects.reduce((sum, s) => sum + s.durationMin, 0);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `exam-card-btn${selectionState.examId === exam.id ? ' active' : ''}`;
      btn.innerHTML = `
        <strong>${exam.name}</strong>
        <div class="exam-card-meta">
          ${exam.subjects.length} Subjects &middot; ${totalMin} min &middot; +${exam.positiveMarks} / -${exam.negativeMarks}
        </div>
      `;
      btn.addEventListener('click', () => {
        selectionState.examId = exam.id;
        selectionState.selectedSubjectIds = new Set(exam.subjects.map((s) => s.id));
        renderExamStep(category, filteredExams);
        renderSubjectStep(exam);
      });
      list.appendChild(btn);
    }
  }

  function initExamSearch() {
    const input = document.getElementById('exam-search-input');
    input.addEventListener('input', () => {
      const query = input.value.trim().toLowerCase();
      if (!query) {
        if (selectionState.categoryId) {
          const cat = EXAM_CATALOG.find((c) => c.id === selectionState.categoryId);
          if (cat) renderExamStep(cat);
        } else {
          document.getElementById('step-exam').hidden = true;
          document.getElementById('step-subjects').hidden = true;
        }
        return;
      }

      const matches = [];
      for (const cat of EXAM_CATALOG) {
        for (const exam of cat.exams) {
          if (exam.name.toLowerCase().includes(query) || cat.name.toLowerCase().includes(query)) {
            matches.push(exam);
          }
        }
      }
      renderExamStep(null, matches);
    });
  }

  function renderSubjectStep(exam) {
    const stepSubjects = document.getElementById('step-subjects');
    const list = document.getElementById('subject-list');
    stepSubjects.hidden = false;
    list.innerHTML = '';

    for (const subject of exam.subjects) {
      const availableCount = getSubjectQuestions(exam.id, subject.id).length;
      const label = document.createElement('label');
      label.className = 'subject-item';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = selectionState.selectedSubjectIds.has(subject.id);
      checkbox.addEventListener('change', () => {
        if (checkbox.checked) {
          selectionState.selectedSubjectIds.add(subject.id);
        } else {
          selectionState.selectedSubjectIds.delete(subject.id);
        }
        updateSelectionSummary(exam);
      });

      const info = document.createElement('div');
      info.className = 'subject-item-info';
      info.innerHTML = `
        <strong>${subject.name}</strong>
        <span>${availableCount} Questions &middot; ${subject.durationMin} min</span>
      `;

      label.appendChild(checkbox);
      label.appendChild(info);
      list.appendChild(label);
    }

    updateSelectionSummary(exam);
  }

  function updateSelectionSummary(exam) {
    let selectedCount = 0;
    let totalQuestions = 0;
    let totalMinutes = 0;

    for (const subject of exam.subjects) {
      if (selectionState.selectedSubjectIds.has(subject.id)) {
        selectedCount += 1;
        totalQuestions += getSubjectQuestions(exam.id, subject.id).length;
        totalMinutes += subject.durationMin;
      }
    }

    document.getElementById('summary-subjects-count').textContent = selectedCount;
    document.getElementById('summary-questions-count').textContent = totalQuestions;
    document.getElementById('custom-timer-input').value = Math.max(1, totalMinutes);
    document.getElementById('btn-start-test').disabled = selectedCount === 0 || totalQuestions === 0;
  }

  // ==================== VIEW 3: CBT ENGINE ====================
  function startMockTest(examId, subjectIds, durationMinutes) {
    const exam = getExamById(examId);
    if (!exam) return;

    const questions = [];
    const subjects = [];

    for (const subject of exam.subjects) {
      if (!subjectIds.includes(subject.id)) continue;
      const pool = getSubjectQuestions(exam.id, subject.id);
      if (pool.length === 0) continue;

      subjects.push({
        id: subject.id,
        name: subject.name,
        startIndex: questions.length
      });

      for (const q of pool) {
        questions.push({
          ...q,
          subjectId: subject.id,
          subjectName: subject.name
        });
      }
    }

    if (questions.length === 0) {
      showToast('No questions available for the selected subjects.', 'error');
      return;
    }

    if (cbtState && cbtState.timerId) {
      clearInterval(cbtState.timerId);
    }

    cbtState = {
      exam,
      subjects,
      questions,
      currentIndex: 0,
      lang: 'en',
      answers: new Array(questions.length).fill(null),
      visited: new Array(questions.length).fill(false),
      marked: new Array(questions.length).fill(false),
      remainingSeconds: Math.max(1, durationMinutes) * 60,
      timerId: null
    };

    cbtState.visited[0] = true;

    document.getElementById('cbt-exam-name').textContent = exam.name;
    renderCbtSubjectTabs();
    renderCbtQuestion();
    renderCbtPalette();
    updateCbtTimerDisplay();

    cbtState.timerId = setInterval(() => {
      cbtState.remainingSeconds -= 1;
      updateCbtTimerDisplay();
      if (cbtState.remainingSeconds <= 0) {
        clearInterval(cbtState.timerId);
        showToast('Time is up! Submitting test automatically.', 'success');
        finalizeTest();
      }
    }, 1000);

    switchView('cbt');
  }

  function updateCbtTimerDisplay() {
    const timerEl = document.getElementById('cbt-timer');
    const secs = Math.max(0, cbtState.remainingSeconds);
    const mm = String(Math.floor(secs / 60)).padStart(2, '0');
    const ss = String(secs % 60).padStart(2, '0');
    timerEl.textContent = `${mm}:${ss}`;
    timerEl.classList.toggle('is-warning', secs < 120);
  }

  function renderCbtSubjectTabs() {
    const tabsEl = document.getElementById('cbt-subject-tabs');
    tabsEl.innerHTML = '';
    const activeQ = cbtState.questions[cbtState.currentIndex];

    for (const sub of cbtState.subjects) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `subject-tab${activeQ.subjectId === sub.id ? ' active' : ''}`;
      btn.textContent = sub.name;
      btn.addEventListener('click', () => goToQuestion(sub.startIndex));
      tabsEl.appendChild(btn);
    }
  }

  function renderCbtQuestion() {
    const q = cbtState.questions[cbtState.currentIndex];
    const lang = cbtState.lang;
    const selectedOpt = cbtState.answers[cbtState.currentIndex];

    document.getElementById('cbt-q-number').textContent = `Question ${cbtState.currentIndex + 1} of ${cbtState.questions.length}`;
    document.getElementById('cbt-q-subject').textContent = q.subjectName;
    document.getElementById('cbt-q-marking').textContent = `+${cbtState.exam.positiveMarks} / -${cbtState.exam.negativeMarks}`;
    document.getElementById('cbt-q-text').textContent = lang === 'hi' ? q.question_hi : q.question_en;

    const optionsEl = document.getElementById('cbt-options');
    optionsEl.innerHTML = '';
    const opts = lang === 'hi' ? q.options_hi : q.options_en;

    opts.forEach((optText, idx) => {
      const row = document.createElement('label');
      row.className = `cbt-option-row${selectedOpt === idx ? ' selected' : ''}`;

      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'cbt-option';
      radio.value = idx;
      radio.checked = selectedOpt === idx;
      radio.addEventListener('change', () => {
        cbtState.answers[cbtState.currentIndex] = idx;
        renderCbtQuestion();
        renderCbtPalette();
      });

      const keySpan = document.createElement('span');
      keySpan.className = 'cbt-option-key';
      keySpan.textContent = `${OPTION_LABELS[idx]}.`;

      const textSpan = document.createElement('span');
      textSpan.textContent = optText;

      row.appendChild(radio);
      row.appendChild(keySpan);
      row.appendChild(textSpan);
      optionsEl.appendChild(row);
    });

    document.getElementById('btn-cbt-prev').disabled = cbtState.currentIndex === 0;
  }

  function getQuestionStatus(idx) {
    if (cbtState.marked[idx]) return 'marked';
    if (cbtState.answers[idx] !== null) return 'answered';
    if (cbtState.visited[idx]) return 'not-answered';
    return 'not-visited';
  }

  function renderCbtPalette() {
    const grid = document.getElementById('cbt-palette-grid');
    grid.innerHTML = '';

    const counts = {
      answered: 0,
      'not-answered': 0,
      marked: 0,
      'not-visited': 0
    };

    cbtState.questions.forEach((_, idx) => {
      const status = getQuestionStatus(idx);
      counts[status] += 1;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `palette-btn status-${status}${idx === cbtState.currentIndex ? ' is-current' : ''}`;
      btn.textContent = idx + 1;
      btn.addEventListener('click', () => goToQuestion(idx));
      grid.appendChild(btn);
    });

    document.getElementById('count-answered').textContent = counts.answered;
    document.getElementById('count-not-answered').textContent = counts['not-answered'];
    document.getElementById('count-marked').textContent = counts.marked;
    document.getElementById('count-not-visited').textContent = counts['not-visited'];
  }

  function goToQuestion(index) {
    if (index < 0 || index >= cbtState.questions.length) return;
    cbtState.currentIndex = index;
    cbtState.visited[index] = true;
    renderCbtSubjectTabs();
    renderCbtQuestion();
    renderCbtPalette();
  }

  function initCbtControls() {
    document.getElementById('btn-start-test').addEventListener('click', () => {
      const minutes = parseInt(document.getElementById('custom-timer-input').value, 10) || 15;
      startMockTest(selectionState.examId, Array.from(selectionState.selectedSubjectIds), minutes);
    });

    document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!cbtState) return;
        cbtState.lang = btn.dataset.lang;
        document.querySelectorAll('.lang-btn[data-lang]').forEach((b) => {
          b.classList.toggle('active', b.dataset.lang === cbtState.lang);
        });
        renderCbtQuestion();
      });
    });

    document.getElementById('btn-cbt-prev').addEventListener('click', () => {
      goToQuestion(cbtState.currentIndex - 1);
    });

    document.getElementById('btn-cbt-clear').addEventListener('click', () => {
      cbtState.answers[cbtState.currentIndex] = null;
      cbtState.marked[cbtState.currentIndex] = false;
      renderCbtQuestion();
      renderCbtPalette();
    });

    document.getElementById('btn-cbt-review').addEventListener('click', () => {
      cbtState.marked[cbtState.currentIndex] = true;
      const next = (cbtState.currentIndex + 1) % cbtState.questions.length;
      goToQuestion(next);
    });

    document.getElementById('btn-cbt-save-next').addEventListener('click', () => {
      cbtState.marked[cbtState.currentIndex] = false;
      const next = (cbtState.currentIndex + 1) % cbtState.questions.length;
      goToQuestion(next);
    });

    // Submit Modal
    document.getElementById('btn-cbt-submit').addEventListener('click', () => {
      const total = cbtState.questions.length;
      const attempted = cbtState.answers.filter((a) => a !== null).length;
      document.getElementById('modal-total').textContent = total;
      document.getElementById('modal-attempted').textContent = attempted;
      document.getElementById('modal-unattempted').textContent = total - attempted;
      document.getElementById('submit-modal').hidden = false;
    });

    document.getElementById('btn-modal-cancel').addEventListener('click', () => {
      document.getElementById('submit-modal').hidden = true;
    });

    document.getElementById('btn-modal-confirm').addEventListener('click', () => {
      document.getElementById('submit-modal').hidden = true;
      finalizeTest();
    });
  }

  // ==================== VIEW 4: RESULT & REVIEW ====================
  function finalizeTest() {
    if (cbtState && cbtState.timerId) {
      clearInterval(cbtState.timerId);
    }

    const { exam, questions, answers } = cbtState;
    let correct = 0;
    let incorrect = 0;
    let unattempted = 0;

    questions.forEach((q, idx) => {
      const ans = answers[idx];
      if (ans === null) {
        unattempted += 1;
      } else if (ans === q.correctIndex) {
        correct += 1;
      } else {
        incorrect += 1;
      }
    });

    const attempted = correct + incorrect;
    const score = Number((correct * exam.positiveMarks - incorrect * exam.negativeMarks).toFixed(2));
    const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;

    lastResultState = {
      exam,
      questions,
      answers,
      subjectIds: cbtState.subjects.map((s) => s.id),
      durationMinutes: Math.max(1, Math.ceil(questions.length * 1)),
      reviewLang: cbtState.lang,
      summary: { total: questions.length, attempted, correct, incorrect, unattempted, score, accuracy }
    };

    renderResultView();
    switchView('result');
  }

  function renderResultView() {
    const { exam, summary, reviewLang } = lastResultState;
    document.getElementById('result-exam-title').textContent = `${exam.name} — Result`;
    document.getElementById('res-score').textContent = summary.score;
    document.getElementById('res-total').textContent = summary.total;
    document.getElementById('res-attempted').textContent = summary.attempted;
    document.getElementById('res-correct').textContent = summary.correct;
    document.getElementById('res-incorrect').textContent = summary.incorrect;
    document.getElementById('res-unattempted').textContent = summary.unattempted;
    document.getElementById('res-accuracy').textContent = `${summary.accuracy}%`;

    document.querySelectorAll('.lang-btn[data-review-lang]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.reviewLang === reviewLang);
    });

    const listEl = document.getElementById('review-list');
    listEl.innerHTML = '';

    lastResultState.questions.forEach((q, idx) => {
      const userAns = lastResultState.answers[idx];
      let statusClass = 'unattempted';
      let statusLabel = 'Unattempted';
      if (userAns !== null) {
        if (userAns === q.correctIndex) {
          statusClass = 'correct';
          statusLabel = 'Correct';
        } else {
          statusClass = 'incorrect';
          statusLabel = 'Incorrect';
        }
      }

      const card = document.createElement('article');
      card.className = 'review-card';

      const qText = reviewLang === 'hi' ? q.question_hi : q.question_en;
      const opts = reviewLang === 'hi' ? q.options_hi : q.options_en;

      const optionsHtml = opts
        .map((opt, optIdx) => {
          let cls = 'review-opt';
          if (optIdx === q.correctIndex) cls += ' is-correct';
          else if (optIdx === userAns) cls += ' is-wrong-selected';
          return `<div class="${cls}"><strong>${OPTION_LABELS[optIdx]}.</strong> ${escapeHtml(opt)}</div>`;
        })
        .join('');

      card.innerHTML = `
        <div class="review-card-head">
          <div>
            <strong>Q${idx + 1}.</strong>
            <span class="badge">${escapeHtml(q.subjectName)}</span>
          </div>
          <span class="status-tag ${statusClass}">${statusLabel}</span>
        </div>
        <p class="review-q-text">${escapeHtml(qText)}</p>
        <div class="review-options">${optionsHtml}</div>
      `;
      listEl.appendChild(card);
    });
  }

  function initResultControls() {
    document.querySelectorAll('.lang-btn[data-review-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!lastResultState) return;
        lastResultState.reviewLang = btn.dataset.reviewLang;
        renderResultView();
      });
    });

    document.getElementById('btn-retake-mock').addEventListener('click', () => {
      if (!lastResultState) return;
      const exam = lastResultState.exam;
      const totalMin = exam.subjects
        .filter((s) => lastResultState.subjectIds.includes(s.id))
        .reduce((sum, s) => sum + s.durationMin, 0);
      startMockTest(exam.id, lastResultState.subjectIds, totalMin || 15);
    });

    document.getElementById('btn-result-home').addEventListener('click', () => {
      switchView('home');
    });
  }

  // ==================== VIEW 5: ADMIN PANEL ====================
  function renderAdminSelectors() {
    const catSelect = document.getElementById('admin-category');
    const prevCat = catSelect.value;
    catSelect.innerHTML = EXAM_CATALOG.map(
      (c) => `<option value="${c.id}">${c.name} (${c.fullName})</option>`
    ).join('');
    if (prevCat && EXAM_CATALOG.some((c) => c.id === prevCat)) {
      catSelect.value = prevCat;
    }
    populateAdminExams();
  }

  function populateAdminExams() {
    const catId = document.getElementById('admin-category').value;
    const cat = EXAM_CATALOG.find((c) => c.id === catId) || EXAM_CATALOG[0];
    const examSelect = document.getElementById('admin-exam');
    examSelect.innerHTML = cat.exams.map((e) => `<option value="${e.id}">${e.name}</option>`).join('');
    populateAdminSubjects();
  }

  function populateAdminSubjects() {
    const examId = document.getElementById('admin-exam').value;
    const exam = getExamById(examId);
    const subSelect = document.getElementById('admin-subject');
    subSelect.innerHTML = exam.subjects.map((s) => `<option value="${s.id}">${s.name}</option>`).join('');
    resetAdminForm();
    renderAdminQuestionsList();
  }

  function renderAdminQuestionsList() {
    const examId = document.getElementById('admin-exam').value;
    const subjectId = document.getElementById('admin-subject').value;
    const questions = getSubjectQuestions(examId, subjectId);

    document.getElementById('admin-q-count').textContent = questions.length;
    const listEl = document.getElementById('admin-questions-list');
    listEl.innerHTML = '';

    if (questions.length === 0) {
      listEl.innerHTML = '<p class="text-secondary">No questions in this subject yet. Add one or upload JSON.</p>';
      return;
    }

    questions.forEach((q, idx) => {
      const item = document.createElement('div');
      item.className = 'admin-q-item';
      item.innerHTML = `
        <p><strong>Q${idx + 1} (EN):</strong> ${escapeHtml(q.question_en)}</p>
        <p><strong>Q${idx + 1} (HI):</strong> ${escapeHtml(q.question_hi)}</p>
        <div class="admin-q-meta">Correct: Option ${OPTION_LABELS[q.correctIndex]}</div>
      `;

      const actions = document.createElement('div');
      actions.className = 'admin-q-actions';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn btn-outline btn-sm';
      editBtn.textContent = 'Edit';
      editBtn.addEventListener('click', () => loadQuestionIntoForm(q));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-danger-outline btn-sm';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', () => {
        questionBank[examId][subjectId] = questions.filter((entry) => entry.id !== q.id);
        saveQuestionBank();
        renderAdminQuestionsList();
        showToast('Question deleted.', 'success');
      });

      actions.appendChild(editBtn);
      actions.appendChild(delBtn);
      item.appendChild(actions);
      listEl.appendChild(item);
    });
  }

  function loadQuestionIntoForm(q) {
    document.getElementById('admin-edit-id').value = q.id;
    document.getElementById('admin-form-title').textContent = 'Edit Question';
    document.getElementById('btn-admin-save').textContent = 'Update Question';
    document.getElementById('btn-admin-cancel').hidden = false;

    document.getElementById('q-en').value = q.question_en;
    document.getElementById('q-hi').value = q.question_hi;
    for (let i = 0; i < 4; i += 1) {
      document.getElementById(`opt-en-${i}`).value = q.options_en[i] || '';
      document.getElementById(`opt-hi-${i}`).value = q.options_hi[i] || '';
    }
    document.getElementById('q-correct').value = String(q.correctIndex);
  }

  function resetAdminForm() {
    document.getElementById('admin-question-form').reset();
    document.getElementById('admin-edit-id').value = '';
    document.getElementById('admin-form-title').textContent = 'Add New Question';
    document.getElementById('btn-admin-save').textContent = 'Save Question';
    document.getElementById('btn-admin-cancel').hidden = true;
  }

  function initAdminPanel() {
    document.getElementById('admin-category').addEventListener('change', populateAdminExams);
    document.getElementById('admin-exam').addEventListener('change', populateAdminSubjects);
    document.getElementById('admin-subject').addEventListener('change', () => {
      resetAdminForm();
      renderAdminQuestionsList();
    });

    document.getElementById('btn-admin-cancel').addEventListener('click', resetAdminForm);

    document.getElementById('admin-question-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const examId = document.getElementById('admin-exam').value;
      const subjectId = document.getElementById('admin-subject').value;
      const editId = document.getElementById('admin-edit-id').value;

      const payload = {
        id: editId || `${examId}_${subjectId}_${Date.now()}`,
        question_en: document.getElementById('q-en').value.trim(),
        question_hi: document.getElementById('q-hi').value.trim(),
        options_en: [0, 1, 2, 3].map((i) => document.getElementById(`opt-en-${i}`).value.trim()),
        options_hi: [0, 1, 2, 3].map((i) => document.getElementById(`opt-hi-${i}`).value.trim()),
        correctIndex: parseInt(document.getElementById('q-correct').value, 10)
      };

      if (!questionBank[examId]) questionBank[examId] = {};
      if (!questionBank[examId][subjectId]) questionBank[examId][subjectId] = [];

      const list = questionBank[examId][subjectId];
      if (editId) {
        const idx = list.findIndex((item) => item.id === editId);
        if (idx !== -1) list[idx] = payload;
        showToast('Question updated successfully.', 'success');
      } else {
        list.push(payload);
        showToast('Question added successfully.', 'success');
      }

      saveQuestionBank();
      resetAdminForm();
      renderAdminQuestionsList();
    });

    // Sample JSON Download
    document.getElementById('btn-download-sample').addEventListener('click', () => {
      const sample = [
        {
          question_en: 'What is the capital of India?',
          question_hi: 'भारत की राजधानी क्या है?',
          options_en: ['Mumbai', 'New Delhi', 'Kolkata', 'Chennai'],
          options_hi: ['मुंबई', 'नई दिल्ली', 'कोलकाता', 'चेन्नई'],
          correctIndex: 1
        }
      ];
      const blob = new Blob([JSON.stringify(sample, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'mock_setu_sample_questions.json';
      a.click();
      URL.revokeObjectURL(url);
    });

    // JSON Bulk Upload
    document.getElementById('json-upload-input').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target.result);
          if (!Array.isArray(data) || data.length === 0) {
            throw new Error('JSON must be a non-empty array of question objects.');
          }

          const examId = document.getElementById('admin-exam').value;
          const subjectId = document.getElementById('admin-subject').value;
          if (!questionBank[examId]) questionBank[examId] = {};
          if (!questionBank[examId][subjectId]) questionBank[examId][subjectId] = [];

          const validated = data.map((item, i) => {
            if (
              !item.question_en ||
              !item.question_hi ||
              !Array.isArray(item.options_en) ||
              item.options_en.length !== 4 ||
              !Array.isArray(item.options_hi) ||
              item.options_hi.length !== 4 ||
              typeof item.correctIndex !== 'number' ||
              item.correctIndex < 0 ||
              item.correctIndex > 3
            ) {
              throw new Error(`Invalid schema at item index ${i}.`);
            }
            return {
              id: `${examId}_${subjectId}_bulk_${Date.now()}_${i}`,
              question_en: String(item.question_en).trim(),
              question_hi: String(item.question_hi).trim(),
              options_en: item.options_en.map((o) => String(o).trim()),
              options_hi: item.options_hi.map((o) => String(o).trim()),
              correctIndex: item.correctIndex
            };
          });

          questionBank[examId][subjectId].push(...validated);
          saveQuestionBank();
          renderAdminQuestionsList();
          showToast(`Successfully added ${validated.length} questions.`, 'success');
        } catch (err) {
          showToast(err.message || 'Invalid JSON file.', 'error');
        } finally {
          e.target.value = '';
        }
      };
      reader.readAsText(file);
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ==================== BOOTSTRAP ====================
  document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initExamSearch();
    initCbtControls();
    initResultControls();
    initAdminPanel();
  });
})();
