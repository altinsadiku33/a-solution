export interface FieldOption {
  value: string;
  label?: string;
  color?: string;
}

export interface FieldConfig {
  options?: FieldOption[];
  targetSectionKey?: string;
  cardinality?: 'one' | 'many';
  expression?: string;
}

export interface FieldDef {
  id?: number;
  key: string;
  label: string;
  type: 'text' | 'number' | 'currency' | 'percent' | 'date' | 'boolean' | 'select' | 'relation' | 'formula';
  config: FieldConfig;
  orderIndex: number;
}

export interface ViewConfig {
  groupByFieldKey?: string;
}

export interface SectionDef {
  id: number;
  key: string;
  name: string;
  icon: string;
  viewType: 'list' | 'grid_by_day' | 'timeline' | 'calculator';
  viewConfig: ViewConfig;
  route: string | null;
  orderIndex: number;
  visible: boolean;
  fields: FieldDef[];
}

export interface Entry {
  id: number;
  values: Record<string, unknown>;
  orderIndex: number;
}
