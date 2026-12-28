// O que cada campo de envio aceita. O plano atual do Supabase recusa arquivos acima de 50 MB.
export const MB = 1024 * 1024;
export const LIMITES = {
  perfil: { quantos: 1, tamanho: 25 * MB, aceita: ["jpg", "jpeg", "png", "webp"], texto: "JPG ou PNG, até 25 MB" },
  foto: { quantos: 40, tamanho: 40 * MB, aceita: ["jpg", "jpeg", "png", "webp"], texto: "Até 40 fotos, 40 MB cada" },
  video: { quantos: 10, tamanho: 50 * MB, aceita: ["mp4", "mov", "m4v", "webm"], texto: "Até 10 vídeos, 50 MB cada. Maior que isso, cole o link do Drive abaixo" },
  outro: {
    quantos: 10,
    tamanho: 50 * MB,
    aceita: ["pdf", "zip", "heic", "heif", "dng", "jpg", "jpeg", "png", "webp", "mp4", "mov", "mp3", "m4a", "docx", "pptx", "xlsx"],
    texto: "PDF, mídia kit, certificado, ZIP. Até 50 MB cada",
  },
};
export const TIPOS = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", heic: "image/heic", heif: "image/heif",
  mp4: "video/mp4", m4v: "video/mp4", mov: "video/quicktime", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4",
  pdf: "application/pdf", zip: "application/zip",
};
