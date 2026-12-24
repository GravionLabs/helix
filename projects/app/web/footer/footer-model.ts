export interface HxFooterLink {
  label: string;
  url?: string;
  route?: string;
}

export interface HxFooterColumn {
  title: string;
  links: HxFooterLink[];
}
