import type { Root } from 'mdast';

/** The Starlight aside kind of each GitHub alert. */
export declare const ASIDE: Record<'NOTE' | 'TIP' | 'IMPORTANT' | 'WARNING' | 'CAUTION', string>;
/** The remark plugin: GitHub alerts (`> [!TIP]`) as Starlight asides. */
export declare function remarkGithubAlerts(): (tree: Root) => void;
export default remarkGithubAlerts;
