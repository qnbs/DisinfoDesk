export const compressData = async (data: unknown): Promise<ArrayBuffer> => {
  const jsonStr = JSON.stringify(data);
  const blob = new Blob([jsonStr]);
  const stream = blob.stream().pipeThrough(new CompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
};

export const decompressData = async (buffer: ArrayBuffer): Promise<unknown> => {
  const blob = new Blob([buffer]);
  const stream = blob.stream().pipeThrough(new DecompressionStream('gzip'));
  const decompressed = await new Response(stream).text();
  return JSON.parse(decompressed);
};
