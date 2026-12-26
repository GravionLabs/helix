/** The parts of the Markdown tree (mdast) that the remark plugin reads and changes. */
export interface MarkdownNode {
  type: string;
  depth?: number;
  url?: string;
  value?: string;
  /** The language of a code block. */
  lang?: string;
  children?: MarkdownNode[];
}
