export interface StructuredIssue {
  title: string;
  body: string;
  labels: string[];
}

export interface ProjectContext {
  name: string;
  description: string;
  techStack: string[];
  readme: string;
}
