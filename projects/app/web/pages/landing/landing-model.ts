export interface HxNavLink {
  label: string;
  route: string;
  fragment: string;
}

export interface HxFeature {
  icon: string;
  iconBgClass: string;
  iconColorClass: string;
  title: string;
  description: string;
  cardStyle?: string;
}

export interface HxTestimonial {
  name: string;
  company: string;
  text: string;
  logoUrl?: string;
}

export interface HxHighlight {
  icon: string;
  iconBgClass: string;
  iconColorClass: string;
  title: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
  imageBgClass: string;
  imageAlign: 'left' | 'right';
}

export interface HxPricingPlan {
  title: string;
  price: string;
  pricePeriod: string;
  imageUrl: string;
  imageAlt: string;
  buttonLabel: string;
  features: string[];
}
