import Reveal from "../motion/Reveal";

export default function Section({
  id,
  eyebrow,
  title,
  className = "",
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className={`px-6 py-24 md:py-32 ${className}`}>
      <Reveal className="mx-auto max-w-6xl">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-deep">{eyebrow}</p>
        <h2 className="mt-4 font-display text-4xl md:text-5xl">{title}</h2>
        <div aria-hidden="true" className="bg-leaf mt-5 h-1 w-20 rounded-full" />
        <div className="mt-12">{children}</div>
      </Reveal>
    </section>
  );
}
