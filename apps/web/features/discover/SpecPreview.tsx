import type { SpecDraft } from "./model";

function List({ items }: { items: string[] | undefined }) {
  if (!items || items.length === 0) return <p className="text-sm text-zinc-500">Not yet.</p>;
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

/** Shows the spec as it is being built, so the user sees what the answers change. */
export function SpecPreview({ draft }: { draft: SpecDraft }) {
  return (
    <section aria-labelledby="spec-preview-heading" className="space-y-4">
      <h3 id="spec-preview-heading" className="text-base font-semibold">
        Spec so far
      </h3>
      <div>
        <h4 className="text-sm font-medium">Name</h4>
        <p className="text-sm">{draft.name ?? <span className="text-zinc-500">Not yet.</span>}</p>
      </div>
      <div>
        <h4 className="text-sm font-medium">Summary</h4>
        <p className="text-sm">{draft.summary ?? <span className="text-zinc-500">Not yet.</span>}</p>
      </div>
      <div>
        <h4 className="text-sm font-medium">Users</h4>
        <List items={draft.users} />
      </div>
      <div>
        <h4 className="text-sm font-medium">Goals</h4>
        <List items={draft.goals} />
      </div>
      <div>
        <h4 className="text-sm font-medium">Functional requirements</h4>
        <List items={draft.functionalRequirements?.map((r) => `${r.id}: ${r.text}`)} />
      </div>
      <div>
        <h4 className="text-sm font-medium">Non-functional requirements</h4>
        <List
          items={draft.nonFunctionalRequirements?.map((r) => (r.slo ? `${r.id}: ${r.text} (${r.slo})` : `${r.id}: ${r.text}`))}
        />
      </div>
      <div>
        <h4 className="text-sm font-medium">Open questions</h4>
        <List items={draft.openQuestions} />
      </div>
    </section>
  );
}
