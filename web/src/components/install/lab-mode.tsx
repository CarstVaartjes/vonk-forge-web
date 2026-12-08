import { CommandBlock } from "../../command-block";
import { controllerInstallCommand } from "../../install-command";
import { ReleaseChannels } from "../../release-channels";
import { repository } from "../../repository";

// The Lab commands are carried verbatim from vonk-forge docs/QUICKSTART.md, and the start
// commands from the vonk-forge README ("Start it on your chosen Docker Compose host"); those
// runbooks are the one source.
export const composeStartCommand = `cd vonk-forge
docker compose pull
docker compose up -d --wait --remove-orphans`;

// Install path 1: Lab mode, the Controller on the LAN without Tailscale.
export function LabMode() {
  return (
    <section id="lab" className="install-lane development-lane" aria-labelledby="lab-title">
      <header>
        <div>
          <h2 id="lab-title">Lab mode: from this page to a signed-in Controller</h2>
          <span className="guide-meta">Path 1 · LAN only, no Tailscale</span>
        </div>
        <span>Signed installer</span>
      </header>
      <p className="lane-intro">
        Lab mode runs the Controller on your LAN without Tailscale. It is an explicit choice: you
        answer <code>lab</code> at the install mode prompt. HTTPS uses a local CA created by the
        installer, and all internal passwords and signing keys are generated locally. The LiteLLM
        upstream key and the Hugging Face token are optional; without an upstream key, local model
        routes still work.
      </p>
      <ol className="install-steps">
        <li>
          <span>01</span>
          <div>
            <h3>Run the signed installer</h3>
            <p>
              On Intel or ARM macOS or Linux, provide <code>curl</code>, <code>openssl</code> and an
              installed <code>uv</code>, then run the installer. It verifies one portable Python
              setup wheel and its payload; <code>uv</code> manages the isolated Python 3.15 runtime.
            </p>
          </div>
        </li>
      </ol>
      <CommandBlock label="Workstation terminal">{controllerInstallCommand}</CommandBlock>
      <ol className="install-steps">
        <li>
          <span>02</span>
          <div>
            <h3>Answer the prompts</h3>
            <p>
              Answer <code>lab</code> at the install mode prompt (the default, Secure remote, needs
              Tailscale), enter the controller host&apos;s reserved LAN IPv4 address, and optionally
              enter a LiteLLM upstream key and a Hugging Face token for gated models. The project is
              created in <code>vonk-forge/</code>.
            </p>
          </div>
        </li>
        <li>
          <span>03</span>
          <div>
            <h3>Find the administrator password</h3>
            <p>
              The administrator username is <code>admin</code>. Its generated password is saved in{" "}
              <code>vonk-forge/secrets/admin-password</code>.
            </p>
          </div>
        </li>
        <li>
          <span>04</span>
          <div>
            <h3>Add LAN DNS records</h3>
            <p>
              Add LAN DNS records for <code>vonk-forge.internal</code>,{" "}
              <code>enroll.vonk-forge.internal</code>, <code>agents.vonk-forge.internal</code> and{" "}
              <code>vonk-forge-litellm.internal</code>, all pointing to the controller host&apos;s
              address. On a small lab network, equivalent host-file entries can be used. Earlier
              installs keep their <code>vonk-forge.local</code> names;{" "}
              <code>VONK_CONTROL_HOSTNAME</code> in <code>.env</code> holds the name your install
              uses. The Spark management network defaults to the controller host&apos;s own /24; to
              narrow it, edit <code>VONK_MANAGEMENT_CIDRS</code> in <code>.env</code>.
            </p>
          </div>
        </li>
        <li>
          <span>05</span>
          <div>
            <h3>Start the Compose project</h3>
            <p>
              Run these commands on the controller host, in the directory that contains{" "}
              <code>vonk-forge/</code>. On Linux, prefix <code>sudo</code> when your user is not in
              the <code>docker</code> group or the project is root-owned.
            </p>
          </div>
        </li>
      </ol>
      <CommandBlock label="Controller host terminal">{composeStartCommand}</CommandBlock>
      <ol className="install-steps">
        <li>
          <span>06</span>
          <div>
            <h3>Trust HTTPS and sign in</h3>
            <p>
              Import <code>secrets/step-ca/root-certificate</code> into the trust store used by your
              browser and Spark clients. Then open <code>https://vonk-forge.internal:8443</code> and
              sign in as <code>admin</code> with the password in <code>secrets/admin-password</code>
              .
            </p>
          </div>
        </li>
      </ol>
      <div className="control-note install-update-note">
        <strong>Keep the Controller on a trusted LAN</strong>
        <p>
          Port 8443 is published on all of the host&apos;s interfaces, and Docker-published ports
          bypass the host&apos;s INPUT firewall rules. Keep the host on a trusted LAN and do not
          forward port 8443 from the internet. Upgrades use the same installer command; the public
          URL retains <code>/nas</code>, but the generated Compose project is not NAS-specific.
        </p>
      </div>
      <ReleaseChannels />
      <a className="text-link" href={`${repository}/blob/main/docs/QUICKSTART.md`}>
        Lab quickstart on GitHub
      </a>
    </section>
  );
}
