import { FormEvent, useEffect, useState } from 'react';
import { api, ApiError } from '../api/client';
import { Boat } from '../api/types';
import { Button, Card, EmptyState, ErrorText, Input, Label, PageHeader } from '../components/ui';

export function Boats() {
  const [boats, setBoats] = useState<Boat[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);

  function refresh() {
    api.get<Boat[]>('/boats').then(setBoats).catch((e) => setError(e.message));
  }

  useEffect(refresh, []);

  return (
    <div>
      <PageHeader title="Boats" subtitle="Maintain your fleet and their handicaps." />
      <div className="grid gap-6 md:grid-cols-[1fr_320px]">
        <Card className="overflow-hidden">
          {boats == null ? (
            <div className="p-6 text-sm text-white/40">Loading…</div>
          ) : boats.length === 0 ? (
            <div className="p-6">
              <EmptyState>No boats yet — add your first one.</EmptyState>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wide text-white/40">
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-5 py-3 font-medium">Handicap</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {boats.map((boat) =>
                  editingId === boat.id ? (
                    <EditRow
                      key={boat.id}
                      boat={boat}
                      onDone={() => {
                        setEditingId(null);
                        refresh();
                      }}
                      onCancel={() => setEditingId(null)}
                    />
                  ) : (
                    <tr key={boat.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.03]">
                      <td className="px-5 py-3 text-white">{boat.name}</td>
                      <td className="px-5 py-3 font-mono text-white/70">{boat.handicap}</td>
                      <td className="px-5 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" onClick={() => setEditingId(boat.id)}>
                            Edit
                          </Button>
                          <Button
                            variant="danger"
                            onClick={async () => {
                              if (!confirm(`Delete boat "${boat.name}"?`)) return;
                              await api.del(`/boats/${boat.id}`);
                              refresh();
                            }}
                          >
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          )}
        </Card>

        <Card className="h-fit p-5">
          <h2 className="mb-3 text-sm font-semibold text-white">Add a boat</h2>
          <AddBoatForm onAdded={refresh} />
          <ErrorText>{error}</ErrorText>
        </Card>
      </div>
    </div>
  );
}

function AddBoatForm({ onAdded }: { onAdded: () => void }) {
  const [name, setName] = useState('');
  const [handicap, setHandicap] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.post('/boats', { name, handicap: Number(handicap) });
      setName('');
      setHandicap('');
      onAdded();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <Label htmlFor="boat-name">Boat name</Label>
        <Input id="boat-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Wind Dancer" />
      </div>
      <div>
        <Label htmlFor="boat-handicap">Handicap</Label>
        <Input
          id="boat-handicap"
          required
          inputMode="numeric"
          pattern="[0-9]{4}"
          maxLength={4}
          value={handicap}
          onChange={(e) => setHandicap(e.target.value.replace(/\D/g, '').slice(0, 4))}
          placeholder="e.g. 1050"
        />
      </div>
      <ErrorText>{error}</ErrorText>
      <Button type="submit" className="w-full" disabled={submitting}>
        Add boat
      </Button>
    </form>
  );
}

function EditRow({ boat, onDone, onCancel }: { boat: Boat; onDone: () => void; onCancel: () => void }) {
  const [name, setName] = useState(boat.name);
  const [handicap, setHandicap] = useState(String(boat.handicap));
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setError(null);
    try {
      await api.put(`/boats/${boat.id}`, { name, handicap: Number(handicap) });
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong');
    }
  }

  return (
    <tr className="border-b border-white/5 bg-white/[0.03]">
      <td className="px-5 py-2">
        <Input value={name} onChange={(e) => setName(e.target.value)} />
      </td>
      <td className="px-5 py-2">
        <Input
          inputMode="numeric"
          maxLength={4}
          value={handicap}
          onChange={(e) => setHandicap(e.target.value.replace(/\D/g, '').slice(0, 4))}
        />
      </td>
      <td className="px-5 py-2">
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={save}>
            Save
          </Button>
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        </div>
        {error && <p className="mt-1 text-right text-xs text-red-400">{error}</p>}
      </td>
    </tr>
  );
}
