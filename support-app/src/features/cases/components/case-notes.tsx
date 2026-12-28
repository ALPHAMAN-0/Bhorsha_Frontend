'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Textarea } from '@/components/ui/field';

type Note = { by: string; time: string; text: string };

export function CaseNotes({ initialNotes }: { initialNotes: Note[] }) {
  const [notes, setNotes] = useState(initialNotes);
  const [draft, setDraft] = useState('');
  const [saved, setSaved] = useState(false);

  function addNote() {
    if (!draft.trim()) return;
    setNotes((current) => [...current, { by: 'Mahbuba Nasrin', time: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }), text: draft.trim() }]);
    setDraft('');
    setSaved(true);
  }

  return (
    <Card>
      <CardHeader title="Notes" />
      <CardBody>
        <div className="min-h-36 space-y-4">
          {notes.length ? notes.map((note, index) => <div key={`${note.time}-${index}`} className="flex gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#d5f0ec] text-xs font-medium text-[#075b53]">{note.by.split(/\s+/).map((part) => part[0]).slice(0, 2).join('')}</span><div className="min-w-0"><p className="text-xs font-medium text-slate-900">{note.by}, {note.time}</p><p className="mt-0.5 text-[13px] leading-5 text-slate-600">{note.text}</p></div></div>) : <p className="text-sm text-slate-500">No staff notes yet.</p>}
        </div>
        <div className="mt-4">
          <label htmlFor="case-note" className="mb-1 block text-sm font-medium text-slate-800">Add a note</label>
          <Textarea id="case-note" rows={4} maxLength={2000} value={draft} onChange={(event) => { setDraft(event.target.value); setSaved(false); }} placeholder="Only staff can see notes" />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p aria-live="polite" className="text-xs text-slate-500">{saved ? 'Added to this page as a local draft.' : 'Notes are not yet connected to a save service.'}</p>
            <Button variant="secondary" onClick={addNote} disabled={!draft.trim()} className="min-w-28 rounded-full bg-[#edf8f6] text-[#075b53]">Save note</Button>
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
