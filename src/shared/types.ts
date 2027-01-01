/** Preferences that apply to every site. */
export interface Settings {
  enabled: boolean;
}

/** CSS declarations applied to the elements matching a selector. */
export interface StyleRule {
  selector: string;
  declarations: Record<string, string>;
}

/** The saved layout of one site. */
export interface SiteProfile {
  hostname: string;
  enabled: boolean;
  rules: StyleRule[];
  /** Milliseconds since the Unix epoch. */
  updatedAt: number;
}

/** A named set of rules that can be applied to any site. */
export interface Template {
  id: string;
  name: string;
  rules: StyleRule[];
}
