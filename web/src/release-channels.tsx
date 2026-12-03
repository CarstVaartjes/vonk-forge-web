import { repository } from "./repository";

const stableRelease = `${repository}/docs/runbooks/stable-release.md`;
const release100 = "https://github.com/CarstVaartjes/vonk-forge/releases/tag/v1.0.0";

export function ReleaseChannels() {
  return (
    <div className="control-note release-channels">
      <strong>Release channels</strong>
      <p>
        <code>/nas</code>, <code>/spark</code> and <code>/vonkctl</code> install the{" "}
        <strong>stable</strong> channel, the default; its first production release,{" "}
        <a href={release100}>1.0.0</a>, shipped on 2026-12-02. The <code>/dev/...</code> URLs
        install development builds, which carry no compatibility promise.{" "}
        <code>vonkctl update --channel dev --apply</code> installs the development CLI; set{" "}
        <code>VONK_CLI_UPDATE_CHANNEL=dev</code> to keep following it. The{" "}
        <a href={`${stableRelease}#switching-a-deployment-between-channels`}>channel runbook</a>{" "}
        covers a deployment.
      </p>
      <p>
        Support: the stable Controller answers the previous stable <code>vonkctl</code> for one
        minor release, and the previous stable Spark agent while the agent protocol is unchanged;
        after a protocol change each Spark needs the <code>/spark</code> installer run again. A
        deprecated API field or CLI flag keeps working for one minor and is announced in the release
        notes. Rollback is fix-forward. See the{" "}
        <a href={`${stableRelease}#support-statement`}>support statement</a>.
      </p>
    </div>
  );
}
