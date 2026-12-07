/**
 * Mock Setu — Full-Stack Frontend Application
 */
(() => {
  const OPTION_LABELS = ['A', 'B', 'C', 'D'];
  const HISTORY_KEY = 'mocksetu_history_v1';
  const GOALS_KEY = 'mocksetu_goals_v1';

  let EXAM_CATALOG = [];
  let PYQ_CATALOG = [];
  let STUDY_DATA = null;
  let supabaseClient = null;
  let currentUser = null;
  let authMode = 'signin';

  const selectionState = { categoryId: null, examId: null, selectedSubjectIds: new Set(), difficulty: 'all' };
  const exploreState = { categoryId: null, examId: null, selectedSubjectIds: new Set(), difficulty: 'all' };

  let pendingTestConfig = null;
  let cbtState = null;
  let lastResultState = null;
  let adminQuestionsCache = [];
  let toastTimer = null;

  const INFO_CONTENT = {
    about: {
      title: 'About Mock Setu',
      body: 'Mock Setu is a minimalist, bilingual (English & Hindi) Computer-Based Test (CBT) platform built for Indian competitive and entrance exams.'
    },
    contact: {
      title: 'Contact',
      body: 'For feedback, question bank contributions, or bug reports, open an issue on GitHub: https://github.com/iamadarss/mock_setu'
    },
    privacy: {
      title: 'Privacy Policy',
      body: 'Your test history, goals, and seen-question tracking are stored locally in your browser (localStorage). No personal data is sold or shared.'
    },
    terms: {
      title: 'Terms of Use',
      body: 'Mock Setu is provided for educational practice. Marking schemes and timers are modeled after official exam patterns for practice purposes.'
    }
  };

  // ==================== HELPERS ====================
  function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast is-${type}`;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 3200);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function getExamById(examId) {
    for (const cat of EXAM_CATALOG) {
      const found = cat.exams.find((e) => e.id === examId);
      if (found) return found;
    }
    return null;
  }

  function renderSkeletonForRoute(viewName) {
    const templates = {
      home: `<div class="container">
        <div class="hero-split">
          <div><div class="skel-block" style="height:36px;width:80%;margin-bottom:14px;"></div><div class="skel-block" style="height:18px;width:90%;margin-bottom:24px;"></div><div class="skel-block" style="height:44px;width:180px;"></div></div>
          <div class="skel-block" style="height:260px;"></div>
        </div>
        <div class="skeleton-grid"><div class="skel-block skeleton-box"></div><div class="skel-block skeleton-box"></div><div class="skel-block skeleton-box"></div></div>
      </div>`,
      select: `<div class="container select-container">
        <div class="skel-block" style="height:42px;width:100%;margin-bottom:20px;"></div>
        <div class="skel-row">${Array(9).fill('<div class="skel-block skel-pill"></div>').join('')}</div>
        <div class="skeleton-grid"><div class="skel-block skeleton-box"></div><div class="skel-block skeleton-box"></div><div class="skel-block skeleton-box"></div></div>
      </div>`,
      exams: `<div class="container select-container">
        <div class="skel-row"><div class="skel-block" style="height:42px;flex:1;"></div><div class="skel-block" style="height:42px;width:220px;"></div></div>
        <div class="skel-row">${Array(6).fill('<div class="skel-block skel-pill"></div>').join('')}</div>
        <div class="skel-block" style="height:90px;width:100%;"></div>
      </div>`,
      daily: `<div class="container select-container">
        <div class="skel-block" style="height:32px;width:55%;margin-bottom:12px;"></div>
        <div class="skel-block" style="height:84px;width:100%;margin-bottom:20px;"></div>
        <div class="skel-block" style="height:46px;width:200px;"></div>
      </div>`,
      pyq: `<div class="container select-container">
        <div class="skel-row"><div class="skel-block" style="height:42px;flex:1;"></div><div class="skel-block" style="height:42px;flex:1;"></div></div>
        ${Array(6).fill('<div class="skel-block" style="height:62px;width:100%;margin-bottom:10px;"></div>').join('')}
      </div>`,
      study: `<div class="container select-container">
        <div class="skel-row">${Array(5).fill('<div class="skel-block skel-pill"></div>').join('')}</div>
        <div class="skeleton-grid"><div class="skel-block skeleton-box"></div><div class="skel-block skeleton-box"></div></div>
      </div>`,
      dashboard: `<div class="container result-container">
        <div class="skel-row">${Array(4).fill('<div class="skel-block" style="height:82px;flex:1;"></div>').join('')}</div>
        <div class="skel-block" style="height:24px;width:100%;margin-bottom:20px;"></div>
        ${Array(4).fill('<div class="skel-block" style="height:42px;width:100%;margin-bottom:8px;"></div>').join('')}
      </div>`,
      cbt: `<div class="container" style="padding-top:24px;">
        <div class="skel-block" style="height:48px;width:100%;margin-bottom:16px;"></div>
        <div class="skel-cbt-split"><div class="skel-block skel-cbt-left"></div><div class="skel-block skel-cbt-right"></div></div>
      </div>`
    };
    return templates[viewName] || `<div class="container select-container"><div class="skeleton-line skeleton-title"></div><div class="skeleton-line skeleton-subtitle"></div><div class="skeleton-grid"><div class="skeleton-box"></div><div class="skeleton-box"></div><div class="skeleton-box"></div></div></div>`;
  }

  function switchView(viewName, withSkeleton = true) {
    const allViews = ['home', 'select', 'instructions', 'exams', 'daily', 'pyq', 'study', 'dashboard', 'cbt', 'result', 'admin'];
    const skel = document.getElementById('skeleton-loader');
    const navLinks = document.getElementById('primary-nav');
    if (navLinks) navLinks.classList.remove('is-open');

    allViews.forEach((name) => {
      const el = document.getElementById(`view-${name}`);
      if (el) el.hidden = true;
    });

    document.body.classList.toggle('is-cbt-mode', viewName === 'cbt');
    document.querySelectorAll('.nav-link').forEach((link) => {
      link.classList.toggle('active', link.dataset.nav === viewName);
    });
    window.scrollTo(0, 0);

    if (withSkeleton) {
      skel.innerHTML = renderSkeletonForRoute(viewName);
      skel.hidden = false;
      setTimeout(() => {
        skel.hidden = true;
        const target = document.getElementById(`view-${viewName}`);
        if (target) target.hidden = false;
      }, 240);
    } else {
      skel.hidden = true;
      const target = document.getElementById(`view-${viewName}`);
      if (target) target.hidden = false;
    }
  }

  // ==================== SMART NON-REPETITIVE ENGINE ====================
  function fisherYates(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function shuffleOptions(q) {
    const indices = fisherYates([0, 1, 2, 3]);
    const options_en = indices.map((i) => q.options_en[i]);
    const options_hi = indices.map((i) => (q.options_hi && q.options_hi[i] !== undefined ? q.options_hi[i] : q.options_en[i]));
    const correctIndex = indices.indexOf(q.correctIndex);
    return { ...q, options_en, options_hi, correctIndex: correctIndex >= 0 ? correctIndex : 0 };
  }

  function deduplicateQuestions(pool) {
    const seenIds = new Set();
    const seenText = new Set();
    const unique = [];
    for (const q of pool) {
      const norm = (q.question_en || '').trim().toLowerCase();
      if (seenIds.has(q.id) || (norm && seenText.has(norm))) continue;
      seenIds.add(q.id);
      if (norm) seenText.add(norm);
      unique.push({ ...q });
    }
    return unique;
  }

  function selectSmartQuestions(pool, examId, subjectId, maxCount) {
    const deduped = deduplicateQuestions([...pool]);
    const cap = maxCount || deduped.length;
    if (deduped.length === 0) return [];

    const key = `mocksetu_seen::${examId}::${subjectId}`;
    let seenIds = [];
    try { seenIds = JSON.parse(localStorage.getItem(key) || '[]'); } catch { seenIds = []; }
    const seenSet = new Set(seenIds);

    const unseen = fisherYates(deduped.filter((q) => !seenSet.has(q.id)));
    const seen = fisherYates(deduped.filter((q) => seenSet.has(q.id)));

    let picked;
    if (unseen.length === 0) {
      // All questions seen: clear seen list and reshuffle fresh
      picked = fisherYates(deduped).slice(0, cap);
      localStorage.setItem(key, JSON.stringify(picked.map((q) => q.id)));
    } else {
      picked = [...unseen, ...seen].slice(0, cap);
      localStorage.setItem(key, JSON.stringify(Array.from(new Set([...seenIds, ...picked.map((q) => q.id)]))));
    }
    return picked.map(shuffleOptions);
  }

  const VIEW_TO_PATH = {
    home: '/',
    select: '/mock-tests',
    exams: '/exams',
    daily: '/daily-practice',
    pyq: '/pyq-library',
    study: '/study-material',
    dashboard: '/dashboard',
    instructions: '/instructions',
    cbt: '/cbt',
    result: '/results',
    admin: '/admin'
  };

  const PATH_TO_VIEW = Object.fromEntries(Object.entries(VIEW_TO_PATH).map(([k, v]) => [v, k]));

  function navigateTo(path, withSkeleton = true) {
    if (window.location.pathname + window.location.search !== path) {
      window.history.pushState({}, '', path);
    }
    handleRoute(withSkeleton);
  }

  function buildShareMockUrl(catId, examId, subjectIds, diff = 'all') {
    let resolvedCat = catId;
    if (!resolvedCat) {
      const found = EXAM_CATALOG.find((c) => c.exams.some((e) => e.id === examId));
      resolvedCat = found ? found.id : 'general';
    }
    const params = new URLSearchParams();
    if (subjectIds && subjectIds.length > 0) params.set('subs', subjectIds.join(','));
    if (diff && diff !== 'all') params.set('diff', diff);
    const qs = params.toString();
    return `${window.location.origin}/mock/${encodeURIComponent(resolvedCat)}/${encodeURIComponent(examId)}${qs ? '?' + qs : ''}`;
  }

  function copyShareLink(url) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => showToast('Mock Link Copied!', 'success'));
    } else {
      showToast(url, 'success');
    }
  }

  function handleRoute(withSkeleton = true) {
    const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
    if (INFO_CONTENT[pathname.slice(1)]) {
      switchView('home', withSkeleton);
      const info = INFO_CONTENT[pathname.slice(1)];
      document.getElementById('info-modal-title').textContent = info.title;
      document.getElementById('info-modal-body').textContent = info.body;
      document.getElementById('info-modal').hidden = false;
      return;
    }

    // Direct mock link: /mock/<category>/<exam_slug>?subs=...&diff=...
    const mockMatch = pathname.match(/^\/mock\/([^/]+)\/([^/]+)$/);
    if (mockMatch) {
      const catId = decodeURIComponent(mockMatch[1]);
      const examId = decodeURIComponent(mockMatch[2]);
      const exam = getExamById(examId);
      if (exam) {
        const params = new URLSearchParams(window.location.search);
        const subsParam = (params.get('subs') || '').split(',').filter(Boolean);
        const subjectIds = subsParam.length ? subsParam : exam.subjects.map((s) => s.id);
        const diff = params.get('diff') || 'all';
        const dur = exam.subjects
          .filter((s) => subjectIds.includes(s.id))
          .reduce((sum, s) => sum + s.durationMin, 0);
        selectionState.categoryId = catId;
        selectionState.examId = examId;
        selectionState.selectedSubjectIds = new Set(subjectIds);
        selectionState.difficulty = diff;
        prepareInstructions({
          mode: 'Direct Mock Link',
          examId,
          subjectIds,
          difficulty: diff,
          durationMinutes: Math.max(1, dur)
        }, false);
        return;
      }
    }

    const viewName = PATH_TO_VIEW[pathname] || 'home';
    if (viewName === 'select') {
      if (!handleShareableUrl()) renderCategoryStep();
    } else if (viewName === 'exams') renderExploreView();
    else if (viewName === 'daily') renderDailyView();
    else if (viewName === 'pyq') renderPyqView();
    else if (viewName === 'study') renderStudyView();
    else if (viewName === 'dashboard') renderDashboardView();
    else if (viewName === 'admin') openAdminView();
    else if ((viewName === 'cbt' && !cbtState) || (viewName === 'instructions' && !pendingTestConfig) || (viewName === 'result' && !lastResultState)) {
      switchView('select', withSkeleton);
      renderCategoryStep();
      return;
    }

    switchView(viewName, withSkeleton);
  }

  // ==================== NAVIGATION & MODALS ====================
  function initNavigation() {
    document.querySelectorAll('[data-nav]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        const target = el.dataset.nav;
        navigateTo(VIEW_TO_PATH[target] || '/');
      });
    });

    document.getElementById('btn-home-start').addEventListener('click', () => {
      navigateTo('/mock-tests');
    });

    const menuBtn = document.getElementById('btn-mobile-menu');
    menuBtn.addEventListener('click', () => {
      const nav = document.getElementById('primary-nav');
      const open = nav.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });

    document.querySelectorAll('[data-info]').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        navigateTo(`/${link.dataset.info}`, false);
      });
    });

    document.getElementById('btn-info-close').addEventListener('click', () => {
      document.getElementById('info-modal').hidden = true;
      if (INFO_CONTENT[window.location.pathname.slice(1)]) {
        window.history.pushState({}, '', '/');
      }
    });

    window.addEventListener('popstate', () => handleRoute(false));
  }

  // ==================== VIEW 2: MOCK TESTS CONFIGURATOR ====================
  function renderCategoryStep() {
    const container = document.getElementById('category-list');
    container.innerHTML = '';
    for (const cat of EXAM_CATALOG) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pill-btn${selectionState.categoryId === cat.id ? ' active' : ''}`;
      btn.innerHTML = `<strong>${escapeHtml(cat.name)}</strong><span>${escapeHtml(cat.fullName)}</span>`;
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
    list.innerHTML = exams.length === 0 ? '<p class="text-secondary">No matching exams found.</p>' : '';

    for (const exam of exams) {
      const totalMin = exam.subjects.reduce((sum, s) => sum + s.durationMin, 0);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `exam-card-btn${selectionState.examId === exam.id ? ' active' : ''}`;
      btn.innerHTML = `
        <strong>${escapeHtml(exam.name)}</strong>
        <div class="exam-card-meta">${exam.subjects.length} Subjects &middot; ${totalMin} min &middot; +${exam.positiveMarks} / -${exam.negativeMarks}</div>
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

  function renderSubjectStep(exam) {
    const stepSubjects = document.getElementById('step-subjects');
    const list = document.getElementById('subject-list');
    stepSubjects.hidden = false;
    list.innerHTML = '';

    for (const subject of exam.subjects) {
      const label = document.createElement('label');
      label.className = 'subject-item';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = selectionState.selectedSubjectIds.has(subject.id);
      checkbox.addEventListener('change', () => {
        if (checkbox.checked) selectionState.selectedSubjectIds.add(subject.id);
        else selectionState.selectedSubjectIds.delete(subject.id);
        updateSelectionSummary(exam);
      });
      const info = document.createElement('div');
      info.className = 'subject-item-info';
      info.innerHTML = `<strong>${escapeHtml(subject.name)}</strong><span>${subject.durationMin} min</span>`;
      label.appendChild(checkbox);
      label.appendChild(info);
      list.appendChild(label);
    }
    updateSelectionSummary(exam);
  }

  function updateSelectionSummary(exam) {
    let selectedCount = 0;
    let totalMinutes = 0;
    for (const subject of exam.subjects) {
      if (selectionState.selectedSubjectIds.has(subject.id)) {
        selectedCount += 1;
        totalMinutes += subject.durationMin;
      }
    }
    document.getElementById('summary-subjects-count').textContent = selectedCount;
    document.getElementById('custom-timer-input').value = Math.max(1, totalMinutes);
    document.getElementById('btn-start-test').disabled = selectedCount === 0;
    document.getElementById('btn-share-mock').disabled = selectedCount === 0;
  }

  function initMockConfigurator() {
    document.getElementById('exam-search-input').addEventListener('input', (e) => {
      const query = e.target.value.trim().toLowerCase();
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
          if (exam.name.toLowerCase().includes(query) || cat.name.toLowerCase().includes(query)) matches.push(exam);
        }
      }
      renderExamStep(null, matches);
    });

    document.querySelectorAll('#mock-difficulty-group .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectionState.difficulty = btn.dataset.diff;
        document.querySelectorAll('#mock-difficulty-group .seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    document.getElementById('btn-share-mock').addEventListener('click', () => {
      if (!selectionState.examId) return;
      const url = buildShareMockUrl(
        selectionState.categoryId,
        selectionState.examId,
        Array.from(selectionState.selectedSubjectIds),
        selectionState.difficulty
      );
      copyShareLink(url);
    });

    document.getElementById('btn-start-test').addEventListener('click', () => {
      const minutes = parseInt(document.getElementById('custom-timer-input').value, 10) || 15;
      prepareInstructions({
        mode: 'Mock Test',
        examId: selectionState.examId,
        subjectIds: Array.from(selectionState.selectedSubjectIds),
        difficulty: selectionState.difficulty,
        durationMinutes: minutes
      });
    });
  }

  // ==================== PRE-TEST INSTRUCTIONS ====================
  async function prepareInstructions(config, pushUrl = true) {
    const exam = getExamById(config.examId);
    if (!exam) return;

    try {
      const selectedSubjects = exam.subjects.filter((s) => config.subjectIds.includes(s.id));
      const pools = await Promise.all(
        selectedSubjects.map((s) => ApiClient.getQuestions(s.dataFile, config.difficulty).then((qs) => ({ subject: s, qs })))
      );

      const questions = [];
      const subjects = [];
      for (const { subject, qs } of pools) {
        if (!qs || qs.length === 0) continue;
        const picked = selectSmartQuestions(qs, exam.id, subject.id, subject.questionCount || 25);
        subjects.push({ id: subject.id, name: subject.name, startIndex: questions.length });
        for (const q of picked) questions.push({ ...q, subjectId: subject.id, subjectName: subject.name });
      }

      if (questions.length === 0) {
        showToast('No matching questions found for this configuration.', 'error');
        return;
      }

      pendingTestConfig = {
        mode: config.mode || 'Mock Test',
        exam,
        subjects,
        questions,
        durationMinutes: config.durationMinutes
      };

      document.getElementById('inst-exam-title').textContent = `${exam.name} — Instructions`;
      document.getElementById('inst-total-qs').textContent = questions.length;
      document.getElementById('inst-duration').textContent = `${config.durationMinutes} min`;
      document.getElementById('inst-marking').textContent = `+${exam.positiveMarks} / -${exam.negativeMarks}`;
      document.getElementById('inst-checkbox').checked = false;
      document.getElementById('btn-inst-start').disabled = true;

      if (pushUrl) window.history.pushState({}, '', '/instructions');
      switchView('instructions');
    } catch (err) {
      showToast(err.message || 'Failed to load test.', 'error');
    }
  }

  function initInstructions() {
    const cb = document.getElementById('inst-checkbox');
    const startBtn = document.getElementById('btn-inst-start');
    cb.addEventListener('change', () => { startBtn.disabled = !cb.checked; });
    startBtn.addEventListener('click', () => { if (pendingTestConfig) launchCbt(pendingTestConfig); });
    document.getElementById('btn-inst-skip').addEventListener('click', () => { if (pendingTestConfig) launchCbt(pendingTestConfig); });
  }

  // ==================== EXAMS EXPLORER VIEW ====================
  function renderExploreView() {
    const catList = document.getElementById('explore-category-list');
    catList.innerHTML = '';
    for (const cat of EXAM_CATALOG) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pill-btn${exploreState.categoryId === cat.id ? ' active' : ''}`;
      btn.innerHTML = `<strong>${escapeHtml(cat.name)}</strong><span>${escapeHtml(cat.fullName)}</span>`;
      btn.addEventListener('click', () => {
        exploreState.categoryId = cat.id;
        exploreState.examId = null;
        renderExploreView();
        renderExploreExams(cat.exams, cat.name);
      });
      catList.appendChild(btn);
    }
  }

  function renderExploreExams(exams, catName = '') {
    const list = document.getElementById('explore-exam-list');
    list.innerHTML = '';
    for (const exam of exams) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `exam-card-btn${exploreState.examId === exam.id ? ' active' : ''}`;
      btn.innerHTML = `<strong>${escapeHtml(exam.name)}</strong><div class="exam-card-meta">${exam.subjects.length} Subjects</div>`;
      btn.addEventListener('click', () => {
        exploreState.examId = exam.id;
        exploreState.selectedSubjectIds = new Set(exam.subjects.map((s) => s.id));
        renderExploreExams(exams, catName);
        renderExploreConfig(exam, catName);
      });
      list.appendChild(btn);
    }
  }

  async function renderExploreConfig(exam, catName) {
    document.getElementById('explore-config-panel').hidden = false;
    const subList = document.getElementById('explore-subject-list');
    subList.innerHTML = '';

    for (const sub of exam.subjects) {
      const label = document.createElement('label');
      label.className = 'subject-item';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = exploreState.selectedSubjectIds.has(sub.id);
      cb.addEventListener('change', () => {
        if (cb.checked) exploreState.selectedSubjectIds.add(sub.id);
        else exploreState.selectedSubjectIds.delete(sub.id);
        updateExploreStatusBar(exam, catName);
      });
      const info = document.createElement('div');
      info.className = 'subject-item-info';
      info.innerHTML = `<strong>${escapeHtml(sub.name)}</strong><span>${sub.durationMin} min</span>`;
      label.appendChild(cb);
      label.appendChild(info);
      subList.appendChild(label);
    }
    await updateExploreStatusBar(exam, catName);
  }

  async function updateExploreStatusBar(exam, catName) {
    const selected = exam.subjects.filter((s) => exploreState.selectedSubjectIds.has(s.id));
    const dur = selected.reduce((sum, s) => sum + s.durationMin, 0);
    let qCount = 0;
    try {
      const counts = await Promise.all(selected.map((s) => ApiClient.getQuestions(s.dataFile, exploreState.difficulty)));
      qCount = counts.reduce((sum, arr) => sum + arr.length, 0);
    } catch { qCount = 0; }

    document.getElementById('exp-stat-cat').textContent = catName || 'Filtered';
    document.getElementById('exp-stat-exam').textContent = exam.name;
    document.getElementById('exp-stat-subs').textContent = selected.length;
    document.getElementById('exp-stat-diff').textContent = exploreState.difficulty.toUpperCase();
    document.getElementById('exp-stat-qs').textContent = qCount;
    document.getElementById('exp-stat-dur').textContent = `${dur} min`;
  }

  function initExploreView() {
    document.getElementById('explore-search-input').addEventListener('input', (e) => {
      const q = e.target.value.trim().toLowerCase();
      if (!q) return;
      const matches = [];
      for (const cat of EXAM_CATALOG) {
        for (const ex of cat.exams) {
          if (ex.name.toLowerCase().includes(q) || cat.name.toLowerCase().includes(q)) matches.push(ex);
        }
      }
      renderExploreExams(matches, 'Search');
    });

    document.querySelectorAll('#explore-difficulty-group .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        exploreState.difficulty = btn.dataset.diff;
        document.querySelectorAll('#explore-difficulty-group .seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
        if (exploreState.examId) {
          const exam = getExamById(exploreState.examId);
          if (exam) updateExploreStatusBar(exam, '');
        }
      });
    });

    document.getElementById('btn-explore-start').addEventListener('click', () => {
      if (!exploreState.examId) return;
      const exam = getExamById(exploreState.examId);
      const dur = exam.subjects.filter((s) => exploreState.selectedSubjectIds.has(s.id)).reduce((sum, s) => sum + s.durationMin, 0);
      prepareInstructions({
        mode: 'Practice Config',
        examId: exploreState.examId,
        subjectIds: Array.from(exploreState.selectedSubjectIds),
        difficulty: exploreState.difficulty,
        durationMinutes: Math.max(1, dur)
      });
    });

    document.getElementById('btn-explore-share').addEventListener('click', () => {
      if (!exploreState.examId) {
        showToast('Select an exam first.', 'error');
        return;
      }
      copyShareLink(buildShareMockUrl(
        exploreState.categoryId,
        exploreState.examId,
        Array.from(exploreState.selectedSubjectIds),
        exploreState.difficulty
      ));
    });
  }

  // ==================== DAILY PRACTICE ====================
  function renderDailyView() {
    const sel = document.getElementById('daily-category');
    sel.innerHTML = '<option value="">All Categories</option>' +
      EXAM_CATALOG.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join('');
  }

  function initDailyView() {
    document.getElementById('btn-start-daily').addEventListener('click', async () => {
      const cat = document.getElementById('daily-category').value;
      const diff = document.getElementById('daily-difficulty').value;
      try {
        const qs = await ApiClient.getDailyPractice(cat, diff);
        if (!qs || qs.length === 0) {
          showToast('No questions found for this filter.', 'error');
          return;
        }
        const shuffled = fisherYates(deduplicateQuestions(qs)).map(shuffleOptions);
        launchCbt({
          mode: 'Daily Practice',
          exam: { id: 'daily_practice', name: 'Daily Practice (10 Qs)', positiveMarks: 1, negativeMarks: 0.25 },
          subjects: [{ id: 'daily', name: 'Mixed Subjects', startIndex: 0 }],
          questions: shuffled.map((q) => ({ ...q, subjectId: 'daily', subjectName: 'Mixed Subjects' })),
          durationMinutes: 10
        });
      } catch (err) {
        showToast(err.message || 'Failed to start daily practice.', 'error');
      }
    });
  }

  // ==================== PYQ LIBRARY ====================
  async function renderPyqView() {
    if (PYQ_CATALOG.length === 0) {
      try { PYQ_CATALOG = await ApiClient.getPyq(); } catch { PYQ_CATALOG = []; }
    }
    const exams = Array.from(new Set(PYQ_CATALOG.map((p) => p.exam)));
    const years = Array.from(new Set(PYQ_CATALOG.map((p) => p.year))).sort((a, b) => b - a);

    const examSel = document.getElementById('pyq-exam-filter');
    const yearSel = document.getElementById('pyq-year-filter');
    examSel.innerHTML = '<option value="">All Exams</option>' + exams.map((e) => `<option value="${escapeHtml(e)}">${escapeHtml(e)}</option>`).join('');
    yearSel.innerHTML = '<option value="">All Years</option>' + years.map((y) => `<option value="${y}">${y}</option>`).join('');
    renderPyqList();
  }

  function renderPyqList() {
    const examF = document.getElementById('pyq-exam-filter').value;
    const yearF = document.getElementById('pyq-year-filter').value;
    const filtered = PYQ_CATALOG.filter((p) => (!examF || p.exam === examF) && (!yearF || String(p.year) === yearF));

    const listEl = document.getElementById('pyq-list');
    listEl.innerHTML = '';
    if (filtered.length === 0) {
      listEl.innerHTML = '<p class="text-secondary">No PYQ papers match your filter.</p>';
      return;
    }

    for (const paper of filtered) {
      const row = document.createElement('div');
      row.className = 'pyq-row';
      row.innerHTML = `
        <div>
          <strong>${escapeHtml(paper.exam)} (${paper.year}) — ${escapeHtml(paper.shift)}</strong>
          <div class="pyq-row-meta">${paper.questionsCount} Qs &middot; ${paper.durationMin} min &middot; +${paper.positiveMarks} / -${paper.negativeMarks}</div>
        </div>
      `;
      const actions = document.createElement('div');
      actions.className = 'admin-q-actions';

      const shareBtn = document.createElement('button');
      shareBtn.type = 'button';
      shareBtn.className = 'btn btn-outline btn-sm';
      shareBtn.textContent = 'Share Mock Link';
      shareBtn.addEventListener('click', () => {
        copyShareLink(`${window.location.origin}/pyq-library?paper=${encodeURIComponent(paper.id)}`);
      });

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-primary btn-sm';
      btn.textContent = 'Start PYQ Mock';
      btn.addEventListener('click', async () => {
        try {
          const pools = await Promise.all(paper.files.map((f) => ApiClient.getQuestions(f)));
          const qs = selectSmartQuestions(pools.flat(), paper.id, 'pyq', paper.questionsCount)
            .map((q) => ({ ...q, subjectId: 'pyq', subjectName: `${paper.exam} ${paper.year}` }));
          launchCbt({
            mode: 'PYQ',
            exam: { id: paper.id, name: `${paper.exam} ${paper.year} (${paper.shift})`, positiveMarks: paper.positiveMarks, negativeMarks: paper.negativeMarks },
            subjects: [{ id: 'pyq', name: 'PYQ Paper', startIndex: 0 }],
            questions: qs,
            durationMinutes: paper.durationMin
          });
        } catch (err) {
          showToast(err.message || 'Failed to load PYQ paper.', 'error');
        }
      });
      actions.appendChild(shareBtn);
      actions.appendChild(btn);
      row.appendChild(actions);
      listEl.appendChild(row);
    }
  }

  function initPyqView() {
    document.getElementById('pyq-exam-filter').addEventListener('change', renderPyqList);
    document.getElementById('pyq-year-filter').addEventListener('change', renderPyqList);
  }

  // ==================== STUDY MATERIAL ====================
  async function renderStudyView(activeCat = 'All') {
    if (!STUDY_DATA) {
      try { STUDY_DATA = await ApiClient.getStudyMaterial(); } catch { STUDY_DATA = { portals: [], youtube: [], notes: [] }; }
    }
    const allLinks = [...STUDY_DATA.portals, ...STUDY_DATA.youtube];
    const cats = ['All', ...Array.from(new Set(allLinks.map((l) => l.category)))];

    const tabsEl = document.getElementById('study-category-tabs');
    tabsEl.innerHTML = '';
    for (const c of cats) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pill-btn${activeCat === c ? ' active' : ''}`;
      btn.innerHTML = `<strong>${escapeHtml(c)}</strong>`;
      btn.addEventListener('click', () => renderStudyView(c));
      tabsEl.appendChild(btn);
    }

    const linksGrid = document.getElementById('study-links-grid');
    linksGrid.innerHTML = '';
    allLinks.filter((l) => activeCat === 'All' || l.category === activeCat).forEach((item) => {
      const a = document.createElement('a');
      a.className = 'exam-card-btn';
      a.href = item.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.innerHTML = `<strong>${escapeHtml(item.title)}</strong><div class="exam-card-meta">${escapeHtml(item.category)} &middot; ${escapeHtml(item.tag)}</div>`;
      linksGrid.appendChild(a);
    });

    const notesEl = document.getElementById('study-notes-list');
    notesEl.innerHTML = '';
    STUDY_DATA.notes.forEach((note) => {
      const card = document.createElement('article');
      card.className = 'review-card';
      card.innerHTML = `
        <div class="review-card-head">
          <strong>${escapeHtml(note.title)}</strong>
          <span class="badge">${escapeHtml(note.category)}</span>
        </div>
        <ul class="inst-list">${note.items.map((it) => `<li>${escapeHtml(it)}</li>`).join('')}</ul>
      `;
      notesEl.appendChild(card);
    });
  }

  // ==================== MY DASHBOARD & EXCEL EXPORT ====================
  function getHistoryKey() {
    return currentUser ? `${HISTORY_KEY}::${currentUser.id}` : HISTORY_KEY;
  }

  function loadHistory() {
    try { return JSON.parse(localStorage.getItem(getHistoryKey()) || '[]'); } catch { return []; }
  }

  function saveHistoryRecord(record) {
    const list = loadHistory();
    list.unshift(record);
    localStorage.setItem(getHistoryKey(), JSON.stringify(list));
  }

  function loadGoals() {
    try { return JSON.parse(localStorage.getItem(GOALS_KEY) || '{"milestone":25,"weekly":5}'); } catch { return { milestone: 25, weekly: 5 }; }
  }

  function renderDashboardView() {
    const history = loadHistory();
    const goals = loadGoals();

    const totalTests = history.length;
    const avgAcc = totalTests ? Math.round(history.reduce((s, r) => s + r.accuracy, 0) / totalTests) : 0;
    const bestScore = totalTests ? Math.max(...history.map((r) => r.score)) : 0;
    const totalQs = history.reduce((s, r) => s + r.total, 0);

    document.getElementById('dash-tests').textContent = totalTests;
    document.getElementById('dash-accuracy').textContent = `${avgAcc}%`;
    document.getElementById('dash-best').textContent = bestScore;
    document.getElementById('dash-qs').textContent = totalQs;

    document.getElementById('input-milestone-target').value = goals.milestone;
    document.getElementById('input-weekly-target').value = goals.weekly;

    const mPct = Math.min(100, Math.round((totalTests / Math.max(1, goals.milestone)) * 100));
    const weekAgo = Date.now() - 7 * 86400000;
    const weeklyCount = history.filter((h) => h.ts >= weekAgo).length;
    const wPct = Math.min(100, Math.round((weeklyCount / Math.max(1, goals.weekly)) * 100));

    document.getElementById('goal-milestone-label').textContent = `${totalTests} / ${goals.milestone}`;
    document.getElementById('bar-milestone').style.width = `${mPct}%`;
    document.getElementById('goal-weekly-label').textContent = `${weeklyCount} / ${goals.weekly}`;
    document.getElementById('bar-weekly').style.width = `${wPct}%`;

    const tbody = document.getElementById('dash-history-body');
    tbody.innerHTML = history.length === 0
      ? '<tr><td colspan="5" class="text-secondary">No tests completed yet.</td></tr>'
      : history.slice(0, 20).map((r) => `
          <tr>
            <td>${escapeHtml(r.date)}</td>
            <td>${escapeHtml(r.examName)} <span class="badge">${escapeHtml(r.type)}</span></td>
            <td><strong>${r.score}</strong> / ${r.maxScore}</td>
            <td>${r.accuracy}%</td>
            <td>${escapeHtml(r.timeTaken)}</td>
          </tr>
        `).join('');
  }

  function initDashboardView() {
    const saveGoalInputs = () => {
      const milestone = parseInt(document.getElementById('input-milestone-target').value, 10) || 25;
      const weekly = parseInt(document.getElementById('input-weekly-target').value, 10) || 5;
      localStorage.setItem(GOALS_KEY, JSON.stringify({ milestone, weekly }));
      renderDashboardView();
    };
    document.getElementById('input-milestone-target').addEventListener('change', saveGoalInputs);
    document.getElementById('input-weekly-target').addEventListener('change', saveGoalInputs);

    document.getElementById('btn-export-excel').addEventListener('click', () => {
      const history = loadHistory();
      if (history.length === 0) {
        showToast('No test history to export.', 'error');
        return;
      }
      const headers = ['Date', 'Exam Name', 'Type', 'Score', 'Max Score', 'Correct', 'Incorrect', 'Unattempted', 'Accuracy %', 'Time Taken'];
      const rows = history.map((r) => [
        r.date, r.examName, r.type, r.score, r.maxScore, r.correct, r.incorrect, r.unattempted, `${r.accuracy}%`, r.timeTaken
      ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','));

      const csv = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mock_setu_records_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Exported Excel-compatible CSV.', 'success');
    });

    document.getElementById('btn-clear-history').addEventListener('click', () => {
      if (confirm('Delete all personal test history? This cannot be undone.')) {
        localStorage.removeItem(getHistoryKey());
        renderDashboardView();
        showToast('History cleared.', 'success');
      }
    });
  }

  // ==================== VIEW 3: CBT ENGINE ====================
  function launchCbt(config) {
    if (cbtState && cbtState.timerId) clearInterval(cbtState.timerId);
    const totalSeconds = Math.max(1, config.durationMinutes) * 60;

    cbtState = {
      mode: config.mode || 'Mock Test',
      exam: config.exam,
      subjects: config.subjects,
      questions: config.questions,
      currentIndex: 0,
      lang: 'en',
      answers: new Array(config.questions.length).fill(null),
      visited: new Array(config.questions.length).fill(false),
      marked: new Array(config.questions.length).fill(false),
      totalSeconds,
      remainingSeconds: totalSeconds,
      timerId: null
    };
    cbtState.visited[0] = true;

    document.querySelectorAll('.lang-btn[data-lang]').forEach((b) => {
      b.classList.toggle('active', b.dataset.lang === 'en');
    });
    document.getElementById('cbt-exam-name').textContent = config.exam.name;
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

    window.history.pushState({}, '', '/cbt');
    switchView('cbt', false);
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
    const counts = { answered: 0, 'not-answered': 0, marked: 0, 'not-visited': 0 };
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
    document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!cbtState) return;
        cbtState.lang = btn.dataset.lang;
        document.querySelectorAll('.lang-btn[data-lang]').forEach((b) => b.classList.toggle('active', b.dataset.lang === cbtState.lang));
        renderCbtQuestion();
      });
    });
    document.getElementById('btn-cbt-prev').addEventListener('click', () => goToQuestion(cbtState.currentIndex - 1));
    document.getElementById('btn-cbt-clear').addEventListener('click', () => {
      cbtState.answers[cbtState.currentIndex] = null;
      cbtState.marked[cbtState.currentIndex] = false;
      renderCbtQuestion();
      renderCbtPalette();
    });
    document.getElementById('btn-cbt-review').addEventListener('click', () => {
      cbtState.marked[cbtState.currentIndex] = true;
      goToQuestion((cbtState.currentIndex + 1) % cbtState.questions.length);
    });
    document.getElementById('btn-cbt-save-next').addEventListener('click', () => {
      cbtState.marked[cbtState.currentIndex] = false;
      goToQuestion((cbtState.currentIndex + 1) % cbtState.questions.length);
    });
    document.getElementById('btn-cbt-submit').addEventListener('click', () => {
      const total = cbtState.questions.length;
      const attempted = cbtState.answers.filter((a) => a !== null).length;
      document.getElementById('modal-total').textContent = total;
      document.getElementById('modal-attempted').textContent = attempted;
      document.getElementById('modal-unattempted').textContent = total - attempted;
      document.getElementById('submit-modal').hidden = false;
    });
    document.getElementById('btn-modal-cancel').addEventListener('click', () => { document.getElementById('submit-modal').hidden = true; });
    document.getElementById('btn-modal-confirm').addEventListener('click', () => {
      document.getElementById('submit-modal').hidden = true;
      finalizeTest();
    });
  }

  // ==================== VIEW 4: RESULT & REVIEW ====================
  function finalizeTest() {
    if (cbtState && cbtState.timerId) clearInterval(cbtState.timerId);
    const { exam, questions, answers, totalSeconds, remainingSeconds, mode } = cbtState;
    let correct = 0, incorrect = 0, unattempted = 0;

    questions.forEach((q, idx) => {
      const ans = answers[idx];
      if (ans === null) unattempted += 1;
      else if (ans === q.correctIndex) correct += 1;
      else incorrect += 1;
    });

    const attempted = correct + incorrect;
    const score = Number((correct * exam.positiveMarks - incorrect * exam.negativeMarks).toFixed(2));
    const maxScore = Number((questions.length * exam.positiveMarks).toFixed(2));
    const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;

    const elapsed = Math.max(0, totalSeconds - remainingSeconds);
    const timeTaken = `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`;

    saveHistoryRecord({
      ts: Date.now(),
      date: new Date().toLocaleDateString('en-IN'),
      examName: exam.name,
      type: mode,
      score,
      maxScore,
      total: questions.length,
      correct,
      incorrect,
      unattempted,
      accuracy,
      timeTaken
    });

    lastResultState = {
      exam,
      questions,
      answers,
      reviewLang: cbtState.lang,
      summary: { total: questions.length, attempted, correct, incorrect, unattempted, score, accuracy }
    };

    renderResultView();
    window.history.pushState({}, '', '/results');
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
      let statusClass = 'unattempted', statusLabel = 'Unattempted';
      if (userAns !== null) {
        if (userAns === q.correctIndex) { statusClass = 'correct'; statusLabel = 'Correct'; }
        else { statusClass = 'incorrect'; statusLabel = 'Incorrect'; }
      }
      const card = document.createElement('article');
      card.className = 'review-card';
      const qText = reviewLang === 'hi' ? q.question_hi : q.question_en;
      const opts = reviewLang === 'hi' ? q.options_hi : q.options_en;
      const optionsHtml = opts.map((opt, optIdx) => {
        let cls = 'review-opt';
        if (optIdx === q.correctIndex) cls += ' is-correct';
        else if (optIdx === userAns) cls += ' is-wrong-selected';
        return `<div class="${cls}"><strong>${OPTION_LABELS[optIdx]}.</strong> ${escapeHtml(opt)}</div>`;
      }).join('');

      card.innerHTML = `
        <div class="review-card-head">
          <div><strong>Q${idx + 1}.</strong> <span class="badge">${escapeHtml(q.subjectName)}</span></div>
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
      if (pendingTestConfig) launchCbt(pendingTestConfig);
      else switchView('select');
    });
    document.getElementById('btn-result-home').addEventListener('click', () => switchView('home'));
  }

  // ==================== VIEW 5: PROTECTED ADMIN PANEL ====================
  async function openAdminView() {
    const gate = document.getElementById('admin-login-gate');
    const workspace = document.getElementById('admin-workspace');
    if (ApiClient.getToken()) {
      try {
        await ApiClient.verify();
        gate.hidden = true;
        workspace.hidden = false;
        renderAdminSelectors();
        return;
      } catch { ApiClient.setToken(''); }
    }
    gate.hidden = false;
    workspace.hidden = true;
  }

  function renderAdminSelectors() {
    const catSelect = document.getElementById('admin-category');
    const prev = catSelect.value;
    catSelect.innerHTML = EXAM_CATALOG.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)} (${escapeHtml(c.fullName)})</option>`).join('');
    if (prev && EXAM_CATALOG.some((c) => c.id === prev)) catSelect.value = prev;
    populateAdminExams();
  }

  function populateAdminExams() {
    const cat = EXAM_CATALOG.find((c) => c.id === document.getElementById('admin-category').value) || EXAM_CATALOG[0];
    document.getElementById('admin-exam').innerHTML = cat.exams.map((e) => `<option value="${escapeHtml(e.id)}">${escapeHtml(e.name)}</option>`).join('');
    populateAdminSubjects();
  }

  function populateAdminSubjects() {
    const exam = getExamById(document.getElementById('admin-exam').value);
    document.getElementById('admin-subject').innerHTML = exam.subjects
      .map((s) => `<option value="${escapeHtml(s.id)}" data-file="${escapeHtml(s.dataFile)}">${escapeHtml(s.name)}</option>`)
      .join('');
    resetAdminForm();
    loadAdminQuestionsList();
  }

  function getActiveAdminFile() {
    const sel = document.getElementById('admin-subject');
    const opt = sel.options[sel.selectedIndex];
    return opt ? opt.dataset.file : '';
  }

  async function loadAdminQuestionsList() {
    const file = getActiveAdminFile();
    document.getElementById('admin-file-path').textContent = `data/questions/${file}`;
    const listEl = document.getElementById('admin-questions-list');
    listEl.innerHTML = '<p class="text-secondary">Loading...</p>';
    try {
      const questions = await ApiClient.getQuestions(file);
      adminQuestionsCache = questions;
      document.getElementById('admin-q-count').textContent = questions.length;
      listEl.innerHTML = questions.length === 0 ? '<p class="text-secondary">No questions in this file yet.</p>' : '';

      questions.forEach((q, idx) => {
        const item = document.createElement('div');
        item.className = 'admin-q-item';
        item.innerHTML = `
          <p><strong>Q${idx + 1} (EN):</strong> ${escapeHtml(q.question_en)}</p>
          <p><strong>Q${idx + 1} (HI):</strong> ${escapeHtml(q.question_hi)}</p>
          <div class="admin-q-meta">Correct: Option ${OPTION_LABELS[q.correctIndex]} &middot; Difficulty: ${escapeHtml(q.difficulty || 'medium')}</div>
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
        delBtn.addEventListener('click', async () => {
          try {
            await ApiClient.deleteQuestion(q.id, file);
            showToast('Question deleted.', 'success');
            loadAdminQuestionsList();
          } catch (err) { showToast(err.message, 'error'); }
        });
        actions.appendChild(editBtn);
        actions.appendChild(delBtn);
        item.appendChild(actions);
        listEl.appendChild(item);
      });
    } catch (err) {
      listEl.innerHTML = `<p class="text-red">${escapeHtml(err.message)}</p>`;
    }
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
    document.getElementById('q-difficulty').value = q.difficulty || 'medium';
  }

  function resetAdminForm() {
    document.getElementById('admin-question-form').reset();
    document.getElementById('admin-edit-id').value = '';
    document.getElementById('admin-form-title').textContent = 'Add New Question';
    document.getElementById('btn-admin-save').textContent = 'Save Question';
    document.getElementById('btn-admin-cancel').hidden = true;
    document.getElementById('q-difficulty').value = 'medium';
  }

  async function translateText(text, langpair) {
    if (!text.trim()) return '';
    const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${langpair}`);
    const data = await res.json();
    if (data && data.responseData && data.responseData.translatedText) return data.responseData.translatedText;
    throw new Error('Translation unavailable');
  }

  async function handleAutoTranslate(direction) {
    const isEnToHi = direction === 'en-hi';
    const langpair = isEnToHi ? 'en|hi' : 'hi|en';
    const btn = document.getElementById(isEnToHi ? 'btn-translate-en-hi' : 'btn-translate-hi-en');
    const orig = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Translating...';
    try {
      const srcQ = document.getElementById(isEnToHi ? 'q-en' : 'q-hi').value;
      const srcOpts = [0, 1, 2, 3].map((i) => document.getElementById(`opt-${isEnToHi ? 'en' : 'hi'}-${i}`).value);
      const [dstQ, ...dstOpts] = await Promise.all([translateText(srcQ, langpair), ...srcOpts.map((o) => translateText(o, langpair))]);
      if (dstQ) document.getElementById(isEnToHi ? 'q-hi' : 'q-en').value = dstQ;
      dstOpts.forEach((val, i) => { if (val) document.getElementById(`opt-${isEnToHi ? 'hi' : 'en'}-${i}`).value = val; });
      showToast('Auto-translation complete.', 'success');
    } catch {
      showToast('Auto-translate failed. Please enter text manually.', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = orig;
    }
  }

  function initAdminPanel() {
    document.getElementById('admin-login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const { token } = await ApiClient.login(
          document.getElementById('login-username').value.trim(),
          document.getElementById('login-password').value
        );
        ApiClient.setToken(token);
        showToast('Signed in.', 'success');
        openAdminView();
      } catch (err) { showToast(err.message || 'Login failed', 'error'); }
    });

    document.getElementById('btn-admin-logout').addEventListener('click', () => {
      ApiClient.setToken('');
      openAdminView();
      showToast('Logged out.', 'success');
    });

    document.getElementById('admin-category').addEventListener('change', populateAdminExams);
    document.getElementById('admin-exam').addEventListener('change', populateAdminSubjects);
    document.getElementById('admin-subject').addEventListener('change', () => { resetAdminForm(); loadAdminQuestionsList(); });
    document.getElementById('btn-admin-cancel').addEventListener('click', resetAdminForm);
    document.getElementById('btn-translate-en-hi').addEventListener('click', () => handleAutoTranslate('en-hi'));
    document.getElementById('btn-translate-hi-en').addEventListener('click', () => handleAutoTranslate('hi-en'));

    document.getElementById('admin-question-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const file = getActiveAdminFile();
      const editId = document.getElementById('admin-edit-id').value;
      const payload = {
        question_en: document.getElementById('q-en').value.trim(),
        question_hi: document.getElementById('q-hi').value.trim(),
        options_en: [0, 1, 2, 3].map((i) => document.getElementById(`opt-en-${i}`).value.trim()),
        options_hi: [0, 1, 2, 3].map((i) => document.getElementById(`opt-hi-${i}`).value.trim()),
        correctIndex: parseInt(document.getElementById('q-correct').value, 10),
        difficulty: document.getElementById('q-difficulty').value
      };
      try {
        if (editId) {
          await ApiClient.updateQuestion(editId, file, payload);
          showToast('Question updated on server.', 'success');
        } else {
          await ApiClient.addQuestion(file, payload);
          showToast('Question saved to server.', 'success');
        }
        resetAdminForm();
        loadAdminQuestionsList();
      } catch (err) { showToast(err.message, 'error'); }
    });

    document.getElementById('btn-download-sample').addEventListener('click', () => {
      downloadJson([{
        question_en: 'What is the capital of India?',
        question_hi: 'भारत की राजधानी क्या है?',
        options_en: ['Mumbai', 'New Delhi', 'Kolkata', 'Chennai'],
        options_hi: ['मुंबई', 'नई दिल्ली', 'कोलकाता', 'चेन्नई'],
        correctIndex: 1,
        difficulty: 'easy'
      }], 'mock_setu_sample_questions.json');
    });

    document.getElementById('btn-export-current').addEventListener('click', () => {
      downloadJson(adminQuestionsCache, getActiveAdminFile().replace(/\//g, '_') || 'questions.json');
    });

    document.getElementById('json-upload-input').addEventListener('change', (e) => {
      const fileObj = e.target.files[0];
      if (!fileObj) return;
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          const res = await ApiClient.bulkUpload(getActiveAdminFile(), JSON.parse(ev.target.result));
          showToast(`Successfully added ${res.addedCount} questions.`, 'success');
          loadAdminQuestionsList();
        } catch (err) { showToast(err.message || 'Bulk upload failed.', 'error'); }
        finally { e.target.value = ''; }
      };
      reader.readAsText(fileObj);
    });
  }

  function downloadJson(data, filename) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ==================== SHAREABLE URL & BOOTSTRAP ====================
  function handleShareableUrl() {
    const params = new URLSearchParams(window.location.search);
    const examId = params.get('exam');
    if (!examId) return false;
    const exam = getExamById(examId);
    if (!exam) return false;

    selectionState.categoryId = params.get('cat') || null;
    selectionState.examId = examId;
    const subs = (params.get('subs') || '').split(',').filter(Boolean);
    selectionState.selectedSubjectIds = new Set(subs.length ? subs : exam.subjects.map((s) => s.id));
    selectionState.difficulty = params.get('diff') || 'all';

    renderCategoryStep();
    const cat = EXAM_CATALOG.find((c) => c.id === selectionState.categoryId);
    if (cat) renderExamStep(cat);
    renderSubjectStep(exam);
    return true;
  }

  // ==================== SUPABASE USER AUTH ====================
  function updateAuthNavbarUI() {
    const signInBtn = document.getElementById('btn-nav-signin');
    const menuWrap = document.getElementById('user-menu-wrap');
    if (currentUser) {
      signInBtn.hidden = true;
      menuWrap.hidden = false;
      const email = currentUser.email || 'User';
      document.getElementById('user-initial').textContent = email[0].toUpperCase();
      document.getElementById('user-email-short').textContent = email;
    } else {
      signInBtn.hidden = false;
      menuWrap.hidden = true;
      document.getElementById('user-dropdown').hidden = true;
    }
  }

  async function initSupabaseAuth() {
    const signInBtn = document.getElementById('btn-nav-signin');
    const modal = document.getElementById('auth-modal');
    const closeBtn = document.getElementById('btn-auth-close');
    const form = document.getElementById('auth-form');
    const googleBtn = document.getElementById('btn-auth-google');
    const notice = document.getElementById('auth-config-notice');
    const errorEl = document.getElementById('auth-error');
    const submitBtn = document.getElementById('btn-auth-submit');

    signInBtn.addEventListener('click', () => {
      errorEl.hidden = true;
      modal.hidden = false;
    });
    closeBtn.addEventListener('click', () => { modal.hidden = true; });

    document.querySelectorAll('#auth-mode-tabs .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        authMode = btn.dataset.authMode;
        document.querySelectorAll('#auth-mode-tabs .seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
        document.getElementById('auth-modal-title').textContent = authMode === 'signup' ? 'Create Mock Setu Account' : 'Sign In to Mock Setu';
        submitBtn.textContent = authMode === 'signup' ? 'Create Account' : 'Sign In';
      });
    });

    document.getElementById('btn-user-badge').addEventListener('click', () => {
      const dd = document.getElementById('user-dropdown');
      dd.hidden = !dd.hidden;
    });

    document.getElementById('btn-user-signout').addEventListener('click', async () => {
      if (supabaseClient) await supabaseClient.auth.signOut();
      currentUser = null;
      updateAuthNavbarUI();
      showToast('Signed out.', 'success');
      if (window.location.pathname === '/dashboard') renderDashboardView();
    });

    try {
      const cfg = await ApiClient.getConfig();
      if (cfg && cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase) {
        supabaseClient = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
        const { data } = await supabaseClient.auth.getSession();
        currentUser = data && data.session ? data.session.user : null;
        updateAuthNavbarUI();

        supabaseClient.auth.onAuthStateChange((_event, session) => {
          currentUser = session ? session.user : null;
          updateAuthNavbarUI();
          if (window.location.pathname === '/dashboard') renderDashboardView();
        });
      } else {
        notice.hidden = false;
      }
    } catch {
      notice.hidden = false;
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorEl.hidden = true;
      if (!supabaseClient) {
        errorEl.textContent = 'Supabase Auth is not configured on this server.';
        errorEl.hidden = false;
        return;
      }
      const email = document.getElementById('auth-email').value.trim();
      const password = document.getElementById('auth-password').value;
      submitBtn.disabled = true;
      submitBtn.textContent = authMode === 'signup' ? 'Creating...' : 'Signing in...';

      try {
        const res = authMode === 'signup'
          ? await supabaseClient.auth.signUp({ email, password })
          : await supabaseClient.auth.signInWithPassword({ email, password });
        if (res.error) throw res.error;
        modal.hidden = true;
        showToast(authMode === 'signup' ? 'Account created! Check email if verification is enabled.' : 'Signed in!', 'success');
      } catch (err) {
        errorEl.textContent = err.message || 'Authentication failed';
        errorEl.hidden = false;
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = authMode === 'signup' ? 'Create Account' : 'Sign In';
      }
    });

    googleBtn.addEventListener('click', async () => {
      if (!supabaseClient) {
        errorEl.textContent = 'Supabase Auth is not configured on this server.';
        errorEl.hidden = false;
        return;
      }
      const { error } = await supabaseClient.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin }
      });
      if (error) {
        errorEl.textContent = error.message;
        errorEl.hidden = false;
      }
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
    const initialView = PATH_TO_VIEW[pathname] || (pathname.startsWith('/mock/') ? 'instructions' : 'home');
    const skel = document.getElementById('skeleton-loader');
    skel.innerHTML = renderSkeletonForRoute(initialView);
    skel.hidden = false;

    setTimeout(() => {
      const intro = document.getElementById('intro-overlay');
      if (intro) {
        intro.classList.add('is-done');
        setTimeout(() => intro.remove(), 260);
      }
    }, 380);

    try {
      EXAM_CATALOG = await ApiClient.getCatalog();
    } catch {
      showToast('Failed to load exam catalog from server.', 'error');
    }

    initNavigation();
    initMockConfigurator();
    initInstructions();
    initExploreView();
    initDailyView();
    initPyqView();
    initDashboardView();
    initCbtControls();
    initResultControls();
    initAdminPanel();
    await initSupabaseAuth();
    handleRoute(true);
  });
})();
