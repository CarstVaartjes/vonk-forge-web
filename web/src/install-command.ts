export const controllerInstallCommand = "curl -fsSL https://install.vonkforge.ai/nas | sh";

// The Lab commands are carried verbatim from vonk-forge docs/QUICKSTART.md, and the start
// commands from the vonk-forge README ("Start it on your chosen Docker Compose host"); those
// runbooks are the one source.
export const composeStartCommand = `cd vonk-forge
docker compose pull
docker compose up -d --wait --remove-orphans`;
