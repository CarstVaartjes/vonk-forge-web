import { usePageMeta } from "../page-meta";
import { repository } from "../repository";
import { PAGE_META } from "../route-meta";

// Where to find the maker. One more profile is one more line here.
const PROFILES = [
  { name: "GitHub profile", href: "https://github.com/CarstVaartjes" },
  { name: "LinkedIn", href: "https://www.linkedin.com/in/carstvaartjes" },
  { name: "X", href: "https://x.com/cvaartjes" },
];

export function AboutPage() {
  usePageMeta(PAGE_META["/about"]);
  return (
    <main className="guide-page about-page">
      <section className="guide-hero" aria-labelledby="about-title">
        <h1 id="about-title">About</h1>
        <p>
          Vonk Forge is built and maintained by Carst Vaartjes, an entrepreneur behind a successful
          company, with a machine learning background. This is a personal project, not a business:
          there is no profit goal, no paid tier and no investors. I build it because I like doing
          it, and because I think running strong AI models on your own hardware should be easy, open
          and trustworthy.
        </p>
      </section>

      <section className="about-section" aria-labelledby="transparency-title">
        <h2 id="transparency-title">Transparency</h2>
        <p>
          Many people who publish model recipes for the DGX Spark are anonymous, and that is their
          choice. I believe more strongly in being open about who is behind something you run on
          your own machines. So: this is me. Questions and ideas are welcome as{" "}
          <a className="text-link" href={`${repository}/issues`}>
            GitHub issues
          </a>
          .
        </p>
        <ul className="about-links" aria-label="Find me online">
          {PROFILES.map((profile) => (
            <li key={profile.name}>
              <a className="text-link" href={profile.href}>
                {profile.name}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="about-section" aria-labelledby="privacy-security-title">
        <h2 id="privacy-security-title">Privacy and security first</h2>
        <p>
          Models in your fleet run on your own Sparks; requests go to a cloud provider only if you
          add one yourself. Prompts and responses for your fleet models stay on your own hardware.
          Keys are stored only on your own NAS and are used only with the service they belong to.
          Vonk Forge sends no usage data, prompts or crash reports; it contacts the internet only to
          download models, images and recipes, and to check for updates. Privacy and security are
          not features added later: they are why the project exists.
        </p>
      </section>

      <section className="about-section" aria-labelledby="credit-title">
        <h2 id="credit-title">Credit where it&apos;s due</h2>
        <p>
          Vonk Forge stands on the work of the engine authors and recipe creators. We name them on
          every recipe, link to the creators' work and show their licences.
        </p>
      </section>
    </main>
  );
}
