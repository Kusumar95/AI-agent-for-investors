export const DISCLAIMER_TEXT =
  "Data sourced from public county records. This tool does not verify title status, liens, or " +
  "redemption rights — always do independent due diligence and consult a real estate attorney " +
  "before bidding.";

export default function Disclaimer() {
  return (
    <p className="disclaimer" role="note">
      {DISCLAIMER_TEXT}
    </p>
  );
}
