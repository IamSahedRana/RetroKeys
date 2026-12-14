import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPolicy } from "@/lib/policies";
import { POLICY_SLUGS } from "@/lib/routes";
import { ROUTES } from "@/lib/routes";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return POLICY_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const policy = getPolicy(slug);
  if (!policy) {
    return { title: "Policy not found | RetroKeys" };
  }
  return {
    title: `${policy.title} | RetroKeys`,
    description: policy.intro,
  };
}

export default async function PolicyPage({ params }: PageProps) {
  const { slug } = await params;
  const policy = getPolicy(slug);

  if (!policy) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-surface px-xl py-2xl text-on-surface">
      <div className="mx-auto flex w-full max-w-[430px] flex-col gap-2xl md:max-w-3xl lg:max-w-5xl">
        <header className="flex flex-col gap-md">
          <Link
            href={ROUTES.home}
            className="font-label text-label-md text-on-surface-secondary underline-offset-4 hover:underline"
          >
            Back to home
          </Link>
          <p className="font-label text-label-sm uppercase tracking-[0.08em] text-on-surface-secondary">
            RetroKeys
          </p>
          <h1 className="font-headline text-headline-lg text-on-surface">{policy.title}</h1>
          <p className="font-body text-body-md text-on-surface-secondary">{policy.intro}</p>
        </header>

        <div className="flex flex-col gap-xl">
          {policy.sections.map((section) => (
            <section key={section.heading} className="flex flex-col gap-sm">
              <h2 className="font-title text-title-md text-on-surface">{section.heading}</h2>
              <div className="flex flex-col gap-sm">
                {section.paragraphs.map((paragraph) => (
                  <p
                    key={paragraph}
                    className="font-body text-body-sm text-on-surface-secondary"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <footer className="border-t border-outline-variant pt-xl">
          <Link
            href={ROUTES.home}
            className="font-label text-label-md text-navy underline-offset-4 hover:underline"
          >
            Return to RetroKeys
          </Link>
        </footer>
      </div>
    </main>
  );
}
