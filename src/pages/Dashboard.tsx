import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { formatBid, formatOptional } from "../format";

export default function Dashboard() {
  const matches = useQuery(api.matches.listUnseen);
  const markSeen = useMutation(api.matches.markSeen);

  if (matches === undefined) return <p className="empty">Loading unseen matches…</p>;

  return (
    <section>
      <h2>Unseen matches ({matches.length})</h2>
      {matches.length === 0 ? (
        <p className="empty">No unseen matches. New matches appear here as soon as they are found.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Address</th>
              <th>County</th>
              <th>Opening bid</th>
              <th>Sale date</th>
              <th>Matched criteria</th>
              <th>Source</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {matches.map((match) => (
              <tr key={match._id}>
                <td>{match.listing.address}</td>
                <td>{match.county}</td>
                <td>{formatBid(match.listing.openingBid)}</td>
                <td>{formatOptional(match.listing.saleDate)}</td>
                <td>{match.criteriaLabel}</td>
                <td>
                  <a href={match.sourceUrl} target="_blank" rel="noreferrer">
                    {match.sourceLabel}
                  </a>
                </td>
                <td>
                  <button onClick={() => void markSeen({ matchId: match._id })}>mark seen</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
