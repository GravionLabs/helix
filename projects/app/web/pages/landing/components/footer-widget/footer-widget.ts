import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterModule } from '@angular/router';
import type { HxFooterColumn, HxFooterLink } from '../../../../footer/footer-model';

const DEFAULT_COLUMNS: HxFooterColumn[] = [
  {
    title: 'Company',
    links: [
      { label: 'About Us' },
      { label: 'News' },
      { label: 'Investor Relations' },
      { label: 'Careers' },
      { label: 'Media Kit' },
    ],
  },
  {
    title: 'Resources',
    links: [{ label: 'Get Started' }, { label: 'Learn' }, { label: 'Case Studies' }],
  },
  {
    title: 'Community',
    links: [{ label: 'Discord' }, { label: 'Events' }, { label: 'FAQ' }, { label: 'Blog' }],
  },
  {
    title: 'Legal',
    links: [{ label: 'Brand Policy' }, { label: 'Privacy Policy' }, { label: 'Terms of Service' }],
  },
];

export type { HxFooterColumn, HxFooterLink };

@Component({
  selector: 'hx-footer-widget, helix-footer-widget',
  host: { class: 'hx-footer-widget' },
  imports: [RouterModule],
  templateUrl: './footer-widget.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HxFooterWidget {
  columns = input<HxFooterColumn[]>(DEFAULT_COLUMNS);
  homeRoute = input('/landing');
  brandName = input('SAKAI');
}
