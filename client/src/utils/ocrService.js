//src/utils/ocrService
import Tesseract from "tesseract.js";

// 🔹 OCR FUNCTION (YOU FORGOT THIS)
export const extractTextFromImage = async (fileUrl) => {
  try {
    const result = await Tesseract.recognize(fileUrl, "eng", {
      logger: (m) => console.log(m),
    });

    return result.data.text;
  } catch (err) {
    console.error("OCR Error:", err);
    return null;
  }
};

export const parseCertificateData = (text) => {
  if (!text) return {};

  const cleanText = text
    .replace(/\n/g, " ")
    .replace(/\s+/g, " ")
    .replace(/[^\w\s:/,-]/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  // 🔹 NAME (multiple fallback patterns)
  // 🔹 NAME (clean extraction)
  let name =
    cleanText.match(/presented\s*to\s+([A-Za-z0-9 ]{2,50})/i)?.[1] ||
    cleanText.match(/certifies that\s+([A-Za-z0-9 ]{2,50})/i)?.[1];

  // 🔥 CLEAN unwanted words
  if (name) {
    name = name
      .replace(/has successfully.*/i, "")
      .replace(/completed.*/i, "")
      .trim();
  }

  // 🔹 COURSE (flexible keywords)
  let course = cleanText.match(
    /(completed|successfully completed|finished|course)\s+([A-Za-z\s]+?)(issued by|certificate id|date|$)/i,
  )?.[2];

  // 🔹 CERTIFICATE ID (multiple formats)
  let certId =
    // ✅ STRICT: must contain numbers/hyphen after CERT
    cleanText.match(/\bCERT[-\s]?[0-9A-Z-]{6,}\b/i)?.[0] ||
    // ✅ fallback: explicit "Certificate ID"
    cleanText.match(/certificate id[:\s]*([A-Z0-9-]{5,})/i)?.[1] ||
    // ✅ generic ID fallback
    cleanText.match(/\bID[:\s#-]+[A-Z0-9-]{4,}\b/i)?.[0];

  // 🔹 ISSUER (stop at next keyword)
  // 🔹 ISSUER (regex first)
  let issuer = cleanText.match(
    /issued by[:\s]+([A-Za-z\s]+?)(certificate id|date|$)/i,
  )?.[1];

  // 🔹 FALLBACK: known issuers (ADD THIS HERE 👇)
  const knownIssuers = ["Google", "Coursera", "Udemy", "Microsoft"];

  let detectedIssuer = knownIssuers.find((i) =>
    cleanText.toLowerCase().includes(i.toLowerCase()),
  );

  // if regex failed → use fallback
  issuer = issuer || detectedIssuer;

  if (!issuer) {
    issuer = cleanText.match(/CEO\s+([A-Za-z]+)/i)?.[1];
  }

  // 🔹 DATE (multiple formats)
  let dateMatches = cleanText.match(
    /(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+\d{4}/gi,
  );

  let date = dateMatches ? dateMatches[0] : "Not found";

  return {
    name: name?.trim() || "Not found",
    course: course?.trim() || "Not found",
    certificateId: certId?.trim() || "Not found",
    issuer: issuer?.trim() || "Not found",
    date: date?.trim() || "Not found",
    rawText: text,
  };
};
