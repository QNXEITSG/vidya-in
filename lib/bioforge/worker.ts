import { analyzeSequence, type AnalyzeOptions } from "./sequences";

type WorkerRequest = {
  id: number;
  raw: string;
  options: AnalyzeOptions;
};

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const { id, raw, options } = event.data;
  const result = analyzeSequence(raw, options);
  self.postMessage({ id, result });
};
