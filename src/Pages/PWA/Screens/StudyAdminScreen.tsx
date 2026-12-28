import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FolderPlus,
  GraduationCap,
  Home,
  ImagePlus,
  Layers,
  Plus,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import api from "../../../api/axios";
import { useModalHistory } from "../hooks/useModalHistory";
import { moveToRecycleBin, type RecycleItemType } from "../hooks/useStudyRecycleBin";
import { RichStudyText } from "../Components/RichStudyText";
import { SkillImageDeck, type SkillImageItem } from "../Components/SkillImageDeck";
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
  chapterId: string | null;
  title: string;
  notes: string;
  images?: SkillImageItem[] | null;
  problems: StudyProblem[];
}

interface StudyChapter {
  id: string;
  subjectId: string | null;
  title: string;
  description: string | null;
  skills: StudySkill[];
}

interface StudySubject {
  id: string;
  title: string;
  description: string | null;
  chapters: StudyChapter[];
}

type AppMode = "home" | "study" | "manage" | "skills";

const SKILLS_PAGE_SIZE = 15;

function compressImageFile(file: File, maxDim = 1100): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image"));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas unavailable"));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const StudyAdminScreen: React.FC = () => {
  const [subjects, setSubjects] = useState<StudySubject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [mode, setMode] = useState<AppMode>("home");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [returnToSkills, setReturnToSkills] = useState(false);
  const [filterSubjectId, setFilterSubjectId] = useState<string>("__default__");
  const [filterChapterId, setFilterChapterId] = useState<string>("all");
  const [skillQuery, setSkillQuery] = useState("");
  const [visibleSkillCount, setVisibleSkillCount] = useState(SKILLS_PAGE_SIZE);
  const skillSentinelRef = useRef<HTMLDivElement | null>(null);
  const [openAnswers, setOpenAnswers] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === id ? null : cur));
      }, 1500);
    } catch {
      // Ignore clipboard errors
    }
  };

  // Create forms
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");

  // Skill notes editor
  const [notesDraft, setNotesDraft] = useState("");
  const [skillSavedMsg, setSkillSavedMsg] = useState("");
  const [imgUrlInput, setImgUrlInput] = useState("");
  const [imgCaptionInput, setImgCaptionInput] = useState("");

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
  const activeSkill = activeChapter?.skills.find((s) => s.id === selectedSkillId) || null;
  const activeSkillIdx = activeChapter
    ? activeChapter.skills.findIndex((s) => s.id === selectedSkillId)
    : -1;

  useEffect(() => {
    setNotesDraft(activeSkill?.notes || "");
    setSkillSavedMsg("");
  }, [activeSkill?.id, activeSkill?.notes]);

  // Resolve default Subject filter ("Math" if present, else "all")
  const resolvedFilterSubjectId = useMemo(() => {
    if (filterSubjectId !== "__default__") return filterSubjectId;
    const mathSub = subjects.find((s) => s.title.trim().toLowerCase().includes("math"));
    return mathSub ? mathSub.id : "all";
  }, [filterSubjectId, subjects]);

  const filterChapters = useMemo(() => {
    if (resolvedFilterSubjectId === "all") {
      return subjects.flatMap((s) => s.chapters.map((c) => ({ ...c, subjectTitle: s.title })));
    }
    const sub = subjects.find((s) => s.id === resolvedFilterSubjectId);
    return sub ? sub.chapters.map((c) => ({ ...c, subjectTitle: sub.title })) : [];
  }, [subjects, resolvedFilterSubjectId]);

  const filteredSkills = useMemo(() => {
    const q = skillQuery.trim().toLowerCase();
    const list: Array<{
      subject: StudySubject;
      chapter: StudyChapter;
      skill: StudySkill;
    }> = [];
    for (const subject of subjects) {
      if (resolvedFilterSubjectId !== "all" && subject.id !== resolvedFilterSubjectId) continue;
      for (const chapter of subject.chapters) {
        if (filterChapterId !== "all" && chapter.id !== filterChapterId) continue;
        for (const skill of chapter.skills) {
          if (
            q &&
            !skill.title.toLowerCase().includes(q) &&
            !chapter.title.toLowerCase().includes(q) &&
            !subject.title.toLowerCase().includes(q)
          ) {
            continue;
          }
          list.push({ subject, chapter, skill });
        }
      }
    }
    return list;
  }, [subjects, resolvedFilterSubjectId, filterChapterId, skillQuery]);

  const visibleSkills = filteredSkills.slice(0, visibleSkillCount);
  const hasMoreSkills = visibleSkillCount < filteredSkills.length;

  useEffect(() => {
    setVisibleSkillCount(SKILLS_PAGE_SIZE);
  }, [resolvedFilterSubjectId, filterChapterId, skillQuery, mode]);

  useEffect(() => {
    const el = skillSentinelRef.current;
    if (!el || mode !== "skills" || !hasMoreSkills) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleSkillCount((cur) => Math.min(cur + SKILLS_PAGE_SIZE, filteredSkills.length));
        }
      },
      { rootMargin: "120px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [mode, hasMoreSkills, filteredSkills.length]);

  const resetToHub = () => {
    setSelectedSubjectId(null);
    setSelectedChapterId(null);
    setSelectedSkillId(null);
    setReturnToSkills(false);
    setNewTitle("");
    setNewDesc("");
    setMode("home");
  };

  const handleBack = useCallback(() => {
    if (selectedSkillId) {
      setSelectedSkillId(null);
      if (returnToSkills) {
        setReturnToSkills(false);
        setSelectedSubjectId(null);
        setSelectedChapterId(null);
        setMode("skills");
      }
      return;
    }
    if (mode === "skills") return setMode("home");
    if (selectedChapterId) return setSelectedChapterId(null);
    if (selectedSubjectId) return setSelectedSubjectId(null);
    setMode("home");
  }, [selectedSkillId, selectedChapterId, selectedSubjectId, returnToSkills, mode]);

  // Single stable history key so drilling deeper never triggers cleanup `history.back()`.
  useModalHistory(mode !== "home", handleBack, "study-panel");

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

  const handleDelete = async (
    endpoint: string,
    info: {
      id: string;
      type: RecycleItemType;
      title: string;
      parentId?: string | null;
      payload: Record<string, unknown>;
    }
  ) => {
    if (busy) return;
    const confirmed = window.confirm(
      `Delete "${info.title}"?\n\nIt will be moved to the Recycle Bin in Settings for 7 days.`
    );
    if (!confirmed) return;

    setBusy(true);
    setError("");
    try {
      moveToRecycleBin(info);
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

  const saveSkillImages = async (nextImages: SkillImageItem[]) => {
    if (!activeSkill || busy) return;
    setBusy(true);
    setError("");
    try {
      await api.put(`/v1/study/skills/${encodeURIComponent(activeSkill.id)}`, {
        images: nextImages,
      });
      await loadSubjects();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to update skill images.");
    } finally {
      setBusy(false);
    }
  };

  const handleAddImageUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSkill || !imgUrlInput.trim()) return;
    const current = Array.isArray(activeSkill.images) ? activeSkill.images : [];
    const next: SkillImageItem[] = [
      ...current,
      {
        id: `img-${Date.now()}`,
        url: imgUrlInput.trim(),
        ...(imgCaptionInput.trim() ? { caption: imgCaptionInput.trim() } : {}),
      },
    ];
    setImgUrlInput("");
    setImgCaptionInput("");
    await saveSkillImages(next);
  };

  const handleUploadImageFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!activeSkill || files.length === 0) return;
    setBusy(true);
    setError("");
    try {
      const current = Array.isArray(activeSkill.images) ? activeSkill.images : [];
      const encoded: SkillImageItem[] = [];
      for (const file of files) {
        const dataUrl = await compressImageFile(file);
        encoded.push({
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url: dataUrl,
          ...(imgCaptionInput.trim() ? { caption: imgCaptionInput.trim() } : {}),
        });
      }
      setImgCaptionInput("");
      await api.put(`/v1/study/skills/${encodeURIComponent(activeSkill.id)}`, {
        images: [...current, ...encoded],
      });
      await loadSubjects();
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || "Failed to upload image.");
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
      : mode === "skills" && !activeSkill
        ? "All Skills"
        : activeSkill
          ? activeSkill.title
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
                ? "STUDY HUB"
                : isManage
                  ? "ADD MATERIAL"
                  : mode === "skills"
                    ? "ALL SKILLS"
                    : "STUDY MODE"}
            </span>
            <h1 className="sa-title">{headerTitle}</h1>
          </div>
        </div>

        {mode !== "home" && (
          <button
            type="button"
            className="sa-switch-btn is-accent"
            onClick={() => setMode(isManage ? "study" : "manage")}
          >
            {isManage ? "Study" : "Manage"}
          </button>
        )}
      </div>

      {/* Always-visible 1-tap Study Hub shortcut + Breadcrumbs */}
      {mode !== "home" && (
        <div className="sa-nav-strip">
          <button type="button" className="sa-hub-btn" onClick={resetToHub}>
            <Home size={12} />
            <span>Study Hub</span>
          </button>

          {activeSubject && (
            <div className="sa-breadcrumbs">
              <span>›</span>
              <button
                type="button"
                onClick={() => {
                  setSelectedChapterId(null);
                  setSelectedSkillId(null);
                }}
              >
                {activeSubject.title}
              </button>
              {activeChapter && (
                <>
                  <span>›</span>
                  <button type="button" onClick={() => setSelectedSkillId(null)}>
                    {activeChapter.title}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {error && <p className="sa-error">{error}</p>}

      {loading ? (
        <div className="sa-card">
          <p className="sa-muted">Loading your study space...</p>
        </div>
      ) : mode === "home" ? (
        <div className="sa-landing-grid">
          <button
            type="button"
            className="sa-landing-card is-study"
            onClick={() => {
              setSelectedSubjectId(null);
              setSelectedChapterId(null);
              setSelectedSkillId(null);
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
              setSelectedSubjectId(null);
              setSelectedChapterId(null);
              setSelectedSkillId(null);
              setReturnToSkills(false);
              setMode("manage");
            }}
          >
            <span className="sa-landing-icon">
              <FolderPlus size={26} />
            </span>
            <h2 className="sa-landing-title">Add Material</h2>
            <p className="sa-landing-copy">
              Create your private Subjects, Chapters, Skills, Notes, and Practice Problems.
            </p>
            <span className="sa-landing-cta">
              Manage Content <ArrowRight size={15} />
            </span>
          </button>

          <button
            type="button"
            className="sa-landing-card is-skills"
            onClick={() => {
              setSelectedSubjectId(null);
              setSelectedChapterId(null);
              setSelectedSkillId(null);
              setReturnToSkills(false);
              setFilterChapterId("all");
              setMode("skills");
            }}
          >
            <span className="sa-landing-icon">
              <Layers size={26} />
            </span>
            <h2 className="sa-landing-title">All Skills</h2>
            <p className="sa-landing-copy">
              Filter by Subject &amp; Chapter and browse every skill in one infinite scroll.
            </p>
            <span className="sa-landing-cta">
              Browse Skills <ArrowRight size={15} />
            </span>
          </button>
        </div>
      ) : mode === "skills" && !activeSkill ? (
        <div className="sa-stack">
          <div className="sa-card sa-filter-card">
            <div className="sa-search-wrap">
              <Search size={14} className="sa-search-icon" />
              <input
                type="text"
                className="sa-search-input"
                placeholder="Search skill or chapter..."
                value={skillQuery}
                onChange={(e) => setSkillQuery(e.target.value)}
              />
            </div>

            <div className="sa-filter-row">
              <select
                className="sa-input"
                aria-label="Filter by subject"
                value={resolvedFilterSubjectId}
                onChange={(e) => {
                  setFilterSubjectId(e.target.value);
                  setFilterChapterId("all");
                }}
              >
                <option value="all">All Subjects</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.title}
                  </option>
                ))}
              </select>

              <select
                className="sa-input"
                aria-label="Filter by chapter"
                value={filterChapterId}
                onChange={(e) => setFilterChapterId(e.target.value)}
              >
                <option value="all">All Chapters</option>
                {filterChapters.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {resolvedFilterSubjectId === "all"
                      ? `${ch.subjectTitle} · ${ch.title}`
                      : ch.title}
                  </option>
                ))}
              </select>
            </div>

            <span className="sa-item-meta">
              Showing {visibleSkills.length} of {filteredSkills.length} skill
              {filteredSkills.length === 1 ? "" : "s"}
            </span>
          </div>

          <div className="sa-list">
            {filteredSkills.length === 0 ? (
              <div className="sa-card">
                <p className="sa-muted">No matching skills found.</p>
              </div>
            ) : (
              <>
                {visibleSkills.map(({ subject, chapter, skill }) => (
                  <div key={skill.id} className="sa-list-item">
                    <button
                      type="button"
                      className="sa-list-open"
                      onClick={() => {
                        setSelectedSubjectId(subject.id);
                        setSelectedChapterId(chapter.id);
                        setSelectedSkillId(skill.id);
                        setReturnToSkills(true);
                      }}
                    >
                      <span className="sa-item-meta">
                        {subject.title} · {chapter.title}
                      </span>
                      <span className="sa-item-title">{skill.title}</span>
                      <span className="sa-item-meta">
                        {skill.notes.trim() ? "Notes ready" : "No notes"} ·{" "}
                        {skill.problems.length} problem{skill.problems.length === 1 ? "" : "s"}
                      </span>
                    </button>
                    <ChevronRight size={16} className="sa-chevron" />
                  </div>
                ))}
                {hasMoreSkills && (
                  <div ref={skillSentinelRef} style={{ height: 1 }} aria-hidden="true" />
                )}
              </>
            )}
          </div>
        </div>
      ) : activeSkill ? (
        /* LEVEL 4: SKILL — STUDY VIEW vs MANAGE EDIT */
        !isManage ? (
          <div className="sa-stack">
            {Array.isArray(activeSkill.images) && activeSkill.images.length > 0 && (
              <SkillImageDeck skillId={activeSkill.id} images={activeSkill.images} />
            )}

            <article className="sa-card sa-study-surface">
              <div className="sa-row-between">
                <h2 className="sa-section-title">Notes</h2>
                {activeSkill.notes.trim() && (
                  <button
                    type="button"
                    className={`sa-copy-btn ${copiedId === "notes" ? "is-copied" : ""}`}
                    onClick={() => void handleCopyText("notes", activeSkill.notes)}
                  >
                    {copiedId === "notes" ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedId === "notes" ? "Copied" : "Copy"}</span>
                  </button>
                )}
              </div>
              {activeSkill.notes.trim() ? (
                <div className="sa-notes-view">
                  {activeSkill.notes.split(/\n{2,}/).map((para, idx) => (
                    <p key={idx}><RichStudyText text={para} /></p>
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
                          <div className="sa-problem-head-right">
                            <span className={`sa-diff-pill is-${p.difficulty}`}>
                              {p.difficulty}
                            </span>
                            <button
                              type="button"
                              className={`sa-copy-btn ${copiedId === p.id ? "is-copied" : ""}`}
                              aria-label="Copy problem"
                              onClick={() =>
                                void handleCopyText(
                                  p.id,
                                  p.answer ? `${p.question}\n\nAnswer:\n${p.answer}` : p.question
                                )
                              }
                            >
                              {copiedId === p.id ? <Check size={12} /> : <Copy size={12} />}
                              <span>{copiedId === p.id ? "Copied" : "Copy"}</span>
                            </button>
                          </div>
                        </div>
                        <p className="sa-prob-q"><RichStudyText text={p.question} /></p>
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
                            {show && (
                              <div className="sa-prob-a"><RichStudyText text={p.answer} /></div>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </article>

            {activeChapter && activeChapter.skills.length > 1 && (
              <div className="sa-pager">
                <button
                  type="button"
                  className="sa-pager-btn"
                  disabled={activeSkillIdx <= 0}
                  onClick={() =>
                    setSelectedSkillId(activeChapter.skills[activeSkillIdx - 1]?.id || null)
                  }
                >
                  <ArrowLeft size={14} />
                  <span>Previous Skill</span>
                </button>
                <button
                  type="button"
                  className="sa-pager-btn is-next"
                  disabled={activeSkillIdx >= activeChapter.skills.length - 1}
                  onClick={() =>
                    setSelectedSkillId(activeChapter.skills[activeSkillIdx + 1]?.id || null)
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
                placeholder="Write notes (supports LaTeX math like $x^2 + y^2$ or $$\frac{a}{b}$$ and links)..."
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

            <div className="sa-card">
              <h2 className="sa-section-title">
                Images / Visual Cards ({Array.isArray(activeSkill.images) ? activeSkill.images.length : 0})
              </h2>
              <input
                className="sa-input"
                placeholder="Optional caption for next image"
                value={imgCaptionInput}
                onChange={(e) => setImgCaptionInput(e.target.value)}
              />
              <label className="sa-upload-btn">
                <ImagePlus size={15} />
                <span>{busy ? "Uploading..." : "Upload Photos (multiple allowed)"}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  disabled={busy}
                  onChange={(e) => void handleUploadImageFiles(e)}
                />
              </label>
              <form className="sa-url-add-row" onSubmit={(e) => void handleAddImageUrl(e)}>
                <input
                  className="sa-input"
                  placeholder="Or paste image URL (https://...)"
                  value={imgUrlInput}
                  onChange={(e) => setImgUrlInput(e.target.value)}
                />
                <button type="submit" className="sa-url-add-btn" disabled={busy}>
                  <Plus size={15} />
                </button>
              </form>

              {Array.isArray(activeSkill.images) && activeSkill.images.length > 0 && (
                <div className="sa-img-grid">
                  {activeSkill.images.map((img) => (
                    <div key={img.id} className="sa-img-thumb">
                      <img src={img.url} alt={img.caption || ""} />
                      <button
                        type="button"
                        className="sa-img-del"
                        aria-label="Remove image"
                        onClick={() => {
                          if (!window.confirm("Remove this image?")) return;
                          const next = (activeSkill.images || []).filter((i) => i.id !== img.id);
                          void saveSkillImages(next);
                        }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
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
                          void handleDelete(`/v1/study/problems/${encodeURIComponent(p.id)}`, {
                            id: p.id,
                            type: "problem",
                            title: p.question.slice(0, 80),
                            parentId: activeSkill.id,
                            payload: {
                              skillId: activeSkill.id,
                              question: p.question,
                              answer: p.answer,
                              difficulty: p.difficulty,
                            },
                          })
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
      ) : activeChapter ? (
        /* LEVEL 3: SKILLS (straight inside Chapter — no Topic!) */
        <div className="sa-stack">
          {isManage && (
            <form
              className="sa-card"
              onSubmit={(e) =>
                void handleCreate(e, "/v1/study/skills", {
                  chapterId: activeChapter.id,
                  title: newTitle.trim(),
                  notes: "",
                  orderIndex: activeChapter.skills.length,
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
            {activeChapter.skills.length === 0 ? (
              <div className="sa-card">
                <p className="sa-muted">No skills in this chapter yet.</p>
              </div>
            ) : (
              activeChapter.skills.map((skill) => (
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
                        void handleDelete(`/v1/study/skills/${encodeURIComponent(skill.id)}`, {
                          id: skill.id,
                          type: "skill",
                          title: skill.title,
                          parentId: activeChapter.id,
                          payload: {
                            chapterId: activeChapter.id,
                            title: skill.title,
                            notes: skill.notes,
                            problems: skill.problems,
                          },
                        })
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
                      {chapter.skills.length} skill{chapter.skills.length === 1 ? "" : "s"}
                    </span>
                  </button>
                  {isManage && (
                    <button
                      type="button"
                      className="sa-del-btn"
                      aria-label="Delete chapter"
                      onClick={() =>
                        void handleDelete(`/v1/study/chapters/${encodeURIComponent(chapter.id)}`, {
                          id: chapter.id,
                          type: "chapter",
                          title: chapter.title,
                          parentId: activeSubject.id,
                          payload: {
                            subjectId: activeSubject.id,
                            title: chapter.title,
                            description: chapter.description,
                            skills: chapter.skills,
                          },
                        })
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
                        void handleDelete(`/v1/study/subjects/${encodeURIComponent(subject.id)}`, {
                          id: subject.id,
                          type: "subject",
                          title: subject.title,
                          payload: {
                            title: subject.title,
                            description: subject.description,
                            chapters: subject.chapters,
                          },
                        })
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
