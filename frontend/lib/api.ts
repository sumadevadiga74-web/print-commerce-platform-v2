export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4200/graphql";

export const API_BASE_URL = API_URL.replace(/\/graphql\/?$/, "");

export const UPLOAD_IMAGE_URL =
  `${API_BASE_URL}/api/upload/product-image`;
