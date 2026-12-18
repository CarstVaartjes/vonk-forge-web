import { CommandBlock } from "../../command-block";

// Install step 4: enroll one Spark or many with a one-use grant.
export function SparkEnroll() {
  return (
    <section id="fleet" className="fleet-install" aria-labelledby="fleet-title">
      <div className="section-heading compact">
        <h2 id="fleet-title">Add Sparks</h2>
        <span className="guide-meta">Step 4 · Spark fleet</span>
      </div>
      <p className="lane-intro">
        Add one Spark or many. Create a one-use enrollment grant with <strong>Enroll Spark</strong>{" "}
        on the Controller&apos;s Overview, or create one from the CLI. Then copy the install command
        that the grant screen shows and run it on the node you are enrolling. It carries your
        Controller's address, enrollment URL and CA fingerprint, so this site cannot show a complete
        command.
      </p>
      <CommandBlock label="CLI alternative for creating the grant">{`vonkctl fleet enroll Atlas --output atlas-grant.json
vonkctl fleet enrollment status GRANT_UUID`}</CommandBlock>
      <div className="run-note illustrative-note">
        <p>
          <strong>Illustrative preview.</strong> <code>Atlas</code> is an example Spark name and{" "}
          <code>GRANT_UUID</code> is a placeholder for the id <code>fleet enroll</code> prints;
          replace both before you run these, so do not paste the block as it stands.
        </p>
      </div>
      <ol className="install-steps fleet-steps">
        <li>
          <span>01</span>
          <div>
            <h3>Use the controller&apos;s stable LAN address</h3>
            <p>
              Reserve a fixed address for your laptop, NAS, or other controller host. The controller
              hostnames remain in place for TLS while the installer creates the local mapping. In
              Lab mode the Spark must resolve the <code>enroll</code> and <code>agents</code>{" "}
              hostnames to that same address, and any client that connects to Spark-facing HTTPS
              endpoints needs the local CA certificate imported.
            </p>
          </div>
        </li>
        <li>
          <span>02</span>
          <div>
            <h3>Complete the pairing prompts</h3>
            <p>
              Enter the one-use grant values and the requested Spark management and fabric
              addresses. The installer writes the agent and firewall configuration.
            </p>
          </div>
        </li>
        <li>
          <span>03</span>
          <div>
            <h3>Verify the node</h3>
            <p>
              The signed Rust agent connects outbound. Confirm that the node is connected and
              healthy in either control path before installing workloads.
            </p>
          </div>
        </li>
        <li>
          <span>04</span>
          <div>
            <h3>Repeat for each additional Spark</h3>
            <p>
              Create a separate one-use grant per node. Adding a Spark adds one identity and local
              model cache. It does not add another controller, database, or secret set.
            </p>
          </div>
        </li>
      </ol>
      <div className="fleet-choice">
        <article>
          <div>
            <span>1</span>
            <h3>One Spark</h3>
          </div>
          <p>
            Use a single-node recipe profile and enter only the fabric values that actually exist.
          </p>
        </article>
        <article>
          <div>
            <span>N</span>
            <h3>Many Sparks</h3>
          </div>
          <p>
            Repeat the signed installer per node; multi-node recipes select compatible ranks and
            declared fabric.
          </p>
        </article>
      </div>
      <p className="fleet-note">
        To upgrade the agents, use <strong>Upgrade agents</strong> on the Controller Overview or{" "}
        <code>vonkctl fleet upgrade --all --yes</code> (no sudo on the Spark); each Spark upgrades
        independently. After a release that changes the agent protocol, the Controller cannot
        upgrade the previous agents through the relay; the release notes say so, and each Spark then
        needs the <code>/spark</code> installer run again, an in-place agent upgrade. A certificate
        replacement uses re-enrollment in the Web Controller or{" "}
        <code>vonkctl fleet re-enroll Atlas --output atlas-replacement.json --yes</code>.
      </p>
    </section>
  );
}
