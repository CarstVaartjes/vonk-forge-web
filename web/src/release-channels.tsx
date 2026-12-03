const stableRelease =
  "https://github.com/CarstVaartjes/vonk-forge/blob/main/docs/runbooks/stable-release.md";

export function ReleaseChannels() {
  return (
    <div className="control-note release-channels">
      <strong>Release channels</strong>
      <p>
        <code>/nas</code>, <code>/spark</code> and <code>/vonkctl</code> install the{" "}
        <strong>stable</strong> channel, the default; its first production release, 1.0.0, shipped
        on 2026-12-02. The <code>/dev/...</code> URLs install development builds, which carry no
        compatibility promise. <code>vonkctl update --channel dev</code> or{" "}
        <code>--channel stable</code> switches the CLI; the{" "}
        <a href={`${stableRelease}#switching-a-deployment-between-channels`}>channel runbook</a>{" "}
        covers a deployment.
      </p>
      <p>
        Support: the stable Controller answers the previous stable <code>vonkctl</code> and Spark
        agent for one minor release. A deprecated API field or CLI flag keeps working for one minor
        and is announced in the release notes. See the{" "}
        <a href={`${stableRelease}#support-statement`}>support statement</a>.
      </p>
    </div>
  );
}
