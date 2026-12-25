import { CheckCircle2 } from "lucide-react";
import { sectionNumber, PRIVACY_SECTIONS, type PrivacySectionId } from "@/content/privacy";
import { cn } from "@/lib/utils";

export function SectionHeading({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <h2 id={id ? `${id}-title` : undefined} className="mb-3 flex items-center gap-3 text-2xl font-bold text-gray-900 sm:text-3xl">
      <span aria-hidden="true" className="h-8 w-1.5 flex-shrink-0 rounded-full bg-accent" />
      {children}
    </h2>
  );
}

/** Section numérotée : le numéro et le titre viennent du sommaire, pour rester synchronisés. */
export function PrivacySection({ id, children }: { id: PrivacySectionId; children: React.ReactNode }) {
  const title = PRIVACY_SECTIONS.find((s) => s.id === id)!.title;
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24">
      <SectionHeading id={id}>{sectionNumber(id)}. {title}</SectionHeading>
      <div className="space-y-3 leading-relaxed text-gray-800">{children}</div>
    </section>
  );
}

export function CheckList({ items, columns = 1 }: { items: { label?: string; text: React.ReactNode }[]; columns?: 1 | 2 }) {
  return (
    <ul className={cn("grid gap-x-8 gap-y-2.5", columns === 2 && "md:grid-cols-2")}>
      {items.map((item, i) => (
        <li key={i} className="flex gap-3">
          <CheckCircle2 size={20} className="mt-0.5 flex-shrink-0 fill-emerald-600 text-white" aria-hidden="true" />
          <span>
            {item.label && <strong className="font-semibold text-gray-900">{item.label} : </strong>}
            {item.text}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function DataTable({ caption, headers, rows }: { caption: string; headers: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200">
      <table className="w-full min-w-[520px] text-left text-[15px]">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-[#E8F3F1] text-gray-900">
          <tr>{headers.map((h) => <th key={h} scope="col" className="px-4 py-2.5 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {rows.map((r, i) => (
            <tr key={i} className="align-top">
              {r.map((cell, j) => (j === 0 ? <th key={j} scope="row" className="px-4 py-2.5 font-semibold text-gray-900">{cell}</th> : <td key={j} className="px-4 py-2.5">{cell}</td>))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
