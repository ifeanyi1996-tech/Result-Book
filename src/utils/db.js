// ─── Database Utility ──────────────────────────────────────────────────────
const STORAGE_KEY = "eduResultDB_v2";
const MASTER_PASS = "admin123";

export function defaultDB() {
  return {
    students: [],
    teachers: [],
    subjects: [],
    scores: {},           // scores[studentId][subjectId] = { t1, t2, exam }
    locked: false,
    adminPass: MASTER_PASS,
    // Per-student extra info set by Admin
    studentInfo: {},      // studentInfo[studentId] = { admNo, sex, term }
    // Affective & Psychomotor ratings set by Admin
    affective: {},        // affective[studentId][behaviourKey] = "A"|"B"|"C"|"D"|"E"
    // Teacher comments & drawn signatures per student per subject
    teacherComments: {},  // teacherComments[studentId][subjectId] = { comment, signature (dataURL) }
    // Staff comments set by their role holder
    staffComments: {},    // staffComments[studentId] = { formMaster, houseMistress, principal }
    // Role assignments
    roles: { formMaster: "", houseMistress: "", principal: "" },
  };
}

export function loadDB() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultDB();
    const parsed = JSON.parse(raw);
    if (!parsed.adminPass) parsed.adminPass = MASTER_PASS;
    if (!parsed.studentInfo) parsed.studentInfo = {};
    if (!parsed.affective) parsed.affective = {};
    if (!parsed.teacherComments) parsed.teacherComments = {};
    if (!parsed.staffComments) parsed.staffComments = {};
    if (!parsed.roles) parsed.roles = { formMaster: "", houseMistress: "", principal: "" };
    return parsed;
  } catch {
    return defaultDB();
  }
}

export function saveDB(db) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

export { MASTER_PASS };
