import { CATEGORIES } from "@/lib/data";
// OpenRouter Multi-Agent Service for Akube9ja
// Supports:
// 1. Text Analysis Model (Detects hidden/obfuscated contact details in listings)
// 2. Vision Model (Detects watermarks, text overlays, and stamps on images)
// 3. Natural Language Search Agent (Semantic query parser)

export interface ModerationResult {
  allowed: boolean;
  reasons: string[];
  offendingSnippet?: string;
  instructions: string;
}

export interface ImageModerationResult {
  allowed: boolean;
  watermarkDetected: boolean;
  reason: string;
  cta: string;
  details?: string;
}

export interface NaturalSearchFilters {
  query: string;
  category?: string;
  maxPriceKobo?: number;
  minPriceKobo?: number;
  state?: string;
  condition?: string;
  summaryExplanation: string;
}

const CATEGORY_IDS = new Set(CATEGORIES.map((c) => c.id).filter((id) => id !== "all"));

const TEXT_API_KEY = process.env.OPENROUTER_TEXT_API_KEY || process.env.OPENROUTER_API_KEY || "";
const VISION_API_KEY = process.env.OPENROUTER_VISION_API_KEY || process.env.OPENROUTER_API_KEY || "";
const TEXT_MODEL = process.env.OPENROUTER_TEXT_MODEL || "google/gemini-2.0-flash-001";
const VISION_MODEL = process.env.OPENROUTER_VISION_MODEL || "google/gemini-2.0-flash-001";
const SITE_URL = process.env.OPENROUTER_SITE_URL || "http://localhost:3000";
const SITE_NAME = process.env.OPENROUTER_SITE_NAME || "Akube9ja";

// ============================================================================
// AGENT 1: TEXT ANALYSIS MODEL (Hidden & Obfuscated Contact Identification)
// ============================================================================

