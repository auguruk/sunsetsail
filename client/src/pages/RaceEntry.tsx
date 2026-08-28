import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { EntryStatus, RaceEntriesResponse, ScoredEntry } from '../api/types';
import { TimeInput } from '../components/TimeInput';
import { Badge, Button, Card, ErrorText, PageHeader, Select } from '../components/ui';
import { formatCorrected } from '../lib/time';

interface DraftEntry {
  competitorId: number;
  boatId: number | null;
  timeSeconds: number | null;
  status: EntryStatus;
}

export function RaceEntry() {
  const { id } = useParams();
  const [data, setData] = useState<RaceEntriesResponse | null>(null);
  const [drafts, setDrafts] = useState<Record<number, DraftEntry>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  function load() {
    api.get<RaceEntriesResponse>(`/races/${id}/entries`).then((res) => {
      setData(res);
      setDrafts(
        Object.fromEntries(
          res.entries.map((e) => [
            e.competitorId,
            { competitorId: e.competitorId, boatId: e.boatId, timeSeconds: e.timeSeconds, status: e.status },
          ])
        )
      );
    });
  }

  useEffect(load, [id]);

  const previewEntries: ScoredEntry[] = useMemo(() => {
    if (!data) return [];
    return computeLivePreview(data, Object.values(drafts));
  }, [data, drafts]);

  function updateDraft(competitorId: number, patch: Partial<DraftEntry>) {
    setDrafts((prev) => ({ ...prev, [competitorId]: { ...prev[competitorId], ...patch } }));
  }

  async function handleSave() {
    setError(null);
    setSaving(true);
    try {
      await api.put(`/races/${id}/entries`, { entries: Object.values(drafts) });
      setSavedAt(Date.now());
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong');
    } finally {
      setSaving(false);
    }
  }

  if (!data) return <div className="text-sm text-white/40">Loading…</div>;

  return (
    <div>
      <Link to={`/competitions/${data.race.competitionId}`} className="mb-2 inline-block text-sm text-white/40 hover:text-white">
        ← Back to competition
      </Link>
      <PageHeader
        title={data.race.name}
        subtitle={data.race.raceDate ? new Date(data.race.raceDate).toLocaleDateString() : undefined}
        actions={
          <Button onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : 'Save results'}
          </Button>
        }
      />

      <ErrorText>{error}</ErrorText>
      {savedAt && !error && <p className="mb-4 text-sm text-teal-400">Saved.</p>}
      {data.race.excludeDnsDnf && (
        <p className="mb-4 text-xs text-white/40">DNF/DNS scores 0 for this competition (instead of max points).</p>
      )}

      <Card className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-sm">
          <thead>
            <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wide text-white/40">
              <th className="px-5 py-3 font-medium">Competitor</th>
              <th className="px-4 py-3 font-medium">Boat</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Time</th>
              <th className="px-4 py-3 font-medium">Corrected</th>
              <th className="px-5 py-3 text-right font-medium">Points</th>
            </tr>
          </thead>
          <tbody>
            {data.entries.map((entry) => {
              const draft = drafts[entry.competitorId];
              const preview = previewEntries.find((p) => p.competitorId === entry.competitorId);
              if (!draft) return null;
              const isFinished = draft.status === 'finished';
              return (
                <tr key={entry.competitorId} className="border-b border-white/5 last:border-0 hover:bg-white/[0.03]">
                  <td className="px-5 py-3">
                    <div className="font-medium text-white">{entry.competitorName}</div>
                    <div className="text-xs text-white/40">Room {entry.roomNumber}</div>
                  </td>
                  <td className="px-4 py-3">
                    <Select
                      value={draft.boatId ?? ''}
                      onChange={(e) => updateDraft(entry.competitorId, { boatId: e.target.value ? Number(e.target.value) : null })}
                      className="min-w-[160px]"
                    >
                      <option value="">Select boat…</option>
                      {data.boats.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.handicap})
                        </option>
                      ))}
                    </Select>
                  </td>
                  <td className="px-4 py-3">
                    <Select
                      value={draft.status}
                      onChange={(e) => updateDraft(entry.competitorId, { status: e.target.value as EntryStatus })}
                      className="min-w-[110px]"
                    >
                      <option value="finished">Finished</option>
                      <option value="dnf">DNF</option>
                      <option value="dns">DNS</option>
                    </Select>
                  </td>
                  <td className="px-4 py-3">
                    <TimeInput
                      seconds={isFinished ? draft.timeSeconds : null}
                      disabled={!isFinished}
                      onChange={(secs) => updateDraft(entry.competitorId, { timeSeconds: secs })}
                    />
                  </td>
                  <td className="px-4 py-3 font-mono text-white/70">{formatCorrected(preview?.correctedTime ?? null)}</td>
                  <td className="px-5 py-3 text-right">
                    <Badge tone={preview?.points === 1 ? 'gold' : 'default'}>{preview?.points ?? '—'}</Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

/** Client-side mirror of the server's scoring so points/corrected time update live as you type, before saving. */
function computeLivePreview(data: RaceEntriesResponse, drafts: DraftEntry[]): ScoredEntry[] {
  const boatsById = new Map(data.boats.map((b) => [b.id, b]));
  const total = drafts.length;
  const nonFinisherPoints = data.race.excludeDnsDnf ? 0 : total;

  const withCorrected = drafts.map((d) => {
    const handicap = d.boatId ? boatsById.get(d.boatId)?.handicap ?? null : null;
    const correctedTime = d.status === 'finished' && d.timeSeconds != null && handicap ? (d.timeSeconds * 1000) / handicap : null;
    return { ...d, correctedTime };
  });

  const finishers = withCorrected
    .map((d, i) => ({ ...d, index: i }))
    .filter((d) => d.status === 'finished' && d.correctedTime != null)
    .sort((a, b) => (a.correctedTime as number) - (b.correctedTime as number));

  const points = new Array(total).fill(nonFinisherPoints);
  let i = 0;
  while (i < finishers.length) {
    let j = i;
    while (j + 1 < finishers.length && finishers[j + 1].correctedTime === finishers[i].correctedTime) j++;
    const rank = i + 1;
    for (let k = i; k <= j; k++) points[finishers[k].index] = rank;
    i = j + 1;
  }

  return withCorrected.map((d, i) => ({
    competitorId: d.competitorId,
    competitorName: '',
    roomNumber: '',
    boatId: d.boatId,
    boatName: null,
    handicap: null,
    timeSeconds: d.timeSeconds,
    status: d.status,
    correctedTime: d.correctedTime,
    points: points[i],
  }));
}
