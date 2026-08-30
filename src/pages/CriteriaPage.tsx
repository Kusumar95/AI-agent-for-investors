import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Doc, Id } from "../../convex/_generated/dataModel";
import { formatBid, formatOptional } from "../format";

type FormState = {
  label: string;
  county: string;
  propertyTypes: string;
  maxOpeningBid: string;
  minLotSizeSqft: string;
  zipCodes: string;
};

const EMPTY_FORM: FormState = {
  label: "",
  county: "",
  propertyTypes: "",
  maxOpeningBid: "",
  minLotSizeSqft: "",
  zipCodes: "",
};

function optionalString(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function optionalNumber(value: string): number | undefined {
  const trimmed = value.trim();
  if (trimmed.length === 0) return undefined;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function optionalList(value: string): string[] | undefined {
  const items = value
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
  return items.length > 0 ? items : undefined;
}

function toForm(criteria: Doc<"criteria">): FormState {
  return {
    label: criteria.label,
    county: criteria.county ?? "",
    propertyTypes: (criteria.propertyTypes ?? []).join(", "),
    maxOpeningBid: criteria.maxOpeningBid === undefined ? "" : String(criteria.maxOpeningBid),
    minLotSizeSqft: criteria.minLotSizeSqft === undefined ? "" : String(criteria.minLotSizeSqft),
    zipCodes: (criteria.zipCodes ?? []).join(", "),
  };
}

export default function CriteriaPage() {
  const criteriaList = useQuery(api.criteria.list);
  const addCriteria = useMutation(api.criteria.add);
  const updateCriteria = useMutation(api.criteria.update);
  const rematch = useMutation(api.ingest.rematchOnCriteriaChange);

  const [editingId, setEditingId] = useState<Id<"criteria"> | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const set = (field: keyof FormState) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  const save = async () => {
    setError(null);
    setStatus(null);
    if (form.label.trim().length === 0) {
      setError("Label is required.");
      return;
    }

    const fields = {
      label: form.label.trim(),
      county: optionalString(form.county),
      propertyTypes: optionalList(form.propertyTypes),
      maxOpeningBid: optionalNumber(form.maxOpeningBid),
      minLotSizeSqft: optionalNumber(form.minLotSizeSqft),
      zipCodes: optionalList(form.zipCodes),
    };

    try {
      const criteriaId =
        editingId === null
          ? await addCriteria(fields)
          : await updateCriteria({ criteriaId: editingId, ...fields });
      const inserted = await rematch({ criteriaId });
      setStatus(`Saved. ${inserted} new match${inserted === 1 ? "" : "es"} from active listings.`);
      setForm(EMPTY_FORM);
      setEditingId(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    }
  };

  return (
    <section>
      <h2>{editingId === null ? "Add criteria" : "Edit criteria"}</h2>
      <div className="form">
        <label>
          Label
          <input value={form.label} onChange={set("label")} placeholder="Cheap SFH in Franklin" />
        </label>
        <label>
          County
          <input value={form.county} onChange={set("county")} placeholder="Any" />
        </label>
        <label>
          Property types (comma separated)
          <input value={form.propertyTypes} onChange={set("propertyTypes")} placeholder="Any" />
        </label>
        <label>
          Max opening bid
          <input value={form.maxOpeningBid} onChange={set("maxOpeningBid")} placeholder="Any" />
        </label>
        <label>
          Min lot size (sqft)
          <input value={form.minLotSizeSqft} onChange={set("minLotSizeSqft")} placeholder="Any" />
        </label>
        <label>
          ZIP codes (comma separated)
          <input value={form.zipCodes} onChange={set("zipCodes")} placeholder="Any" />
        </label>
        <button onClick={() => void save()}>{editingId === null ? "Add" : "Save"}</button>
        {editingId !== null && (
          <button
            onClick={() => {
              setEditingId(null);
              setForm(EMPTY_FORM);
            }}
          >
            Cancel
          </button>
        )}
      </div>
      {status !== null && <p className="empty">{status}</p>}
      {error !== null && <p className="error">{error}</p>}

      <h2>Saved criteria</h2>
      {criteriaList === undefined ? (
        <p className="empty">Loading…</p>
      ) : criteriaList.length === 0 ? (
        <p className="empty">No criteria yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Label</th>
              <th>County</th>
              <th>Property types</th>
              <th>Max bid</th>
              <th>Min lot</th>
              <th>ZIPs</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {criteriaList.map((criteria) => (
              <tr key={criteria._id}>
                <td>{criteria.label}</td>
                <td>{formatOptional(criteria.county)}</td>
                <td>{formatOptional((criteria.propertyTypes ?? []).join(", ") || undefined)}</td>
                <td>{formatBid(criteria.maxOpeningBid)}</td>
                <td>{formatOptional(criteria.minLotSizeSqft)}</td>
                <td>{formatOptional((criteria.zipCodes ?? []).join(", ") || undefined)}</td>
                <td>
                  <button
                    onClick={() => {
                      setEditingId(criteria._id);
                      setForm(toForm(criteria));
                      setStatus(null);
                      setError(null);
                    }}
                  >
                    edit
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
