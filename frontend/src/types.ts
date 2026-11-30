export type ContainerCandidate = {
  container: string;
  type: string;
  piece: string;
  weight: string;
  raw: string;
};

export type ExtractResponse = {
  text: string;
  fields: Record<string, string>;
  containers: ContainerCandidate[];
  pageCount: number;
  fileName: string;
};

export type GenerateRequest = {
  content: string;
};
