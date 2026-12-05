import { handleRouteError, jsonError } from "@/lib/http";
import { buildProfile, cleanText, extractPdfText, ResumeReadError, MAX_PDF_BYTES } from "@/modules/profile";
import { onboardingAnswersSchema } from "@/types/profile";

/**
 * Reads a resume (PDF upload or pasted text) plus the onboarding answers and
 * returns extracted facts for review. Nothing is saved here; the PDF bytes are
 * never stored.
 */
export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const file = form.get("resume");
    const pasted = form.get("text");
    const answers = onboardingAnswersSchema.parse(JSON.parse(String(form.get("answers") ?? "{}")));

    let text: string;
    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_PDF_BYTES) return jsonError("The PDF is larger than 5 MB.", 413);
      text = await extractPdfText(new Uint8Array(await file.arrayBuffer()));
    } else if (typeof pasted === "string" && pasted.trim().length > 40) {
      text = cleanText(pasted.slice(0, 60_000));
    } else {
      return jsonError("Upload a PDF or paste your resume text.", 400);
    }

    return Response.json({ rawText: text, facts: buildProfile(text, answers) });
  } catch (err) {
    if (err instanceof ResumeReadError) return jsonError(err.message, 422);
    return handleRouteError(err);
  }
}
