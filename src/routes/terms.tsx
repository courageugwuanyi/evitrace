import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteShell } from "@/features/marketing/site-shell";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Evitrace Terms of Service" },
      {
        name: "description",
        content: "Terms of service for the Evitrace web app and browser extension.",
      },
    ],
    links: [{ rel: "canonical", href: "https://getevitrace.com/terms" }],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <SiteShell>
      <article className="mx-auto w-full max-w-3xl px-5 py-20 text-[var(--s-body)] sm:px-6">
        <h1 className="site-display text-5xl text-[var(--s-ink)]">Terms of Service</h1>
        <p className="mt-2 text-sm text-[var(--s-mute)]">Last updated: July 8, 2026</p>

        <section className="mt-8 space-y-3 text-[15px] leading-7">
          <p>
            These Terms of Service (&quot;Terms&quot;) govern your access to and use of Evitrace,
            including our web application and browser extension (collectively, the
            &quot;Service&quot;). By creating an account or using the Service, you agree to these
            Terms.
          </p>
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-medium text-[var(--s-ink)]">Eligibility and accounts</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px] leading-7">
            <li>You must provide accurate account information and keep your credentials secure.</li>
            <li>
              You are responsible for activity that occurs under your account, including content you
              submit through the Service.
            </li>
            <li>
              If you use Evitrace through an employer or workspace administrator, your use may also
              be subject to your organization&apos;s policies.
            </li>
          </ul>
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-medium text-[var(--s-ink)]">Permitted use</h2>
          <p className="mt-3 text-[15px] leading-7">
            Evitrace helps engineers and managers capture work evidence, track competencies, and
            support career development conversations. You may use the Service only for lawful
            purposes and in accordance with these Terms.
          </p>
          <p className="mt-3 text-[15px] leading-7">You agree not to:</p>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px] leading-7">
            <li>Access or attempt to access another user&apos;s account without authorization.</li>
            <li>Interfere with or disrupt the Service, its infrastructure, or other users.</li>
            <li>Upload content that is unlawful, misleading, or infringes the rights of others.</li>
            <li>Reverse engineer or misuse the Service except where permitted by law.</li>
          </ul>
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-medium text-[var(--s-ink)]">Your content</h2>
          <p className="mt-3 text-[15px] leading-7">
            You retain ownership of the content you submit to Evitrace, including evidence entries,
            feedback, objectives, and related materials. You grant Evitrace a limited license to
            host, store, process, and display that content solely to operate and improve the Service
            for you and, where applicable, members of your workspace.
          </p>
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-medium text-[var(--s-ink)]">Privacy</h2>
          <p className="mt-3 text-[15px] leading-7">
            Our collection and use of personal information is described in our{" "}
            <Link
              to="/privacy"
              className="font-medium text-[var(--s-ink)] underline decoration-[var(--s-line-strong)] underline-offset-4"
            >
              Privacy Policy
            </Link>
            . By using the Service, you also agree to that policy.
          </p>
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-medium text-[var(--s-ink)]">Third-party services</h2>
          <p className="mt-3 text-[15px] leading-7">
            The Service may integrate with third-party sign-in providers (such as Google or
            Microsoft) and infrastructure providers. Your use of those services is subject to their
            own terms and policies.
          </p>
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-medium text-[var(--s-ink)]">Availability and changes</h2>
          <p className="mt-3 text-[15px] leading-7">
            We may modify, suspend, or discontinue parts of the Service from time to time. We may
            also update these Terms. If we make material changes, we will update the date at the top
            of this page. Continued use of the Service after changes become effective constitutes
            acceptance of the revised Terms.
          </p>
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-medium text-[var(--s-ink)]">Disclaimer of warranties</h2>
          <p className="mt-3 text-[15px] leading-7">
            The Service is provided on an &quot;as is&quot; and &quot;as available&quot; basis. To
            the fullest extent permitted by law, Evitrace disclaims all warranties, whether express
            or implied, including implied warranties of merchantability, fitness for a particular
            purpose, and non-infringement. We do not guarantee that the Service will be
            uninterrupted, error-free, or meet your specific career or employment outcomes.
          </p>
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-medium text-[var(--s-ink)]">Limitation of liability</h2>
          <p className="mt-3 text-[15px] leading-7">
            To the fullest extent permitted by law, Evitrace and its operators will not be liable
            for any indirect, incidental, special, consequential, or punitive damages, or any loss
            of profits, data, or goodwill, arising from your use of the Service. Our total liability
            for any claim relating to the Service is limited to the amount you paid us for the
            Service in the twelve months before the claim arose, or one hundred U.S. dollars if you
            have not paid us, whichever is greater.
          </p>
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-medium text-[var(--s-ink)]">Termination</h2>
          <p className="mt-3 text-[15px] leading-7">
            You may stop using the Service at any time. We may suspend or terminate access if you
            violate these Terms or if necessary to protect the Service or other users. Upon
            termination, your right to use the Service ends, but provisions that by their nature
            should survive will remain in effect.
          </p>
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-medium text-[var(--s-ink)]">Contact</h2>
          <p className="mt-3 text-[15px] leading-7">
            Questions about these Terms can be sent to{" "}
            <a
              href="mailto:courageugwuanyi@gmail.com"
              className="font-medium text-[var(--s-ink)] underline decoration-[var(--s-line-strong)] underline-offset-4"
            >
              courageugwuanyi@gmail.com
            </a>
            .
          </p>
        </section>

        <div className="mt-10 flex flex-wrap gap-4 text-sm">
          <Link
            to="/privacy"
            className="font-medium text-[var(--s-ink)] underline decoration-[var(--s-line-strong)] underline-offset-4"
          >
            Privacy Policy
          </Link>
          <Link
            to="/"
            className="font-medium text-[var(--s-ink)] underline decoration-[var(--s-line-strong)] underline-offset-4"
          >
            Back to Evitrace
          </Link>
        </div>
      </article>
    </SiteShell>
  );
}
