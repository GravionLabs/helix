import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { HxFeaturesWidget } from './components/features-widget/features-widget';
import { HxFooterWidget } from './components/footer-widget/footer-widget';
import { HxHeroWidget } from './components/hero-widget/hero-widget';
import { HxHighlightsWidget } from './components/highlights-widget/highlights-widget';
import { HxPricingWidget } from './components/pricing-widget/pricing-widget';
import { HxTopbarWidget } from './components/topbar-widget/topbar-widget';

@Component({
  selector: 'hx-landing, helix-landing',
  host: { class: 'hx-landing' },
  imports: [
    RouterModule,
    HxTopbarWidget,
    HxHeroWidget,
    HxFeaturesWidget,
    HxHighlightsWidget,
    HxPricingWidget,
    HxFooterWidget,
  ],
  templateUrl: './landing.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HxLanding {}
