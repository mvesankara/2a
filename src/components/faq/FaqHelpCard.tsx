import Link from "next/link";
import { Mail, MessageCircleQuestion } from "lucide-react";

export default function FaqHelpCard() {
  return (
    <aside aria-labelledby="faq-help-title" className="rounded-2xl bg-[#E8F3F1] p-5">
      <div className="flex gap-4">
        <MessageCircleQuestion size={56} strokeWidth={1.5} className="flex-shrink-0 text-primary" aria-hidden="true" />
        <div>
          <h2 id="faq-help-title" className="text-lg font-bold leading-snug text-gray-900">Vous ne trouvez pas votre réponse ?</h2>
          <p className="mt-1 text-gray-800">Contactez-nous, nous vous répondrons avec plaisir.</p>
        </div>
      </div>
      <Link
        href="/contact?objet=question"
        className="mx-auto mt-4 flex max-w-xs items-center justify-center gap-3 rounded-lg border-2 border-primary bg-white px-5 py-2.5 font-bold text-primary transition-colors hover:bg-primary hover:text-white"
      >
        <Mail size={20} aria-hidden="true" /> Nous contacter
      </Link>
    </aside>
  );
}
