const normalize = (str) => str?.toLowerCase().replace(/\s+/g, " ").trim();

// 🔹 smart name match
const isNameMatch = (ocrName, studentName) => {
  const ocr = normalize(ocrName);
  const student = normalize(studentName);

  return ocr.includes(student) || student.includes(ocr);
};

export const validateCertificate = (parsed, studentName) => {
  let score = 0;
  let warnings = [];

  // 🔹 NAME CHECK
  if (!parsed.name || parsed.name === "Not found") {
    warnings.push("Name not detected");
  } else if (isNameMatch(parsed.name, studentName)) {
    score += 30;
  } else {
    warnings.push("Name mismatch");
  }

  // 🔹 CERT ID
  if (parsed.certificateId !== "Not found") {
    score += 25;
  } else {
    warnings.push("Certificate ID missing");
  }

  // 🔹 COURSE
  if (parsed.course !== "Not found") {
    score += 20;
  } else {
    warnings.push("Course not detected");
  }

  // 🔹 ISSUER
  if (parsed.issuer !== "Not found") {
    score += 15;
  } else {
    warnings.push("Issuer not detected");
  }

  // 🔹 DATE
  if (parsed.date !== "Not found") {
    score += 10;
  } else {
    warnings.push("Date not detected");
  }

  // 🔥 FINAL STATUS
  let status = "low";

  if (score >= 80) status = "high";
  else if (score >= 50) status = "medium";

  return {
    valid: score >= 50,
    score,
    status, // high / medium / low
    warnings,
  };
};
