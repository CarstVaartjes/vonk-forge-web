import { CommandBlock } from "../../command-block";
import { controllerInstallCommand } from "../../install-command";
import { composeStartCommand } from "./lab-mode";
import { repository } from "../../repository";

export const tailscaleRunbook = `${repository}/blob/main/docs/runbooks/tailscale.md`;

// Install path 2: Secure remote over Tailscale, from the preflight to proving the private route.
export function SecureRemote() {
  return (
    <>
      <section id="secure-remote" className="install-modes" aria-labelledby="secure-remote-title">
        <div className="section-heading compact">
          <h2 id="secure-remote-title">Secure remote with Tailscale</h2>
          <span className="guide-meta">Path 2 · Private HTTPS from any authorized device</span>
        </div>
        <p className="lane-intro">
          Private HTTPS over your Tailscale tailnet, reachable from any authorized device. It is the
          installer&apos;s default mode. Complete the four preflight checks below before running the
          installer. To enable it after a Lab install, create a Secure remote project through the
          installer rather than starting Tailscale services by hand.
        </p>
      </section>

      <section
        id="tailscale-preflight"
        className="tailscale-preflight"
        aria-labelledby="tailscale-preflight-title"
      >
        <header>
          <div>
            <h2 id="tailscale-preflight-title">Complete private HTTPS setup first.</h2>
            <p>
              For Secure remote, do not run the controller installer until these four Tailscale
              checks are complete. The installer repeats the checklist before it asks for OAuth
              credentials, but it cannot inspect your admin console. Lab mode skips this section.
            </p>
          </div>
          <a className="button secondary" href={`${tailscaleRunbook}#fresh-install-preflight`}>
            Open the exact preflight on GitHub
          </a>
        </header>
        <ol className="preflight-checks">
          <li>
            <span>01</span>
            <div>
              <h3>Enable private DNS + certificates</h3>
              <p>
                Turn on MagicDNS and HTTPS certificates, then copy the tailnet DNS suffix exactly as
                displayed. Use <code>vonk-forge.&lt;TAILNET_DNS_SUFFIX&gt;.ts.net</code> as the
                control hostname.
              </p>
            </div>
          </li>
          <li>
            <span>02</span>
            <div>
              <h3>Define the Services</h3>
              <p>
                Define two Services, <code>svc:vonk-forge</code> and{" "}
                <code>svc:vonk-forge-litellm</code>, each on <code>tcp:443</code>.
              </p>
            </div>
          </li>
          <li>
            <span>03</span>
            <div>
              <h3>Install the reviewed policy</h3>
              <p>
                Merge the repository grant example with your exact <code>USERNAME@github</code>{" "}
                identity. Give <code>tag:vonk-gateway</code> only the two named Service
                auto-approvals and TCP 443 self-access it needs.
              </p>
            </div>
          </li>
          <li>
            <span>04</span>
            <div>
              <h3>Create one machine credential</h3>
              <p>
                Create a Tailscale OAuth client with only <code>auth_keys</code> write scope and
                only <code>tag:vonk-gateway</code>. Keep its raw ID and secret ready for the hidden
                prompts.
              </p>
            </div>
          </li>
        </ol>
        <div className="preflight-boundary">
          <strong>Production and development use these same unsuffixed names.</strong>
          <p>
            Never add development, acceptance, or test suffixes to an operator tailnet. Full-tailnet
            acceptance belongs only in an isolated, disposable test tailnet with separate
            credentials and policy, removed after the run.
          </p>
        </div>
      </section>

      <section
        id="controller"
        className="install-lane development-lane"
        aria-labelledby="controller-title"
      >
        <header>
          <div>
            <h2 id="controller-title">Run the Secure remote installer</h2>
            <span className="guide-meta">Path 2 · Workstation</span>
          </div>
          <span>Signed installer</span>
        </header>
        <p className="lane-intro">
          Run the same interactive installer and keep the default Secure remote mode. It downloads
          and verifies the current immutable release before producing a small, self-contained
          controller project directory.
        </p>
        <p className="installer-gate">
          <strong>Preflight complete?</strong> Confirm the four checks above before copying this
          command.
        </p>
        <CommandBlock label="Workstation terminal">{controllerInstallCommand}</CommandBlock>
        <ol className="install-steps">
          <li>
            <span>01</span>
            <div>
              <h3>Answer the guided prompts</h3>
              <p>
                The installer prepares local identity, configuration, and secrets without changing
                the eventual controller host or requiring Docker on the workstation.
              </p>
            </div>
          </li>
          <li>
            <span>02</span>
            <div>
              <h3>Check the generated directory</h3>
              <p>
                The output is exactly <code>vonk-forge/docker-compose.yaml</code>,{" "}
                <code>vonk-forge/.env</code>, and <code>vonk-forge/secrets/</code>. Keep the
                directory private and back it up securely.
              </p>
            </div>
          </li>
          <li>
            <span>03</span>
            <div>
              <h3>Place it on the controller host</h3>
              <p>
                Keep the complete <code>vonk-forge/</code> directory on this laptop, or move it to
                another local computer. Do not copy individual secret values into an image or
                command line.
              </p>
            </div>
          </li>
          <li>
            <span>04</span>
            <div>
              <h3>Start the Compose project</h3>
              <p>
                Run these commands on that host. Named volumes retain PostgreSQL and service state.
                On Linux, prefix <code>sudo</code> when your user is not in the <code>docker</code>{" "}
                group or the project is root-owned.
              </p>
            </div>
          </li>
        </ol>
        <CommandBlock label="Controller host terminal">{composeStartCommand}</CommandBlock>
      </section>

      <section className="tailscale-verification" aria-labelledby="tailscale-verification-title">
        <div className="verification-heading">
          <h2 id="tailscale-verification-title">
            Prove the private route before enrolling Sparks.
          </h2>
          <p>
            Check the gateway from the controller host, then make one independent request from an
            authorized Tailscale-connected computer. A same-host probe alone is not proof.
          </p>
        </div>
        <div className="verification-grid">
          <article>
            <h3>Controller host</h3>
            <p>
              Both gateway containers must be healthy. The exact Serve map must use HTTPS 443, and{" "}
              <code>Self.PrimaryRoutes</code> must contain each Service TailVIP route.
            </p>
            <ul className="serve-map" aria-label="Exact Tailscale Serve map">
              <li>
                <code>svc:vonk-forge</code>
                <span>
                  HTTPS 443 → <code>http://caddy:8080</code>
                </span>
              </li>
              <li>
                <code>svc:vonk-forge-litellm</code>
                <span>
                  HTTPS 443 → <code>http://caddy:8080</code>
                </span>
              </li>
            </ul>
            <CommandBlock label="Controller host terminal">{`docker compose ps --all
docker compose logs --no-color --tail 100 tailscale-gateway tailscale-configurator
docker compose exec tailscale-gateway tailscale status --json
docker compose exec tailscale-gateway tailscale serve status --json`}</CommandBlock>
          </article>
          <article>
            <h3>Independent Tailscale client</h3>
            <p>
              Replace the placeholder with the DNS suffix copied during preflight. MagicDNS, the
              Service route, TLS, and <code>/healthz</code> must all work from this client.
            </p>
            <CommandBlock label="Authorized client terminal">{`tailscale dns status
tailscale ping vonk-forge.<TAILNET_DNS_SUFFIX>.ts.net
curl --fail --show-error --silent \\
  https://vonk-forge.<TAILNET_DNS_SUFFIX>.ts.net/healthz \\
  --output /dev/null`}</CommandBlock>
          </article>
        </div>
        <div className="diagnostic-strip">
          <div>
            <strong>Service shows 0 hosts</strong>
            <span>Check the exact unsuffixed name, gateway state, and configurator health.</span>
          </div>
          <div>
            <strong>No matching peer</strong>
            <span>
              Inspect <code>Self.PrimaryRoutes</code> and the gateway&apos;s exact TCP 443
              self-access grant.
            </span>
          </div>
          <div>
            <strong>HTTPS returns 421</strong>
            <span>
              Use <code>vonk-forge.&lt;TAILNET_DNS_SUFFIX&gt;.ts.net</code> as the control hostname.
            </span>
          </div>
          <div>
            <strong>Name does not resolve</strong>
            <span>
              Check MagicDNS, the copied suffix, Service definition, and client connection—never add
              a hosts-file workaround.
            </span>
          </div>
        </div>
        <a className="text-link verification-runbook" href={tailscaleRunbook}>
          Open the complete Tailscale setup, recovery, and diagnostics runbook on GitHub
        </a>
      </section>
    </>
  );
}
