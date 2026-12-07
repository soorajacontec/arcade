export function DocumentTerms({
  label,
  terms,
  bankDetails,
}: {
  label: string;
  terms?: string | null;
  bankDetails?: string | null;
}) {
  if (!terms && !bankDetails) return null;

  return (
    <div className="flex flex-col gap-3 border-t pt-4">
      {terms && (
        <div>
          <h3 className="text-xs font-medium uppercase text-muted-foreground">
            {label}
          </h3>
          <p className="whitespace-pre-line text-sm">{terms}</p>
        </div>
      )}
      {bankDetails && (
        <div>
          <h3 className="text-xs font-medium uppercase text-muted-foreground">
            Bank Details
          </h3>
          <p className="whitespace-pre-line text-sm">{bankDetails}</p>
        </div>
      )}
    </div>
  );
}
