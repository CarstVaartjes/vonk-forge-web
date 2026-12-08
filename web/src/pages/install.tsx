import { repository } from "../repository";
import { usePageMeta } from "../page-meta";
import { PAGE_META } from "../route-meta";
import { LabMode } from "../components/install/lab-mode";
import { SecureRemote, tailscaleRunbook } from "../components/install/secure-remote";
import { SparkEnroll } from "../components/install/spark-enroll";

const uninstallRunbook = `${repository}/blob/main/docs/operations/uninstall.md`;

export function InstallPage() {
  usePageMeta(PAGE_META["/install"]);
  return (
    <main className="guide-page install-page">
      <section className="guide-hero" aria-labelledby="install-title">
        <h1 id="install-title">Install Vonk Forge</h1>
        <p>
          Start with Lab mode: one signed command, one Compose project on your own LAN, a signed-in
          Controller, then enroll one or more Sparks. Secure remote over Tailscale follows as the
          second path. Routine operation needs neither SSH nor a Git checkout.
        </p>
        <nav className="guide-jump four-up" aria-label="Installation steps">
          <a href="#lab">
            1 · Lab mode <span>LAN, no Tailscale</span>
          </a>
          <a href="#secure-remote">
            2 · Secure remote <span>Tailscale</span>
          </a>
          <a href="#control">
            3 · Control <span>Browser or CLI</span>
          </a>
          <a href="#fleet">
            4 · Sparks <span>Enroll 1…N nodes</span>
          </a>
        </nav>
      </section>

      <section className="install-prerequisites" aria-labelledby="prerequisites-title">
        <h2 id="prerequisites-title">Three systems. Clean boundaries.</h2>
        <div className="three-up">
          <article>
            <span>01</span>
            <h3>Installer workstation</h3>
            <p>
              A macOS or Linux shell with <code>curl</code>. It can also be the controller host;
              Docker is only required there when it will run the Compose project.
            </p>
          </article>
          <article>
            <span>02</span>
            <h3>Controller host</h3>
            <p>
              Linux with Docker Engine and Compose v2 (a NAS Docker app counts) and durable storage:
              this laptop for a lab, or a NAS or server for an always-on controller. A macOS
              Controller is untested.
            </p>
          </article>
          <article>
            <span>03</span>
            <h3>DGX Sparks</h3>
            <p>
              Ubuntu 24.04 aarch64 nodes with NVIDIA&apos;s native driver, Docker, and fabric stack
              intact, plus management-network reachability to the controller host. A headless Spark
              needs SoC firmware 0x02009e0f or newer and UEFI Display Reserved Memory set to 0.5 GB;
              see the <a href={`${repository}/blob/main/README.md#3-add-a-spark`}>README</a> for the
              steps.
            </p>
          </article>
        </div>
      </section>
      <LabMode />

      <SecureRemote />

      <section
        id="control"
        className="install-lane control-install"
        aria-labelledby="install-control-title"
      >
        <header>
          <div>
            <h2 id="install-control-title">Choose a control path</h2>
            <span className="guide-meta">Step 3 · Operator access</span>
          </div>
          <span>Use either or both</span>
        </header>
        <p className="lane-intro">
          There is one local controller and two complete ways to operate it. Both use the same
          authentication and persisted state.
        </p>
        <div className="control-path-grid compact-paths">
          <article>
            <span className="path-number">01</span>
            <h3>Web Controller</h3>
            <span className="guide-meta">Visual and guided</span>
            <p>
              Open the controller&apos;s private HTTPS URL, sign in as <code>admin</code> (the
              password is in <code>vonk-forge/secrets/admin-password</code>), and use the Web
              Controller.
            </p>
            <a className="button secondary" href="/control#web-controller">
              Web instructions
            </a>
          </article>
          <article>
            <span className="path-number">02</span>
            <h3>
              <code>vonkctl</code> CLI
            </h3>
            <span className="guide-meta">Local and scriptable</span>
            <p>
              One signed installer, <code>vonkctl auth login</code> once, then the same lists, fit
              checks, reviews, and operations as JSON for scripts and AI agents.
            </p>
            <a className="button secondary" href="/control#local-cli">
              CLI install + usage
            </a>
          </article>
        </div>
        <p className="fleet-note">
          The public <code>vonkforge.ai</code> site is documentation and catalog. Your Web
          Controller lives at the private HTTPS address of your own local controller.
        </p>
      </section>
      <SparkEnroll />

      <section id="uninstall" className="fleet-install" aria-labelledby="uninstall-title">
        <div className="section-heading compact">
          <h2 id="uninstall-title">What it installs, and how to remove it.</h2>
          <span className="guide-meta">Uninstall</span>
        </div>
        <p className="lane-intro">
          The controller is one Docker Compose project in a <code>vonk-forge/</code> directory (
          <code>.env</code>, <code>secrets/</code>, backups) with named volumes for its database,
          model cache and state. A Spark gets the <code>vonk-forge-agent</code> package: a service
          account, systemd units, firewall rules, configuration and a local model cache.
        </p>
        <p className="fleet-note">
          The <a href={uninstallRunbook}>removal runbook on GitHub</a> lists the removal steps, what
          is kept by default, and how to remove the data, model caches and Tailscale entries too.
        </p>
      </section>

      <section className="secret-boundary" aria-labelledby="secrets-title">
        <div>
          <h2 id="secrets-title">Private controller. Outbound agents.</h2>
          <span className="guide-meta">Authority boundary</span>
        </div>
        <ul>
          <li>
            <strong>Public website</strong>
            <span>
              Documentation, installers, and catalog only; it is not an administrative surface.
            </span>
          </li>
          <li>
            <strong>Local controller</strong>
            <span>
              Runs on your chosen Docker Compose host and owns PostgreSQL state, service identity,
              policy, and private runtime secrets.
            </span>
          </li>
          <li>
            <strong>Control paths</strong>
            <span>Browser login or the CLI&apos;s login token reaches the same HTTPS API.</span>
          </li>
          <li>
            <strong>Spark agents</strong>
            <span>
              Connect outbound with independently enrolled identity; routine operation does not need
              SSH.
            </span>
          </li>
        </ul>
      </section>

      <div className="runbook-links install-runbooks">
        <a href={`${repository}/blob/main/README.md`}>Canonical installation README on GitHub</a>
        <a href={tailscaleRunbook}>Canonical Tailscale runbook on GitHub</a>
        <a href={`${repository}/blob/main/docs/runbooks/vonkctl.md`}>
          Complete CLI reference on GitHub
        </a>
        <a href={uninstallRunbook}>Removal runbook on GitHub</a>
      </div>
    </main>
  );
}
