/** A control whose border or background has less than 3:1 against the surface behind it. */
export interface FaintControl {
  /** A CSS selector of the element that draws the control. */
  selector: string;
  /** The painted color of the border, or of the background, as `rgb()`. */
  color: string;
  /** The painted color of the surface behind it, as `rgb()`. */
  surface: string;
  /** The contrast ratio of the two, cut to two decimals. */
  ratio: number;
}

/** A control that could not be measured. It has not passed. */
export interface UnmeasuredControl {
  selector: string;
  reason: string;
}

export interface ControlContrast {
  failed: FaintControl[];
  notMeasured: UnmeasuredControl[];
}

export function measureControlContrast(): ControlContrast;
