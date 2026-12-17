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

  it('when a mermaid block is empty, a message is shown instead of the loading message', async () => {
    const block = addMermaidBlock('');

    await renderDiagramsOnPage();

    expect(block.textContent).not.toContain('Loading graph...');
    expect(block.textContent).toContain('This Mermaid block is empty');
  });

  describe('links in a diagram', () => {
    const renderLink = async () => {
      mermaid.render.mockResolvedValue({
        svg: '<svg viewBox="0 0 100 100"><a href="/docs"><text>Docs</text></a><rect /></svg>',
        diagramType: 'flowchart-v2',
      });
      const block = addMermaidBlock('flowchart LR');
      await renderDiagramsOnPage();

      const viewport = block.querySelector<HTMLElement>('.ec-diagram-viewport')!;
      const setPointerCapture = vi.fn();
      Object.assign(viewport, { setPointerCapture, hasPointerCapture: () => setPointerCapture.mock.calls.length > 0 });
      const send = (target: Element, type: string, clientX: number, buttons = 1) =>
        target.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX, clientY: 0, buttons }));
      return { block, viewport, setPointerCapture, send };
    };

    // Capturing the pointer sends the click to the viewport, so the link would never be followed
    it('when a link is pressed without dragging, the pointer is not captured', async () => {
      const { block, setPointerCapture, send } = await renderLink();
      const link = block.querySelector('a text')!;

      send(link, 'pointerdown', 10);
      send(link, 'pointermove', 11);
      send(link, 'pointerup', 11, 0);

      expect(setPointerCapture).not.toHaveBeenCalled();
    });

    it('when a drag starts on a link, the pointer is captured so the diagram pans', async () => {
      const { block, setPointerCapture, send } = await renderLink();
      const link = block.querySelector('a text')!;

      send(link, 'pointerdown', 10);
      send(link, 'pointermove', 40);

      expect(setPointerCapture).toHaveBeenCalledTimes(1);
    });

    it('when the mouse is released outside the diagram, moving back over it does not pan', async () => {
      const { block, viewport, setPointerCapture, send } = await renderLink();

      send(block.querySelector('a text')!, 'pointerdown', 10);
      send(viewport, 'pointermove', 40, 0);

      expect(setPointerCapture).not.toHaveBeenCalled();
      expect(viewport.classList.contains('is-panning')).toBe(false);
    });

    it('when the rest of the diagram is pressed, the pointer is captured straight away', async () => {
      const { block, setPointerCapture, send } = await renderLink();

      send(block.querySelector('rect')!, 'pointerdown', 10);

      expect(setPointerCapture).toHaveBeenCalledTimes(1);
    });
  });

  describe('names of sequence diagram participants', () => {
    // The elements Mermaid draws for an actor, a database and a participant
    const svg = `<svg viewBox="0 0 100 100">
      <g class="actor-man actor-top"><circle /><text class="actor actor-man"><tspan>User</tspan></text></g>
      <g><g class="actor actor-top"><path /></g><text class="actor actor-box"><tspan>Database</tspan></text></g>
      <g><g class="actor actor-bottom"><path /></g><text class="actor actor-box"><tspan>Database footer</tspan></text></g>
      <g><rect class="actor actor-top" /><text class="actor actor-box"><tspan>Service</tspan></text></g>
      <g class="actor actor-top"><g><path /></g><text class="actor actor-box"><tspan>Queue</tspan></text></g>
    </svg>`;

    const recoloured = async () => {
      mermaid.render.mockResolvedValue({ svg, diagramType: 'sequence' });
      const block = addMermaidBlock('sequenceDiagram');
      await renderDiagramsOnPage();
      return Array.from(block.querySelectorAll('tspan'))
        .filter((label) => label.style.fill)
        .map((label) => label.textContent);
    };

    afterEach(() => document.documentElement.removeAttribute('data-theme'));

    it('in dark mode, names drawn on the page (not in a box) use the page text colour', async () => {
      document.documentElement.setAttribute('data-theme', 'dark');
      // Diagrams on the page are redrawn when the theme changes: let that pass before adding one
      await Promise.resolve();

      expect(await recoloured()).toEqual(['User', 'Database', 'Database footer']);
    });

    it('in light mode, names keep the colours Mermaid gives them', async () => {
      expect(await recoloured()).toEqual([]);
    });
  });
});
