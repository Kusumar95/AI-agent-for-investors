import { useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";

export default function SourcesPage() {
  const sources = useQuery(api.sources.list);
  const addSource = useMutation(api.sources.add);
  const fetchAndExtract = useAction(api.ingest.fetchAndExtract);

  const [county, setCounty] = useState("");
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [runningId, setRunningId] = useState<Id<"watchSources"> | null>(null);

  const add = async () => {
    setError(null);
    setStatus(null);
    if (county.trim().length === 0 || label.trim().length === 0 || url.trim().length === 0) {
      setError("County, label and url are all required.");
      return;
    }
    try {
      await addSource({ county: county.trim(), label: label.trim(), url: url.trim() });
      setCounty("");
      setLabel("");
      setUrl("");
      setStatus("Source added.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    }
  };

  const run = async (sourceId: Id<"watchSources">) => {
    setError(null);
    setStatus(null);
    setRunningId(sourceId);
    try {
      const result = await fetchAndExtract({ sourceId });
      setStatus(
        `Extracted ${result.extracted} · inserted ${result.inserted} · updated ${result.updated} · ` +
          `removed ${result.removed} · new matches ${result.matched}`,
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setRunningId(null);
    }
  };

  return (
    <section>
      <h2>Add a county source</h2>
      <div className="form">
        <label>
          County
          <input value={county} onChange={(e) => setCounty(e.target.value)} placeholder="Franklin County, OH" />
        </label>
        <label>
          Label
          <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Sheriff sale list" />
        </label>
        <label>
          Listing page URL
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" />
        </label>
        <button onClick={() => void add()}>Add source</button>
      </div>
      {status !== null && <p className="empty">{status}</p>}
      {error !== null && <p className="error">{error}</p>}

      <h2>Sources</h2>
      {sources === undefined ? (
        <p className="empty">Loading…</p>
      ) : sources.length === 0 ? (
        <p className="empty">No sources yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>County</th>
              <th>Label</th>
              <th>URL</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {sources.map((source) => (
              <tr key={source._id}>
                <td>{source.county}</td>
                <td>{source.label}</td>
                <td>
                  <a href={source.url} target="_blank" rel="noreferrer">
                    {source.url}
                  </a>
                </td>
                <td>
                  <button disabled={runningId === source._id} onClick={() => void run(source._id)}>
                    {runningId === source._id ? "running…" : "run extraction"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
