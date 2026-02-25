import React, { useState } from "react";
import { useDB } from "../../context/DBContext";
import { getClasses, rankStudents, getGrade } from "../../utils/grades";
import StatsRow from "../../components/admin/StatsRow";
import AdminTabs from "../../components/admin/AdminTabs";
import ClassResultsTable from "../../components/admin/ClassResultsTable";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Modal from "../../components/common/Modal";
import Input from "../../components/common/Input";
import SelectField from "../../components/common/SelectField";
import styles from "./AdminPage.module.css";

const BEHAVIOUR_ROWS = [
  "Punctuality","Attendance in Class","Attentiveness in Class",
  "Carrying out assignments","Participation in Sch. Activities",
  "Neatness","Honesty","Relationship with others",
  "Helping Others","Self Control","Games, Sports",
  "Handling of Tools, Lab & Workshop",
];
const GRADES_OPTS = ["A","B","C","D","E"];

export default function AdminPage({ toast }) {
  const { db, updateDB } = useDB();
  const [activeTab, setActiveTab] = useState("students");
  const [classFilter, setClassFilter] = useState("");
  const [resultFilter, setResultFilter] = useState("");

  // Modals
  const [studentModal, setStudentModal] = useState(false);
  const [teacherModal, setTeacherModal] = useState(false);
  const [subjectModal, setSubjectModal] = useState(false);
  const [editStudentModal, setEditStudentModal] = useState(null); // student object
  const [affectiveModal, setAffectiveModal] = useState(null);     // student object
  const [rolesModal, setRolesModal] = useState(false);

  // New item forms
  const [newStudent, setNewStudent] = useState({ name: "", class: "" });
  const [newTeacher, setNewTeacher] = useState({ name: "", subject: "", pin: "" });
  const [newSubject, setNewSubject] = useState("");

  // Edit student info form
  const [editInfo, setEditInfo] = useState({ admNo: "", sex: "", term: "" });

  // Affective draft
  const [affDraft, setAffDraft] = useState({});

  // Roles draft
  const [rolesDraft, setRolesDraft] = useState({ formMaster: "", houseMistress: "", principal: "" });

  const classes = getClasses(db.students);

  // ── Add / Delete helpers ────────────────────────────────────────────
  function addStudent() {
    const name = newStudent.name.trim();
    const cls  = newStudent.class.trim();
    if (!name) return toast("Student name is required.", "error");
    if (!cls)  return toast("Class is required.", "error");
    if (db.students.some((s) => s.name.toLowerCase() === name.toLowerCase()))
      return toast(`⚠️ Student "${name}" already exists!`, "error");
    updateDB((d) => { const id = Date.now().toString(); d.students.push({ id, name, class: cls }); d.scores[id] = {}; return d; });
    setNewStudent({ name: "", class: "" });
    setStudentModal(false);
    toast(`✅ Student "${name}" added.`);
  }

  function addTeacher() {
    const name = newTeacher.name.trim();
    const pin  = newTeacher.pin.trim();
    if (!name)               return toast("Teacher name is required.", "error");
    if (!newTeacher.subject) return toast("Please assign a subject.", "error");
    if (!pin || pin.length < 4) return toast("PIN must be at least 4 digits.", "error");
    if (!/^\d+$/.test(pin))    return toast("PIN must contain only numbers.", "error");
    if (db.teachers.some((t) => t.name.toLowerCase() === name.toLowerCase()))
      return toast(`⚠️ Teacher "${name}" already exists!`, "error");
    if (db.teachers.some((t) => t.pin === pin))
      return toast(`⚠️ PIN ${pin} is already in use.`, "error");
    updateDB((d) => { d.teachers.push({ id: Date.now().toString(), name, subject: newTeacher.subject, pin }); return d; });
    setNewTeacher({ name: "", subject: "", pin: "" });
    setTeacherModal(false);
    toast(`✅ Teacher "${name}" added.`);
  }

  function addSubject() {
    const name = newSubject.trim();
    if (!name) return toast("Subject name is required.", "error");
    if (db.subjects.some((s) => s.name.toLowerCase() === name.toLowerCase()))
      return toast(`⚠️ Subject "${name}" already exists!`, "error");
    updateDB((d) => { d.subjects.push({ id: Date.now().toString(), name }); return d; });
    setNewSubject(""); setSubjectModal(false);
    toast(`✅ Subject "${name}" added.`);
  }

  function deleteStudent(id) {
    if (!window.confirm("Delete this student and all their scores?")) return;
    updateDB((d) => { d.students = d.students.filter((s) => s.id !== id); delete d.scores[id]; return d; });
    toast("Student removed.", "info");
  }
  function deleteTeacher(id) {
    if (!window.confirm("Delete this teacher?")) return;
    updateDB((d) => { d.teachers = d.teachers.filter((t) => t.id !== id); return d; });
    toast("Teacher removed.", "info");
  }
  function deleteSubject(id) {
    if (!window.confirm("Delete this subject? All scores for it will be removed.")) return;
    updateDB((d) => { d.subjects = d.subjects.filter((s) => s.id !== id); Object.keys(d.scores).forEach((sid) => delete d.scores[sid][id]); return d; });
    toast("Subject removed.", "info");
  }
  function toggleLock() {
    updateDB((d) => { d.locked = !d.locked; return d; });
    toast(db.locked ? "🔓 Results unlocked!" : "🔒 Results locked!", db.locked ? "success" : "error");
  }

  // ── Edit student info ───────────────────────────────────────────────
  function openEditStudent(student) {
    const info = (db.studentInfo || {})[student.id] || {};
    setEditInfo({ admNo: info.admNo || "", sex: info.sex || "", term: info.term || "" });
    setEditStudentModal(student);
  }
  function saveStudentInfo() {
    updateDB((d) => {
      if (!d.studentInfo) d.studentInfo = {};
      d.studentInfo[editStudentModal.id] = { admNo: editInfo.admNo, sex: editInfo.sex, term: editInfo.term };
      return d;
    });
    setEditStudentModal(null);
    toast("✅ Student info saved.");
  }

  // ── Affective ratings ───────────────────────────────────────────────
  function openAffective(student) {
    const existing = (db.affective || {})[student.id] || {};
    setAffDraft({ ...existing });
    setAffectiveModal(student);
  }
  function saveAffective() {
    updateDB((d) => {
      if (!d.affective) d.affective = {};
      d.affective[affectiveModal.id] = { ...affDraft };
      return d;
    });
    setAffectiveModal(null);
    toast("✅ Ratings saved.");
  }

  // ── Roles ───────────────────────────────────────────────────────────
  function openRoles() {
    setRolesDraft({ ...db.roles });
    setRolesModal(true);
  }
  function saveRoles() {
    updateDB((d) => { d.roles = { ...rolesDraft }; return d; });
    setRolesModal(false);
    toast("✅ Role assignments saved.");
  }

  // ── Print ───────────────────────────────────────────────────────────
  function printResults() {
    if (!classes.length) return toast("No students to print.", "error");

    const classRankings = {};
    classes.forEach((cls) => {
      classRankings[cls] = rankStudents(db.students.filter((s) => s.class === cls), db.scores);
    });

    const css = `
      @page { size: A4 portrait; margin: 10mm; }
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body { font-family: Arial, sans-serif; font-size: 11px; color: #000; background: #fff; }
      .page { width: 100%; page-break-after: always; padding: 4px; }
      .page:last-child { page-break-after: avoid; }
      .school-header { display: flex; align-items: center; justify-content: center; gap: 14px; border-bottom: 3px double #000; padding-bottom: 6px; margin-bottom: 4px; }
      .school-logo { width: 58px; height: 58px; border: 2px solid #000; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 8px; text-align: center; font-weight: bold; flex-shrink: 0; }
      .school-name h1 { font-size: 17px; font-weight: 900; text-transform: uppercase; letter-spacing: 1px; line-height: 1.2; text-align: center; }
      .school-name .address { font-size: 10.5px; margin-top: 2px; text-align: center; }
      .report-title { text-align: center; font-size: 13px; font-weight: bold; text-decoration: underline; text-transform: uppercase; margin: 5px 0; letter-spacing: 0.5px; }
      .info-grid { display: grid; grid-template-columns: 2fr 1fr 1fr 1fr; border: 1px solid #000; }
      .info-row2 { display: grid; grid-template-columns: 1fr 1fr 1fr; border: 1px solid #000; border-top: none; }
      .info-cell { padding: 3px 6px; border-right: 1px solid #000; font-size: 10.5px; }
      .info-cell:last-child { border-right: none; }
      .info-line { display: inline-block; min-width: 60px; border-bottom: 1px solid #000; }
      .section-title { background: #000; color: #fff; text-align: center; font-weight: bold; font-size: 11px; padding: 3px; text-transform: uppercase; letter-spacing: 1px; margin-top: 6px; }
      .cognitive-table { width: 100%; border-collapse: collapse; font-size: 10px; }
      .cognitive-table th, .cognitive-table td { border: 1px solid #000; padding: 2px 4px; text-align: center; vertical-align: middle; }
      .cognitive-table .subject-col { text-align: left; }
      .cognitive-table thead th { background: #d0d0d0; font-weight: bold; font-size: 9.5px; }
      .cognitive-table tbody tr { height: 17px; }
      .cognitive-table .total-row td { font-weight: bold; background: #ebebeb; }
      .sig-img { height: 32px; max-width: 90px; object-fit: contain; display: block; margin: auto; }
      .bottom-section { display: flex; gap: 6px; margin-top: 6px; }
      .bottom-left { flex: 1.6; }
      .bottom-right { flex: 1; }
      .summary-line { display: flex; align-items: flex-end; gap: 4px; margin-bottom: 5px; font-size: 10.5px; }
      .summary-label { white-space: nowrap; font-weight: bold; }
      .summary-value { flex: 1; border-bottom: 1px solid #000; min-width: 60px; }
      .comment-block { margin-bottom: 6px; font-size: 10px; }
      .comment-label { font-weight: bold; }
      .comment-text { border-bottom: 1px solid #000; min-height: 14px; margin: 2px 0; font-size: 10px; }
      .comment-line { border-bottom: 1px solid #000; height: 14px; margin: 2px 0; }
      .sig-row { display: flex; justify-content: flex-end; align-items: flex-end; gap: 4px; margin-top: 2px; font-size: 9px; }
      .sig-line { border-bottom: 1px solid #000; width: 100px; }
      .affective-title { background: #000; color: #fff; text-align: center; font-weight: bold; font-size: 9px; padding: 2px; text-transform: uppercase; letter-spacing: 0.5px; }
      .affective-table { width: 100%; border-collapse: collapse; font-size: 9px; }
      .affective-table th, .affective-table td { border: 1px solid #000; padding: 2px 3px; text-align: center; }
      .affective-table .act-col { text-align: left; font-size: 9px; }
      .affective-table thead th { background: #d0d0d0; font-weight: bold; }
      .affective-table tbody tr { height: 14px; }
      .rating-key { font-size: 8px; margin-top: 3px; line-height: 1.5; }
      .promoted-row { margin-top: 8px; font-size: 10.5px; font-weight: bold; border-top: 1px solid #000; padding-top: 4px; }
      .principal-sig { text-align: right; margin-top: 6px; font-size: 10px; border-top: 1px solid #000; padding-top: 4px; }
    `;

    let pages = "";

    db.students.forEach((student) => {
      const cls = student.class;
      const ranked = classRankings[cls] || [];
      const studentRank = ranked.find((r) => r.id === student.id);
      const position = studentRank ? studentRank.pos : "—";
      const totalStudents = ranked.length;
      const info = (db.studentInfo || {})[student.id] || {};
      const staffC = (db.staffComments || {})[student.id] || {};
      const affData = (db.affective || {})[student.id] || {};

      let subjectRows = "";
      let grandTotal = 0;

      db.subjects.forEach((sub) => {
        const sc = (db.scores[student.id] || {})[sub.id] || {};
        const tc = (db.teacherComments?.[student.id] || {})[sub.id] || {};
        const t1   = sc.t1   !== undefined ? Number(sc.t1)   : "";
        const t2   = sc.t2   !== undefined ? Number(sc.t2)   : "";
        const exam = sc.exam !== undefined ? Number(sc.exam) : "";
        const total = (Number(t1) || 0) + (Number(t2) || 0) + (Number(exam) || 0);
        const hasScore = sc.t1 !== undefined;
        if (hasScore) grandTotal += total;
        const pct = hasScore ? total : "";
        const grade = hasScore ? getGrade(total).letter : "";
        const sigImg = tc.signature ? `<img src="${tc.signature}" class="sig-img" alt="sig"/>` : "";

        subjectRows += `<tr>
          <td class="subject-col">${sub.name}</td>
          <td>${t1 !== "" ? t1 : ""}</td>
          <td>${t2 !== "" ? t2 : ""}</td>
          <td>${exam !== "" ? exam : ""}</td>
          <td>${hasScore ? total : ""}</td>
          <td></td>
          <td>${grade}</td>
          <td style="font-size:9px;text-align:left">${tc.comment || ""}</td>
          <td>${sigImg}</td>
        </tr>`;
      });

      const scoredSubjects = db.subjects.filter((sub) => (db.scores[student.id] || {})[sub.id]?.t1 !== undefined).length;
      const maxPossible = scoredSubjects * 100;
      const avgPct = maxPossible > 0 ? ((grandTotal / maxPossible) * 100).toFixed(1) : "";

      const affRows = BEHAVIOUR_ROWS.map((b) => {
        const rating = affData[b] || "";
        const cells = GRADES_OPTS.map((g) =>
          `<td style="${rating === g ? "background:#000;color:#fff;font-weight:bold" : ""}">${rating === g ? g : ""}</td>`
        ).join("");
        return `<tr><td class="act-col">${b}</td>${cells}</tr>`;
      }).join("");

      pages += `<div class="page">
        <div class="school-header">
          <div class="school-logo">FUTURE<br/>PRIDE</div>
          <div class="school-name">
            <h1>Future Pride Model Secondary School</h1>
            <div class="address">B 21, Zaria Road, By Benin Street, Kaduna.</div>
          </div>
        </div>
        <div class="report-title">J.S.S Students Termly Report Sheet</div>

        <div class="info-grid">
          <div class="info-cell">Name: <span class="info-line">${student.name}</span></div>
          <div class="info-cell">Adm. No.: <span class="info-line">${info.admNo || ""}</span></div>
          <div class="info-cell">Class: <span class="info-line">${cls}</span></div>
          <div class="info-cell">Sex: <span class="info-line">${info.sex || ""}</span></div>
        </div>
        <div class="info-row2">
          <div class="info-cell">Form Position this Term: <strong>${position}</strong></div>
          <div class="info-cell">Out of: <strong>${totalStudents}</strong></div>
          <div class="info-cell">Term: <span class="info-line">${info.term || ""}</span></div>
        </div>

        <div class="section-title">Cognitive Domain</div>
        <table class="cognitive-table">
          <thead>
            <tr>
              <th rowspan="2" style="width:20%">SUBJECTS</th>
              <th>1st C.A.</th><th>2nd C.A.</th><th>EXAM MARKS</th>
              <th>TOTAL MARKS 100%</th><th style="width:5%">POS</th>
              <th>GRADE</th><th style="width:20%">TEACHER'S COMMENT</th>
              <th style="width:9%">TEACHER'S INITIALS</th>
            </tr>
          </thead>
          <tbody>
            ${subjectRows}
            <tr class="total-row">
              <td class="subject-col" style="text-align:left">TOTAL MARKS</td>
              <td></td><td></td><td></td>
              <td>${grandTotal || ""}</td>
              <td></td><td></td><td></td><td></td>
            </tr>
          </tbody>
        </table>

        <div class="bottom-section">
          <div class="bottom-left">
            <div class="summary-line">
              <span class="summary-label">Average Percentage:</span>
              <span class="summary-value">${avgPct ? avgPct + "%" : ""}</span>
            </div>
            <div class="comment-block">
              <div class="comment-label">Form master's Comment(s):</div>
              <div class="comment-text">${staffC.formMaster || ""}</div>
              <div class="comment-line"></div>
              <div class="sig-row">Signature: <span class="sig-line"></span></div>
            </div>
            <div class="comment-block">
              <div class="comment-label">House Mistress Comments (s):</div>
              <div class="comment-text">${staffC.houseMistress || ""}</div>
              <div class="comment-line"></div>
              <div class="sig-row">Signature: <span class="sig-line"></span></div>
            </div>
            <div class="comment-block">
              <div class="comment-label">Principal's Comment(s):</div>
              <div class="comment-text">${staffC.principal || ""}</div>
              <div class="comment-line"></div>
            </div>
            <div class="promoted-row">Promoted/Not Promoted: ___________________________</div>
          </div>
          <div class="bottom-right">
            <div class="affective-title">Affective &amp; Psychomotor Domains Ratings</div>
            <table class="affective-table">
              <thead>
                <tr>
                  <th class="act-col">BEHAVIOUR AND ACTIVITIES</th>
                  <th>A</th><th>B</th><th>C</th><th>D</th><th>E</th>
                </tr>
              </thead>
              <tbody>${affRows}</tbody>
            </table>
            <div class="rating-key">
              <b>KEY TO RATING:</b> A = Excellent &nbsp; B = Good &nbsp; C = Fair<br/>D = Poor &nbsp; E = V. Poor
            </div>
          </div>
        </div>
        <div class="principal-sig">________________________________<br/>Principal's Signature</div>
      </div>`;
    });

    const w = window.open("", "_blank");
    w.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"/><title>EduResult — Report Sheets</title><style>${css}</style></head><body>${pages}</body></html>`);
    w.document.close();
    setTimeout(() => w.print(), 600);
  }

  // ── Derived ─────────────────────────────────────────────────────────
  const filteredStudents = db.students.filter((s) => !classFilter || s.class === classFilter);
  const resultClasses = resultFilter ? [resultFilter] : classes;
  const roles = db.roles || { formMaster: "", houseMistress: "", principal: "" };
  const getTeacherName = (id) => db.teachers.find((t) => t.id === id)?.name || "— Not assigned —";

  return (
    <div className={styles.page}>
      {/* Page header */}
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Admin Dashboard</h1>
          <p className={styles.pageSub}>Manage students, teachers, subjects and result entry.</p>
        </div>
        <div className={styles.headerActions}>
          <Button variant="outline" onClick={openRoles}>👥 Assign Roles</Button>
          <Button variant={db.locked ? "emerald" : "red"} onClick={toggleLock}>
            {db.locked ? "🔓 Unlock Results" : "🔒 Lock Results"}
          </Button>
          <Button variant="gold" onClick={printResults}>🖨️ Print Results</Button>
        </div>
      </div>

      <StatsRow students={db.students.length} teachers={db.teachers.length} subjects={db.subjects.length} classes={classes.length} />

      <AdminTabs active={activeTab} onChange={setActiveTab} />

      {/* ── STUDENTS TAB ── */}
      {activeTab === "students" && (
        <div className="anim-fade-up">
          <Card>
            <div className={styles.cardTopRow}>
              <span className={styles.cardTitle}>🎓 Students</span>
              <div className={styles.cardActions}>
                <select className={styles.filterSelect} value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
                  <option value="">All Classes</option>
                  {classes.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <Button size="sm" onClick={() => setStudentModal(true)}>➕ Add Student</Button>
              </div>
            </div>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr><th>#</th><th>Student Name</th><th>Class</th><th>Adm No.</th><th>Sex</th><th>Term</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {!filteredStudents.length ? (
                    <tr><td colSpan={7} className={styles.emptyCell}>No students yet. Add one above.</td></tr>
                  ) : filteredStudents.map((s, i) => {
                    const info = (db.studentInfo || {})[s.id] || {};
                    return (
                      <tr key={s.id}>
                        <td>{i + 1}</td>
                        <td className={styles.bold}>{s.name}</td>
                        <td><span className={styles.classBadge}>{s.class}</span></td>
                        <td className={styles.muted}>{info.admNo || <em>—</em>}</td>
                        <td className={styles.muted}>{info.sex || <em>—</em>}</td>
                        <td className={styles.muted}>{info.term || <em>—</em>}</td>
                        <td className={styles.actionCell}>
                          <Button size="sm" variant="sky" onClick={() => openEditStudent(s)}>✏️ Edit Info</Button>
                          <Button size="sm" variant="teal" onClick={() => openAffective(s)}>📊 Affective</Button>
                          <Button size="sm" variant="red" onClick={() => deleteStudent(s.id)}>🗑</Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ── TEACHERS TAB ── */}
      {activeTab === "teachers" && (
        <div className="anim-fade-up">
          <Card>
            <div className={styles.cardTopRow}>
              <span className={styles.cardTitle}>👨‍🏫 Teachers</span>
              <Button size="sm" onClick={() => setTeacherModal(true)}>➕ Add Teacher</Button>
            </div>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead><tr><th>#</th><th>Teacher Name</th><th>Assigned Subject</th><th>Role</th><th>Login PIN</th><th>Actions</th></tr></thead>
                <tbody>
                  {!db.teachers.length ? (
                    <tr><td colSpan={6} className={styles.emptyCell}>No teachers yet.</td></tr>
                  ) : db.teachers.map((t, i) => {
                    const sub = db.subjects.find((s) => s.id === t.subject);
                    const teacherRoles = [];
                    if (roles.formMaster === t.id) teacherRoles.push("Form Master");
                    if (roles.houseMistress === t.id) teacherRoles.push("House Mistress");
                    if (roles.principal === t.id) teacherRoles.push("Principal");
                    return (
                      <tr key={t.id}>
                        <td>{i + 1}</td>
                        <td className={styles.bold}>{t.name}</td>
                        <td>{sub ? <span className={styles.subjectBadge}>{sub.name}</span> : <em className={styles.muted}>Unassigned</em>}</td>
                        <td>{teacherRoles.length ? teacherRoles.map((r) => <span key={r} className={styles.rolePill}>{r}</span>) : <em className={styles.muted}>—</em>}</td>
                        <td><code className={styles.pinCode}>{t.pin}</code></td>
                        <td><Button size="sm" variant="red" onClick={() => deleteTeacher(t.id)}>🗑 Remove</Button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ── SUBJECTS TAB ── */}
      {activeTab === "subjects" && (
        <div className="anim-fade-up">
          <Card>
            <div className={styles.cardTopRow}>
              <span className={styles.cardTitle}>📚 Subjects</span>
              <Button size="sm" onClick={() => setSubjectModal(true)}>➕ Add Subject</Button>
            </div>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead><tr><th>#</th><th>Subject Name</th><th>Assigned Teacher</th><th>Actions</th></tr></thead>
                <tbody>
                  {!db.subjects.length ? (
                    <tr><td colSpan={4} className={styles.emptyCell}>No subjects yet.</td></tr>
                  ) : db.subjects.map((s, i) => {
                    const teacher = db.teachers.find((t) => t.subject === s.id);
                    return (
                      <tr key={s.id}>
                        <td>{i + 1}</td>
                        <td className={styles.bold}>{s.name}</td>
                        <td>{teacher ? teacher.name : <em className={styles.muted}>No teacher</em>}</td>
                        <td><Button size="sm" variant="red" onClick={() => deleteSubject(s.id)}>🗑 Remove</Button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ── RESULTS TAB ── */}
      {activeTab === "results" && (
        <div className="anim-fade-up">
          <div className={styles.filterBar}>
            <label className={styles.filterLabel}>Filter by Class:</label>
            <select className={styles.filterSelect} value={resultFilter} onChange={(e) => setResultFilter(e.target.value)}>
              <option value="">All Classes</option>
              {classes.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          {!classes.length ? (
            <div className={styles.emptyState}><div className={styles.emptyIcon}>📊</div><p>No students added yet.</p></div>
          ) : resultClasses.map((cls) => (
            <ClassResultsTable key={cls} className={cls} students={db.students.filter((s) => s.class === cls)} subjects={db.subjects} scores={db.scores} />
          ))}
        </div>
      )}

      {/* ──────────────── MODALS ──────────────── */}

      {/* Add Student */}
      <Modal open={studentModal} onClose={() => setStudentModal(false)} title="Add New Student">
        <div className={styles.modalForm}>
          <Input label="Full Name" value={newStudent.name} onChange={(e) => setNewStudent((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Amara Johnson" />
          <Input label="Class" value={newStudent.class} onChange={(e) => setNewStudent((p) => ({ ...p, class: e.target.value }))} placeholder="e.g. JSS 1A" />
          <div className={styles.modalActions}>
            <Button variant="outline" onClick={() => setStudentModal(false)}>Cancel</Button>
            <Button onClick={addStudent}>Add Student</Button>
          </div>
        </div>
      </Modal>

      {/* Edit Student Info */}
      <Modal open={!!editStudentModal} onClose={() => setEditStudentModal(null)} title={`Edit Info — ${editStudentModal?.name || ""}`}>
        <div className={styles.modalForm}>
          <Input label="Admission Number" value={editInfo.admNo} onChange={(e) => setEditInfo((p) => ({ ...p, admNo: e.target.value }))} placeholder="e.g. FP/2024/001" />
          <SelectField label="Sex" value={editInfo.sex} onChange={(e) => setEditInfo((p) => ({ ...p, sex: e.target.value }))}>
            <option value="">— Select —</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </SelectField>
          <Input label="Term" value={editInfo.term} onChange={(e) => setEditInfo((p) => ({ ...p, term: e.target.value }))} placeholder="e.g. First Term 2024/2025" />
          <div className={styles.modalActions}>
            <Button variant="outline" onClick={() => setEditStudentModal(null)}>Cancel</Button>
            <Button variant="emerald" onClick={saveStudentInfo}>💾 Save Info</Button>
          </div>
        </div>
      </Modal>

      {/* Affective ratings */}
      <Modal open={!!affectiveModal} onClose={() => setAffectiveModal(null)} title={`Affective Ratings — ${affectiveModal?.name || ""}`}>
        <div className={styles.affGrid}>
          <div className={styles.affHeader}>
            <span className={styles.affBehCol}>Behaviour</span>
            {GRADES_OPTS.map((g) => <span key={g} className={styles.affGradeHead}>{g}</span>)}
          </div>
          {BEHAVIOUR_ROWS.map((b) => (
            <div key={b} className={styles.affRow}>
              <span className={styles.affBehCol}>{b}</span>
              {GRADES_OPTS.map((g) => (
                <button
                  key={g}
                  className={[styles.affGradeBtn, affDraft[b] === g ? styles.affGradeSelected : ""].join(" ")}
                  onClick={() => setAffDraft((p) => ({ ...p, [b]: p[b] === g ? "" : g }))}
                >{g}</button>
              ))}
            </div>
          ))}
        </div>
        <div className={styles.affKey}>A = Excellent · B = Good · C = Fair · D = Poor · E = V.Poor</div>
        <div className={styles.modalActions} style={{ marginTop: 16 }}>
          <Button variant="outline" onClick={() => setAffectiveModal(null)}>Cancel</Button>
          <Button variant="emerald" onClick={saveAffective}>💾 Save Ratings</Button>
        </div>
      </Modal>

      {/* Roles assignment */}
      <Modal open={rolesModal} onClose={() => setRolesModal(false)} title="Assign Staff Roles">
        <p className={styles.pinHint} style={{ marginBottom: 16 }}>
          The assigned teacher will be able to edit that comment section in the Teacher Portal.
        </p>
        <div className={styles.modalForm}>
          {[
            { key: "formMaster", label: "Form Master" },
            { key: "houseMistress", label: "House Mistress" },
            { key: "principal", label: "Principal" },
          ].map(({ key, label }) => (
            <SelectField key={key} label={label} value={rolesDraft[key] || ""} onChange={(e) => setRolesDraft((p) => ({ ...p, [key]: e.target.value }))}>
              <option value="">— Not assigned —</option>
              {db.teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </SelectField>
          ))}
          <p className={styles.pinHint}>
            Currently: Form Master = {getTeacherName(roles.formMaster)} · 
            House Mistress = {getTeacherName(roles.houseMistress)} · 
            Principal = {getTeacherName(roles.principal)}
          </p>
          <div className={styles.modalActions}>
            <Button variant="outline" onClick={() => setRolesModal(false)}>Cancel</Button>
            <Button variant="emerald" onClick={saveRoles}>💾 Save Roles</Button>
          </div>
        </div>
      </Modal>

      {/* Add Teacher */}
      <Modal open={teacherModal} onClose={() => setTeacherModal(false)} title="Add New Teacher">
        <div className={styles.modalForm}>
          <Input label="Teacher Name" value={newTeacher.name} onChange={(e) => setNewTeacher((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Mr. Emeka Obi" />
          <SelectField label="Assigned Subject" value={newTeacher.subject} onChange={(e) => setNewTeacher((p) => ({ ...p, subject: e.target.value }))}>
            <option value="">— Select Subject —</option>
            {db.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </SelectField>
          <Input label="Login PIN (4–6 digits)" value={newTeacher.pin} onChange={(e) => setNewTeacher((p) => ({ ...p, pin: e.target.value }))} placeholder="e.g. 1234" maxLength={6} />
          <p className={styles.pinHint}>Teachers use this PIN to sign into the Teacher Portal.</p>
          <div className={styles.modalActions}>
            <Button variant="outline" onClick={() => setTeacherModal(false)}>Cancel</Button>
            <Button onClick={addTeacher}>Add Teacher</Button>
          </div>
        </div>
      </Modal>

      {/* Add Subject */}
      <Modal open={subjectModal} onClose={() => setSubjectModal(false)} title="Add New Subject">
        <div className={styles.modalForm}>
          <Input label="Subject Name" value={newSubject} onChange={(e) => setNewSubject(e.target.value)} placeholder="e.g. Mathematics" />
          <div className={styles.modalActions}>
            <Button variant="outline" onClick={() => setSubjectModal(false)}>Cancel</Button>
            <Button onClick={addSubject}>Add Subject</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
