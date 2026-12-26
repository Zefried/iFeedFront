import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  ChevronLeft,
  ChevronRight,
  FolderPlus,
  GraduationCap,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import api from "../../../api/axios";
import "./StudyAdminScreen.css";

interface StudyProblem {
  id: string;
  skillId: string;
  question: string;
  answer: string | null;
  difficulty: "easy" | "medium" | "hard" | string;
}

interface StudySkill {
  id: string;
  topicId: string;
  title: string;
  notes: string;
  problems: StudyProblem[];
}

interface StudyTopic {
  id: string;
  chapterId: string;
  title: string;
  description: string | null;
  skills: StudySkill[];
}

interface StudyChapter {
  id: string;
  subjectId: string | null;
  title: string;
  description: string | null;
  topics: StudyTopic[];
}

interface StudySubject {
  id: string;
  title: string;
  description: string | null;
  chapters: StudyChapter[];
}

type AppMode = "home" | "study" | "manage";

export const StudyAdminScreen: React.FC = () => {
  const [subjects, setSubjects] = useState<StudySubject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [mode, setMode] = useState<AppMode>("home");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [openAnswers, setOpenAnswers] = useState<Record<string, boolean>>({});

  // Create forms
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");

  // Skill notes editor
  const [notesDraft, setNotesDraft] = useState("");
  const [skillSavedMsg, setSkillSavedMsg] = useState("");

  // Problem form
  const [probQuestion, setProbQuestion] = useState("");
  const [probAnswer, setProbAnswer] = useState("");
  const [probDifficulty, setProbDifficulty] = useState<"easy" | "medium" | "hard">("medium");

  const loadSubjects = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get<{
        success: boolean;
        data?: { subjects?: StudySubject[] };
      }>("/v1/study/subjects");
      setSubjects(Array.isArray(data?.data?.subjects) ? data.data!.subjects! : []);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load study material.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSubjects();
  }, [loadSubjects]);

  const activeSubject = subjects.find((s) => s.id === selectedSubjectId) || null;
  const activeChapter = activeSubject?.chapters.find((c) => c.id === selectedChapterId) || null;
  const activeTopic = activeChapter?.topics.find((t) => t.id === selectedTopicId) || null;
  const activeSkill = activeTopic?.skills.find((s) => s.id === selectedSkillId) || null;
  const activeSkillIdx = activeTopic
    ? activeTopic.skills.findIndex((s) => s.id === selectedSkillId)
    : -1;

  useEffect(() => {
    setNotesDraft(activeSkill?.notes || "");
    setSkillSavedMsg("");
  }, [activeSkill?.id, activeSkill?.notes]);

  const resetSelection = () => {
    setSelectedSubjectId(null);
    setSelectedChapterId(null);
    setSelectedTopicId(null);
    setSelectedSkillId(null);
    setNewTitle("");
    setNewDesc("");
  };

  const handleBack = () => {
    if (selectedSkillId) return setSelectedSkillId(null);
    if (selectedTopicId) return setSelectedTopicId(null);
    if (selectedChapterId) return setSelectedChapterId(null);
    if (selectedSubjectId) return setSelectedSubjectId(null);
    setMode("home");
  };

  const handleCreate = async (
    e: React.FormEvent,
    endpoint: string,
    payload: Record<string, unknown>
  ) => {
    e.preventDefault();
    if (!newTitle.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      await api.post(endpoint, payload);
      setNewTitle("");
      setNewDesc("");
      await loadSubjects();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to save item.");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (endpoint: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await api.delete(endpoint);
      await loadSubjects();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to delete item.");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!activeSkill || busy) return;
    setBusy(true);
    setSkillSavedMsg("");
    try {
      await api.put(`/v1/study/skills/${encodeURIComponent(activeSkill.id)}`, {
        notes: notesDraft,
      });
      setSkillSavedMsg("Saved");
      await loadSubjects();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to save notes.");
    } finally {
      setBusy(false);
    }
  };

  const handleAddProblem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSkill || !probQuestion.trim() || busy) return;
    setBusy(true);
    try {
      await api.post("/v1/study/problems", {
        skillId: activeSkill.id,
        question: probQuestion.trim(),
        answer: probAnswer.trim() || undefined,
        difficulty: probDifficulty,
        orderIndex: activeSkill.problems.length,
      });
      setProbQuestion("");
      setProbAnswer("");
      await loadSubjects();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to add problem.");
    } finally {
      setBusy(false);
    }
  };

  const isManage = mode === "manage";
  const headerTitle =
    mode === "home"
      ? "Study"
      : activeSkill
        ? activeSkill.title
        : activeTopic
          ? activeTopic.title
          : activeChapter
            ? activeChapter.title
            : activeSubject
              ? activeSubject.title
              : isManage
                ? "Add Material"
                : "Subjects";

  return (
    <section className="sa-screen">
      <div className="sa-header">
        <div className="sa-header-left">
          {mode !== "home" && (
            <button type="button" className="sa-back-btn" onClick={handleBack} aria-label="Back">
              <ChevronLeft size={18} />
            </button>
          )}
          <div className="sa-title-block">
            <span className="sa-kicker">
              {mode === "home"
                ? "ADMIN STUDY HUB"
                : isManage
                  ? "ADD MATERIAL"
                  : "STUDY MODE"}
            </span>
            <h1 className="sa-title">{headerTitle}</h1>
          </div>
        </div>

        {mode !== "home" && (
          <div className="sa-header-actions">
            <button
              type="button"
              className="sa-switch-btn"
              onClick={() => {
                resetSelection();
                setMode("home");
              }}
            >
              Main Menu
            </button>
            <button
              type="button"
              className="sa-switch-btn is-accent"
              onClick={() => setMode(isManage ? "study" : "manage")}
            >
              {isManage ? "Study" : "Manage"}
            </button>
          </div>
        )}
      </div>

      {/* Crisp Breadcrumb Path */}
      {mode !== "home" && activeSubject && (
        <div className="sa-breadcrumbs">
          <button
            type="button"
            onClick={() => {
              setSelectedChapterId(null);
              setSelectedTopicId(null);
              setSelectedSkillId(null);
            }}
          >
            {activeSubject.title}
          </button>
          {activeChapter && (
            <>
              <span>›</span>
              <button
                type="button"
                onClick={() => {
                  setSelectedTopicId(null);
                  setSelectedSkillId(null);
                }}
              >
                {activeChapter.title}
              </button>
            </>
          )}
          {activeTopic && (
            <>
              <span>›</span>
              <button type="button" onClick={() => setSelectedSkillId(null)}>
                {activeTopic.title}
              </button>
            </>
          )}
        </div>
      )}

      {error && <p className="sa-error">{error}</p>}

      {loading ? (
        <div className="sa-card">
          <p className="sa-muted">Loading your study space...</p>
        </div>
      ) : mode === "home" ? (
        /* LANDING: Choose Study or Add Material */
        <div className="sa-landing-grid">
          <button
            type="button"
            className="sa-landing-card is-study"
            onClick={() => {
              resetSelection();
              setMode("study");
            }}
          >
            <span className="sa-landing-icon">
              <BookOpenCheck size={26} />
            </span>
            <h2 className="sa-landing-title">Start Studying</h2>
            <p className="sa-landing-copy">
              Distraction-free notes &amp; practice problems across {subjects.length} subject
              {subjects.length === 1 ? "" : "s"}.
            </p>
            <span className="sa-landing-cta">
              Open Subjects <ArrowRight size={15} />
            </span>
          </button>

          <button
            type="button"
            className="sa-landing-card is-manage"
            onClick={() => {
              resetSelection();
              setMode("manage");
            }}
          >
            <span className="sa-landing-icon">
              <FolderPlus size={26} />
            </span>
            <h2 className="sa-landing-title">Add Material</h2>
            <p className="sa-landing-copy">
              Create &amp; organize Subjects, Chapters, Topics, Skills, Notes, and Practice
              Problems.
            </p>
            <span className="sa-landing-cta">
              Manage Content <ArrowRight size={15} />
            </span>
          </button>
        </div>
      ) : activeSkill ? (
        /* LEVEL 5: SKILL — STUDY VIEW vs MANAGE EDIT */
        !isManage ? (
          <div className="sa-stack">
            <article className="sa-card sa-study-surface">
              <h2 className="sa-section-title">Notes</h2>
              {activeSkill.notes.trim() ? (
                <div className="sa-notes-view">
                  {activeSkill.notes.split(/\n{2,}/).map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>
              ) : (
                <p className="sa-muted">No notes added yet for this skill.</p>
              )}
            </article>

            <article className="sa-card sa-study-surface">
              <h2 className="sa-section-title">
                Practice Problems ({activeSkill.problems.length})
              </h2>
              {activeSkill.problems.length === 0 ? (
                <p className="sa-muted">No practice problems yet.</p>
              ) : (
                <div className="sa-problem-list">
                  {activeSkill.problems.map((p, idx) => {
                    const show = Boolean(openAnswers[p.id]);
                    return (
                      <div key={p.id} className="sa-problem-card">
                        <div className="sa-problem-head">
                          <span className="sa-prob-num">Problem {idx + 1}</span>
                          <span className={`sa-diff-pill is-${p.difficulty}`}>
                            {p.difficulty}
                          </span>
                        </div>
                        <p className="sa-prob-q">{p.question}</p>
                        {p.answer && (
                          <>
                            <button
                              type="button"
                              className="sa-ans-toggle"
                              onClick={() =>
                                setOpenAnswers((cur) => ({ ...cur, [p.id]: !show }))
                              }
                            >
                              {show ? "Hide Answer" : "Show Answer"}
                            </button>
                            {show && <div className="sa-prob-a">{p.answer}</div>}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </article>

            {/* Smooth Prev / Next Skill Navigation */}
            {activeTopic && activeTopic.skills.length > 1 && (
              <div className="sa-pager">
                <button
                  type="button"
                  className="sa-pager-btn"
                  disabled={activeSkillIdx <= 0}
                  onClick={() =>
                    setSelectedSkillId(activeTopic.skills[activeSkillIdx - 1]?.id || null)
                  }
                >
                  <ArrowLeft size={14} />
                  <span>Previous Skill</span>
                </button>
                <button
                  type="button"
                  className="sa-pager-btn is-next"
                  disabled={activeSkillIdx >= activeTopic.skills.length - 1}
                  onClick={() =>
                    setSelectedSkillId(activeTopic.skills[activeSkillIdx + 1]?.id || null)
                  }
                >
                  <span>Next Skill</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="sa-stack">
            <div className="sa-card">
              <div className="sa-row-between">
                <h2 className="sa-section-title">Text Notes</h2>
                {skillSavedMsg && <span className="sa-saved-msg">{skillSavedMsg}</span>}
              </div>
              <textarea
                className="sa-textarea"
                rows={8}
                placeholder="Write clear, structured study notes (blank lines separate paragraphs)..."
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
              />
              <button
                type="button"
                className="sa-primary-btn"
                disabled={busy}
                onClick={() => void handleSaveNotes()}
              >
                <Save size={15} />
                <span>{busy ? "Saving..." : "Save Notes"}</span>
              </button>
            </div>

            <form className="sa-card" onSubmit={(e) => void handleAddProblem(e)}>
              <h2 className="sa-section-title">Add Practice Problem</h2>
              <textarea
                className="sa-textarea"
                rows={3}
                placeholder="Problem / Question"
                value={probQuestion}
                onChange={(e) => setProbQuestion(e.target.value)}
                required
              />
              <textarea
                className="sa-textarea"
                rows={2}
                placeholder="Answer / Solution (optional)"
                value={probAnswer}
                onChange={(e) => setProbAnswer(e.target.value)}
              />
              <select
                className="sa-input"
                value={probDifficulty}
                onChange={(e) =>
                  setProbDifficulty(e.target.value as "easy" | "medium" | "hard")
                }
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
              <button type="submit" className="sa-primary-btn" disabled={busy}>
                <Plus size={15} />
                <span>Add Problem</span>
              </button>
            </form>

            {activeSkill.problems.length > 0 && (
              <div className="sa-card">
                <h2 className="sa-section-title">
                  Existing Problems ({activeSkill.problems.length})
                </h2>
                <div className="sa-problem-list">
                  {activeSkill.problems.map((p, idx) => (
                    <div key={p.id} className="sa-list-item">
                      <div className="sa-list-body">
                        <span className="sa-item-meta">
                          Q{idx + 1} · {p.difficulty}
                        </span>
                        <span className="sa-item-title">{p.question}</span>
                      </div>
                      <button
                        type="button"
                        className="sa-del-btn"
                        aria-label="Delete problem"
                        onClick={() =>
                          void handleDelete(`/v1/study/problems/${encodeURIComponent(p.id)}`)
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )
      ) : activeTopic ? (
        /* LEVEL 4: SKILLS */
        <div className="sa-stack">
          {isManage && (
            <form
              className="sa-card"
              onSubmit={(e) =>
                void handleCreate(e, "/v1/study/skills", {
                  topicId: activeTopic.id,
                  title: newTitle.trim(),
                  notes: "",
                  orderIndex: activeTopic.skills.length,
                })
              }
            >
              <h2 className="sa-section-title">Add Skill</h2>
              <input
                className="sa-input"
                placeholder="Skill title (e.g. Binary Search)"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
              />
              <button type="submit" className="sa-primary-btn" disabled={busy}>
                <Plus size={15} />
                <span>Add Skill</span>
              </button>
            </form>
          )}

          <div className="sa-list">
            {activeTopic.skills.length === 0 ? (
              <div className="sa-card">
                <p className="sa-muted">No skills in this topic yet.</p>
              </div>
            ) : (
              activeTopic.skills.map((skill) => (
                <div key={skill.id} className="sa-list-item">
                  <button
                    type="button"
                    className="sa-list-open"
                    onClick={() => setSelectedSkillId(skill.id)}
                  >
                    <span className="sa-item-title">{skill.title}</span>
                    <span className="sa-item-meta">
                      {skill.notes.trim() ? "Notes ready" : "No notes"} · {skill.problems.length}{" "}
                      problem{skill.problems.length === 1 ? "" : "s"}
                    </span>
                  </button>
                  {isManage && (
                    <button
                      type="button"
                      className="sa-del-btn"
                      aria-label="Delete skill"
                      onClick={() =>
                        void handleDelete(`/v1/study/skills/${encodeURIComponent(skill.id)}`)
                      }
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                  <ChevronRight size={16} className="sa-chevron" />
                </div>
              ))
            )}
          </div>
        </div>
      ) : activeChapter ? (
        /* LEVEL 3: TOPICS */
        <div className="sa-stack">
          {isManage && (
            <form
              className="sa-card"
              onSubmit={(e) =>
                void handleCreate(e, "/v1/study/topics", {
                  chapterId: activeChapter.id,
                  title: newTitle.trim(),
                  description: newDesc.trim() || undefined,
                  orderIndex: activeChapter.topics.length,
                })
              }
            >
              <h2 className="sa-section-title">Add Topic</h2>
              <input
                className="sa-input"
                placeholder="Topic title"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
              />
              <input
                className="sa-input"
                placeholder="Short description (optional)"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
              />
              <button type="submit" className="sa-primary-btn" disabled={busy}>
                <Plus size={15} />
                <span>Add Topic</span>
              </button>
            </form>
          )}

          <div className="sa-list">
            {activeChapter.topics.length === 0 ? (
              <div className="sa-card">
                <p className="sa-muted">No topics in this chapter yet.</p>
              </div>
            ) : (
              activeChapter.topics.map((topic) => (
                <div key={topic.id} className="sa-list-item">
                  <button
                    type="button"
                    className="sa-list-open"
                    onClick={() => setSelectedTopicId(topic.id)}
                  >
                    <span className="sa-item-title">{topic.title}</span>
                    <span className="sa-item-meta">
                      {topic.skills.length} skill{topic.skills.length === 1 ? "" : "s"}
                    </span>
                  </button>
                  {isManage && (
                    <button
                      type="button"
                      className="sa-del-btn"
                      aria-label="Delete topic"
                      onClick={() =>
                        void handleDelete(`/v1/study/topics/${encodeURIComponent(topic.id)}`)
                      }
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                  <ChevronRight size={16} className="sa-chevron" />
                </div>
              ))
            )}
          </div>
        </div>
      ) : activeSubject ? (
        /* LEVEL 2: CHAPTERS */
        <div className="sa-stack">
          {isManage && (
            <form
              className="sa-card"
              onSubmit={(e) =>
                void handleCreate(e, "/v1/study/chapters", {
                  subjectId: activeSubject.id,
                  title: newTitle.trim(),
                  description: newDesc.trim() || undefined,
                  orderIndex: activeSubject.chapters.length,
                })
              }
            >
              <h2 className="sa-section-title">Add Chapter</h2>
              <input
                className="sa-input"
                placeholder="Chapter title"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
              />
              <input
                className="sa-input"
                placeholder="Short description (optional)"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
              />
              <button type="submit" className="sa-primary-btn" disabled={busy}>
                <Plus size={15} />
                <span>Add Chapter</span>
              </button>
            </form>
          )}

          <div className="sa-list">
            {activeSubject.chapters.length === 0 ? (
              <div className="sa-card">
                <p className="sa-muted">No chapters in this subject yet.</p>
              </div>
            ) : (
              activeSubject.chapters.map((chapter) => (
                <div key={chapter.id} className="sa-list-item">
                  <button
                    type="button"
                    className="sa-list-open"
                    onClick={() => setSelectedChapterId(chapter.id)}
                  >
                    <span className="sa-item-title">{chapter.title}</span>
                    <span className="sa-item-meta">
                      {chapter.topics.length} topic{chapter.topics.length === 1 ? "" : "s"}
                    </span>
                  </button>
                  {isManage && (
                    <button
                      type="button"
                      className="sa-del-btn"
                      aria-label="Delete chapter"
                      onClick={() =>
                        void handleDelete(`/v1/study/chapters/${encodeURIComponent(chapter.id)}`)
                      }
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                  <ChevronRight size={16} className="sa-chevron" />
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        /* LEVEL 1: SUBJECTS */
        <div className="sa-stack">
          {isManage && (
            <form
              className="sa-card"
              onSubmit={(e) =>
                void handleCreate(e, "/v1/study/subjects", {
                  title: newTitle.trim(),
                  description: newDesc.trim() || undefined,
                  orderIndex: subjects.length,
                })
              }
            >
              <h2 className="sa-section-title">Add Subject</h2>
              <input
                className="sa-input"
                placeholder="Subject name (e.g. DSA, System Design, Fiqh)"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
              />
              <input
                className="sa-input"
                placeholder="Short description (optional)"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
              />
              <button type="submit" className="sa-primary-btn" disabled={busy}>
                <Plus size={15} />
                <span>Add Subject</span>
              </button>
            </form>
          )}

          <div className="sa-list">
            {subjects.length === 0 ? (
              <div className="sa-card sa-empty-study">
                <GraduationCap size={26} className="sa-empty-icon" />
                <p className="sa-muted">
                  No subjects yet. Tap <strong>Manage</strong> to add your first subject.
                </p>
              </div>
            ) : (
              subjects.map((subject) => (
                <div key={subject.id} className="sa-list-item">
                  <button
                    type="button"
                    className="sa-list-open"
                    onClick={() => setSelectedSubjectId(subject.id)}
                  >
                    <span className="sa-item-title">{subject.title}</span>
                    <span className="sa-item-meta">
                      {subject.chapters.length} chapter{subject.chapters.length === 1 ? "" : "s"}
                    </span>
                  </button>
                  {isManage && (
                    <button
                      type="button"
                      className="sa-del-btn"
                      aria-label="Delete subject"
                      onClick={() =>
                        void handleDelete(`/v1/study/subjects/${encodeURIComponent(subject.id)}`)
                      }
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                  <ChevronRight size={16} className="sa-chevron" />
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default StudyAdminScreen;
