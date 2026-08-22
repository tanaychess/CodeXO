import { resolveAssetUrl } from "../services/api";

export const extractArray = (data) => {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.content)) return data.content;
  if (data && Array.isArray(data.data)) return data.data;
  return [];
};

export const getProfileImageSrc = (picStr) => {
  if (!picStr) return null;
  return resolveAssetUrl(picStr);
};

export const parseOrganizationDetails = (detailsStr) => {
  if (!detailsStr) return {};
  const result = {};
  const unparsed = [];
  const lines = detailsStr.split("\n");
  lines.forEach(line => {
    const colonIdx = line.indexOf(":");
    if (colonIdx !== -1) {
      const key = line.substring(0, colonIdx).trim().toLowerCase();
      const val = line.substring(colonIdx + 1).trim();
      if (!val) return;
      if (key.includes("company") || key.includes("org")) result.company = val;
      else if (key.includes("role") || key.includes("designation")) result.role = val;
      else if (key.includes("volume") || key.includes("candidate")) result.volume = val;
      else if (key.includes("website")) result.website = val;
      else if (key.includes("linkedin")) result.linkedIn = val;
      else if (key.includes("use case") || key.includes("case")) result.useCase = val;
      else unparsed.push(line.trim());
    } else if (line.trim()) {
      unparsed.push(line.trim());
    }
  });
  if (unparsed.length > 0) result.unparsed = unparsed;
  return result;
};

export const formatOutputText = (val) => {
  if (val === null || val === undefined) return "";
  if (typeof val === "string") return val;
  if (typeof val === "object") return JSON.stringify(val, null, 2);
  return String(val);
};
