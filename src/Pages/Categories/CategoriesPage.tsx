import React, { useState, useEffect, useRef } from "react";
import api from "../../api/axios";
import {
  FolderTree,
  Plus,
  Trash2,
  Edit2,
  Search,
  FolderPlus,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  X,
} from "lucide-react";
import "./Styles/Categories.css";

interface SubCategory {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  labels?: string[];
  categoryId: string;
}

interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  icon?: string | null;
  labels?: string[];
  subCategories: SubCategory[];
}

export const CategoriesPage: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [search, setSearch] = useState<string>("");
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Form state
  const [editTarget, setEditTarget] = useState<{ id: string; isSub: boolean } | null>(null);
  const [name, setName] = useState<string>("");
  const [slug, setSlug] = useState<string>("");
  const [parentId, setParentId] = useState<string>("");
  const [labelsList, setLabelsList] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [icon, setIcon] = useState<string>("folder");
  const tagInputRef = useRef<HTMLInputElement>(null);

  const addTag = (text: string) => {
    const trimmed = text.trim().replace(/^,+|,+$/g, "");
    if (trimmed && !labelsList.includes(trimmed)) {
      setLabelsList((prev) => [...prev, trimmed]);
    }
    setTagInput("");
  };

  const removeTag = (index: number) => {
    setLabelsList((prev) => prev.filter((_, i) => i !== index));
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === "," || e.key === " ") {
      e.preventDefault();
      addTag(tagInput);
    } else if (e.key === "Backspace" && !tagInput && labelsList.length > 0) {
      removeTag(labelsList.length - 1);
    }
  };

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const res = await api.get<{ success: boolean; data: Category[] }>("/v1/categories");
      if (res.data && res.data.data) {
        setCategories(res.data.data);
      }
    } catch (err: any) {
      setNotification({
        type: "error",
        message: err?.response?.data?.error || "Failed to load categories.",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const resetForm = () => {
    setEditTarget(null);
    setName("");
    setSlug("");
    setParentId("");
    setLabelsList([]);
    setTagInput("");
    setDescription("");
    setIcon("folder");
  };

  const handleStartEdit = (cat: Category | SubCategory, isSub: boolean, parentCatId?: string) => {
    setEditTarget({ id: cat.id, isSub });
    setName(cat.name);
    setSlug(cat.slug);
    setLabelsList(cat.labels || []);
    setTagInput("");
    setDescription(cat.description || "");
    if (isSub && parentCatId) {
      setParentId(parentCatId);
    } else {
      setParentId("");
      setIcon((cat as Category).icon || "folder");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      setSubmitting(true);
      setNotification(null);

      const finalLabels = tagInput.trim()
        ? Array.from(new Set([...labelsList, tagInput.trim().replace(/^,+|,+$/g, "")]))
        : labelsList;

      if (editTarget) {
        await api.put(`/v1/categories/${editTarget.id}`, {
          name: name.trim(),
          slug: slug.trim() || undefined,
          description: description.trim() || undefined,
          labels: finalLabels,
          icon: editTarget.isSub ? undefined : icon,
          isSubCategory: editTarget.isSub,
        });
        setNotification({ type: "success", message: "Category updated successfully." });
      } else {
        await api.post("/v1/categories", {
          name: name.trim(),
          slug: slug.trim() || undefined,
          description: description.trim() || undefined,
          labels: finalLabels,
          icon: parentId ? undefined : icon,
          parentId: parentId || null,
        });
        setNotification({
          type: "success",
          message: parentId ? "Subcategory created successfully." : "Category created successfully.",
        });
      }

      resetForm();
      await fetchCategories();
    } catch (err: any) {
      setNotification({
        type: "error",
        message: err?.response?.data?.error || "Action failed. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, isSub: boolean, itemTitle: string) => {
    if (!window.confirm(`Are you sure you want to delete "${itemTitle}"?`)) return;

    try {
      setNotification(null);
      await api.delete(`/v1/categories/${id}?isSub=${isSub}`);
      setNotification({ type: "success", message: `"${itemTitle}" removed.` });
      await fetchCategories();
    } catch (err: any) {
      setNotification({
        type: "error",
        message: err?.response?.data?.error || "Failed to delete.",
      });
    }
  };

  const filteredCategories = categories.filter((cat) => {
    const term = search.toLowerCase();
    const matchCat = cat.name.toLowerCase().includes(term) || cat.slug.toLowerCase().includes(term);
    const matchSub = cat.subCategories?.some(
      (sub) => sub.name.toLowerCase().includes(term) || sub.slug.toLowerCase().includes(term)
    );
    return matchCat || matchSub;
  });

  const totalSubcategories = categories.reduce((acc, cat) => acc + (cat.subCategories?.length || 0), 0);

  return (
    <div className="cat-container">
      {/* Header */}
      <div className="cat-header">
        <div>
          <h1 className="cat-title">Editorial Categories</h1>
          <p className="cat-subtitle">WordPress-style category and subcategory hierarchy for POV News</p>
        </div>

        <button onClick={fetchCategories} disabled={loading} className="cat-refresh-btn">
          <RefreshCw size={14} className={loading ? "spin" : ""} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Notifications */}
      {notification && (
        <div className={`cat-alert ${notification.type === "success" ? "cat-alert-success" : "cat-alert-error"}`}>
          {notification.type === "success" ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          <span>{notification.message}</span>
        </div>
      )}

      {/* WordPress-style Split Layout */}
      <div className="cat-layout-grid">
        {/* LEFT COLUMN: Add / Edit Form */}
        <div className="cat-card">
          <div className="cat-card-header">
            {editTarget ? <Edit2 size={18} /> : <FolderPlus size={18} />}
            <span>{editTarget ? (editTarget.isSub ? "Edit Subcategory" : "Edit Category") : "Add New Category"}</span>
          </div>

          <form onSubmit={handleSubmit} className="cat-form">
            <div className="cat-form-group">
              <label className="cat-label">
                Name <span className="cat-required">*</span>
              </label>
              <input
                type="text"
                required
                className="cat-input"
                placeholder="e.g. Artificial Intelligence"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <span className="cat-hint">The name appears across news navigation tabs.</span>
            </div>

            <div className="cat-form-group">
              <label className="cat-label">Slug (Optional)</label>
              <input
                type="text"
                className="cat-input"
                placeholder="e.g. artificial-intelligence"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
              />
              <span className="cat-hint">URL-friendly identifier. Auto-generated if left blank.</span>
            </div>

            <div className="cat-form-group">
              <label className="cat-label">Parent Category</label>
              <select
                className="cat-select"
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                disabled={editTarget?.isSub === false}
              >
                <option value="">None (Top-Level Category)</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              <span className="cat-hint">Assign a parent to make this an editorial subcategory.</span>
            </div>

            {!parentId && (!editTarget || !editTarget.isSub) && (
              <div className="cat-form-group">
                <label className="cat-label">Icon Identifier</label>
                <select className="cat-select" value={icon} onChange={(e) => setIcon(e.target.value)}>
                  <option value="cpu">cpu (Technology)</option>
                  <option value="flask-conical">flask-conical (Science)</option>
                  <option value="landmark">landmark (Politics)</option>
                  <option value="globe">globe (Global Concerns)</option>
                  <option value="film">film (Entertainment)</option>
                  <option value="trending-up">trending-up (Finance)</option>
                  <option value="folder">folder (General)</option>
                </select>
              </div>
            )}

            <div className="cat-form-group">
              <label className="cat-label">Labels / Tags</label>
              <div className="cat-tag-box" onClick={() => tagInputRef.current?.focus()}>
                {labelsList.map((tag, idx) => (
                  <span key={idx} className="cat-chip">
                    <span>{tag}</span>
                    <button
                      type="button"
                      className="cat-chip-remove"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeTag(idx);
                      }}
                      title="Remove tag"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
                <input
                  ref={tagInputRef}
                  type="text"
                  className="cat-tag-input"
                  placeholder={labelsList.length === 0 ? "Type tag & press Space or Enter..." : ""}
                  value={tagInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val.endsWith(" ") || val.endsWith(",")) {
                      addTag(val);
                    } else {
                      setTagInput(val);
                    }
                  }}
                  onKeyDown={handleTagKeyDown}
                />
              </div>
              <span className="cat-hint">Press Space, Comma, or Enter to create a light grey label chip. Click × to remove.</span>
            </div>

            <div className="cat-form-group">
              <label className="cat-label">Description (Optional)</label>
              <textarea
                rows={2}
                className="cat-textarea"
                placeholder="What topics belong in this category?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="cat-btn-row">
              <button type="submit" disabled={submitting} className="cat-btn-submit">
                {editTarget ? <Edit2 size={14} /> : <Plus size={14} />}
                <span>{editTarget ? "Update Category" : "Add New Category"}</span>
              </button>

              {editTarget && (
                <button type="button" onClick={resetForm} className="cat-btn-cancel">
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        {/* RIGHT COLUMN: Hierarchy Table */}
        <div className="cat-table-card">
          <div className="cat-toolbar">
            <div className="cat-toolbar-stats">
              <span>{categories.length} Top Categories</span>
              <span className="cat-stat-badge">{totalSubcategories} Subcategories</span>
            </div>

            <div className="cat-search-box">
              <Search size={14} className="cat-search-icon" />
              <input
                type="text"
                className="cat-search-input"
                placeholder="Search categories..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {loading ? (
            <div className="cat-empty">Loading categories...</div>
          ) : filteredCategories.length === 0 ? (
            <div className="cat-empty">No categories found matching "{search}".</div>
          ) : (
            <div className="cat-table-wrap">
              <table className="cat-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Slug</th>
                    <th>Description</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCategories.map((cat) => (
                    <React.Fragment key={cat.id}>
                      {/* Parent Category Row */}
                      <tr className="cat-parent-row">
                        <td>
                          <div className="cat-name-cell">
                            <FolderTree size={16} />
                            <span>{cat.name}</span>
                            <span className="cat-count-badge">{cat.subCategories?.length || 0}</span>
                          </div>
                        </td>
                        <td className="cat-slug-cell">/{cat.slug}</td>
                        <td className="cat-desc-cell">
                          <div>{cat.description || "—"}</div>
                          {cat.labels && cat.labels.length > 0 && (
                            <div className="cat-labels-wrap">
                              {cat.labels.map((lbl, idx) => (
                                <span key={idx} className="cat-label-pill">
                                  #{lbl}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                        <td>
                          <div className="cat-actions">
                            <button
                              onClick={() => {
                                setParentId(cat.id);
                                window.scrollTo({ top: 0, behavior: "smooth" });
                              }}
                              title="Add subcategory under this category"
                              className="cat-action-btn"
                            >
                              <Plus size={14} />
                            </button>
                            <button
                              onClick={() => handleStartEdit(cat, false)}
                              title="Edit Category"
                              className="cat-action-btn"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              onClick={() => handleDelete(cat.id, false, cat.name)}
                              title="Delete Category"
                              className="cat-action-btn cat-action-delete"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Subcategory Rows */}
                      {cat.subCategories &&
                        cat.subCategories.map((sub) => (
                          <tr key={sub.id} className="cat-sub-row">
                            <td className="cat-sub-name-cell">
                              <span className="cat-sub-indent">—</span>
                              <span>{sub.name}</span>
                            </td>
                            <td className="cat-slug-cell">
                              /{cat.slug}/{sub.slug}
                            </td>
                            <td className="cat-desc-cell">
                              <div>{sub.description || "—"}</div>
                              {sub.labels && sub.labels.length > 0 && (
                                <div className="cat-labels-wrap">
                                  {sub.labels.map((lbl, idx) => (
                                    <span key={idx} className="cat-label-pill">
                                      #{lbl}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </td>
                            <td>
                              <div className="cat-actions">
                                <button
                                  onClick={() => handleStartEdit(sub, true, cat.id)}
                                  title="Edit Subcategory"
                                  className="cat-action-btn"
                                >
                                  <Edit2 size={13} />
                                </button>
                                <button
                                  onClick={() => handleDelete(sub.id, true, sub.name)}
                                  title="Delete Subcategory"
                                  className="cat-action-btn cat-action-delete"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
