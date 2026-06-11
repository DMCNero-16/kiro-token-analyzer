export interface ParsedEvent {
  eventType: string;
  payload: Record<string, unknown> | null;
}

export function parseEventStream(buffer: Buffer): ParsedEvent[] {
  const events: ParsedEvent[] = [];
  let offset = 0;

  while (offset + 12 <= buffer.length) {
    const totalLength = buffer.readUInt32BE(offset);
    const headersLength = buffer.readUInt32BE(offset + 4);

    if (totalLength < 16 || offset + totalLength > buffer.length) break;

    // Parse headers for event-type
    let eventType = "";
    let hdrOffset = offset + 12;
    const hdrEnd = offset + 12 + headersLength;

    while (hdrOffset < hdrEnd) {
      if (hdrOffset + 1 > hdrEnd) break;
      const nameLen = buffer[hdrOffset]!;
      hdrOffset += 1;
      if (hdrOffset + nameLen > hdrEnd) break;
      const name = buffer.subarray(hdrOffset, hdrOffset + nameLen).toString("utf8");
      hdrOffset += nameLen;
      if (hdrOffset + 1 > hdrEnd) break;
      const valueType = buffer[hdrOffset]!;
      hdrOffset += 1;

      if (valueType === 7) {
        // string
        if (hdrOffset + 2 > hdrEnd) break;
        const valLen = buffer.readUInt16BE(hdrOffset);
        hdrOffset += 2;
        if (hdrOffset + valLen > hdrEnd) break;
        const val = buffer.subarray(hdrOffset, hdrOffset + valLen).toString("utf8");
        hdrOffset += valLen;
        if (name === ":event-type") eventType = val;
      } else {
        break;
      }
    }

    // Parse payload
    const payloadStart = offset + 12 + headersLength;
    const payloadEnd = offset + totalLength - 4;
    const payloadBuf = buffer.subarray(payloadStart, payloadEnd);

    let payload: Record<string, unknown> | null = null;
    if (payloadBuf.length > 0) {
      try {
        payload = JSON.parse(payloadBuf.toString("utf8"));
      } catch {}
    }

    events.push({ eventType, payload });
    offset += totalLength;
  }

  return events;
}

export interface ExtractedData {
  contextPct: number;
  credits: number;
  outputText: string;
  model: string;
}

export function extractFromEvents(events: ParsedEvent[]): ExtractedData {
  let contextPct = 0;
  let credits = 0;
  let outputText = "";
  let model = "";

  for (const { eventType, payload } of events) {
    if (!payload) continue;
    if (eventType === "contextUsageEvent") {
      contextPct = (payload.contextUsagePercentage as number) || 0;
    } else if (eventType === "meteringEvent") {
      credits = (payload.usage as number) || 0;
    } else if (eventType === "assistantResponseEvent") {
      outputText += (payload.content as string) || "";
      if (!model) model = (payload.modelId as string) || "";
    }
  }

  return { contextPct, credits, outputText, model };
}
