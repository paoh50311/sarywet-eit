import { useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  Pin,
  PinOff,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { Language, NoteCategory, PrivateNote } from '../types/vault';
import { formatShortDate, getNoteCategoryLabel, tr } from '../lib/i18n';
import { createId } from '../lib/vaultStorage';

interface NotesViewProps {
  notes: PrivateNote[];
  language: Language;
  onSaveNote: (note: PrivateNote) => void;
  onDeleteNote: (id: string) => void;
  onTogglePin: (note: PrivateNote) => void;
  onToast: (message: string) => void;
}

const NOTE_CATEGORIES: Array<'all' | NoteCategory> = [
  'all',
  'personal',
  'emergency',
  'travel',
  'document',
  'other',
];

export function NotesView({
  notes,
  language,
  onSaveNote,
  onDeleteNote,
  onTogglePin,
  onToast,
}: NotesViewProps) {
  const [filter, setFilter] = useState<'all' | NoteCategory>('all');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<PrivateNote | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<NoteCategory>('personal');
  const [pinned, setPinned] = useState(false);

  const filtered = notes.filter((n) => {
    if (filter !== 'all' && n.category !== filter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
    );
  });

  const openCreate = () => {
    setEditingNote(null);
    setTitle('');
    setContent('');
    setCategory(filter === 'all' ? 'personal' : filter);
    setPinned(false);
    setSheetOpen(true);
  };

  const openEdit = (note: PrivateNote) => {
    setEditingNote(note);
    setTitle(note.title);
    setContent(note.content);
    setCategory(note.category);
    setPinned(note.pinned);
    setSheetOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const now = new Date().toISOString();
    const record: PrivateNote = {
      id: editingNote ? editingNote.id : createId('note'),
      title: title.trim().slice(0, 160),
      content: content.trim().slice(0, 5000),
      category,
      pinned,
      createdAt: editingNote ? editingNote.createdAt : now,
      updatedAt: now,
    };
    onSaveNote(record);
    setSheetOpen(false);
    onToast(
      editingNote
        ? tr(language, {
            my: 'မှတ်စုကို ပြင်ဆင်သိမ်းဆည်းပြီးပါပြီ',
            en: 'Note updated',
            blk: 'ဖျင်သိမ်ꩻထွူလဲဉ်း မတ်တောင်ꩻ',
            shn: 'မႄးသိမ်းလိၵ်ႈမၢႆတွင်းယဝ်ႉၶႃႈ',
          })
        : tr(language, {
            my: 'မှတ်စုအသစ် သိမ်းဆည်းပြီးပါပြီ',
            en: 'Note saved securely',
            blk: 'သိမ်ꩻခါꩻထွူလဲဉ်း မတ်တောင်ꩻတသာ',
            shn: 'သိမ်းလိၵ်ႈမၢႆတွင်းမႂ်ႇယဝ်ႉၶႃႈ',
          })
    );
  };

  const handleCopy = (note: PrivateNote) => {
    const text = note.content ? `${note.title}\n${note.content}` : note.title;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(note.id);
    onToast(
      tr(language, {
        my: 'မှတ်စုကို ကူးယူပြီးပါပြီ',
        en: 'Note copied',
        blk: 'ကူꩻထွူလဲဉ်း မတ်တောင်ꩻ',
        shn: 'ထုတ်ႇဢဝ်လိၵ်ႈမၢႆတွင်းယဝ်ႉၶႃႈ',
      })
    );
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-4">
      {/* Section Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg font-extrabold text-[#121C1A] dark:text-white text-3d-hero">
            {tr(language, {
              my: 'ကိုယ်ပိုင် မှတ်စုများ',
              en: 'Private Notes',
              blk: 'နမ်းပဲင်ႏ မတ်တောင်ꩻဖုံႏ',
              shn: 'လိၵ်ႈမၢႆတွင်းသုၼ်ႇတူဝ်',
            })}
          </h1>
          <p className="text-xs text-[#52605D] dark:text-[#9FB0AB]">
            {tr(language, {
              my: 'အရေးပေါ်ဖုန်းနံပါတ်၊ UID၊ လိပ်စာနှင့် ခရီးသွားမှတ်စုများ။',
              en: 'Emergency numbers, UID codes, travel checklists.',
              blk: 'ဖုန်းဂဏန်ꩻအရေꩻပေါ်၊ UID၊ လိပ်စာတွမ်ႏ လွေꩻတဖူꩻမတ်တောင်ꩻ။',
              shn: 'မၢႆၾူၼ်းၶိုၵ်ႉၶၢၵ်ႇ၊ UID၊ တီႈယူႇ လႄႈ ၶၢဝ်းတၢင်း။',
            })}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="btn-3d min-h-[42px] px-3.5 rounded-xl bg-[#0F5C4D] hover:bg-[#0B463B] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer text-3d-white"
        >
          <Plus className="w-4 h-4" />
          <span>
            {tr(language, {
              my: 'မှတ်စုအသစ်',
              en: 'New Note',
              blk: 'မတ်တောင်ꩻတသာ',
              shn: 'မၢႆတွင်းမႂ်ႇ',
            })}
          </span>
        </button>
      </div>

      {/* Search with LED border */}
      <div className="led-box-slim rounded-xl">
        <div className="relative rounded-[10.5px] bg-white/95 dark:bg-[#101E1A]/95">
          <Search className="w-4 h-4 text-[#73827F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr(language, {
              my: 'မှတ်စု ရှာဖွေရန်...',
              en: 'Search notes...',
              blk: 'ထိုမ်ႏမတ်တောင်ꩻ...',
              shn: 'ၶူၼ်ႉႁႃလိၵ်ႈမၢႆတွင်း...',
            })}
            className="w-full h-11 pl-10 pr-3 rounded-[10.5px] bg-transparent text-sm text-[#121C1A] dark:text-[#ECF1EF] placeholder:text-[#73827F]"
          />
        </div>
      </div>

      {/* Category filter strip */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-black/5 dark:bg-white/6 border border-black/5 dark:border-white/10 overflow-x-auto no-scrollbar">
        {NOTE_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              filter === cat
                ? 'bg-white dark:bg-[#162924] text-[#121C1A] dark:text-white shadow-xs'
                : 'text-[#52605D] dark:text-[#9AA8A4] hover:text-[#121C1A] dark:hover:text-white'
            }`}
          >
            {cat === 'all'
              ? `${tr(language, {
                  my: 'အားလုံး',
                  en: 'All',
                  blk: 'ကားကအဝ်ႏ',
                  shn: 'တင်းမူတ်း',
                })} (${notes.length})`
              : getNoteCategoryLabel(cat, language)}
          </button>
        ))}
      </div>

      {/* Notes list */}
      {filtered.length === 0 ? (
        <div className="led-box rounded-2xl">
          <div className="bg-white/95 dark:bg-[#101E1A]/95 rounded-[14px] p-8 text-center space-y-3">
            <p className="text-sm font-bold text-[#121C1A] dark:text-white text-3d">
              {search.trim() || filter !== 'all'
                ? tr(language, {
                    my: 'ကိုက်ညီသော မှတ်စု မတွေ့ပါ',
                    en: 'No matching notes found',
                    blk: 'မော့ꩻတဝ်းမတ်တောင်ꩻ',
                    shn: 'ဢမ်ႇႁၼ်လိၵ်ႈမၢႆတွင်း',
                  })
                : tr(language, {
                    my: 'သိမ်းထားသော မှတ်စု မရှိသေးပါ',
                    en: 'No notes yet',
                    blk: 'မတ်တောင်ꩻ အဲဉ်ထဝ်းဒွိုန်း',
                    shn: 'ပႆႇမီးလိၵ်ႈမၢႆတွင်းၶႃႈ',
                  })}
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="btn-3d min-h-[44px] px-4 rounded-xl bg-[#0F5C4D] hover:bg-[#0B463B] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer text-3d-white"
            >
              <Plus className="w-4 h-4" />
              <span>
                {tr(language, {
                  my: 'ပထမဆုံး မှတ်စုရေးရန်',
                  en: 'Write First Note',
                  blk: 'တဲမ်းမတ်တောင်ꩻအရီးသွတ်ꩻ',
                  shn: 'တႅမ်ႈလိၵ်ႈမၢႆတွင်းဢွၼ်တၢင်းသုတ်း',
                })}
              </span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((note) => (
            <div key={note.id} className="led-box rounded-2xl">
              <article className="bg-white/95 dark:bg-[#101E1A]/95 rounded-[14px] p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] text-[#52605D] dark:text-[#9FB0AB]">
                      <span>{getNoteCategoryLabel(note.category, language)}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums">
                        {formatShortDate(note.updatedAt, language)}
                      </span>
                      {note.pinned && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className="text-[#16A34A] dark:text-[#4ADE80] font-semibold">
                            {tr(language, {
                              my: 'ထိပ်ဆုံးတွဲ',
                              en: 'Pinned',
                              blk: 'တွဲꩻကီသွတ်ꩻ',
                              shn: 'ပၵ်းဝႆႉၼိူဝ်',
                            })}
                          </span>
                        </>
                      )}
                    </p>
                    <h2 className="text-[15.5px] font-extrabold text-[#121C1A] dark:text-white leading-snug mt-0.5 break-words text-3d">
                      {note.title}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => onTogglePin(note)}
                    className={`min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center shrink-0 cursor-pointer ${
                      note.pinned
                        ? 'text-[#16A34A] dark:text-[#4ADE80] bg-[#22C55E]/15'
                        : 'text-[#73827F] hover:bg-black/5 dark:hover:bg-white/10'
                    }`}
                    aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
                  >
                    {note.pinned ? (
                      <PinOff className="w-4 h-4" />
                    ) : (
                      <Pin className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {note.content && (
                  <p className="text-sm text-[#2A3734] dark:text-[#CED7D4] whitespace-pre-wrap leading-relaxed break-words">
                    {note.content}
                  </p>
                )}

                <div className="pt-2 border-t border-black/8 dark:border-white/10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopy(note)}
                      className="min-h-[38px] px-3 rounded-lg bg-[#F6F8F7] dark:bg-[#162924] text-xs font-semibold text-[#121C1A] dark:text-[#ECF1EF] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedId === note.id ? (
                        <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[#3B82F6]" />
                      )}
                      <span>
                        {copiedId === note.id
                          ? tr(language, { my: 'ကူးပြီး', en: 'Copied', blk: 'ကူꩻထွူ', shn: 'ယဝ်ႉ' })
                          : tr(language, { my: 'ကူးယူ', en: 'Copy', blk: 'ကူꩻ', shn: 'ထုတ်ႇ' })}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEdit(note)}
                      className="min-h-[38px] px-3 rounded-lg bg-[#F6F8F7] dark:bg-[#162924] text-xs font-semibold text-[#52605D] dark:text-[#9FB0AB] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>
                        {tr(language, { my: 'ပြင်ဆင်', en: 'Edit', blk: 'ဖျင်', shn: 'မႄး' })}
                      </span>
                    </button>
                  </div>

                  {confirmDeleteId === note.id ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteNote(note.id);
                          setConfirmDeleteId(null);
                          onToast(
                            tr(language, {
                              my: 'မှတ်စု ဖျက်ပြီးပါပြီ',
                              en: 'Note deleted',
                              blk: 'ယားကုဲင်ထွူလဲဉ်း',
                              shn: 'မွတ်ႇပႅတ်ႈယဝ်ႉၶႃႈ',
                            })
                          );
                        }}
                        className="min-h-[36px] px-2.5 rounded-lg bg-[#DC2626] text-white text-xs font-semibold cursor-pointer"
                      >
                        {tr(language, { my: 'ဖျက်မည်', en: 'Delete', blk: 'ယားကုဲင်', shn: 'မွတ်ႇ' })}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[36px] px-2 rounded-lg bg-black/8 dark:bg-white/10 text-xs cursor-pointer"
                      >
                        {tr(language, { my: 'မဖျက်', en: 'No', blk: 'မွေးတဝ်း', shn: 'ဢမ်ႇ' })}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(note.id)}
                      className="min-h-[38px] min-w-[38px] rounded-lg hover:bg-red-500/10 text-[#73827F] hover:text-[#DC2626] inline-flex items-center justify-center cursor-pointer"
                      aria-label="Delete note"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </article>
            </div>
          ))}
        </div>
      )}

      {/* Bottom Sheet Composer */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end justify-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-[#101E1A] w-full max-w-[430px] max-h-[88dvh] rounded-t-3xl border-t border-x border-black/10 dark:border-white/15 flex flex-col overflow-hidden pb-safe">
            <div className="led-line-bar w-full" />
            <div className="w-10 h-1 bg-[#CFD8D4] dark:bg-[#2E443E] rounded-full mx-auto mt-2.5" />
            <div className="px-5 py-3.5 border-b border-black/8 dark:border-white/10 flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#121C1A] dark:text-white text-3d">
                {editingNote
                  ? tr(language, {
                      my: 'မှတ်စု ပြင်ဆင်ရန်',
                      en: 'Edit Note',
                      blk: 'ဖျင်မတ်တောင်ꩻ',
                      shn: 'မႄးလိၵ်ႈမၢႆတွင်း',
                    })
                  : tr(language, {
                      my: 'မှတ်စုအသစ် ရေးရန်',
                      en: 'New Note',
                      blk: 'တဲမ်းမတ်တောင်ꩻတသာ',
                      shn: 'တႅမ်ႈလိၵ်ႈမၢႆတွင်းမႂ်ႇ',
                    })}
              </h2>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center text-[#52605D] dark:text-[#9AA8A4] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#52605D] dark:text-[#9FB0AB] mb-1">
                  {tr(language, {
                    my: 'ခေါင်းစဉ် *',
                    en: 'Title *',
                    blk: 'ခေါင်းစဉ် *',
                    shn: 'ႁူဝ်ၶေႃႈ *',
                  })}
                </label>
                <div className="led-box-slim rounded-xl">
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={tr(language, {
                      my: 'ဥပမာ — အရေးပေါ်ဖုန်းနံပါတ်များ',
                      en: 'e.g. Emergency phone numbers',
                      blk: 'ဥပမာႏ — ဖုန်းဂဏန်ꩻအရေꩻပေါ်',
                      shn: 'ပိူင်ယၢင်ႇ — မၢႆၾူၼ်းၶိုၵ်ႉၶၢၵ်ႇ',
                    })}
                    className="w-full h-11 px-3 rounded-[10.5px] bg-white dark:bg-[#0B1613] text-sm text-[#121C1A] dark:text-[#ECF1EF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#52605D] dark:text-[#9FB0AB] mb-1">
                    {tr(language, {
                      my: 'အမျိုးအစား',
                      en: 'Category',
                      blk: 'အမျိုꩻအစာꩻ',
                      shn: 'မဵဝ်းမၼ်း',
                    })}
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as NoteCategory)}
                    className="w-full h-11 px-3 rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#0B1613] text-sm text-[#121C1A] dark:text-[#ECF1EF]"
                  >
                    {NOTE_CATEGORIES.filter((c): c is NoteCategory => c !== 'all').map((c) => (
                      <option key={c} value={c}>
                        {getNoteCategoryLabel(c, language)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => setPinned((p) => !p)}
                    className={`w-full h-11 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      pinned
                        ? 'bg-[#22C55E]/15 border-[#22C55E]/50 text-[#16A34A] dark:text-[#4ADE80]'
                        : 'bg-white dark:bg-[#0B1613] border-black/15 dark:border-white/15 text-[#52605D] dark:text-[#9AA8A4]'
                    }`}
                  >
                    <Pin className="w-3.5 h-3.5" />
                    <span>
                      {pinned
                        ? tr(language, {
                            my: 'ထိပ်ဆုံးတွဲပြီး',
                            en: 'Pinned',
                            blk: 'တွဲꩻထွူ',
                            shn: 'ပၵ်းဝႆႉယဝ်ႉ',
                          })
                        : tr(language, {
                            my: 'ထိပ်ဆုံးတွဲ',
                            en: 'Pin Note',
                            blk: 'တွဲꩻကီသွတ်ꩻ',
                            shn: 'ပၵ်းဝႆႉၼိူဝ်',
                          })}
                    </span>
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-[#52605D] dark:text-[#9FB0AB]">
                    {tr(language, {
                      my: 'အကြောင်းအရာ',
                      en: 'Content',
                      blk: 'အကျောင်ꩻခရာႏ',
                      shn: 'လွင်ႈတၢင်း',
                    })}
                  </label>
                  <span className="text-[11px] font-mono tabular-nums text-[#73827F]">
                    {content.length}/5000
                  </span>
                </div>
                <div className="led-box-slim rounded-xl">
                  <textarea
                    rows={6}
                    maxLength={5000}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder={tr(language, {
                      my: 'ဖုန်းနံပါတ်၊ လိပ်စာ၊ UID ကုဒ်၊ ခရီးသွားစစ်ဆေးစာရင်းများ ရေးမှတ်နိုင်ပါသည်...',
                      en: 'Write phone numbers, addresses, checklists, UID codes...',
                      blk: 'တဲမ်းမတ်ခါꩻ ဖုန်းဂဏန်ꩻ၊ လိပ်စာ၊ UID ကုဒ်ဖုံႏလꩻဒျာႏ...',
                      shn: 'တႅမ်ႈမၢႆဝႆႉ မၢႆၾူၼ်း၊ တီႈယူႇ၊ UID လႆႈၶႃႈ...',
                    })}
                    className="w-full p-3 rounded-[10.5px] bg-white dark:bg-[#0B1613] text-sm text-[#121C1A] dark:text-[#ECF1EF] leading-relaxed resize-none"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  className="flex-1 min-h-[46px] rounded-xl border border-black/15 dark:border-white/15 text-sm font-semibold text-[#52605D] dark:text-[#9AA8A4] cursor-pointer"
                >
                  {tr(language, {
                    my: 'မလုပ်တော့ပါ',
                    en: 'Cancel',
                    blk: 'မာꩻတဝ်းဒွုမ်',
                    shn: 'ယႃႇႁဵတ်း',
                  })}
                </button>
                <button
                  type="submit"
                  className="btn-3d flex-1 min-h-[46px] rounded-xl bg-[#0F5C4D] hover:bg-[#0B463B] text-white text-sm font-bold cursor-pointer text-3d-white"
                >
                  {tr(language, {
                    my: 'သိမ်းဆည်းမည်',
                    en: 'Save Note',
                    blk: 'သိမ်ꩻခါꩻ',
                    shn: 'သိမ်းဝႆႉ',
                  })}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
