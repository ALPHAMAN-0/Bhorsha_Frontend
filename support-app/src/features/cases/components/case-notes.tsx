'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { caseNoteSchema } from '@/features/cases/validation';
import { useSession } from '@/features/identity/hooks';
import { cn } from '@/lib/cn';

type Note = { by: string; time: string; text: string };

/** The API has no notes yet: outside the preview a note stays on this page only, and the box says so. */
export function CaseNotes({ initialNotes, preview = false, className }: { initialNotes: Note[]; preview?: boolean; className?: string }) {
  const [notes, setNotes] = useState(initialNotes);
  const [draft, setDraft] = useState('');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const { data: me } = useSession(!preview);
  const wordCount = draft.trim() ? draft.trim().split(/\s+/).length : 0;

  function addNote() {
    const parsed = caseNoteSchema.safeParse({ note: draft });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check the note.');
      setSaved(false);
      return;
    }
    setError('');
    setNotes((current) => [...current, { by: preview ? 'Mahbuba Nasrin' : me?.fullName ?? 'You', time: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }), text: parsed.data.note }]);
    setDraft('');
    setSaved(true);
  }

  return (
    <Card className={cn('flex flex-col overflow-hidden rounded-[15px] border-slate-200 shadow-[0_2px_8px_rgba(15,23,42,0.05)]', className)}>
      <div className="px-4 pt-3.5"><h2 className="text-[15px] font-medium text-slate-900">Notes</h2></div>
      <div className="flex flex-1 flex-col px-4 pb-4 pt-2.5">
        <div className="min-h-[120px] flex-1 space-y-4">
          {notes.length ? notes.map((note, index) => <div key={`${note.time}-${index}`} className="flex gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#d5f0ec] text-xs font-medium text-[#075b53]">{note.by.split(/\s+/).map((part) => part[0]).slice(0, 2).join('')}</span><div className="min-w-0"><p className="text-xs font-medium text-slate-900">{note.by}, {note.time}</p><p className="mt-0.5 text-[13px] leading-5 text-slate-600">{note.text}</p></div></div>) : <p className="text-sm text-slate-500">No notes yet.</p>}
        </div>
        <label htmlFor="case-note" className="mb-1 block text-[13px] font-medium text-slate-900">Add a note</label>
        <textarea id="case-note" rows={4} value={draft} aria-invalid={!!error} aria-describedby={error ? 'case-note-error' : 'case-note-status'} onChange={(event) => { setDraft(event.target.value); setSaved(false); setError(''); }} placeholder={preview ? 'Only staff can see notes' : 'Only on this page, for you'} className="block w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none" />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p id="case-note-status" aria-live="polite" className="text-xs text-slate-500">{preview ? (saved ? 'Note added to preview.' : `${wordCount}/200 words`) : `${wordCount}/200 words. Notes are not saved yet: they go when you leave this page.`}</p>
          <Button type="button" variant="ghost" onClick={addNote} disabled={draft.length === 0} className="h-9 min-w-[116px] rounded-full bg-[#edf8f6] px-5 text-xs font-medium text-[#075b53] shadow-none hover:bg-[#dff2ef] disabled:bg-[#edf8f6] disabled:text-slate-400">{preview ? 'Save note' : 'Add note'}</Button>
        </div>
        {error && <p id="case-note-error" role="alert" className="mt-2 text-xs text-rose-700">{error}</p>}
      </div>
    </Card>
  );
}
