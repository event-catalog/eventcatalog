import { destroyZoomInstances, renderMermaidWithZoom, renderPlantUMLWithZoom } from '@utils/mermaid-zoom';

const renderMermaid = (graphs: HTMLCollectionOf<Element>) => renderMermaidWithZoom(graphs, (window as any).eventcatalog?.mermaid);

/** Draws the Mermaid and PlantUML diagrams on the current page, replacing their "Loading graph..." placeholders. */
export async function renderDiagramsOnPage(): Promise<void> {
  destroyZoomInstances();

  await Promise.all([
    renderMermaid(document.getElementsByClassName('mermaid')),
    renderPlantUMLWithZoom(document.getElementsByClassName('plantuml')),
  ]);
}

/** Draws the diagrams on this page, and on every page navigated to after it. */
export function setupDiagrams(): void {
  renderDiagramsOnPage();
  document.addEventListener('astro:page-load', renderDiagramsOnPage);

  // The accordion adds its content to the page when it opens, so it draws its diagrams then
  window.renderDiagrams = renderMermaid;
  window.renderPlantUML = renderPlantUMLWithZoom;
}
