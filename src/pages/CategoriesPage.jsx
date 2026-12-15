import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useOutletContext } from 'react-router-dom';
import { Bike, BookOpen, Car, GraduationCap, Package, PencilRuler, Plus, Shirt, Smartphone, Sofa, Tag, Tent } from 'lucide-react';
import { FilterPill, ManagementDialog, ManagementTable } from '../components/common/ManagementUI';
import Pagination from '../components/common/Pagination';
import api from '../services/api';
import { extractApiError } from '../services/authService';

const PAGE_LIMIT = 6;
const tabs = { MARKETPLACE: 'Marketplace', RENTAL: 'Rental' };
const primary = 'inline-flex items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50';
const input = 'mt-2 w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal focus:border-blue-500 focus:outline-none';
const icons = [
  [/electron|phone|computer/i, Smartphone], [/book/i, BookOpen], [/furniture/i, Sofa],
  [/bicycle|bike|sport/i, Bike], [/cloth|fashion/i, Shirt], [/academic/i, GraduationCap],
  [/stationery/i, PencilRuler], [/vehicle|car\b/i, Car], [/camp|event|equipment/i, Tent],
  [/other/i, Package],
];

function CategoryIcon({ name }) {
  const Icon = icons.find(([pattern]) => pattern.test(name))?.[1] || Tag;
  return <span className="inline-flex rounded-full bg-blue-50 p-2.5 text-blue-600"><Icon size={20} aria-hidden /></span>;
}

