import React, { useState, useEffect, useCallback } from "react";
import {
  BookUser,
  Search,
  RefreshCw,
  Loader,
  Plus,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  X,
  Phone,
  Mail,
  Building2,
} from "lucide-react";
import {
  listAdminDirectory,
  createAdminDirectoryContact,
  updateAdminDirectoryContact,
  deleteAdminDirectoryContact,
  syncAdminDirectory,
} from "@/api/admin.js";
import { normalizeError } from "@/utils/adminUtils.js";
import AdminBanner from "@/components/admin/AdminBanner.jsx";

const EMPTY_FORM = {
  name: "",
  phone: "",
  email: "",
  department: "",
  job_title: "",
};

function ContactFormModal({ open, editingContact, departments, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setError("");
      if (editingContact) {
        setForm({
          name: editingContact.name || "",
          phone: editingContact.phone || "",
          email: editingContact.email || "",
          department: editingContact.department || "",
          job_title: editingContact.job_title || "",
        });
      } else {
        setForm(EMPTY_FORM);
      }
    }
  }, [open, editingContact]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      setError("Name and phone number are required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        department: form.department.trim() || "Faculty & Staff",
        job_title: form.job_title.trim(),
      };
      if (editingContact?.id) {
        await updateAdminDirectoryContact(editingContact.id, payload);
      } else {
        await createAdminDirectoryContact(payload);
      }
      onSaved(editingContact ? "Contact updated successfully" : "Contact added successfully");
    } catch (err) {
      setError(normalizeError(err, "Failed to save contact"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl border border-zinc-900 bg-white p-6 shadow-[5px_5px_0px_#18181b] dark:border-white dark:bg-[#111827] dark:shadow-[5px_5px_0px_#ffffff]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg border border-zinc-900 p-1.5 text-zinc-700 hover:bg-zinc-100 dark:border-white dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <h3 className="text-lg font-black text-zinc-900 dark:text-white">
          {editingContact ? "Edit Contact" : "Add Directory Contact"}
        </h3>
        <p className="mt-1 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
          Manage faculty, staff, and driver contact details in the directory.
        </p>

        {error && (
          <div className="mt-3 rounded-lg border border-rose-500 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-black uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
              Full Name *
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. MATHIRAGAVAN T"
              required
              className="w-full rounded-xl border border-zinc-900 bg-white px-3.5 py-2.5 text-sm font-semibold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-white dark:bg-zinc-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-black uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                Phone Number *
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="e.g. 9788463131"
                required
                className="w-full rounded-xl border border-zinc-900 bg-white px-3.5 py-2.5 font-mono text-sm font-semibold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-white dark:bg-zinc-900 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-black uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                Email (Optional)
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="name@bitsathy.ac.in"
                className="w-full rounded-xl border border-zinc-900 bg-white px-3.5 py-2.5 text-sm font-semibold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-white dark:bg-zinc-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-black uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                Department
              </label>
              <input
                type="text"
                list="admin-directory-dept-list"
                value={form.department}
                onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
                placeholder="e.g. Drivers, CSE, ECE"
                className="w-full rounded-xl border border-zinc-900 bg-white px-3.5 py-2.5 text-sm font-semibold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-white dark:bg-zinc-900 dark:text-white"
              />
              <datalist id="admin-directory-dept-list">
                {departments.map((d) => (
                  <option key={d.name} value={d.name} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="mb-1 block text-xs font-black uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                Job Title / Role
              </label>
              <input
                type="text"
                value={form.job_title}
                onChange={(e) => setForm((f) => ({ ...f, job_title: e.target.value }))}
                placeholder="e.g. Bus Driver, Assistant Professor"
                className="w-full rounded-xl border border-zinc-900 bg-white px-3.5 py-2.5 text-sm font-semibold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-white dark:bg-zinc-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-900 bg-white px-4 py-2 text-xs font-black text-zinc-800 shadow-[2px_2px_0px_#18181b] hover:bg-zinc-100 dark:border-white dark:bg-zinc-800 dark:text-zinc-100 dark:shadow-[2px_2px_0px_#ffffff] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-900 bg-blue-600 px-4 py-2 text-xs font-black text-white shadow-[2px_2px_0px_#18181b] hover:bg-blue-700 disabled:opacity-50 dark:border-white dark:shadow-[2px_2px_0px_#ffffff] cursor-pointer"
            >
              {saving && <Loader className="h-3.5 w-3.5 animate-spin" />}
              {editingContact ? "Save Changes" : "Add Contact"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminDirectorySection() {
  const [contacts, setContacts] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(25);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [banner, setBanner] = useState({ type: "", message: "" });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchContacts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listAdminDirectory({
        page,
        limit,
        search: debouncedSearch,
        department: deptFilter,
        source: sourceFilter,
      });
      setContacts(res.data || []);
      setDepartments(res.departments || []);
      setTotal(res.total || 0);
      setTotalPages(Math.max(1, res.total_pages || 1));
    } catch (err) {
      setBanner({ type: "error", message: normalizeError(err, "Failed to load directory contacts") });
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, deptFilter, sourceFilter]);

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  const handleSyncGoogle = async () => {
    setSyncing(true);
    try {
      await syncAdminDirectory();
      setBanner({ type: "success", message: "Google Directory sync started in background." });
    } catch (err) {
      setBanner({ type: "error", message: normalizeError(err, "Failed to trigger sync") });
    } finally {
      setSyncing(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdminDirectoryContact(deleteTarget.id);
      setBanner({ type: "success", message: `Deleted ${deleteTarget.name} from directory.` });
      setDeleteTarget(null);
      fetchContacts();
    } catch (err) {
      setBanner({ type: "error", message: normalizeError(err, "Failed to delete contact") });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <AdminBanner
        type={banner.type}
        message={banner.message}
        onDismiss={() => setBanner({ type: "", message: "" })}
      />

      {/* Header & Actions */}
      <div className="flex flex-col gap-3 rounded-xl border border-zinc-900 bg-white p-4 shadow-[3px_3px_0px_#18181b] dark:border-white dark:bg-[#111827] dark:shadow-[3px_3px_0px_#ffffff] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-900 bg-blue-50 text-blue-600 shadow-[1.5px_1.5px_0px_#18181b] dark:border-white dark:bg-zinc-800 dark:text-blue-400 dark:shadow-[1.5px_1.5px_0px_#ffffff]">
            <BookUser className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-zinc-900 dark:text-white">
              Directory Management
            </h2>
            <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
              {total.toLocaleString()} total contacts across {departments.length} departments
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSyncGoogle}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-900 bg-white px-3 py-2 text-xs font-black text-zinc-800 shadow-[2px_2px_0px_#18181b] hover:bg-zinc-100 disabled:opacity-50 dark:border-white dark:bg-zinc-800 dark:text-zinc-100 dark:shadow-[2px_2px_0px_#ffffff] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            Sync Google
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingContact(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-900 bg-blue-600 px-3.5 py-2 text-xs font-black text-white shadow-[2px_2px_0px_#18181b] hover:bg-blue-700 dark:border-white dark:shadow-[2px_2px_0px_#ffffff] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Contact
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, phone, email, role..."
            className="w-full rounded-xl border border-zinc-900 bg-white py-2.5 pl-10 pr-4 text-sm font-semibold text-zinc-900 shadow-[2px_2px_0px_#18181b] focus:outline-none dark:border-white dark:bg-[#111827] dark:text-white dark:shadow-[2px_2px_0px_#ffffff]"
          />
        </div>

        <select
          value={deptFilter}
          onChange={(e) => {
            setDeptFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-zinc-900 bg-white px-3.5 py-2.5 text-sm font-bold text-zinc-900 shadow-[2px_2px_0px_#18181b] focus:outline-none dark:border-white dark:bg-[#111827] dark:text-white dark:shadow-[2px_2px_0px_#ffffff]"
        >
          <option value="all">All Departments ({departments.reduce((s, d) => s + (d.count || 0), 0)})</option>
          {departments.map((d) => (
            <option key={d.name} value={d.name.toLowerCase()}>
              {d.name} ({d.count})
            </option>
          ))}
        </select>

        <select
          value={sourceFilter}
          onChange={(e) => {
            setSourceFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-zinc-900 bg-white px-3.5 py-2.5 text-sm font-bold text-zinc-900 shadow-[2px_2px_0px_#18181b] focus:outline-none dark:border-white dark:bg-[#111827] dark:text-white dark:shadow-[2px_2px_0px_#ffffff]"
        >
          <option value="all">All Sources</option>
          <option value="drivers_upload">Drivers Upload</option>
          <option value="admin_manual">Admin Manual</option>
          <option value="google_directory">Google Directory</option>
        </select>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex min-h-[240px] items-center justify-center rounded-xl border border-zinc-900 bg-white dark:border-white dark:bg-[#111827]">
          <Loader className="h-6 w-6 animate-spin text-blue-600" />
        </div>
      ) : contacts.length === 0 ? (
        <div className="rounded-xl border border-zinc-900 bg-white p-10 text-center text-sm font-bold text-zinc-500 dark:border-white dark:bg-[#111827] dark:text-zinc-400">
          No directory contacts match your filters.
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-3 sm:hidden">
            {contacts.map((c) => (
              <div
                key={c.id}
                className="rounded-xl border border-zinc-900 bg-white p-4 shadow-[2px_2px_0px_#18181b] dark:border-white dark:bg-[#111827] dark:shadow-[2px_2px_0px_#ffffff]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="truncate text-sm font-black text-zinc-900 dark:text-white">{c.name}</h4>
                    {c.job_title && (
                      <p className="truncate text-xs font-semibold text-zinc-500 dark:text-zinc-400">{c.job_title}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingContact(c);
                        setModalOpen(true);
                      }}
                      className="rounded-lg border border-zinc-900 p-1.5 text-zinc-700 hover:bg-blue-50 dark:border-white dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(c)}
                      className="rounded-lg border border-zinc-900 p-1.5 text-rose-600 hover:bg-rose-50 dark:border-white dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="mt-2.5 space-y-1 text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                  <div className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
                    <Building2 className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{c.department || "-"}</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                    <span>{c.phone || "-"}</span>
                  </div>
                  {c.email && (
                    <div className="flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                      <span className="truncate">{c.email}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto rounded-xl border border-zinc-900 bg-white shadow-[3px_3px_0px_#18181b] dark:border-white dark:bg-[#111827] dark:shadow-[3px_3px_0px_#ffffff] sm:block">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-900 bg-zinc-50 text-[11px] font-black uppercase tracking-wider text-zinc-600 dark:border-white dark:bg-zinc-900/60 dark:text-zinc-300">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Role / Title</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {contacts.map((c) => (
                  <tr key={c.id} className="hover:bg-blue-50/40 dark:hover:bg-zinc-800/40">
                    <td className="px-4 py-3 font-black text-zinc-900 dark:text-white">{c.name}</td>
                    <td className="px-4 py-3 font-bold text-blue-600 dark:text-blue-400">{c.department || "-"}</td>
                    <td className="px-4 py-3 font-semibold text-zinc-600 dark:text-zinc-300">{c.job_title || "-"}</td>
                    <td className="px-4 py-3 font-mono font-bold text-zinc-800 dark:text-zinc-200">{c.phone || "-"}</td>
                    <td className="px-4 py-3 font-semibold text-zinc-600 dark:text-zinc-400">{c.email || "-"}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingContact(c);
                            setModalOpen(true);
                          }}
                          title="Edit contact"
                          className="rounded-lg border border-zinc-900 bg-white p-1.5 text-zinc-700 hover:bg-blue-50 dark:border-white dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(c)}
                          title="Delete contact"
                          className="rounded-lg border border-zinc-900 bg-white p-1.5 text-rose-600 hover:bg-rose-50 dark:border-white dark:bg-zinc-800 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-xl border border-zinc-900 bg-white px-4 py-3 shadow-[2px_2px_0px_#18181b] dark:border-white dark:bg-[#111827] dark:shadow-[2px_2px_0px_#ffffff]">
          <span className="text-xs font-bold text-zinc-600 dark:text-zinc-400">
            Page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-zinc-900 p-1.5 disabled:opacity-40 dark:border-white cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-zinc-900 p-1.5 disabled:opacity-40 dark:border-white cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <ContactFormModal
        open={modalOpen}
        editingContact={editingContact}
        departments={departments}
        onClose={() => setModalOpen(false)}
        onSaved={(msg) => {
          setModalOpen(false);
          setBanner({ type: "success", message: msg });
          fetchContacts();
        }}
      />

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/70 p-4 backdrop-blur-xs"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-zinc-900 bg-white p-6 shadow-[5px_5px_0px_#18181b] dark:border-white dark:bg-[#111827] dark:shadow-[5px_5px_0px_#ffffff]"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-black text-zinc-900 dark:text-white">Delete Contact?</h3>
            <p className="mt-2 text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Remove <span className="font-black text-zinc-900 dark:text-white">{deleteTarget.name}</span> ({deleteTarget.phone}) from the directory?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-zinc-900 bg-white px-4 py-2 text-xs font-black text-zinc-800 dark:border-white dark:bg-zinc-800 dark:text-zinc-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-900 bg-rose-600 px-4 py-2 text-xs font-black text-white shadow-[2px_2px_0px_#18181b] hover:bg-rose-700 disabled:opacity-50 dark:border-white cursor-pointer"
              >
                {deleting && <Loader className="h-3.5 w-3.5 animate-spin" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
