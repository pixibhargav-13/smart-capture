export interface OcrResult {
  rawText: string;
  // Production counters
  partsCount: number | null;
  partGoal: number | null;
  // Timing
  cycleTimeSeconds: number | null;   // seconds per part — key for pcs/hour
  cycleTime: string | null;          // raw string from display (legacy / display use)
  runTime: string | null;
  programTime: string | null;
  programRemainder: string | null;
  programProgressPercent: number | null;
  // Program & tool
  programNumber: string | null;
  toolNumber: string | null;
  machineMode: string | null;
  // Motion
  axisPositions: { axis: string; value: string }[];
  machineCoordinates: { axis: string; value: string }[];
  distToGo: { axis: string; value: string }[];
  // Spindle & feed
  spindleSpeed: string | null;
  spindleSpeedSet: string | null;
  feedRate: string | null;
  // Status
  warnings: string | null;
  displayReadable: boolean;
  confidence: number;
  confidenceNotes: string;
}

/**
 * Extract data from a CNC machine display photo (a data URL, see preparePhoto).
 * Sends it to our API route, which asks Gemini to read the screen.
 */
export async function extractCncData(
  photo: string,
  onProgress?: (progress: number) => void
): Promise<OcrResult> {
  onProgress?.(30);

  // Call our API route
  const response = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ image: photo }),
  });

  onProgress?.(80);

  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: "Request failed" }));
    throw new Error(err.error || `API error: ${response.status}`);
  }

  const data = await response.json();

  onProgress?.(100);

  return {
    rawText: data.confidence_notes || data.raw || "",
    // Production counters
    partsCount: data.parts_count ?? null,
    partGoal: data.part_goal ?? null,
    // Timing
    cycleTimeSeconds: data.cycle_time_seconds ?? null,
    cycleTime: data.cycle_time_seconds != null ? `${data.cycle_time_seconds}s` : (data.cycle_time ?? null),
    runTime: data.run_time ?? null,
    programTime: data.program_time ?? null,
    programRemainder: data.program_remainder ?? null,
    programProgressPercent: data.program_progress_percent ?? null,
    // Program & tool
    programNumber: data.program_number ?? null,
    toolNumber: data.tool_number ?? null,
    machineMode: data.machine_mode ?? null,
    // Motion
    axisPositions: data.axis_positions ?? [],
    machineCoordinates: data.machine_coordinates ?? [],
    distToGo: data.dist_to_go ?? [],
    // Spindle & feed
    spindleSpeed: data.spindle_speed ?? null,
    spindleSpeedSet: data.spindle_speed_set ?? null,
    feedRate: data.feed_rate ?? null,
    // Status
    warnings: data.any_warnings ?? null,
    displayReadable: data.display_readable ?? false,
    confidence: data.display_readable ? 95 : 40,
    confidenceNotes: data.confidence_notes ?? "",
  };
}

const MAX_PHOTO_SIDE = 2000;

/**
 * Shrink a photo to a JPEG data URL. Vercel rejects request bodies over ~4.5 MB,
 * which full-size phone photos exceed. Falls back to the original file if the
 * browser can't decode it.
 */
export async function preparePhoto(file: File): Promise<string> {
  const original = await fileToBase64(file);
  try {
    const img = new Image();
    img.src = original;
    await img.decode();
    const scale = Math.min(1, MAX_PHOTO_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return original;
    ctx.fillStyle = "#fff"; // JPEG has no transparency
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const shrunk = canvas.toDataURL("image/jpeg", 0.85);
    return shrunk.startsWith("data:image/jpeg") ? shrunk : original;
  } catch {
    return original;
  }
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