function slugify(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function CategoryDialog({ type, category, toggle, categories, onClose, onSaved }) {
  const [name, setName] = useState(category?.name ?? '');
  const [slug, setSlug] = useState(category?.slug ?? '');
  const [customSlug, setCustomSlug] = useState(Boolean(category));
  const [description, setDescription] = useState(category?.description ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const fixedSlug = type === 'RENTAL' && ['vehicles', 'equipment'].includes(category?.slug);
  const action = toggle ? (category.isActive ? 'Deactivate' : 'Activate') : category ? 'Edit' : 'Add';

  async function save() {
    if (saving) return;
    if (!toggle) {
      if (!name.trim() || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 120) {
        setError('Enter a name and a slug with lowercase letters, digits and single hyphens.');
        return;
      }
      const others = categories.filter(c => c.id !== category?.id);
      if (others.some(c => c.slug === slug || (c.type === type && c.name.toLowerCase() === name.trim().toLowerCase()))) {
        setError('Choose a unique slug across both tabs and a unique name within this tab.');
        return;
      }
    }
    setSaving(true);
    setError('');
    const changes = toggle ? { isActive: !category.isActive }
      : { name: name.trim(), slug, description: description.trim() || null };
    try {
      const response = category
        ? await api.put('/categories/' + category.id, changes)
        : await api.post('/categories', { ...changes, type });
      onSaved(response.data.data.category);
    } catch (err) {
      setError(extractApiError(err, 'Unable to save this category.'));
      setSaving(false);
    }
  }

  return (
    <ManagementDialog
      title={`${action} ${tabs[type]} Category${toggle ? '?' : ''}`}
      description={toggle
        ? `“${name}” will ${category.isActive ? 'no longer be available' : 'be available again'} for new listings. Existing listings will keep their category.`
        : undefined}
      busy={saving}
      error={error}
      warning={toggle && category.isActive}
      onClose={onClose}
      onSubmit={save}
      confirm={action === 'Edit' ? 'Save Changes' : action + ' Category'}
    >
      {!toggle && (
          <>
            <label className="block text-xs font-semibold text-slate-700">Name
              <input required maxLength={100} className={input} value={name} onChange={e => {
                setName(e.target.value);
                if (!customSlug) setSlug(slugify(e.target.value));
              }} />
            </label>
            <label className="block text-xs font-semibold text-slate-700">Slug
              <input readOnly={fixedSlug} required maxLength={120} className={input} value={slug} onChange={e => {
                setCustomSlug(true);
                setSlug(e.target.value.toLowerCase());
              }} />
              {fixedSlug && <span className="text-xs font-normal text-slate-500">This slug determines the rental form and cannot be changed here.</span>}
            </label>
            <label className="block text-xs font-semibold text-slate-700">Description (optional)
              <textarea rows={3} maxLength={255} className={input} value={description} onChange={e => setDescription(e.target.value)} />
            </label>
          </>
        )}
    </ManagementDialog>
  );
}

export default function CategoriesPage() {
  const { headerActions } = useOutletContext();
  const [page, setPage] = useState(1);
  const [type, setType] = useState('MARKETPLACE');
  const [categories, setCategories] = useState(null);
  const [modal, setModal] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    api.get('/categories/admin/list').then(response => {
      if (active) setCategories(response.data.data.categories);
    }).catch(err => {
      if (active) setError(extractApiError(err, 'Could not load categories.'));
    });
    return () => { active = false; };
  }, [attempt]);

  function saved(category) {
    const old = categories.find(row => row.id === category.id);
    const updated = { ...old, ...category };
    const next = [...categories.filter(row => row.id !== category.id), updated]
      .sort((a, b) => a.name.localeCompare(b.name));
    setCategories(next);
    const index = next.filter(row => row.type === type).indexOf(updated);
    setPage(Math.floor(index / PAGE_LIMIT) + 1);
    setModal(null);
  }

  const rows = categories?.filter(c => c.type === type);
  return (
    <section className="space-y-4">
      {headerActions && createPortal(
        <button className={primary} disabled={!categories} onClick={() => setModal({})} aria-label="Add Category">
          <Plus size={18} strokeWidth={3} /><span className="hidden sm:inline">Add Category</span>
        </button>, headerActions)}
      <div className="flex flex-wrap items-center gap-2">
        {Object.entries(tabs).map(([key, label]) => (
          <FilterPill key={key} selected={type === key} onClick={() => { setType(key); setPage(1); }}>
            {label} Categories
          </FilterPill>
        ))}
      </div>
      {error ? <p role="alert" className="text-sm text-red-600">{error}
        <button className="ml-3 underline" onClick={() => { setError(''); setAttempt(n => n + 1); }}>Retry</button>
      </p> : !rows ? <p role="status">Loading categories…</p> : (
        <>
          <ManagementTable headings={<>
            {['Icon', 'Name', 'Slug', 'Listings Count', 'Status'].map(h =>
              <th key={h} className="whitespace-nowrap px-4 py-3.5">{h}</th>)}
            <th className="px-5 py-3.5 text-right">Actions</th>
          </>}>
              {rows.slice((page - 1) * PAGE_LIMIT, page * PAGE_LIMIT).map(c => {
                const count = c._count?.[type === 'MARKETPLACE' ? 'marketplaceProducts' : 'rentalListings'] ?? 0;
                return (
                  <tr key={c.id} className="transition-colors hover:bg-slate-50/70">
                    <td className="w-20 px-4 py-3.5"><CategoryIcon name={c.name} /></td>
                    <th scope="row" className="max-w-xs break-words px-4 font-medium">{c.name}</th>
                    <td className="max-w-56 break-words px-4 font-mono text-[13px] text-slate-500">{c.slug}</td>
                    <td className="whitespace-nowrap px-4">{count.toLocaleString()} {count === 1 ? 'listing' : 'listings'}</td>
                    <td className="px-4"><span className={'inline-flex rounded-md px-2.5 py-1 text-[11px] font-semibold leading-none ' + (c.isActive ? 'bg-emerald-500 text-white' : 'bg-slate-500 text-white')}>
                      {c.isActive ? 'Active' : 'Inactive'}
                    </span></td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <button className="mr-4 text-[13px] font-medium text-[#2563EB] hover:text-blue-700" onClick={() => setModal({ category: c })}>Edit</button>
                      <button className={`h-8 min-w-[94px] rounded-lg border bg-white px-3 text-[12.5px] font-medium transition-colors ${c.isActive
                        ? 'border-red-300 text-[#EF4444] hover:bg-red-50'
                        : 'border-blue-400 text-[#2563EB] hover:bg-blue-50'}`} onClick={() => setModal({ category: c, toggle: true })}>{c.isActive ? 'Deactivate' : 'Activate'}</button>
                    </td>
                  </tr>
                );
              })}
              {!rows.length && <tr><td colSpan={6} className="p-8 text-center text-slate-500">No {tabs[type].toLowerCase()} categories yet.</td></tr>}
          </ManagementTable>
          <Pagination page={page} limit={PAGE_LIMIT} total={rows.length}
            totalPages={Math.max(1, Math.ceil(rows.length / PAGE_LIMIT))} onPageChange={setPage} />
        </>
      )}
      {modal && <CategoryDialog {...modal} type={type} categories={categories} onClose={() => setModal(null)} onSaved={saved} />}
    </section>
  );
}
