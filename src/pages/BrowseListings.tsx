import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { formatBid, formatOptional } from "../format";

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

export default function BrowseListings() {
  const [county, setCounty] = useState("");
  const [zipCode, setZipCode] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [maxOpeningBid, setMaxOpeningBid] = useState("");

  const listings = useQuery(api.listings.listActive, {
    county: optionalString(county),
    zipCode: optionalString(zipCode),
    propertyType: optionalString(propertyType),
    maxOpeningBid: optionalNumber(maxOpeningBid),
  });

  return (
    <section>
      <h2>Active listings</h2>
      <div className="filters">
        <label>
          County
          <input value={county} onChange={(e) => setCounty(e.target.value)} placeholder="Any" />
        </label>
        <label>
          ZIP
          <input value={zipCode} onChange={(e) => setZipCode(e.target.value)} placeholder="Any" />
        </label>
        <label>
          Property type
          <input
            value={propertyType}
            onChange={(e) => setPropertyType(e.target.value)}
            placeholder="Any"
          />
        </label>
        <label>
          Max opening bid
          <input
            value={maxOpeningBid}
            onChange={(e) => setMaxOpeningBid(e.target.value)}
            placeholder="Any"
            inputMode="numeric"
          />
        </label>
      </div>

      {listings === undefined ? (
        <p className="empty">Loading listings…</p>
      ) : listings.length === 0 ? (
        <p className="empty">No active listings match these filters.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Address</th>
              <th>County</th>
              <th>Case #</th>
              <th>Type</th>
              <th>Opening bid</th>
              <th>Sale date</th>
              <th>Lot (sqft)</th>
              <th>ZIP</th>
              <th>Source</th>
            </tr>
          </thead>
          <tbody>
            {listings.map((listing) => (
              <tr key={listing._id}>
                <td>{listing.address}</td>
                <td>{listing.county}</td>
                <td>{formatOptional(listing.caseNumber)}</td>
                <td>{formatOptional(listing.propertyType)}</td>
                <td>{formatBid(listing.openingBid)}</td>
                <td>{formatOptional(listing.saleDate)}</td>
                <td>{formatOptional(listing.lotSizeSqft)}</td>
                <td>{formatOptional(listing.zipCode)}</td>
                <td>
                  <a href={listing.sourceUrl} target="_blank" rel="noreferrer">
                    {listing.sourceLabel}
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
