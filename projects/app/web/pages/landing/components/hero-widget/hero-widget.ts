import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { HxButton } from '@gravionlabs/helix-ui';

@Component({
  selector: 'hx-hero-widget, helix-hero-widget',
  host: { class: 'hx-hero-widget' },
  imports: [HxButton],
  templateUrl: './hero-widget.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HxHeroWidget {
  headlineLight = input('Eu sem integer');
  headline = input('eget magna fermentum');
  description = input(
    'Sed blandit libero volutpat sed cras. Fames ac turpis egestas integer. Placerat in egestas erat...',
  );
  buttonLabel = input('Get Started');
  imageUrl = input('https://primefaces.org/cdn/templates/sakai/landing/screen-1.png');
  imageAlt = input('Hero Image');

  buttonClick = output<void>();
}
