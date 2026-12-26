import React, { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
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
  title: string;
  description: string | null;
  topics: StudyTopic[];
}

export const StudyAdminScreen: React.FC = () => {
  const [chapters, setChapters] = useState<StudyChapter[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [skillMode, setSkillMode] = useState<"view" | "edit">("view");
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

  const loadChapters = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get<{
        success: boolean;
        data?: { chapters?: StudyChapter[] };
      }>("/v1/study/chapters");
      setChapters(Array.isArray(data?.data?.chapters) ? data.data!.chapters! : []);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to load study data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadChapters();
  }, [loadChapters]);

  const activeChapter = chapters.find((c) => c.id === selectedChapterId) || null;
  const activeTopic = activeChapter?.topics.find((t) => t.id === selectedTopicId) || null;
  const activeSkill = activeTopic?.skills.find((s) => s.id === selectedSkillId) || null;

  useEffect(() => {
    setNotesDraft(activeSkill?.notes || "");
    setSkillSavedMsg("");
  }, [activeSkill?.id, activeSkill?.notes]);

  const handleBack = () => {
    if (selectedSkillId) {
      setSelectedSkillId(null);
      setSkillMode("view");
      return;
    }
    if (selectedTopicId) {
      setSelectedTopicId(null);
      return;
    }
    if (selectedChapterId) {
      setSelectedChapterId(null);
    }
  };

  const handleAddChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || busy) return;
    setBusy(true);
    try {
      await api.post("/v1/study/chapters", {
        title: newTitle.trim(),
        description: newDesc.trim() || undefined,
        orderIndex: chapters.length,
      });
      setNewTitle("");
      setNewDesc("");
      await loadChapters();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to add chapter.");
    } finally {
      setBusy(false);
    }
  };

  const handleAddTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChapter || !newTitle.trim() || busy) return;
    setBusy(true);
    try {
      await api.post("/v1/study/topics", {
        chapterId: activeChapter.id,
        title: newTitle.trim(),
        description: newDesc.trim() || undefined,
        orderIndex: activeChapter.topics.length,
      });
      setNewTitle("");
      setNewDesc("");
      await loadChapters();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to add topic.");
    } finally {
      setBusy(false);
    }
  };

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTopic || !newTitle.trim() || busy) return;
    setBusy(true);
    try {
      await api.post("/v1/study/skills", {
        topicId: activeTopic.id,
        title: newTitle.trim(),
        notes: "",
        orderIndex: activeTopic.skills.length,
      });
      setNewTitle("");
      await loadChapters();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to add skill.");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (endpoint: string, reset?: () => void) => {
    if (busy) return;
    setBusy(true);
    try {
      await api.delete(endpoint);
      reset?.();
      await loadChapters();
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
      setSkillSavedMsg("Notes saved");
      await loadChapters();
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
      await loadChapters();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to add problem.");
    } finally {
      setBusy(false);
    }
  };

  const headerTitle = activeSkill
    ? activeSkill.title
    : activeTopic
      ? activeTopic.title
      : activeChapter
        ? activeChapter.title
        : "Study Admin";

  return (
    <section className="sa-screen">
      <div className="sa-header">
        <div className="sa-header-left">
          {(activeChapter || activeTopic || activeSkill) && (
            <button type="button" className="sa-back-btn" onClick={handleBack} aria-label="Back">
              <ChevronLeft size={18} />
            </button>
          )}
          <div>
            <span className="sa-kicker">ADMIN ONLY</span>
            <h1 className="sa-title">{headerTitle}</h1>
          </div>
        </div>

        {activeSkill && (
          <div className="sa-mode-toggle">
            <button
              type="button"
              className={`sa-mode-btn ${skillMode === "view" ? "is-active" : ""}`}
              onClick={() => setSkillMode("view")}
            >
              <Eye size={14} />
              <span>View</span>
            </button>
            <button
              type="button"
              className={`sa-mode-btn ${skillMode === "edit" ? "is-active" : ""}`}
              onClick={() => setSkillMode("edit")}
            >
              <Pencil size={14} />
              <span>Edit</span>
            </button>
          </div>
        )}
      </div>

      {error && <p className="sa-error">{error}</p>}

      {loading ? (
        <div className="sa-card">
          <p className="sa-muted">Loading...</p>
        </div>
      ) : activeSkill ? (
        /* LEVEL 4: SKILL NOTES + PRACTICE PROBLEMS */
        skillMode === "view" ? (
          <div className="sa-stack">
            <article className="sa-card">
              <h2 className="sa-section-title">Notes</h2>
              {activeSkill.notes.trim() ? (
                <div className="sa-notes-view">
                  {activeSkill.notes.split(/\n{2,}/).map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>
              ) : (
                <p className="sa-muted">No notes yet. Switch to Edit to add notes.</p>
              )}
            </article>

            <article className="sa-card">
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
                          <span className="sa-prob-num">Q{idx + 1}</span>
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
                rows={7}
                placeholder="Write clear study notes here (use blank lines between paragraphs)..."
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
                <h2 className="sa-section-title">Existing Problems</h2>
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
        /* LEVEL 3: SKILLS */
        <div className="sa-stack">
          <form className="sa-card" onSubmit={(e) => void handleAddSkill(e)}>
            <h2 className="sa-section-title">Add Skill</h2>
            <input
              className="sa-input"
              placeholder="Skill title (e.g. Recursion Basics)"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              required
            />
            <button type="submit" className="sa-primary-btn" disabled={busy}>
              <Plus size={15} />
              <span>Add Skill</span>
            </button>
          </form>

          <div className="sa-list">
            {activeTopic.skills.length === 0 ? (
              <div className="sa-card"><p className="sa-muted">No skills yet.</p></div>
            ) : (
              activeTopic.skills.map((skill) => (
                <div key={skill.id} className="sa-list-item">
                  <button
                    type="button"
                    className="sa-list-open"
                    onClick={() => {
                      setSelectedSkillId(skill.id);
                      setSkillMode("view");
                    }}
                  >
                    <span className="sa-item-title">{skill.title}</span>
                    <span className="sa-item-meta">
                      {skill.problems.length} problem{skill.problems.length === 1 ? "" : "s"}
                    </span>
                  </button>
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
                  <ChevronRight size={16} className="sa-chevron" />
                </div>
              ))
            )}
          </div>
        </div>
      ) : activeChapter ? (
        /* LEVEL 2: TOPICS */
        <div className="sa-stack">
          <form className="sa-card" onSubmit={(e) => void handleAddTopic(e)}>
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

          <div className="sa-list">
            {activeChapter.topics.length === 0 ? (
              <div className="sa-card"><p className="sa-muted">No topics yet.</p></div>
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
                  <ChevronRight size={16} className="sa-chevron" />
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        /* LEVEL 1: CHAPTERS */
        <div className="sa-stack">
          <form className="sa-card" onSubmit={(e) => void handleAddChapter(e)}>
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

          <div className="sa-list">
            {chapters.length === 0 ? (
              <div className="sa-card"><p className="sa-muted">No chapters yet.</p></div>
            ) : (
              chapters.map((chapter) => (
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