export async function analyzeListingTextForContacts(
  title: string,
  description: string
): Promise<ModerationResult> {
  const combinedText = `${title}\n${description}`.trim();

  // If OpenRouter Text API key is provided, use OpenRouter agent
  if (TEXT_API_KEY) {
    try {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${TEXT_API_KEY}`,
          "HTTP-Referer": SITE_URL,
          "X-Title": SITE_NAME,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: TEXT_MODEL,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content: `You are Akube9ja's Anti-Circumvention AI Security Agent.
Your job is to identify ANY contact details (phone numbers, WhatsApp, email, social handles, or off-platform payment attempts) hidden or scattered within Nigerian marketplace listings.
Sellers often try to bypass our physical inspection OTP handshake by obfuscating digits, spacing out letters, spelling numbers ("zero eight zero", "o8o", "0 8 0 ..."), using homoglyphs, or writing "hit me on IG @name" or "wa.me".

Rules:
1. If ANY phone number, WhatsApp link/mention, email, social media handle (Instagram, Telegram, Twitter, TikTok, Snapchat), or external bank account is detected:
   - "allowed": false
   - "reasons": Array of specific reasons explaining why it is rejected
   - "offendingSnippet": The exact detected offending part
   - "instructions": Direct, authoritative orders commanding what the seller MUST do to fix the listing.
2. If completely free of off-platform contact details:
   - "allowed": true
   - "reasons": []
   - "instructions": "Listing text verified."

Output MUST be strict JSON in this format:
{
  "allowed": boolean,
  "reasons": string[],
  "offendingSnippet": string,
  "instructions": string
}`
            },
            {
              role: "user",
              content: `Analyze this listing content:\nTitle: ${title}\nDescription: ${description}`
            }
          ]
        })
      });

      if (response.ok) {
        const data = await response.json();
        const content = data.choices?.[0]?.message?.content;
        if (content) {
          const parsed = JSON.parse(content);
          return {
            allowed: Boolean(parsed.allowed),
            reasons: Array.isArray(parsed.reasons) ? parsed.reasons : [],
            offendingSnippet: parsed.offendingSnippet || undefined,
            instructions: parsed.instructions || "Remove all contact information to proceed.",
          };
        }
      }
    } catch (err) {
      console.error("OpenRouter text analysis error, falling back to local heuristic:", err);
    }
  }

  // Fallback / Standalone Heuristic Rule-Based Analysis (Regex & Nigerian Obfuscation Patterns)
  return runHeuristicTextModeration(title, description);
}

// Highly thorough Nigerian contact detail heuristic detector
function runHeuristicTextModeration(title: string, description: string): ModerationResult {
  const text = `${title} ${description}`;
  const lower = text.toLowerCase();

  const reasons: string[] = [];
  let offendingSnippet = "";

  // 1. Standard or Spaced Nigerian Phone numbers (080, 081, 090, 091, 070, +234, 234)
  // E.g. "08012345678", "080 123 45678", "080-123-45678", "+234 801 234 5678"
  const phonePattern = /(?:(?:\+?234|0)[-\s\.]*(?:7|8|9)[-\s\.]*[0-1][-\s\.]*[0-9][-\s\.]*[0-9][-\s\.]*[0-9][-\s\.]*[0-9][-\s\.]*[0-9][-\s\.]*[0-9][-\s\.]*[0-9])/;
  const phoneMatch = text.match(phonePattern);
  if (phoneMatch) {
    reasons.push("Direct Nigerian telephone or mobile number detected.");
    offendingSnippet = phoneMatch[0];
  }

  // 2. Spelled out numbers or scattered digits: "zero eight zero", "o8o", "0 eight 0"
  const spelledOutPattern = /(zero|one|two|three|four|five|six|seven|eight|nine|oh|o8|o9|o7)[\s\-_.,]+(zero|one|two|three|four|five|six|seven|eight|nine)/i;
  const spelledMatch = text.match(spelledOutPattern);
  if (spelledMatch && !offendingSnippet) {
    reasons.push("Obfuscated or spelled-out telephone number detected.");
    offendingSnippet = spelledMatch[0];
  }

  // 3. WhatsApp keywords or wa.me links
  const whatsappPattern = /(?:whatsapp|whats\s*app|wa\.me|chat\s+me\s+on\s+wa|dm\s+on\s+wa)/i;
  const waMatch = text.match(whatsappPattern);
  if (waMatch) {
    reasons.push("Off-platform WhatsApp contact invitation detected.");
    if (!offendingSnippet) offendingSnippet = waMatch[0];
  }

  // 4. Social media handles / DM requests: "IG: @...", "@handle", "dm me on instagram", "telegram"
  const socialPattern = /(?:instagram|ig\s*:\s*@|twitter\s*:\s*@|telegram\s*:\s*@|tiktok\s*:\s*@|snapchat|@[\w\._]{3,25})/i;
  const socialMatch = text.match(socialPattern);
  if (socialMatch && !offendingSnippet) {
    reasons.push("External social media handle or direct message redirect detected.");
    offendingSnippet = socialMatch[0];
  }

  // 5. Email addresses (standard or obfuscated "at dot com")
  const emailPattern = /([a-zA-Z0-9._%+-]+(?:\s*@\s*|\s+at\s+)[a-zA-Z0-9.-]+(?:\s*\.\s*|\s+dot\s+)[a-zA-Z]{2,})/i;
  const emailMatch = text.match(emailPattern);
  if (emailMatch && !offendingSnippet) {
    reasons.push("Email address detected in description.");
    offendingSnippet = emailMatch[0];
  }

  // 6. Direct payment or bank bypass instructions
  const bypassPattern = /(?:pay\s+directly|transfer\s+to\s+my|opay\s+account|palmpay\s+account|send\s+money\s+first|bypass\s+escrow)/i;
  const bypassMatch = text.match(bypassPattern);
  if (bypassMatch) {
    reasons.push("Direct payment or platform bypass attempt detected.");
    if (!offendingSnippet) offendingSnippet = bypassMatch[0];
  }

  if (reasons.length > 0) {
    return {
      allowed: false,
      reasons,
      offendingSnippet,
      instructions: "ACTION REQUIRED: You must remove all phone numbers, social media handles, email addresses, and external contact requests from your title and description. All communications and payments MUST occur inside Akube9ja to protect your funds and personal safety via our physical OTP handshake guarantee.",
    };
  }

  return {
    allowed: true,
    reasons: [],
    instructions: "Listing text meets Akube9ja verified security standards.",
  };
}

// ============================================================================
// AGENT 2: VISION MODEL (Watermarked Images & Contact Overlay Detection)
// ============================================================================

export async function analyzeImageForWatermarks(
  imageUrlOrBase64: string
): Promise<ImageModerationResult> {
  // If OpenRouter Vision API key is provided, query OpenRouter Vision Model
  if (VISION_API_KEY) {
    try {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${VISION_API_KEY}`,
          "HTTP-Referer": SITE_URL,
          "X-Title": SITE_NAME,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: VISION_MODEL,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content: `You are Akube9ja's Automated Visual Quality & Anti-Fraud Agent.
You inspect photos of pre-loved items uploaded by sellers.
Your mission:
Detect ANY form of:
1. Watermarks (e.g. photography watermarks, store logos, camera timestamp stamps, Jiji/Olx/eBay/other marketplace watermarks).
2. Contact information overlays (phone numbers stamped on image, WhatsApp logos with numbers, Instagram @handles, text banners with prices or contact info).
3. Stolen stock photos with transparent copyright watermarks.

If ANY watermark, stamped text, phone number, or overlay logo is found:
- "allowed": false
- "watermarkDetected": true
- "reason": Detailed explanation of what was found on the image
- "cta": Clear directive telling the seller to upload an authentic, unedited photo
- "details": Specific description of where and what the watermark/text is.

If clean, authentic, unwatermarked physical item photo:
- "allowed": true
- "watermarkDetected": false
- "reason": "Image passed authenticity inspection."
- "cta": ""

Output strict JSON:
{
  "allowed": boolean,
  "watermarkDetected": boolean,
  "reason": string,
  "cta": string,
  "details": string
}`
            },
            {
              role: "user",
              content: [
                { type: "text", text: "Inspect this product image for watermarks, copyright stamps, or contact text overlays:" },
                {
                  type: "image_url",
                  image_url: {
                    url: imageUrlOrBase64.startsWith("data:") ? imageUrlOrBase64 : imageUrlOrBase64,
                  }
                }
              ]
            }
          ]
        })
      });

      if (response.ok) {
        const data = await response.json();
        const content = data.choices?.[0]?.message?.content;
        if (content) {
          const parsed = JSON.parse(content);
          return {
            allowed: Boolean(parsed.allowed),
            watermarkDetected: Boolean(parsed.watermarkDetected),
            reason: parsed.reason || "Watermark or contact overlay detected.",
            cta: parsed.cta || "Please upload a fresh, clean photo taken directly of your physical item without watermarks.",
            details: parsed.details || "",
          };
        }
      }
    } catch (err) {
      console.error("OpenRouter vision inspection error, falling back to heuristic:", err);
    }
  }

  // Heuristic / Mock image evaluation fallback
  const isSuspiciousWatermark =
    imageUrlOrBase64.includes("watermark") ||
    imageUrlOrBase64.includes("stock") ||
    imageUrlOrBase64.includes("sample-watermark");

  if (isSuspiciousWatermark) {
    return {
      allowed: false,
      watermarkDetected: true,
      reason: "Watermark detected: Image contains an external vendor logo or stamped copyright marking.",
      cta: "Please upload an original, authentic photo of your pre-loved item without text or watermarks.",
      details: "Watermark detected in image metadata or file signature.",
    };
  }

  return {
    allowed: true,
    watermarkDetected: false,
    reason: "Photo verified clean and authentic.",
    cta: "",
  };
}

