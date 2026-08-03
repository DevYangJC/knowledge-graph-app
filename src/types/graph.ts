import { z } from 'zod';

export const RelationTypeSchema = z.enum([
  'prerequisite',
  'depends_on',
  'calls',
  'implements',
  'related',
  'application'
]);

export type RelationType = z.infer<typeof RelationTypeSchema>;

export const ExternalLinkSchema = z.object({
  title: z.string(),
  url: z.string()
});

export type ExternalLink = z.infer<typeof ExternalLinkSchema>;

export const GraphNodeSchema = z.object({
  id: z.string(),
  title: z.string().nullish(),
  domain: z.string(),
  parentId: z.string().nullish(),
  one_liner: z.string().default(''),
  stage: z.string().default('stage-1'),
  sources: z.array(z.string()).nullish(),
  iconName: z.string().nullish(),
  links: z.array(ExternalLinkSchema).nullish(),
  pinnedPos: z
    .object({
      x: z.number(),
      y: z.number()
    })
    .nullish()
});

export type GraphNode = z.infer<typeof GraphNodeSchema>;

export const CustomEdgeSchema = z.object({
  id: z.string(),
  fromNodeId: z.string(),
  toNodeId: z.string(),
  relationType: RelationTypeSchema,
  label: z.string().nullish()
});

export type CustomEdge = z.infer<typeof CustomEdgeSchema>;

export const BoardSchema = z.object({
  id: z.string(),
  name: z.string(),
  topic: z.string(),
  subtitle: z.string().default(''),
  domains: z.array(z.string()).default([]),
  expandedDomains: z.array(z.string()).default([]),
  nodes: z.array(GraphNodeSchema).default([]),
  edges: z.array(CustomEdgeSchema).default([]),
  pinnedPositions: z
    .record(
      z.string(),
      z.object({
        x: z.number(),
        y: z.number()
      })
    )
    .nullish(),
  updatedAt: z.string().nullish()
});

export type Board = z.infer<typeof BoardSchema>;

export const BoardSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  topic: z.string(),
  subtitle: z.string(),
  nodeCount: z.number(),
  updatedAt: z.string().nullish()
});

export type BoardSummary = z.infer<typeof BoardSummarySchema>;

export const CreateBoardDTOSchema = z.object({
  name: z.string().nullish(),
  topic: z.string().nullish(),
  subtitle: z.string().nullish(),
  domains: z.array(z.string()).nullish()
});

export type CreateBoardDTO = z.infer<typeof CreateBoardDTOSchema>;

export const UpdateBoardDTOSchema = BoardSchema.partial();
export type UpdateBoardDTO = z.infer<typeof UpdateBoardDTOSchema>;

export type Theme = 'panda' | 'jetbrains' | 'claude';

export interface Position {
  x: number;
  y: number;
}

export interface NodeSize {
  hw: number;
  hh: number;
  gap?: number;
}

export interface Edge {
  key: string;
  d: string;
  stroke: string;
  w: number;
  op: number;
  dash?: string;
  glow?: number;
  marker?: string;
  draw?: number;
  flow?: boolean;
  label?: string;
  labelPos?: Position;
}

export type NodeType = 'topic' | 'hub' | 'concept';
