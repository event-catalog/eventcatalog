// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mermaid = vi.hoisted(() => ({ initialize: vi.fn(), render: vi.fn() }));
vi.mock('mermaid', () => ({ default: mermaid }));

vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    disconnect() {}
  }
);

import { renderDiagramsOnPage } from '../render-diagrams';

const addMermaidBlock = (content: string) => {
  const block = document.createElement('div');
  block.className = 'mermaid';
  block.setAttribute('data-content', content);
  block.innerHTML = '<p>Loading graph...</p>';
  document.body.appendChild(block);
  return block;
};

describe('renderDiagramsOnPage', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    mermaid.render.mockReset();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('replaces the loading message with the mermaid diagram', async () => {
    mermaid.render.mockResolvedValue({ svg: '<svg viewBox="0 0 100 100"></svg>', diagramType: 'sequence' });
    const block = addMermaidBlock('sequenceDiagram');

    await renderDiagramsOnPage();

    expect(block.querySelector('svg')).not.toBeNull();
    expect(block.textContent).not.toContain('Loading graph...');
  });

  it('when a mermaid diagram is invalid, the error is shown instead of the loading message', async () => {
    mermaid.render.mockRejectedValue(new Error('Parse error on <b>line 2</b>'));
    const block = addMermaidBlock('sequenceDiagram\n nope');

    await renderDiagramsOnPage();

    expect(block.textContent).not.toContain('Loading graph...');
    expect(block.textContent).toContain('Unable to render this Mermaid diagram');
    expect(block.textContent).toContain('Parse error on <b>line 2</b>');
    expect(block.querySelector('b')).toBeNull();
  });

  it('when one mermaid diagram is invalid, the other diagrams on the page are still rendered', async () => {
    mermaid.render
      .mockRejectedValueOnce(new Error('Parse error'))
      .mockResolvedValueOnce({ svg: '<svg viewBox="0 0 100 100"></svg>', diagramType: 'sequence' });
    addMermaidBlock('invalid');
    const valid = addMermaidBlock('sequenceDiagram');

    await renderDiagramsOnPage();

    expect(valid.querySelector('svg')).not.toBeNull();
  });
});
