export type ExtractResponse = {
  text: string;
  fields: Record<string, string>;
  pageCount: number;
  fileName: string;
};

export type GenerateRequest = {
  content: string;
};