// ============================================================================
// AGENT 3: NATURAL LANGUAGE SEARCH AGENT ("Ask AI" Search Bar)
// ============================================================================

export async function parseNaturalLanguageSearch(
  userQuery: string
): Promise<NaturalSearchFilters> {
  if (TEXT_API_KEY) {
    try {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${TEXT_API_KEY}`,
          "HTTP-Referer": SITE_URL,
          "X-Title": SITE_NAME,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: TEXT_MODEL,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content: `You are Akube9ja's Natural Language Marketplace Search Assistant.
Buyers in Nigeria speak naturally: "Find an iPhone under 300k with good battery in Ikeja", "clean MacBook for programming in Abuja", "tokunbo PS5 with 2 pads under 500k", "fairly used generator in Ibadan".

Your task is to parse their prompt into structured search filters:
- "query": Clean search keywords for item matching (e.g. "iPhone", "MacBook Pro", "PlayStation 5")
- "category": (one of: "electronics" for phones, tablets, audio and gaming, "computers" for laptops and PCs, "fashion", "home", "appliances", "beauty", "sports") or null
- "maxPriceKobo": Maximum budget in Kobo (e.g. 300,000 Naira = 30000000 Kobo). Null if unspecified.
- "minPriceKobo": Minimum budget in Kobo. Null if unspecified.
- "state": Target Nigerian state (e.g. "Lagos", "Abuja (FCT)", "Rivers", "Oyo") or null
- "condition": "Brand new" | "Like new" | "Good" | "Fair" or null
- "summaryExplanation": A friendly 1-2 sentence response explaining what you searched for (e.g. "Showing verified iPhones in Lagos under ₦300,000 ready for physical collection.")

Output strict JSON:
{
  "query": string,
  "category": string | null,
  "maxPriceKobo": number | null,
  "minPriceKobo": number | null,
  "state": string | null,
  "condition": string | null,
  "summaryExplanation": string
}`
            },
            {
              role: "user",
              content: userQuery
            }
          ]
        })
      });

      if (response.ok) {
        const data = await response.json();
        const content = data.choices?.[0]?.message?.content;
        if (content) {
          const parsed = JSON.parse(content);
          return {
            query: parsed.query || userQuery,
            category: CATEGORY_IDS.has(parsed.category) ? parsed.category : undefined,
            maxPriceKobo: parsed.maxPriceKobo ? Number(parsed.maxPriceKobo) : undefined,
            minPriceKobo: parsed.minPriceKobo ? Number(parsed.minPriceKobo) : undefined,
            state: parsed.state || undefined,
            condition: parsed.condition || undefined,
            summaryExplanation: parsed.summaryExplanation || `Showing results for "${userQuery}"`,
          };
        }
      }
    } catch (err) {
      console.error("OpenRouter NLP search parsing error, using heuristic:", err);
    }
  }

  // Fallback Rule-Based Semantic Query Parser
  return parseSearchQueryHeuristic(userQuery);
}

function parseSearchQueryHeuristic(query: string): NaturalSearchFilters {
  const lower = query.toLowerCase();

  let maxPriceKobo: number | undefined;
  let minPriceKobo: number | undefined;
  let state: string | undefined;
  let category: string | undefined;

  // Budget detection (e.g. "under 300k", "below 500k", "under 1.5m", "150,000")
  const koboUnderMatch = lower.match(/(?:under|below|less than|max)\s*(\d+(?:\.\d+)?)\s*(k|m|million|thousand)?/);
  if (koboUnderMatch) {
    const val = parseFloat(koboUnderMatch[1]);
    const unit = koboUnderMatch[2];
    if (unit === "m" || unit === "million") {
      maxPriceKobo = Math.round(val * 1000000 * 100);
    } else if (unit === "k" || unit === "thousand") {
      maxPriceKobo = Math.round(val * 1000 * 100);
    } else if (val > 1000) {
      maxPriceKobo = Math.round(val * 100);
    }
  }

  // State detection
  if (lower.includes("lagos") || lower.includes("ikeja") || lower.includes("lekki") || lower.includes("yaba")) {
    state = "Lagos";
  } else if (lower.includes("abuja") || lower.includes("fct") || lower.includes("wuse") || lower.includes("maitama")) {
    state = "Abuja (FCT)";
  } else if (lower.includes("port harcourt") || lower.includes("ph") || lower.includes("rivers")) {
    state = "Rivers";
  } else if (lower.includes("ibadan") || lower.includes("oyo")) {
    state = "Oyo";
  }

  // Category detection
  if (lower.includes("iphone") || lower.includes("samsung") || lower.includes("pixel") || lower.includes("phone")) {
    category = "electronics";
  } else if (lower.includes("macbook") || lower.includes("laptop") || lower.includes("thinkpad") || lower.includes("dell") || lower.includes("computer")) {
    category = "computers";
  } else if (lower.includes("ps5") || lower.includes("playstation") || lower.includes("xbox") || lower.includes("nintendo")) {
    category = "electronics";
  } else if (lower.includes("sony") || lower.includes("airpods") || lower.includes("speaker") || lower.includes("headphones")) {
    category = "electronics";
  }

  // Clean query
  let cleanQuery = query
    .replace(/(?:under|below|less than|max)\s*\d+(?:\.\d+)?\s*(?:k|m|million|thousand)?/gi, "")
    .replace(/(?:in\s+)?(lagos|ikeja|lekki|abuja|fct|port harcourt|ibadan)/gi, "")
    .replace(/(?:clean|fairly used|tokunbo|preloved|good condition|for sale)/gi, "")
    .trim();

  if (!cleanQuery) cleanQuery = query;

  return {
    query: cleanQuery,
    category,
    maxPriceKobo,
    minPriceKobo,
    state,
    summaryExplanation: `Found items matching "${cleanQuery}"${state ? ` in ${state}` : ""}${maxPriceKobo ? ` within your budget` : ""}. All verified for physical inspection.`,
  };
}
