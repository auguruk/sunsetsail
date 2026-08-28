import { FormEvent, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { CompetitionDetail as CompetitionDetailType, ResultsResponse } from '../api/types';
import { Badge, Button, Card, EmptyState, ErrorText, Input, Label, PageHeader, Select } from '../components/ui';
import { ordinal } from '../lib/time';

type Tab = 'competitors' | 'races' | 'results';

export function CompetitionDetail() {
  const { id } = useParams();
  const [competition, setCompetition] = useState<CompetitionDetailType | null>(null);
  const [tab, setTab] = useState<Tab>('races');

  function refresh() {
    api.get<CompetitionDetailType>(`/competitions/${id}`).then(setCompetition);
  }

  useEffect(refresh, [id]);

  if (!competition) return <div className="text-sm text-white/40">Loading…</div>;

  return (
    <div>
      <PageHeader
        title={competition.name}
        subtitle={`${competition.competitors.length} competitor${competition.competitors.length === 1 ? '' : 's'} · ${competition.races.length} race${competition.races.length === 1 ? '' : 's'}`}
      />

      <div className="mb-6 flex gap-1 border-b border-white/10">
        {(['races', 'competitors', 'results'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium capitalize transition ${
              tab === t ? 'border-teal-400 text-white' : 'border-transparent text-white/40 hover:text-white/70'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'competitors' && <CompetitorsTab competition={competition} onChanged={refresh} />}
      {tab === 'races' && <RacesTab competition={competition} onChanged={refresh} />}
      {tab === 'results' && <ResultsTab competition={competition} onChanged={refresh} />}
    </div>
  );
}

function CompetitorsTab({ competition, onChanged }: { competition: CompetitionDetailType; onChanged: () => void }) {
  return (
    <div className="grid gap-6 md:grid-cols-[1fr_320px]">
      <Card className="overflow-hidden">
        {competition.competitors.length === 0 ? (
          <div className="p-6">
            <EmptyState>No competitors yet — add your first one.</EmptyState>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wide text-white/40">
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Room</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {competition.competitors.map((c) => (
                <tr key={c.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.03]">
                  <td className="px-5 py-3 text-white">{c.name}</td>
                  <td className="px-5 py-3 text-white/70">{c.roomNumber}</td>
                  <td className="px-5 py-3 text-right">
                    <Button
                      variant="danger"
                      onClick={async () => {
                        if (!confirm(`Remove competitor "${c.name}"?`)) return;
                        await api.del(`/competitors/${c.id}`);
                        onChanged();
                      }}
                    >
                      Remove
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      <Card className="h-fit p-5">
        <h2 className="mb-3 text-sm font-semibold text-white">Add a competitor</h2>
        <AddCompetitorForm competitionId={competition.id} onAdded={onChanged} />
      </Card>
    </div>
  );
}

function AddCompetitorForm({ competitionId, onAdded }: { competitionId: number; onAdded: () => void }) {
  const [name, setName] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.post(`/competitions/${competitionId}/competitors`, { name, roomNumber });
      setName('');
      setRoomNumber('');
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
        <Label htmlFor="competitor-name">Name</Label>
        <Input id="competitor-name" required value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div>
        <Label htmlFor="competitor-room">Room number</Label>
        <Input id="competitor-room" required value={roomNumber} onChange={(e) => setRoomNumber(e.target.value)} />
      </div>
      <ErrorText>{error}</ErrorText>
      <Button type="submit" className="w-full" disabled={submitting}>
        Add competitor
      </Button>
    </form>
  );
}

function RacesTab({ competition, onChanged }: { competition: CompetitionDetailType; onChanged: () => void }) {
  const [showForm, setShowForm] = useState(false);

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setShowForm((v) => !v)} variant={showForm ? 'secondary' : 'primary'}>
          {showForm ? 'Cancel' : '+ New race'}
        </Button>
      </div>

      {showForm && (
        <Card className="mb-4 p-5">
          <NewRaceForm
            competitionId={competition.id}
            onCreated={() => {
              setShowForm(false);
              onChanged();
            }}
          />
        </Card>
      )}

      {competition.races.length === 0 ? (
        <EmptyState>No races yet — create one to start entering times.</EmptyState>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {competition.races.map((r) => (
            <Link key={r.id} to={`/races/${r.id}`}>
              <Card className="p-5 transition hover:border-teal-500/40 hover:bg-navy-900">
                <h3 className="font-semibold text-white">{r.name}</h3>
                <p className="mt-1 text-xs text-white/40">{r.raceDate ? new Date(r.raceDate).toLocaleDateString() : 'No date set'}</p>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function NewRaceForm({ competitionId, onCreated }: { competitionId: number; onCreated: () => void }) {
  const [name, setName] = useState('');
  const [raceDate, setRaceDate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.post(`/competitions/${competitionId}/races`, { name, raceDate: raceDate || null });
      onCreated();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3">
      <div className="min-w-[200px] flex-1">
        <Label htmlFor="race-name">Race name</Label>
        <Input id="race-name" required autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Race 1" />
      </div>
      <div>
        <Label htmlFor="race-date">Date</Label>
        <Input id="race-date" type="date" value={raceDate} onChange={(e) => setRaceDate(e.target.value)} />
      </div>
      <Button type="submit" disabled={submitting}>
        Create
      </Button>
      <ErrorText>{error}</ErrorText>
    </form>
  );
}

function ResultsTab({ competition, onChanged }: { competition: CompetitionDetailType; onChanged: () => void }) {
  const [results, setResults] = useState<ResultsResponse | null>(null);

  function refreshResults() {
    api.get<ResultsResponse>(`/competitions/${competition.id}/results`).then(setResults);
  }

  useEffect(refreshResults, [competition.id]);

  return (
    <div className="space-y-6">
      <ScoringSettingsForm
        competition={competition}
        onSaved={() => {
          onChanged();
          refreshResults();
        }}
      />

      {results == null ? (
        <div className="text-sm text-white/40">Loading…</div>
      ) : results.standings.length === 0 ? (
        <EmptyState>Add competitors to see results.</EmptyState>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wide text-white/40">
                <th className="px-5 py-3 font-medium">Rank</th>
                <th className="px-5 py-3 font-medium">Competitor</th>
                <th className="px-5 py-3 font-medium">Room</th>
                {results.races.map((r) => (
                  <th key={r.id} className="px-3 py-3 text-center font-medium">
                    {r.name}
                  </th>
                ))}
                <th className="px-5 py-3 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {results.standings.map((row) => (
                <tr key={row.competitorId} className="border-b border-white/5 last:border-0 hover:bg-white/[0.03]">
                  <td className="px-5 py-3">
                    <Badge tone={row.rank === 1 ? 'gold' : 'default'}>{ordinal(row.rank)}</Badge>
                  </td>
                  <td className="px-5 py-3 font-medium text-white">{row.name}</td>
                  <td className="px-5 py-3 text-white/60">{row.roomNumber}</td>
                  {row.pointsByRace.map((p, i) => (
                    <td
                      key={i}
                      className={`px-3 py-3 text-center ${row.discardedByRace[i] ? 'font-medium text-red-400' : 'text-white/70'}`}
                    >
                      {p}
                    </td>
                  ))}
                  <td className="px-5 py-3 text-right text-base font-bold text-white">{row.totalPoints}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {competition.discards > 0 && (
            <p className="border-t border-white/10 px-5 py-3 text-xs text-white/40">
              <span className="font-medium text-red-400">Red</span> scores are discarded (best {competition.discards}{' '}
              discard{competition.discards === 1 ? '' : 's'} applied) and excluded from the total.
            </p>
          )}
        </Card>
      )}
    </div>
  );
}

function ScoringSettingsForm({ competition, onSaved }: { competition: CompetitionDetailType; onSaved: () => void }) {
  const [discards, setDiscards] = useState(String(competition.discards));
  const [excludeDnsDnf, setExcludeDnsDnf] = useState(competition.excludeDnsDnf);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  const dirty = Number(discards || '0') !== competition.discards || excludeDnsDnf !== competition.excludeDnsDnf;

  async function handleSave() {
    setError(null);
    setSaving(true);
    try {
      await api.put(`/competitions/${competition.id}`, {
        name: competition.name,
        discards: Number(discards) || 0,
        excludeDnsDnf,
      });
      setSavedAt(Date.now());
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="p-5">
      <h2 className="mb-3 text-sm font-semibold text-white">Scoring rules</h2>
      <div className="flex flex-wrap items-end gap-4">
        <div className="w-32">
          <Label htmlFor="settings-discards">Discards allowed</Label>
          <Input
            id="settings-discards"
            type="number"
            min={0}
            value={discards}
            onChange={(e) => setDiscards(e.target.value.replace(/\D/g, ''))}
          />
        </div>
        <div className="w-48">
          <Label htmlFor="settings-exclude">Exclude DNS/DNF</Label>
          <Select
            id="settings-exclude"
            value={excludeDnsDnf ? 'yes' : 'no'}
            onChange={(e) => setExcludeDnsDnf(e.target.value === 'yes')}
          >
            <option value="no">No — score max points</option>
            <option value="yes">Yes — score 0</option>
          </Select>
        </div>
        <Button onClick={handleSave} disabled={saving || !dirty}>
          {saving ? 'Saving…' : 'Save'}
        </Button>
        {savedAt && !dirty && !error && <span className="text-sm text-teal-400">Saved.</span>}
      </div>
      <ErrorText>{error}</ErrorText>
      <p className="mt-2 text-xs text-white/40">
        Discards drop each competitor's worst-scoring races from their total (shown in red below). Excluding DNS/DNF
        scores those results as 0 instead of the race's maximum points. Both apply immediately to the table below and
        can be changed at any time.
      </p>
    </Card>
  );
}
