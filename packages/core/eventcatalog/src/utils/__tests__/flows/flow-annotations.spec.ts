import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { getNodesAndEdges } from '@utils/node-graphs/flows-node-graph';
import { flowAnnotationSchema } from '@utils/collections/flow-step-schema';
import { FLOW_ANNOTATION_COLORS } from '@eventcatalog/visualiser/layout';

const flow = (id: string, steps: any[], annotations?: any[]) => ({
  id: `${id}/index.mdx`,
  collection: 'flows',
  data: { id, name: id, version: '1.0.0', steps, ...(annotations ? { annotations } : {}) },
});

const flows = [
  flow(
    'PaymentFlow',
    [
      { id: 'start', title: 'Start', next_step: 'primary' },
      { id: 'primary', title: 'Charge primary gateway', next_step: 'fallback' },
      { id: 'fallback', title: 'Charge fallback gateway', next_step: 2 },
      { id: 2, title: 'Retry later' },
    ],
    [
      { title: 'Fallback mechanism', description: 'Only when the primary gateway fails.', steps: ['fallback', 2] },
      { title: 'Legacy support', color: 'red', steps: [2, 'typo'] },
    ]
  ),
  flow('NoAnnotations', [{ id: 'start', title: 'Start' }]),
  flow('TypoAnnotation', [{ id: 'start', title: 'Start' }], [{ title: 'Legacy support', steps: ['start', 'typo'] }]),
  flow('Refund', [{ id: 'refund', title: 'Refund' }], [{ title: 'Manual', steps: ['refund'] }]),
  flow('Parent', [
    { id: 'first', flow: { id: 'Refund', version: '1.0.0' }, next_step: 'second' },
    { id: 'second', flow: { id: 'Refund', version: '1.0.0' } },
  ]),
];

vi.mock('astro:content', async (importOriginal) => ({
  ...(await importOriginal<typeof import('astro:content')>()),
  getCollection: (key: string) => Promise.resolve(key === 'flows' ? flows : []),
}));

const annotationsOf = (nodes: any[]) =>
  Object.fromEntries(nodes.filter((node) => node.data.annotations).map((node) => [node.id, node.data.annotations]));

describe('flow annotations', () => {
  let warn: MockInstance;
  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => warn.mockRestore());

  it('puts each annotation on the steps it lists, so the diagram can draw one box around them', async () => {
    const { nodes } = await getNodesAndEdges({ id: 'PaymentFlow', version: '1.0.0', layout: false });

    const fallback = { id: 'annotation-0', title: 'Fallback mechanism', description: 'Only when the primary gateway fails.' };
    const legacy = { id: 'annotation-1', title: 'Legacy support', color: 'red' };
    expect(annotationsOf(nodes)).toEqual({
      'step-fallback': [fallback],
      // Step ids can be numbers, as in next_step
      'step-2': [fallback, legacy],
    });
  });

  it('warns about an annotation on a step that is not in the flow', async () => {
    const { nodes } = await getNodesAndEdges({ id: 'TypoAnnotation', version: '1.0.0', layout: false });

    expect(warn).toHaveBeenCalledWith(
      '[flows] Flow "TypoAnnotation" (1.0.0): annotation "Legacy support" is on step "typo", but the flow has no step with that id.'
    );
    // The steps it does name still get it
    expect(annotationsOf(nodes)).toEqual({ 'step-start': [{ id: 'annotation-0', title: 'Legacy support' }] });
  });

  it('adds nothing to the steps of a flow without annotations', async () => {
    const { nodes } = await getNodesAndEdges({ id: 'NoAnnotations', version: '1.0.0', layout: false });

    expect(annotationsOf(nodes)).toEqual({});
  });

  it('gives each inlined copy of a sub-flow its own annotations, so expanding both draws two boxes', async () => {
    const { nodes } = await getNodesAndEdges({ id: 'Parent', version: '1.0.0', layout: false });
    const expanded = nodes.flatMap((node: any) => node.data.expandedNodes ?? []);

    expect(annotationsOf(expanded)).toEqual({
      'step-first__step-refund': [{ id: 'step-first__annotation-0', title: 'Manual' }],
      'step-second__step-refund': [{ id: 'step-second__annotation-0', title: 'Manual' }],
    });
  });

  it('accepts the colours the visualiser can draw, and no others', () => {
    const colors = Object.keys(FLOW_ANNOTATION_COLORS);
    const parse = (color: string) => flowAnnotationSchema.safeParse({ title: 'Note', color, steps: ['a'] }).success;

    expect(colors.map(parse)).toEqual(colors.map(() => true));
    expect(flowAnnotationSchema.shape.color.unwrap().options).toEqual(colors);
    expect(parse('chartreuse')).toBe(false);
  });
});
