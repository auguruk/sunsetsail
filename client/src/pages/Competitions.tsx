import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { Competition } from '../api/types';
import { Button, Card, EmptyState, ErrorText, Input, Label, PageHeader, Select } from '../components/ui';

export function Competitions() {
  const [competitions, setCompetitions] = useState<Competition[] | null>(null);
  const [showForm, setShowForm] = useState(false);

  function refresh() {
    api.get<Competition[]>('/competitions').then(setCompetitions);
  }

  useEffect(refresh, []);

  return (
    <div>
      <PageHeader
        title="Competitions"
        subtitle="Each competition is a collection of races scored together."
        actions={
          <Button onClick={() => setShowForm((v) => !v)} variant={showForm ? 'secondary' : 'primary'}>
            {showForm ? 'Cancel' : '+ New competition'}
          </Button>
        }
      />

      {showForm && (
        <Card className="mb-6 p-5">
          <NewCompetitionForm
            onCreated={() => {
              setShowForm(false);
              refresh();
            }}
          />
        </Card>
      )}

      {competitions == null ? (
        <div className="text-sm text-white/40">Loading…</div>
      ) : competitions.length === 0 ? (
        <EmptyState>No competitions yet — create one to get started.</EmptyState>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {competitions.map((c) => (
            <Link key={c.id} to={`/competitions/${c.id}`}>
              <Card className="p-5 transition hover:border-teal-500/40 hover:bg-navy-900">
                <h3 className="font-semibold text-white">{c.name}</h3>
                <p className="mt-1 text-xs text-white/40">
                  Created {new Date(c.createdAt.replace(' ', 'T') + 'Z').toLocaleDateString()}
                </p>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function NewCompetitionForm({ onCreated }: { onCreated: () => void }) {
  const [name, setName] = useState('');
  const [discards, setDiscards] = useState('0');
  const [excludeDnsDnf, setExcludeDnsDnf] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.post('/competitions', { name, discards: Number(discards) || 0, excludeDnsDnf });
      onCreated();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3">
      <div className="min-w-[240px] flex-1">
        <Label htmlFor="competition-name">Competition name</Label>
        <Input id="competition-name" required autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Spring Series 2026" />
      </div>
      <div className="w-32">
        <Label htmlFor="competition-discards">Discards</Label>
        <Input
          id="competition-discards"
          type="number"
          min={0}
          value={discards}
          onChange={(e) => setDiscards(e.target.value.replace(/\D/g, ''))}
        />
      </div>
      <div className="w-44">
        <Label htmlFor="competition-exclude">Exclude DNS/DNF</Label>
        <Select
          id="competition-exclude"
          value={excludeDnsDnf ? 'yes' : 'no'}
          onChange={(e) => setExcludeDnsDnf(e.target.value === 'yes')}
        >
          <option value="no">No</option>
          <option value="yes">Yes</option>
        </Select>
      </div>
      <Button type="submit" disabled={submitting}>
        Create
      </Button>
      <ErrorText>{error}</ErrorText>
    </form>
  );
}
