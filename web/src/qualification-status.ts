// A recipe is verified on Spark when the vocabulary of the release that published it says its
// status counts as verified; the adapter resolves that once (src/vocabulary.ts).
export const isVerified = (recipe: { catalog: { verified: boolean } }): boolean =>
  recipe.catalog.verified;

// What changed since the recipe's last hardware test (the release's `qualification.changed`:
// recipe, image, source, model), as one marker beside its status: the status word stays the
// release's, this says the content was updated and awaits a re-test. Null when nothing changed.
export function updatedSinceTest(changed: readonly string[]): string | null {
  return changed.length
    ? `Updated since its last test (${changed.join(", ")}) · awaiting re-test`
    : null;
}

// The pass on record is a pass of exactly this content: verified, and nothing changed since. Only
// then does a hardware receipt (tested date, image digest) describe the recipe as published.
export const provenAsPublished = (recipe: {
  catalog: { verified: boolean; updated_since_test: readonly string[] };
}): boolean => recipe.catalog.verified && recipe.catalog.updated_since_test.length === 0;
