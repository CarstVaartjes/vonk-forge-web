import { useEffect, useState } from "react";

// How a catalog Model and its recipes become a run on the visitor's own Sparks, folded away until
// opened (or linked to by its anchor).
export function PublicCatalogExplainer() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (window.location.hash === "#model-recipe-explainer") setOpen(true);
  }, []);
  return (
    <details
      id="model-recipe-explainer"
      className="public-contract-explainer"
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>How global availability becomes a local run</summary>
      <section className="public-contract-content" aria-labelledby="public-contract-heading">
        <header className="public-contract-heading">
          <h2 id="public-contract-heading">Pick a model. Choose how to run it.</h2>
          <p>
            Models are the AI files. Recipes describe the software and settings that run them on
            your Sparks.
          </p>
        </header>
        <div className="model-recipe-relationship">
          <article className="explainer-entity explainer-model">
            <h3>Model</h3>
            <p className="explainer-label">Global catalog · one exact release</p>
            <p>The files to download, the capabilities it has, and its variants.</p>
            <ul className="explainer-fields" aria-label="Model details">
              <li>
                <strong>Family</strong>
                <span>related models</span>
              </li>
              <li>
                <strong>Version</strong>
                <span>one specific release</span>
              </li>
              <li>
                <strong>Variant</strong>
                <span>a different format or precision</span>
              </li>
            </ul>
          </article>
          <div className="relationship-join" aria-hidden="true">
            <span>
              same
              <br />
              model
            </span>
          </div>
          <div className="recipe-options">
            <article className="explainer-entity explainer-recipe">
              <h3>One way to run it</h3>
              <p className="explainer-label">Global recipe instructions · one Spark</p>
              <p>The same model, with one engine, number of Sparks, and set of settings.</p>
              <p className="explainer-fields-inline">
                <span>engine</span>
                <span>Sparks</span>
                <span>settings</span>
              </p>
            </article>
            <article className="explainer-entity explainer-recipe">
              <h3>Another way to run it</h3>
              <p className="explainer-label">Global recipe instructions · two Sparks</p>
              <p>Same model again, with a different engine or number of Sparks.</p>
              <p className="explainer-fields-inline">
                <span>engine</span>
                <span>Sparks</span>
                <span>settings</span>
              </p>
            </article>
          </div>
        </div>
        <p className="relationship-caption">
          One exact model can have several recipes. The recipe changes how the model runs; it does
          not change the model files.
        </p>
        <section className="controller-handoff" aria-labelledby="controller-handoff-heading">
          <header>
            <h3 id="controller-handoff-heading">From the catalog to your Controller</h3>
            <p>
              The catalog describes what is available. Your Controller downloads and caches the
              files; running starts when you choose Run.
            </p>
          </header>
          <div className="availability-map">
            <section
              className="availability-column availability-global"
              aria-labelledby="availability-global-heading"
            >
              <h4 id="availability-global-heading">Available globally</h4>
              <ul className="availability-list">
                <li>
                  <strong>Available models</strong>
                  <span>Global catalog</span>
                  <p>Capabilities, variants, and download files.</p>
                </li>
                <li>
                  <strong>Available recipes</strong>
                  <span>Global recipe repository</span>
                  <p>Software, settings, and the number of Sparks.</p>
                </li>
              </ul>
            </section>
            <div className="availability-connector" aria-hidden="true">
              <span>prepare locally</span>
            </div>
            <section
              className="availability-column availability-local"
              aria-labelledby="availability-local-heading"
            >
              <h4 id="availability-local-heading">Prepared locally</h4>
              <ul className="availability-list">
                <li>
                  <strong>Local models</strong>
                  <span>Verified Controller model cache</span>
                  <p>Model files downloaded and verified on your Controller.</p>
                </li>
                <li>
                  <strong>Local recipes</strong>
                  <span>Prepared runtime image on your Controller</span>
                  <p>
                    Recipes whose container image—the software needed to run the model—has been
                    downloaded or built and cached on your Controller.
                  </p>
                </li>
              </ul>
            </section>
            <section className="availability-run" aria-labelledby="availability-run-heading">
              <h4 id="availability-run-heading">Run on Sparks</h4>
              <p>
                Your Controller combines the verified model cache and prepared runtime image, sends
                the selected assets to the chosen Sparks, and starts the application.
              </p>
            </section>
          </div>
          <p className="private-boundary">
            Local means cached on your Controller. Running starts when you choose Run. Recipe
            definitions stay in the global repository.
          </p>
          <p className="profile-note">
            Profiles remember your model, recipe, and Spark assignments. The public site cannot see
            private Controller cache, download, or running state; view that state in your{" "}
            <a href="/control">private Controller</a>.{" "}
            <a href="https://github.com/CarstVaartjes/vonk-forge-recipes/blob/main/docs/recipe-authoring.md">
              Read the recipe authoring guide on GitHub
            </a>
          </p>
        </section>
      </section>
    </details>
  );
}
