import clsx from "clsx";

export function cn(...values: Array<string | undefined | null | false>) {
  return clsx(values);
}

export function parseVoiceIntent(command: string) {
  const normalized = command.toLowerCase();

  if (/(fire|panic|emergency|exit|help)/.test(normalized)) {
    return { intent: "EMERGENCY", destination: "exit" };
  }

  const destinationMatch = normalized.match(
    /(?:take me to|where is|navigate to|go to)\s+(.+)/,
  );

  return {
    intent: "NAVIGATION",
    destination: destinationMatch?.[1]?.trim() ?? normalized,
  };
}
