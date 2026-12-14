import Link from "next/link";
import { Photo } from "@/components/photo";
import { LANDING_PHOTO } from "@/lib/credits";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-paper text-ink lg:grid lg:grid-cols-2">
      <div className="relative min-h-[280px] bg-[#D7E4E0] lg:min-h-screen">
        <Photo
          src={LANDING_PHOTO.src}
          alt={LANDING_PHOTO.alt}
          className="h-[280px] w-full object-cover lg:absolute lg:inset-0 lg:h-full"
        />
      </div>

      <div className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16">
        <p className="font-serif text-3xl leading-none">Udaan</p>
        <p className="mt-2 text-sm text-muted">Learning Clubs</p>
        <h1 className="mt-8 max-w-md font-serif text-4xl leading-tight">See the pattern before the report is due.</h1>
        <p className="mt-5 max-w-md text-base leading-relaxed">
          Udaan runs after-school reading and numeracy clubs for children in Grades 1 to 3. Attendance sits in registers.
          Observations travel on WhatsApp. The team often knows how many children came, and finds out too late where they are stuck.
        </p>
        <aside className="mt-8 max-w-md border border-pine bg-white px-5 py-4">
          <p className="text-sm leading-relaxed">
            To start fresh, to see the prototype by yourself, or analyse it, open the programme coordinator view and press <span className="font-medium">Restore sample data</span>.
          </p>
        </aside>

        <div className="mt-8 grid max-w-md gap-3">
          <Link href="/coordinator" className="block border border-line bg-white px-5 py-4 transition-colors hover:border-pine">
            <span className="block font-medium">Programme coordinator</span>
            <span className="mt-1 block text-sm leading-relaxed text-muted">
              Review the register, read the briefing, and set the next focus.
            </span>
            <span className="mt-3 block text-sm text-pine">Open Priya’s view →</span>
          </Link>
          <Link href="/facilitator" className="block border border-line bg-white px-5 py-4 transition-colors hover:border-pine">
            <span className="block font-medium">Facilitator</span>
            <span className="mt-1 block text-sm leading-relaxed text-muted">
              See this week’s focus, read an advisory suggestion, and log the session.
            </span>
            <span className="mt-3 block text-sm text-pine">Open Ramesh’s view →</span>
          </Link>
        </div>

        <p className="mt-12 max-w-md text-xs leading-relaxed text-muted">
          Illustrative photographs, not of a Udaan centre. From Pexels.
        </p>
      </div>
    </div>
  );
}
