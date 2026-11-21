/**
 * Helper utilities for MyFilesModal components.
 */

export function fixFilename(filename) {
  if (!filename) return filename;
  const hasCorruption = /[ÅÂÃÄ]/.test(filename);
  if (hasCorruption) {
    try {
      return Buffer.from(filename, "latin1").toString("utf8").normalize("NFC");
    } catch (error) {
      return filename;
    }
  }
  return filename;
}

export function formatBytes(bytes) {
  if (!bytes || bytes === 0) return "0 B";
  const units = ["B", "kB", "MB", "GB", "TB"];
  const threshold = 1024;
  let unitIndex = 0;
  let size = bytes;

  while (size >= threshold && unitIndex < units.length - 1) {
    size /= threshold;
    unitIndex++;
  }

  return `${size.toFixed(1)} ${units[unitIndex]}`;
}

export function formatItemDate(date) {
  if (!date) return "";
  const d = new Date(date);
  return (
    d.toLocaleDateString("hu-HU", {
      year: "2-digit",
      month: "2-digit",
      day: "2-digit",
    }) +
    " " +
    d.toLocaleTimeString("hu-HU", {
      hour: "2-digit",
      minute: "2-digit",
    })
  );
}

export function getPreviewType(item) {
  if (!item) return "none";
  if (item.type === "group") return "group";

  const mime = (item.mimetype || "").toLowerCase();
  const name = (item.name || item.original_name || "").toLowerCase();
  const ext = name.split(".").pop();

  if (
    mime.startsWith("image/") ||
    ["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp", "ico"].includes(ext)
  ) {
    return "image";
  }
  if (
    mime.startsWith("video/") ||
    ["mp4", "webm", "ogg", "mov", "mkv"].includes(ext)
  ) {
    return "video";
  }
  if (
    mime.startsWith("audio/") ||
    ["mp3", "wav", "ogg", "m4a", "aac", "flac"].includes(ext)
  ) {
    return "audio";
  }
  if (mime === "application/pdf" || ext === "pdf") {
    return "pdf";
  }
  if (
    mime.startsWith("text/") ||
    mime.includes("json") ||
    mime.includes("javascript") ||
    mime.includes("xml") ||
    [
      "txt",
      "json",
      "js",
      "ts",
      "jsx",
      "tsx",
      "html",
      "css",
      "scss",
      "md",
      "log",
      "yml",
      "yaml",
      "xml",
      "csv",
      "sh",
      "py",
      "java",
      "c",
      "cpp",
      "env",
    ].includes(ext)
  ) {
    return "text";
  }
  if (
    mime.includes("zip") ||
    mime.includes("archive") ||
    mime.includes("tar") ||
    ["zip", "rar", "7z", "tar", "gz", "bz2"].includes(ext)
  ) {
    return "archive";
  }
  return "file";
}

export function getKindLabel(item) {
  if (item.type === "group") return "Folder / Group";
  const ext = (item.name || item.original_name || "").split(".").pop().toUpperCase();
  const type = getPreviewType(item);
  const map = {
    image: `${ext} Image`,
    video: `${ext} Video`,
    audio: `${ext} Audio`,
    pdf: "PDF Document",
    text: `${ext} Document`,
    archive: `${ext} Archive`,
  };
  return map[type] || `${ext || "Unknown"} File`;
}

export function getFileIcon(fileData) {
  if (fileData.type === "group") return "folder";
  const type = getPreviewType(fileData);
  const iconMap = {
    image: "image",
    video: "movie",
    audio: "audiotrack",
    pdf: "picture_as_pdf",
    text: "description",
    archive: "folder_zip",
    file: "insert_drive_file",
  };
  return iconMap[type] || "insert_drive_file";
}

export function getFileIconColor(fileData) {
  if (fileData.type === "group") return "text-primary-button";
  const type = getPreviewType(fileData);
  switch (type) {
    case "image":
      return "text-secondary-button";
    case "video":
      return "text-purple-400";
    case "audio":
      return "text-pink-400";
    case "pdf":
      return "text-error";
    case "archive":
      return "text-amber-400";
    case "text":
      return "text-cyan-400";
    default:
      return "text-gray-400";
  }
}
